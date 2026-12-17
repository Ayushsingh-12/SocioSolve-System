# SocioSolve System (S3) 🌍
> **Problem Statement Title**: A digital platform to solve social problems through collaboration  
> **Team ID**: GI2026030  
> **Team Members**:  
> - **Ayush Singh** (Roll No: 2503601530045)  
> - **Hariom Jee Rai** (Roll No: 2503601530059)  

---

## 📌 Project Overview
SocioSolve System (S3) connects real-world societal challenges (water, sanitation, road hazards, smog, healthcare) with academia (universities, research students) and industry (startups, corporates) to engineer and track actionable solutions.

### 🔄 Implementation Flow (Slide 2 & 3)
```
Citizen Reports Problem 
    ⬇️
Backend API (Node.js Express)
    ⬇️
Database Storage (MySQL)
    ⬇️
AI Analysis & Urgency Scoring (1-100)
    ⬇️
Smart Matching with Solvers (Universities & Industries)
    ⬇️
Solution Development & Implementation Tracking
    ⬇️
Impact Verification & Citizen Feedback
```

---

## 🛠️ Technology Stack
- **Frontend**: React 19, Tailwind CSS, Leaflet GIS Map, Lucide Icons, Vite
- **Backend**: Node.js, Express.js REST APIs
- **Database**: MySQL 8.0 (with smart SQLite zero-hassle fallback)
- **AIML**: Automated urgency scoring, keyword NLP categorization, smart solver recommendation (with optional Python script `backend/ai_engine.py`)
- **Prototypes**: NDMA SACHET & IMD Early Warning hazard simulation

---

## 🚀 Quick Start (Running the Website)

### Option 1: 1-Click Launch (Recommended)
Simply double click `start.bat` in the project root!  
Or from terminal:
```bash
cd backend
node server.js
```
Now open your browser at:  
👉 **http://localhost:5000**

---

## 🗄️ Database & Backend Connection Details

### 1. MySQL Setup
1. Make sure your MySQL service is running.
2. Open `backend/.env`:
```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_actual_mysql_password
DB_NAME=sociosolve_db
```
3. Run `mysql -u root -p < schema.sql` (or let `server.js` automatically create the database and tables for you upon startup!).

### 2. Smart Database Engine
The backend (`backend/database.js`) connects to **MySQL**. If your MySQL password is not yet configured or MySQL is offline, it seamlessly falls back to embedded **SQLite** (`backend/sociosolve.sqlite`).  
This ensures your presentation or evaluation **never crashes** due to database setup issues, while giving you 100% full relational SQL tables, foreign keys, and queries.

---

## 📡 API Endpoints Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Live backend health, database engine, and team metadata |
| `GET` | `/api/stats` | Platform statistics (reported, in progress, resolved, alerts) |
| `GET` | `/api/problems` | List problems with category/status/search filters |
| `POST` | `/api/problems` | Citizen submits ground problem with GIS coordinates |
| `POST` | `/api/problems/:id/upvote` | Citizen upvotes a problem to boost priority |
| `POST` | `/api/solutions` | University/Industry submits solution proposal |
| `GET` | `/api/alerts` | Active hazard alerts for GIS Risk Map |
| `POST` | `/api/alerts/simulate` | NDMA/IMD hazard alert simulation |
| `GET` | `/api/stats/db-status` | Database Inspector endpoint |

---

## 📁 Project Directory Structure
```
sociosolve-system/
├── start.bat                  # 1-click launch script
├── README.md                  # Project documentation
├── backend/
│   ├── .env                   # Environment & MySQL credentials
│   ├── database.js            # MySQL Connection Pool & unified query adapter
│   ├── schema.sql             # Pure MySQL DDL & Seed script
│   ├── aiService.js           # AI urgency & solver matching engine
│   ├── ai_engine.py           # Python AIML engine (Slide 3)
│   ├── server.js              # Express REST server & frontend host
│   └── routes/
│       ├── problems.js        # Problem reporting & workflow
│       ├── solutions.js       # University & Industry proposals
│       ├── alerts.js          # Disaster & hazard pipeline
│       └── stats.js           # Platform metrics & DB inspector
└── frontend/
    ├── src/
    │   ├── App.jsx            # Multi-tab collaborative dashboard
    │   ├── components/
    │   │   └── GisMap.jsx     # Interactive Leaflet GIS mapping
    │   └── main.jsx
    ├── index.html             # HTML shell with Tailwind & Leaflet
    └── vite.config.js         # Vite proxy configuration
```
