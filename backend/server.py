from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timedelta

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI(title="HabitLink API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# ============== Models ==============

# Health Models
class HealthData(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    date: str  # YYYY-MM-DD format
    steps: int = 0
    sleepHours: float = 0
    heartRate: Optional[int] = None
    createdAt: datetime = Field(default_factory=datetime.utcnow)
    updatedAt: datetime = Field(default_factory=datetime.utcnow)

class HealthUpdate(BaseModel):
    steps: Optional[int] = None
    sleepHours: Optional[float] = None
    heartRate: Optional[int] = None
    date: Optional[str] = None

# Social Media Models
class SocialSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    platform: str
    startTime: datetime
    endTime: Optional[datetime] = None
    duration: int = 0  # in minutes
    date: str

class DailySocialUsage(BaseModel):
    date: str
    totalMinutes: int = 0
    sessions: List[SocialSession] = []
    byPlatform: Dict[str, int] = Field(default_factory=lambda: {
        "instagram": 0, "twitter": 0, "tiktok": 0,
        "facebook": 0, "youtube": 0, "other": 0
    })

class SessionStart(BaseModel):
    platform: str
    date: str

class SessionLog(BaseModel):
    platform: str
    duration: int
    date: str

# Rules Models
class Rule(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str  # unlock, limit, reward
    metric: str  # steps, sleep, heartRate
    threshold: float
    rewardMinutes: int
    platform: Optional[str] = None
    isActive: bool = True
    createdAt: datetime = Field(default_factory=datetime.utcnow)

class RuleCreate(BaseModel):
    name: str
    type: str
    metric: str
    threshold: float
    rewardMinutes: int
    platform: Optional[str] = None
    isActive: bool = True

class RuleProgress(BaseModel):
    ruleId: str
    rule: Rule
    currentValue: float
    targetValue: float
    progress: float
    isCompleted: bool
    earnedMinutes: int

# ============== Helper Functions ==============

def get_today_string() -> str:
    return datetime.utcnow().strftime('%Y-%m-%d')

def get_week_dates() -> List[str]:
    today = datetime.utcnow()
    return [(today - timedelta(days=i)).strftime('%Y-%m-%d') for i in range(7)]

# ============== Health Routes ==============

# NOTE: /health/weekly must come BEFORE /health/{date} to avoid route matching issues
@api_router.get("/health/weekly", response_model=List[HealthData])
async def get_weekly_health():
    dates = get_week_dates()
    health_records = await db.health.find({"date": {"$in": dates}}).to_list(7)
    return [HealthData(**h) for h in health_records]

@api_router.get("/health/{date}", response_model=HealthData)
async def get_health_by_date(date: str):
    health = await db.health.find_one({"date": date})
    if not health:
        # Return default data for the date
        return HealthData(date=date)
    return HealthData(**health)

@api_router.get("/health", response_model=List[HealthData])
async def get_health_range(start: Optional[str] = None, end: Optional[str] = None):
    query = {}
    if start and end:
        query["date"] = {"$gte": start, "$lte": end}
    health_records = await db.health.find(query).sort("date", -1).to_list(100)
    return [HealthData(**h) for h in health_records]

@api_router.post("/health", response_model=HealthData)
async def save_health_data(data: HealthUpdate):
    date = data.date or get_today_string()
    existing = await db.health.find_one({"date": date})
    
    if existing:
        update_data = {"updatedAt": datetime.utcnow()}
        if data.steps is not None:
            update_data["steps"] = data.steps
        if data.sleepHours is not None:
            update_data["sleepHours"] = data.sleepHours
        if data.heartRate is not None:
            update_data["heartRate"] = data.heartRate
        
        await db.health.update_one({"date": date}, {"$set": update_data})
        updated = await db.health.find_one({"date": date})
        return HealthData(**updated)
    else:
        health_data = HealthData(
            date=date,
            steps=data.steps or 0,
            sleepHours=data.sleepHours or 0,
            heartRate=data.heartRate
        )
        await db.health.insert_one(health_data.dict())
        return health_data

@api_router.post("/health/steps", response_model=HealthData)
async def update_steps(data: HealthUpdate):
    data_dict = data.dict()
    return await save_health_data(HealthUpdate(steps=data.steps, date=data.date))

@api_router.post("/health/sleep", response_model=HealthData)
async def update_sleep(data: HealthUpdate):
    return await save_health_data(HealthUpdate(sleepHours=data.sleepHours, date=data.date))

@api_router.post("/health/heartrate", response_model=HealthData)
async def update_heartrate(data: HealthUpdate):
    return await save_health_data(HealthUpdate(heartRate=data.heartRate, date=data.date))

# ============== Social Media Routes ==============

@api_router.get("/social/usage/{date}", response_model=DailySocialUsage)
async def get_social_usage(date: str):
    usage = await db.social_usage.find_one({"date": date})
    if not usage:
        return DailySocialUsage(date=date)
    return DailySocialUsage(**usage)

@api_router.get("/social/usage/weekly", response_model=List[DailySocialUsage])
async def get_weekly_social_usage():
    dates = get_week_dates()
    usage_records = await db.social_usage.find({"date": {"$in": dates}}).to_list(7)
    return [DailySocialUsage(**u) for u in usage_records]

@api_router.post("/social/sessions/start", response_model=SocialSession)
async def start_social_session(data: SessionStart):
    session = SocialSession(
        platform=data.platform,
        startTime=datetime.utcnow(),
        date=data.date
    )
    
    # Store active session
    await db.active_sessions.delete_many({})  # Only one active at a time
    await db.active_sessions.insert_one(session.dict())
    
    return session

@api_router.post("/social/sessions/{session_id}/end", response_model=SocialSession)
async def end_social_session(session_id: str):
    active = await db.active_sessions.find_one({"id": session_id})
    if not active:
        raise HTTPException(status_code=404, detail="Session not found")
    
    start_time = active["startTime"]
    if isinstance(start_time, str):
        start_time = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
    
    end_time = datetime.utcnow()
    duration = int((end_time - start_time).total_seconds() / 60)
    
    session = SocialSession(
        id=active["id"],
        platform=active["platform"],
        startTime=start_time,
        endTime=end_time,
        duration=duration,
        date=active["date"]
    )
    
    # Update daily usage
    await update_daily_usage(session)
    
    # Remove active session
    await db.active_sessions.delete_one({"id": session_id})
    
    return session

@api_router.post("/social/sessions", response_model=SocialSession)
async def log_manual_session(data: SessionLog):
    session = SocialSession(
        platform=data.platform,
        startTime=datetime.utcnow(),
        endTime=datetime.utcnow(),
        duration=data.duration,
        date=data.date
    )
    
    await update_daily_usage(session)
    return session

@api_router.get("/social/sessions/active", response_model=Optional[SocialSession])
async def get_active_session():
    active = await db.active_sessions.find_one({})
    if not active:
        return None
    return SocialSession(**active)

async def update_daily_usage(session: SocialSession):
    date = session.date
    usage = await db.social_usage.find_one({"date": date})
    
    if usage:
        by_platform = usage.get("byPlatform", {
            "instagram": 0, "twitter": 0, "tiktok": 0,
            "facebook": 0, "youtube": 0, "other": 0
        })
        by_platform[session.platform] = by_platform.get(session.platform, 0) + session.duration
        
        sessions = usage.get("sessions", [])
        sessions.append(session.dict())
        
        await db.social_usage.update_one(
            {"date": date},
            {"$set": {
                "totalMinutes": usage["totalMinutes"] + session.duration,
                "byPlatform": by_platform,
                "sessions": sessions
            }}
        )
    else:
        by_platform = {
            "instagram": 0, "twitter": 0, "tiktok": 0,
            "facebook": 0, "youtube": 0, "other": 0
        }
        by_platform[session.platform] = session.duration
        
        new_usage = DailySocialUsage(
            date=date,
            totalMinutes=session.duration,
            sessions=[session],
            byPlatform=by_platform
        )
        await db.social_usage.insert_one(new_usage.dict())

# ============== Rules Routes ==============

@api_router.get("/rules", response_model=List[Rule])
async def get_rules(active: Optional[bool] = None):
    query = {}
    if active is not None:
        query["isActive"] = active
    rules = await db.rules.find(query).to_list(100)
    return [Rule(**r) for r in rules]

@api_router.post("/rules", response_model=Rule)
async def create_rule(data: RuleCreate):
    rule = Rule(**data.dict())
    await db.rules.insert_one(rule.dict())
    return rule

@api_router.put("/rules/{rule_id}", response_model=Rule)
async def update_rule(rule_id: str, data: RuleCreate):
    result = await db.rules.update_one(
        {"id": rule_id},
        {"$set": data.dict()}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    updated = await db.rules.find_one({"id": rule_id})
    return Rule(**updated)

@api_router.delete("/rules/{rule_id}")
async def delete_rule(rule_id: str):
    result = await db.rules.delete_one({"id": rule_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Rule not found")
    return {"success": True}

@api_router.post("/rules/{rule_id}/toggle", response_model=Rule)
async def toggle_rule(rule_id: str):
    rule = await db.rules.find_one({"id": rule_id})
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    
    new_status = not rule.get("isActive", True)
    await db.rules.update_one({"id": rule_id}, {"$set": {"isActive": new_status}})
    
    updated = await db.rules.find_one({"id": rule_id})
    return Rule(**updated)

@api_router.get("/rules/progress/today", response_model=List[RuleProgress])
async def get_today_progress():
    today = get_today_string()
    health = await db.health.find_one({"date": today})
    rules = await db.rules.find({"isActive": True}).to_list(100)
    
    if not health:
        health = {"steps": 0, "sleepHours": 0, "heartRate": None}
    
    progress_list = []
    for rule_data in rules:
        rule = Rule(**rule_data)
        current_value = 0
        
        if rule.metric == "steps":
            current_value = health.get("steps", 0)
        elif rule.metric == "sleep":
            current_value = health.get("sleepHours", 0)
        elif rule.metric == "heartRate":
            current_value = health.get("heartRate", 0) or 0
        
        progress = min((current_value / rule.threshold) * 100, 100) if rule.threshold > 0 else 0
        is_completed = current_value >= rule.threshold
        earned = rule.rewardMinutes if is_completed else 0
        
        progress_list.append(RuleProgress(
            ruleId=rule.id,
            rule=rule,
            currentValue=current_value,
            targetValue=rule.threshold,
            progress=progress,
            isCompleted=is_completed,
            earnedMinutes=earned
        ))
    
    return progress_list

@api_router.get("/rules/earned")
async def get_earned_minutes():
    progress = await get_today_progress()
    total_earned = sum(p.earnedMinutes for p in progress)
    return {
        "earnedMinutes": total_earned,
        "breakdown": progress
    }

# ============== Status Routes ==============

@api_router.get("/")
async def root():
    return {"message": "HabitLink API", "version": "1.0.0"}

@api_router.get("/health-check")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow().isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
