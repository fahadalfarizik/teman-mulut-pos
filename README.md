# Teman Mulut - Smart POS

Capstone Project ASAH 2026
Team A26-CS124

## Overview

A web-based Point of Sale application for food and
beverage businesses with an integrated Generative AI assistant.

## Features

- Responsive Point of Sale
- Product catalog and stock management
- Cash and manual QRIS payment recording
- PostgreSQL transaction history
- AI intent classification
- Natural language order extraction
- AI menu question answering
- AI bundle recommendations
- Cashier confirmation before checkout
- Telegram AI assistant prototype

## Repository Structure

    frontend/    React, Vite, Tailwind CSS
    backend/     Express, Node.js, PostgreSQL
    ai-service/  Python, FastAPI, Gemini, RAG
    dashboard/   Streamlit analytics, datasets, EDA and forecasting

## Architecture

    React Frontend
          |
          v
    Express REST API
       |       |
       v       v
    PostgreSQL FastAPI AI Service

## Local Development

### Backend

    cd backend
    npm ci
    npm test

Configure environment variables using backend/.env.example.
Initialize PostgreSQL using backend/src/db/schema.sql.

    npm run db:seed
    npm start

Set PORT=5050 for the frontend development proxy.

### Frontend

    cd frontend
    npm ci
    node --test
    npm run lint
    npm run dev

### AI Service

See ai-service/README.md and
ai-service/docs/AI_API_HANDOFF.md.

### Data Science

    cd dashboard
    python -m pip install -r requirements.txt
    python -m unittest discover -s tests -v
    streamlit run app.py

The dashboard supports explicitly selected simulated data, CSV and read-only POS API data. See [integration verification](dashboard/INTEGRATION_VERIFICATION.md).

## Catalog Status

- 35 registered SKUs
- 9 product categories
- 29 SKUs eligible for sale subject to stock availability
- 6 variants pending confirmation

## Testing

| Component | Result |
| --- | --- |
| Backend automated tests | 171 passed |
| Frontend automated tests | 56 passed |
| Frontend lint | Passed |
| Production build | Passed |
| NPM dependency audit | 0 reported vulnerabilities |

## Security and Data Integrity

- Server-side input validation
- Database-authoritative prices and stock
- Atomic transactions and row locking
- Demo authentication
- API rate limiting
- Environment-based secret management
- Cashier review of AI-generated orders

## Deployment Targets

| Component | Platform |
| --- | --- |
| Frontend | Vercel |
| Backend | Vercel |
| Database | Neon PostgreSQL |
| AI Service | FastAPI HTTPS endpoint (temporary tunnel) |
| Dashboard | Streamlit Community Cloud (planned integrated deployment) |

## Development Status

Frontend, backend and AI integration have been tested locally.
Frontend and Express backend have been deployed to Vercel, with Neon PostgreSQL. Deployment verification of this new integration remains pending.
The Data Science source is consolidated under dashboard/ from Xatria7/teman-mulut-ds@794379d. See [dashboard/README.md](dashboard/README.md) for integrated deployment and verification steps. Integrated Streamlit deployment and live API verification remain pending.
Telegram integration remains a prototype.
QRIS is manual payment recording, not a payment gateway.

## Branch Strategy

- main: stable release
- dev: team integration
- feat/*: feature development
- fix/*: bug fixes
- release/*: release preparation

## Team

ASAH 2026 - A26-CS124
