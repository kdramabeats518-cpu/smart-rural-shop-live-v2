# Smart Rural Shop

A complete demonstration of a rural shop management platform built with React, Vite, FastAPI, SQLAlchemy and SQLite.

## Features

- Role-based demo login and secure JWT authentication
- Shop registration and business customization
- Product inventory, low-stock and expiry alerts
- Transaction-safe sale recording with automatic stock updates
- Profit, expense and dashboard calculations
- Digital customer Khata with partial payments
- Supplier reorder requests
- Seasonal and locality-based purchase suggestions
- Monthly target progress
- Customer reviews and practical training
- Multi-language UI, voice commands and text-to-speech
- Responsive, elderly-friendly interface
- Offline app-shell caching

## Quick start

### Backend

```powershell
cd backend
py -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

API documentation: http://127.0.0.1:8000/docs

### Frontend

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:5173

## Demo credentials

Password for every account: `demo123`

| Role | Email |
|---|---|
| Shopkeeper | shopkeeper@demo.com |
| Customer | customer@demo.com |
| Supplier | supplier@demo.com |
| Delivery person | delivery@demo.com |
| Administrator | admin@demo.com |

## Database

SQLite is used for local development. Set `DATABASE_URL` to a PostgreSQL URL for production. The application creates tables and realistic demo data on startup.

## External integrations

WhatsApp, SMS, Google Maps and delivery APIs are represented by documented configuration points and safe demo behavior. No real messages or external requests are sent without credentials. Add provider credentials through environment variables and implement provider calls in `backend/app/services` for production.

## Production notes

- Replace `SECRET_KEY` before deployment.
- Configure CORS_ORIGINS for the real frontend domain.
- Use PostgreSQL and a managed backup schedule.
- Place the API behind HTTPS and a reverse proxy.
- Add provider-specific payment, SMS, WhatsApp and delivery integrations.