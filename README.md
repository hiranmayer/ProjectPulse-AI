# ProjectPulse AI

An AI-powered software project and financial risk management platform for managing projects, tasks, teams, expenses, risks, and project performance.

## Live Demo

- **Frontend:** https://project-pulse-ai-sand.vercel.app
- **Backend API:** https://projectpulse-api-blue.vercel.app
- **Health check:** https://projectpulse-api-blue.vercel.app/health
- **Database check:** https://projectpulse-api-blue.vercel.app/database-check

You can register a new account on the live application and sign in to access the dashboard. Demo credentials are not published because the demo account has not yet been verified in the production database.

## Features

- User registration and JWT-based authentication
- Project and task management
- Team member management
- Expense tracking
- Risk management
- Earned Value Management (EVM)
- Analytics dashboard

## Tech Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React

### Backend
- Python
- FastAPI
- SQLAlchemy
- Alembic
- JWT authentication

### Database & Deployment
- PostgreSQL (Neon)
- Vercel (frontend and backend)

## Run Locally

### Prerequisites
- Node.js and npm
- Python 3.12+
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/hiranmayer/ProjectPulse-AI.git
cd ProjectPulse-AI
```

### 2. Configure the backend

Create a `.env` file in the `backend/` directory. Set your own database URL and JWT secret:

```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET_KEY=your_secure_secret_key
```

Create a virtual environment, install dependencies, and start the API:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.app:app --reload
```

The API will be available at http://127.0.0.1:8000.

### 3. Configure the frontend

Create a `.env` file in the `frontend/` directory:

```env
VITE_API_URL=http://127.0.0.1:8000
```

Install dependencies and start the development server:

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at http://localhost:5173.

## Deployment

The live frontend and FastAPI backend are deployed on Vercel. PostgreSQL is hosted on Neon. Configure the following environment variables in the relevant deployment projects:

**Backend**
- `DATABASE_URL`: Neon PostgreSQL connection string
- `JWT_SECRET_KEY`: A strong, private signing secret

**Frontend**
- `VITE_API_URL`: The deployed backend URL

Never commit `.env` files, database credentials, JWT secrets, or other sensitive values.

## Project Structure

```text
ProjectPulse-AI/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── database/
│   │   ├── models/
│   │   └── services/
│   └── requirements.txt
└── frontend/
    ├── src/
    ├── public/
    └── package.json
```

---

Built as a software project management and financial risk management application.
