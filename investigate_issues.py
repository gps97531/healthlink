#!/usr/bin/env python3
"""
Comprehensive test to verify the specific issues found
"""

import requests
import json
import time

BASE_URL = "https://habit-link-2.preview.emergentagent.com/api"

def test_route_ordering_issue():
    """Test the route ordering issue with /health/weekly"""
    print("=== Testing Route Ordering Issue ===")
    
    # Test the weekly endpoint
    response = requests.get(f"{BASE_URL}/health/weekly")
    print(f"GET /health/weekly - Status: {response.status_code}")
    
    try:
        data = response.json()
        if isinstance(data, list):
            print(f"✅ Correctly returns a list with {len(data)} items")
            return True
        else:
            print(f"❌ Returns single object instead of list: {data}")
            print("This indicates the route is being caught by /health/{{date}} instead of /health/weekly")
            return False
    except Exception as e:
        print(f"❌ JSON parse error: {e}")
        return False

def test_session_duration_calculation():
    """Test session duration calculation with longer session"""
    print("\n=== Testing Session Duration Calculation ===")
    
    # Start session
    start_data = {"platform": "instagram", "date": "2026-03-29"}
    start_response = requests.post(f"{BASE_URL}/social/sessions/start", json=start_data)
    
    if start_response.status_code != 200:
        print(f"❌ Failed to start session: {start_response.status_code}")
        return False
    
    start_result = start_response.json()
    session_id = start_result.get('id')
    start_time = start_result.get('startTime')
    print(f"Started session {session_id} at {start_time}")
    
    # Wait for 65 seconds to ensure we get at least 1 minute duration
    print("Waiting 65 seconds for meaningful duration...")
    time.sleep(65)
    
    # End session
    end_response = requests.post(f"{BASE_URL}/social/sessions/{session_id}/end")
    
    if end_response.status_code != 200:
        print(f"❌ Failed to end session: {end_response.status_code}")
        return False
    
    end_result = end_response.json()
    duration = end_result.get('duration', 0)
    end_time = end_result.get('endTime')
    
    print(f"Ended session at {end_time}")
    print(f"Calculated duration: {duration} minutes")
    
    if duration >= 1:
        print(f"✅ Duration calculation working correctly: {duration} minutes")
        return True
    else:
        print(f"❌ Duration calculation issue: expected >= 1 minute, got {duration}")
        return False

def test_specific_date_endpoint():
    """Test that specific date endpoints still work correctly"""
    print("\n=== Testing Specific Date Endpoint ===")
    
    # Test with a real date
    test_date = "2026-03-29"
    response = requests.get(f"{BASE_URL}/health/{test_date}")
    
    if response.status_code == 200:
        data = response.json()
        if data.get('date') == test_date:
            print(f"✅ Specific date endpoint works: {test_date}")
            return True
        else:
            print(f"❌ Date mismatch: expected {test_date}, got {data.get('date')}")
            return False
    else:
        print(f"❌ Failed to get health data for {test_date}: {response.status_code}")
        return False

def main():
    print("🔍 Investigating Backend API Issues")
    print("=" * 50)
    
    results = []
    
    # Test 1: Route ordering issue
    results.append(test_route_ordering_issue())
    
    # Test 2: Specific date endpoint (should still work)
    results.append(test_specific_date_endpoint())
    
    # Test 3: Session duration calculation
    results.append(test_session_duration_calculation())
    
    print("\n" + "=" * 50)
    print("📊 INVESTIGATION SUMMARY")
    print("=" * 50)
    
    passed = sum(results)
    total = len(results)
    
    print(f"Tests passed: {passed}/{total}")
    
    if passed == total:
        print("✅ All issues resolved or working as expected")
    else:
        print("❌ Issues found that need fixing")
        
        if not results[0]:
            print("  • Route ordering issue: /health/weekly being caught by /health/{date}")
        if not results[2]:
            print("  • Session duration calculation issue")

if __name__ == "__main__":
    main()