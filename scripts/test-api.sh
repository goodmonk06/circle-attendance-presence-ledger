#!/bin/bash

# API Test Script - Quick smoke test for the API

API_BASE="${API_BASE:-http://localhost:3000}"

echo "🧪 Testing API at $API_BASE"
echo ""

# Test health endpoint
echo "1️⃣  Testing health endpoint..."
curl -s "$API_BASE/health" | jq '.' || echo "❌ Health check failed"
echo ""

# Create a session
echo "2️⃣  Creating a test session..."
SESSION_RESPONSE=$(curl -s -X POST "$API_BASE/api/attendance/sessions" \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "test-community",
    "sessionType": "circle",
    "scheduledAt": "'$(date -u +"%Y-%m-%dT%H:%M:%SZ")'",
    "metaJson": {"test": true}
  }')
echo "$SESSION_RESPONSE" | jq '.'
SESSION_ID=$(echo "$SESSION_RESPONSE" | jq -r '.id')
echo "Session ID: $SESSION_ID"
echo ""

# Create attendance records
echo "3️⃣  Creating attendance records..."
curl -s -X POST "$API_BASE/api/attendance/records/bulk" \
  -H "Content-Type: application/json" \
  -d '{
    "sessionRefId": "'"$SESSION_ID"'",
    "records": [
      {"memberId": "test-member-1", "status": "present"},
      {"memberId": "test-member-2", "status": "late"}
    ]
  }' | jq '.'
echo ""

# Get session report
echo "4️⃣  Getting session report..."
curl -s "$API_BASE/api/reports/session/$SESSION_ID" | jq '.'
echo ""

# Get member report
echo "5️⃣  Getting member report..."
curl -s "$API_BASE/api/reports/member/test-member-1" | jq '.'
echo ""

# List sessions
echo "6️⃣  Listing sessions..."
curl -s "$API_BASE/api/attendance/sessions?limit=5" | jq '.sessions | length'
echo ""

echo "✅ API test complete!"
