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

echo -e "\n\n--- Create Category ---"
CATEGORY_RES=$(curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"name":"Work"}' http://localhost:3001/api/categories)
echo $CATEGORY_RES

echo -e "\n\n--- Create Tags ---"
TAG1_RES=$(curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"name":"High Priority"}' http://localhost:3001/api/tags)
echo $TAG1_RES
TAG2_RES=$(curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"name":"Client A"}' http://localhost:3001/api/tags)
echo $TAG2_RES

DUE_DATE=$(node -e "console.log(new Date(Date.now()+5*60*1000).toISOString())")

echo -e "\n\n--- Create Task ---"
TASK_RES=$(curl -s -X POST -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d "{\"title\":\"Test Task\",\"description\":\"Desc\",\"dueDate\":\"$DUE_DATE\",\"category\":\"Work\",\"tags\":[\"High Priority\",\"Client A\"]}" http://localhost:3001/api/tasks)
echo $TASK_RES
TASK_ID=$(echo $TASK_RES | grep -o '"_id":"[^"]*' | cut -d'"' -f4)

sleep 1

echo -e "\n\n--- Get Tasks ---"
curl -s -X GET -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/tasks

echo -e "\n\n--- Filter Tasks ---"
curl -s -X GET -H "Authorization: Bearer $TOKEN" "http://localhost:3001/api/tasks/filter?category=Work&tags=High%20Priority,Client%20A&status=pending"

echo -e "\n\n--- Get Task by ID ---"
curl -s -X GET -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/tasks/$TASK_ID

echo -e "\n\n--- Update Task ---"
curl -s -X PUT -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN" -d '{"status":"completed"}' http://localhost:3001/api/tasks/$TASK_ID

echo -e "\n\n--- Delete Task ---"
curl -s -X DELETE -H "Authorization: Bearer $TOKEN" http://localhost:3001/api/tasks/$TASK_ID

kill $SERVER_PID
