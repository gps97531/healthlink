#!/usr/bin/env python3
"""
Debug specific failing endpoints
"""

import requests
import json

BASE_URL = "https://habit-link-2.preview.emergentagent.com/api"

def test_weekly_health():
    print("Testing weekly health endpoint...")
    response = requests.get(f"{BASE_URL}/health/weekly")
    print(f"Status: {response.status_code}")
    print(f"Response: {response.text}")
    try:
        data = response.json()
        print(f"Type: {type(data)}")
        if isinstance(data, list):
            print(f"List length: {len(data)}")
        else:
            print("Not a list!")
    except Exception as e:
        print(f"JSON parse error: {e}")

def test_session_end():
    print("\nTesting session start/end...")
    
    # Start session
    start_data = {"platform": "instagram", "date": "2026-03-29"}
    start_response = requests.post(f"{BASE_URL}/social/sessions/start", json=start_data)
    print(f"Start status: {start_response.status_code}")
    start_result = start_response.json()
    print(f"Start response: {start_result}")
    
    session_id = start_result.get('id')
    if session_id:
        import time
        time.sleep(3)  # Wait 3 seconds
        
        # End session
        end_response = requests.post(f"{BASE_URL}/social/sessions/{session_id}/end")
        print(f"End status: {end_response.status_code}")
        end_result = end_response.json()
        print(f"End response: {end_result}")
        print(f"Duration: {end_result.get('duration')} minutes")

if __name__ == "__main__":
    test_weekly_health()
    test_session_end()