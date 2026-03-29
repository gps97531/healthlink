#!/usr/bin/env python3
"""
HabitLink Backend API Testing Suite
Tests all health, social media, and rules API endpoints
"""

import requests
import json
import time
from datetime import datetime, timedelta
from typing import Dict, Any, Optional

# Configuration
BASE_URL = "https://habit-link-2.preview.emergentagent.com/api"
TEST_DATE = "2026-03-29"
TEST_DATE_2 = "2026-03-30"

class HabitLinkAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        })
        self.test_results = {
            'health_api': [],
            'social_api': [],
            'rules_api': [],
            'total_tests': 0,
            'passed_tests': 0,
            'failed_tests': 0
        }
        
    def log_test(self, category: str, test_name: str, success: bool, details: str = ""):
        """Log test result"""
        result = {
            'test': test_name,
            'success': success,
            'details': details,
            'timestamp': datetime.now().isoformat()
        }
        self.test_results[category].append(result)
        self.test_results['total_tests'] += 1
        if success:
            self.test_results['passed_tests'] += 1
            print(f"✅ {test_name}: PASSED")
        else:
            self.test_results['failed_tests'] += 1
            print(f"❌ {test_name}: FAILED - {details}")
        
        if details and success:
            print(f"   Details: {details}")
    
    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None) -> tuple:
        """Make HTTP request and return (success, response, error_msg)"""
        url = f"{self.base_url}{endpoint}"
        try:
            if method.upper() == 'GET':
                response = self.session.get(url)
            elif method.upper() == 'POST':
                response = self.session.post(url, json=data)
            elif method.upper() == 'PUT':
                response = self.session.put(url, json=data)
            elif method.upper() == 'DELETE':
                response = self.session.delete(url)
            else:
                return False, None, f"Unsupported method: {method}"
            
            if response.status_code >= 200 and response.status_code < 300:
                try:
                    return True, response.json(), ""
                except:
                    return True, response.text, ""
            else:
                return False, None, f"HTTP {response.status_code}: {response.text}"
                
        except Exception as e:
            return False, None, f"Request failed: {str(e)}"

    def test_health_api(self):
        """Test all health API endpoints"""
        print("\n🏥 Testing Health API Endpoints...")
        
        # Test 1: Get health data for specific date (should return default)
        success, response, error = self.make_request('GET', f'/health/{TEST_DATE}')
        if success and response.get('date') == TEST_DATE:
            self.log_test('health_api', 'GET /health/{date} - Default data', True, 
                         f"Returned default health data for {TEST_DATE}")
        else:
            self.log_test('health_api', 'GET /health/{date} - Default data', False, error)
        
        # Test 2: Save health data
        health_data = {
            "steps": 5000,
            "sleepHours": 7.5,
            "heartRate": 72,
            "date": TEST_DATE
        }
        success, response, error = self.make_request('POST', '/health', health_data)
        if success and response.get('steps') == 5000:
            self.log_test('health_api', 'POST /health - Save health data', True,
                         f"Saved health data: {response.get('steps')} steps, {response.get('sleepHours')} hours sleep")
        else:
            self.log_test('health_api', 'POST /health - Save health data', False, error)
        
        # Test 3: Get health data again (should return saved data)
        success, response, error = self.make_request('GET', f'/health/{TEST_DATE}')
        if success and response.get('steps') == 5000 and response.get('sleepHours') == 7.5:
            self.log_test('health_api', 'GET /health/{date} - Saved data', True,
                         f"Retrieved saved data: {response.get('steps')} steps")
        else:
            self.log_test('health_api', 'GET /health/{date} - Saved data', False, error)
        
        # Test 4: Update steps only
        steps_update = {"steps": 8000, "date": TEST_DATE}
        success, response, error = self.make_request('POST', '/health/steps', steps_update)
        if success and response.get('steps') == 8000:
            self.log_test('health_api', 'POST /health/steps - Update steps', True,
                         f"Updated steps to {response.get('steps')}")
        else:
            self.log_test('health_api', 'POST /health/steps - Update steps', False, error)
        
        # Test 5: Update sleep only
        sleep_update = {"sleepHours": 8.0, "date": TEST_DATE}
        success, response, error = self.make_request('POST', '/health/sleep', sleep_update)
        if success and response.get('sleepHours') == 8.0:
            self.log_test('health_api', 'POST /health/sleep - Update sleep', True,
                         f"Updated sleep to {response.get('sleepHours')} hours")
        else:
            self.log_test('health_api', 'POST /health/sleep - Update sleep', False, error)
        
        # Test 6: Update heart rate only
        hr_update = {"heartRate": 75, "date": TEST_DATE}
        success, response, error = self.make_request('POST', '/health/heartrate', hr_update)
        if success and response.get('heartRate') == 75:
            self.log_test('health_api', 'POST /health/heartrate - Update heart rate', True,
                         f"Updated heart rate to {response.get('heartRate')} bpm")
        else:
            self.log_test('health_api', 'POST /health/heartrate - Update heart rate', False, error)
        
        # Test 7: Get weekly health data
        success, response, error = self.make_request('GET', '/health/weekly')
        if success and isinstance(response, list):
            self.log_test('health_api', 'GET /health/weekly - Weekly data', True,
                         f"Retrieved {len(response)} health records")
        else:
            self.log_test('health_api', 'GET /health/weekly - Weekly data', False, error)

    def test_social_media_api(self):
        """Test all social media API endpoints"""
        print("\n📱 Testing Social Media API Endpoints...")
        
        # Test 1: Start a social media session
        session_start = {"platform": "instagram", "date": TEST_DATE}
        success, response, error = self.make_request('POST', '/social/sessions/start', session_start)
        session_id = None
        if success and response.get('platform') == 'instagram':
            session_id = response.get('id')
            self.log_test('social_api', 'POST /social/sessions/start - Start session', True,
                         f"Started Instagram session with ID: {session_id}")
        else:
            self.log_test('social_api', 'POST /social/sessions/start - Start session', False, error)
        
        # Test 2: Get active session
        success, response, error = self.make_request('GET', '/social/sessions/active')
        if success and response and response.get('platform') == 'instagram':
            self.log_test('social_api', 'GET /social/sessions/active - Get active session', True,
                         f"Active session: {response.get('platform')}")
        else:
            self.log_test('social_api', 'GET /social/sessions/active - Get active session', False, 
                         error or "No active session found")
        
        # Test 3: End the session (if we have a session ID)
        if session_id:
            # Wait a moment to ensure some duration
            time.sleep(2)
            success, response, error = self.make_request('POST', f'/social/sessions/{session_id}/end')
            if success and response.get('duration', 0) > 0:
                self.log_test('social_api', 'POST /social/sessions/{id}/end - End session', True,
                             f"Ended session with duration: {response.get('duration')} minutes")
            else:
                self.log_test('social_api', 'POST /social/sessions/{id}/end - End session', False, error)
        
        # Test 4: Log manual session
        manual_session = {"platform": "twitter", "duration": 15, "date": TEST_DATE}
        success, response, error = self.make_request('POST', '/social/sessions', manual_session)
        if success and response.get('duration') == 15:
            self.log_test('social_api', 'POST /social/sessions - Log manual session', True,
                         f"Logged manual Twitter session: {response.get('duration')} minutes")
        else:
            self.log_test('social_api', 'POST /social/sessions - Log manual session', False, error)
        
        # Test 5: Get daily usage
        success, response, error = self.make_request('GET', f'/social/usage/{TEST_DATE}')
        if success and response.get('date') == TEST_DATE:
            total_minutes = response.get('totalMinutes', 0)
            self.log_test('social_api', 'GET /social/usage/{date} - Get daily usage', True,
                         f"Daily usage for {TEST_DATE}: {total_minutes} minutes")
        else:
            self.log_test('social_api', 'GET /social/usage/{date} - Get daily usage', False, error)
        
        # Test 6: Check that active session is cleared
        success, response, error = self.make_request('GET', '/social/sessions/active')
        if success and response is None:
            self.log_test('social_api', 'GET /social/sessions/active - No active session', True,
                         "No active session after ending")
        else:
            self.log_test('social_api', 'GET /social/sessions/active - No active session', False,
                         "Active session still exists after ending")

    def test_rules_api(self):
        """Test all rules API endpoints"""
        print("\n📋 Testing Rules API Endpoints...")
        
        # Test 1: Get all rules (should be empty initially)
        success, response, error = self.make_request('GET', '/rules')
        if success and isinstance(response, list):
            initial_count = len(response)
            self.log_test('rules_api', 'GET /rules - Get all rules', True,
                         f"Retrieved {initial_count} existing rules")
        else:
            self.log_test('rules_api', 'GET /rules - Get all rules', False, error)
            return
        
        # Test 2: Create a new rule
        rule_data = {
            "name": "Daily Steps Goal",
            "type": "unlock",
            "metric": "steps",
            "threshold": 5000,
            "rewardMinutes": 20,
            "isActive": True
        }
        success, response, error = self.make_request('POST', '/rules', rule_data)
        rule_id = None
        if success and response.get('name') == 'Daily Steps Goal':
            rule_id = response.get('id')
            self.log_test('rules_api', 'POST /rules - Create rule', True,
                         f"Created rule: {response.get('name')} (ID: {rule_id})")
        else:
            self.log_test('rules_api', 'POST /rules - Create rule', False, error)
            return
        
        # Test 3: Get rules again (should include new rule)
        success, response, error = self.make_request('GET', '/rules')
        if success and len(response) == initial_count + 1:
            self.log_test('rules_api', 'GET /rules - After creation', True,
                         f"Rules count increased to {len(response)}")
        else:
            self.log_test('rules_api', 'GET /rules - After creation', False, 
                         f"Expected {initial_count + 1} rules, got {len(response) if response else 0}")
        
        # Test 4: Update the rule
        if rule_id:
            updated_rule = {
                "name": "Updated Steps Goal",
                "type": "unlock",
                "metric": "steps", 
                "threshold": 6000,
                "rewardMinutes": 25,
                "isActive": True
            }
            success, response, error = self.make_request('PUT', f'/rules/{rule_id}', updated_rule)
            if success and response.get('threshold') == 6000:
                self.log_test('rules_api', 'PUT /rules/{id} - Update rule', True,
                             f"Updated rule threshold to {response.get('threshold')}")
            else:
                self.log_test('rules_api', 'PUT /rules/{id} - Update rule', False, error)
        
        # Test 5: Toggle rule active status
        if rule_id:
            success, response, error = self.make_request('POST', f'/rules/{rule_id}/toggle')
            if success and response.get('isActive') is not None:
                self.log_test('rules_api', 'POST /rules/{id}/toggle - Toggle rule', True,
                             f"Toggled rule active status to {response.get('isActive')}")
            else:
                self.log_test('rules_api', 'POST /rules/{id}/toggle - Toggle rule', False, error)
        
        # Test 6: Get today's rule progress
        success, response, error = self.make_request('GET', '/rules/progress/today')
        if success and isinstance(response, list):
            self.log_test('rules_api', 'GET /rules/progress/today - Rule progress', True,
                         f"Retrieved progress for {len(response)} rules")
        else:
            self.log_test('rules_api', 'GET /rules/progress/today - Rule progress', False, error)
        
        # Test 7: Get earned minutes
        success, response, error = self.make_request('GET', '/rules/earned')
        if success and 'earnedMinutes' in response:
            earned = response.get('earnedMinutes', 0)
            self.log_test('rules_api', 'GET /rules/earned - Earned minutes', True,
                         f"Total earned minutes: {earned}")
        else:
            self.log_test('rules_api', 'GET /rules/earned - Earned minutes', False, error)
        
        # Test 8: Delete the rule
        if rule_id:
            success, response, error = self.make_request('DELETE', f'/rules/{rule_id}')
            if success:
                self.log_test('rules_api', 'DELETE /rules/{id} - Delete rule', True,
                             f"Successfully deleted rule {rule_id}")
            else:
                self.log_test('rules_api', 'DELETE /rules/{id} - Delete rule', False, error)

    def test_integration_scenarios(self):
        """Test integration scenarios combining multiple APIs"""
        print("\n🔗 Testing Integration Scenarios...")
        
        # Scenario 1: Complete health tracking and rule evaluation flow
        print("\n📊 Scenario 1: Health tracking with rule evaluation")
        
        # Create a rule for steps
        rule_data = {
            "name": "Integration Test Rule",
            "type": "unlock",
            "metric": "steps",
            "threshold": 7000,
            "rewardMinutes": 30,
            "isActive": True
        }
        success, rule_response, error = self.make_request('POST', '/rules', rule_data)
        if not success:
            self.log_test('rules_api', 'Integration - Create test rule', False, error)
            return
        
        rule_id = rule_response.get('id')
        
        # Add health data that meets the rule threshold
        health_data = {
            "steps": 8000,  # Above threshold of 7000
            "sleepHours": 8,
            "heartRate": 70,
            "date": TEST_DATE_2
        }
        success, health_response, error = self.make_request('POST', '/health', health_data)
        if success:
            self.log_test('health_api', 'Integration - Save health data for rule test', True,
                         f"Saved {health_response.get('steps')} steps")
        else:
            self.log_test('health_api', 'Integration - Save health data for rule test', False, error)
        
        # Check rule progress - should show completion
        success, progress_response, error = self.make_request('GET', '/rules/progress/today')
        if success:
            completed_rules = [p for p in progress_response if p.get('isCompleted', False)]
            self.log_test('rules_api', 'Integration - Rule completion check', True,
                         f"Found {len(completed_rules)} completed rules")
        else:
            self.log_test('rules_api', 'Integration - Rule completion check', False, error)
        
        # Check earned minutes
        success, earned_response, error = self.make_request('GET', '/rules/earned')
        if success and earned_response.get('earnedMinutes', 0) >= 30:
            self.log_test('rules_api', 'Integration - Earned minutes calculation', True,
                         f"Earned {earned_response.get('earnedMinutes')} minutes")
        else:
            self.log_test('rules_api', 'Integration - Earned minutes calculation', False,
                         f"Expected >= 30 minutes, got {earned_response.get('earnedMinutes', 0) if earned_response else 0}")
        
        # Clean up test rule
        if rule_id:
            self.make_request('DELETE', f'/rules/{rule_id}')

    def run_all_tests(self):
        """Run all test suites"""
        print("🚀 Starting HabitLink Backend API Tests...")
        print(f"Base URL: {self.base_url}")
        print("=" * 60)
        
        # Test basic connectivity
        success, response, error = self.make_request('GET', '/health-check')
        if success:
            print("✅ Backend connectivity confirmed")
        else:
            print(f"❌ Backend connectivity failed: {error}")
            return
        
        # Run test suites
        self.test_health_api()
        self.test_social_media_api()
        self.test_rules_api()
        self.test_integration_scenarios()
        
        # Print summary
        self.print_summary()
    
    def print_summary(self):
        """Print test results summary"""
        print("\n" + "=" * 60)
        print("📊 TEST RESULTS SUMMARY")
        print("=" * 60)
        
        total = self.test_results['total_tests']
        passed = self.test_results['passed_tests']
        failed = self.test_results['failed_tests']
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed} ✅")
        print(f"Failed: {failed} ❌")
        print(f"Success Rate: {(passed/total*100):.1f}%" if total > 0 else "0%")
        
        if failed > 0:
            print("\n❌ FAILED TESTS:")
            for category in ['health_api', 'social_api', 'rules_api']:
                failed_tests = [t for t in self.test_results[category] if not t['success']]
                if failed_tests:
                    print(f"\n{category.upper()}:")
                    for test in failed_tests:
                        print(f"  • {test['test']}: {test['details']}")
        
        print("\n" + "=" * 60)

if __name__ == "__main__":
    tester = HabitLinkAPITester()
    tester.run_all_tests()