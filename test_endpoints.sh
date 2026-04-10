#!/bin/bash
node src/server.js > server.log 2>&1 &
SERVER_PID=$!
sleep 3

EMAIL="user_$(date +%s)@test.com"

echo "--- Register ---"
REG_RES=$(curl -s -X POST -H "Content-Type: application/json" -d "{\"email\":\"$EMAIL\",\"password\":\"password123\"}" http://localhost:3001/api/auth/register)
echo $REG_RES

echo -e "\n--- Login ---"
LOG_RES=$(curl -s -X POST -H "Content-Type: application/json" -d "{\"email\":\"$EMAIL\",\"password\":\"password123\"}" http://localhost:3001/api/auth/login)
echo $LOG_RES
TOKEN=$(echo $LOG_RES | grep -o '"token":"[^"]*' | cut -d'"' -f4)

echo -e "\n--- Profile ---"
curl -s -X GET -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/auth/profile

echo -e "\n\n--- Create Task ---"
TASK_RES=$(curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"title":"Test Task","description":"Desc"}' http://localhost:3001/api/tasks)
echo $TASK_RES
TASK_ID=$(echo $TASK_RES | grep -o '"_id":"[^"]*' | cut -d'"' -f4)

echo -e "\n\n--- Get Tasks ---"
curl -s -X GET -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/tasks

echo -e "\n\n--- Get Task by ID ---"
curl -s -X GET -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/tasks/$TASK_ID

echo -e "\n\n--- Update Task ---"
curl -s -X PUT -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"status":"completed"}' http://localhost:3001/api/tasks/$TASK_ID

echo -e "\n\n--- Delete Task ---"
curl -s -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/tasks/$TASK_ID

kill $SERVER_PID
