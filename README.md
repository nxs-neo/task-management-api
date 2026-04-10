# Task Management API

A secure, data-driven RESTful API for managing tasks. 
Uses Node.js, Express.js, PostgreSQL for User data, and MongoDB for Task data.

## Features
- User registration & login with hashed passwords (bcrypt)
- JWT-based authentication
- Users can create, read, update, and delete their own tasks.
- Joi data validation for requests.
- Global error handling.

## Setup & Run Locally

### Prerequisites
- Docker & Docker Compose (recommended)
- Node.js (v16+)

### Installation
1. Clone the repository and navigate into it.
2. Install dependencies:
   ```bash
   npm install
   ```

### Running Databases
We use Docker Compose to spin up PostgreSQL and MongoDB.
```bash
docker-compose up -d
```

### Environment Variables
A `.env` file is already provided for local setup with Docker, but generally, it looks like this:
```env
PORT=3000
POSTGRES_URI=postgres://taskuser:taskpassword@localhost:5432/taskdb
MONGODB_URI=mongodb://localhost:27017/taskapp
JWT_SECRET=super_secret_jwt_key_123
```

### Running the Server
```bash
npm run dev
```
Or
```bash
node src/server.js
```

## Folder Structure
- `src/config/`: Database connection setups (Postgres, Mongo).
- `src/controllers/`: Route logic for Auth and Tasks.
- `src/middlewares/`: JWT authentication and error handling.
- `src/models/`: Raw pg wrapper for User, raw mongodb collection wrapper for Task.
- `src/routes/`: Express routers for API endpoints.
- `src/validators/`: Joi schemas for request body validation.

## Architecture Decisions
- **Microservice-ready DB segregation**: Users in a relational DB (PostgreSQL) for transactional consistency, Tasks in NoSQL (MongoDB) for flexible schema storage.
- **Controller-Service-Router Pattern**: Separation of concerns.
- **Global Error Handler**: Standardizes the error response structure across the app.

## API Documentation

### Authentication Endpoints

#### Register User
- **POST** `/api/auth/register`
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- **Response (201):**
  ```json
  {
    "message": "User registered successfully",
    "userId": "uuid"
  }
  ```

#### Login User
- **POST** `/api/auth/login`
- **Body:**
  ```json
  {
    "email": "user@example.com",
    "password": "password123"
  }
  ```
- **Response (200):**
  ```json
  {
    "token": "jwt_token_here"
  }
  ```

#### Get Profile
- **GET** `/api/auth/profile`
- **Headers:** `Authorization: Bearer <token>`
- **Response (200):** User details.

### Task Endpoints (Require Authentication)
**Header for all below:** `Authorization: Bearer <token>`

#### Create Task
- **POST** `/api/tasks`
- **Body:**
  ```json
  {
    "title": "My Task",
    "description": "Details",
    "dueDate": "2023-12-31T00:00:00Z"
  }
  ```
- **Response (201):** Task object.

#### Get All Tasks
- **GET** `/api/tasks`
- **Response (200):** Array of Task objects belonging to the user.

#### Get Task by ID
- **GET** `/api/tasks/:id`
- **Response (200):** Task object.

#### Update Task
- **PUT** `/api/tasks/:id`
- **Body:** (Any subset of fields)
  ```json
  {
    "status": "completed"
  }
  ```
- **Response (200):** Updated Task object.

#### Delete Task
- **DELETE** `/api/tasks/:id`
- **Response (200):**
  ```json
  {
    "message": "Task deleted successfully"
  }
  ```
