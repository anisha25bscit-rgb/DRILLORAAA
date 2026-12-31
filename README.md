# Drillora — Disaster Management Web Application

Drillora is a modern, responsive Disaster Management web application featuring **Login & Registration (JWT + bcrypt)**, an **Overview Dashboard**, **Incident Reporting & Dispatch**, **Shelter & Relief Hub Tracking**, **Public Safety Alerts**, and **Emergency Helplines & Preparedness Guides** backed by **Node.js, Express, and MongoDB (Mongoose)**.

## Project Structure

```
DRILLORAA/
├── backend/
│   ├── middleware/auth.js      # JWT auth protection
│   ├── models/                 # Mongoose schemas (User, Incident, Shelter, Alert)
│   ├── routes/                 # REST API routes
│   ├── seed.js                 # Optional demo data & demo account seeder
│   ├── server.js               # Express server + static frontend hosting
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── index.html              # Responsive SPA shell
    ├── css/styles.css          # Modern dark command-center theme
    └── js/app.js               # Frontend state, API calls, modals, rendering
```

## Quick Start

1. **Ensure MongoDB is running** locally at `mongodb://127.0.0.1:27017` (or update `backend/.env` with your MongoDB Atlas URI).
2. **Install dependencies** (already done if `backend/node_modules` exists):
   ```powershell
   cd backend
   npm install
   ```
3. **Seed sample data** (optional, creates demo user + sample incidents, shelters, and alerts):
   ```powershell
   npm run seed
   ```
   - Demo login: `demo@drillora.org` / `password123`
4. **Start the server**:
   ```powershell
   npm start
   ```
5. **Open in browser**: `http://localhost:5000`

## Key API Endpoints

- `GET /api/health` — API & MongoDB connection status
- `POST /api/auth/register` — Register a new user
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Current authenticated user
- `GET /api/dashboard/stats` — KPI metrics & severity breakdown
- `GET / POST /api/incidents`, `PATCH / DELETE /api/incidents/:id`
- `GET / POST /api/shelters`, `PATCH /api/shelters/:id`
- `GET / POST /api/alerts`, `PATCH /api/alerts/:id/toggle`
