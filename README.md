# SLA-Based Ticket Aging and Breach Management System

A full-stack application that tracks service-level agreements (SLAs) for support tickets and permanently flags breaches when response or resolution timelines are exceeded.

---

## Tech Stack

| Layer      | Technology                              |
|------------|-----------------------------------------|
| Frontend   | React 18, Vite, React Router v6, Axios  |
| Backend    | Node.js, Express.js                     |
| Database   | MongoDB Atlas (cloud, free tier)        |
| Auth       | JWT (jsonwebtoken + bcryptjs)           |
| Scheduling | node-cron (breach check every 2 min)    |

---

## User Roles and Permissions

| Role       | Permissions                                                                  |
|------------|------------------------------------------------------------------------------|
| REQUESTER  | Register/login, create tickets with priority, view own tickets + SLA timers  |
| AGENT      | Register/login, view/update assigned tickets, mark In Progress / Resolved    |
| ADMIN      | Register/login, define SLA rules, assign tickets, view compliance reports    |

---

## API Endpoints

### Auth
| Method | Endpoint           | Access | Description        |
|--------|--------------------|--------|--------------------|
| POST   | /api/auth/register | Public | Register new user  |
| POST   | /api/auth/login    | Public | Login, returns JWT |
| GET    | /api/auth/me       | All    | Get current user   |

### Tickets
| Method | Endpoint                | Access              | Description                   |
|--------|-------------------------|---------------------|-------------------------------|
| GET    | /api/tickets            | All (role-filtered) | List tickets with SLA data    |
| POST   | /api/tickets            | REQUESTER           | Create ticket                 |
| GET    | /api/tickets/:id        | All                 | Get ticket + activity log     |
| PATCH  | /api/tickets/:id        | AGENT, ADMIN        | Update ticket status          |
| GET    | /api/tickets/:id/sla    | All                 | Get SLA timing details        |
| PATCH  | /api/tickets/:id/assign | ADMIN               | Assign ticket to agent        |
| GET    | /api/tickets/agents     | ADMIN               | List all agents               |

### SLA
| Method | Endpoint            | Access | Description              |
|--------|---------------------|--------|--------------------------|
| GET    | /api/sla/rules      | All    | Get all SLA rules        |
| GET    | /api/sla/rules/:p   | All    | Get rule by priority     |
| POST   | /api/sla/rules      | ADMIN  | Create/update SLA rule   |
| GET    | /api/sla/report     | ADMIN  | SLA compliance report    |

---

## Database Collections (MongoDB)

- **users** — name, email, password (hashed), role
- **slarules** — priority, response_time_minutes, resolution_time_minutes
- **tickets** — title, description, priority, status, requester, agent, SLA deadlines, breach flags, embedded activity log, embedded breach log

---

## SLA Business Rules

- Response SLA breached if no first response before `sla_response_deadline`
- Resolution SLA breached if not resolved before `sla_resolution_deadline`, or resolved after it
- **Breach is permanent** — once `response_breached` or `resolution_breached` is `true`, it is never reverted
- Breach detection runs every 2 minutes via cron, and on every ticket update

---

## Default SLA Rules

| Priority | Response | Resolution |
|----------|----------|------------|
| LOW      | 8 hours  | 48 hours   |
| MEDIUM   | 4 hours  | 24 hours   |
| HIGH     | 1 hour   | 8 hours    |
| CRITICAL | 15 min   | 2 hours    |

---

## Steps to Run Locally

### 1. MongoDB Atlas Setup (one-time, 5 minutes)
See the Atlas setup steps in the project documentation.

### 2. Backend
```cmd
cd backend
npm install
node src/scripts/seed.js
npm run dev
```

### 3. Frontend
```cmd
cd frontend
npm install
npm run dev
```

### 4. Open browser
http://localhost:3000

---

## Demo Accounts

| Role      | Email           | Password  |
|-----------|-----------------|-----------|
| ADMIN     | admin@demo.com  | admin123  |
| AGENT     | agent@demo.com  | agent123  |
| REQUESTER | user@demo.com   | user1234  |

---

## Live Links
- Frontend: *(add after deployment)*
- Backend: *(add after deployment)*
