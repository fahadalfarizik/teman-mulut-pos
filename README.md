# Teman Mulut - Smart POS

Capstone Project ASAH 2026
Team A26-CS124

## Overview

Teman Mulut Smart POS is a web-based Point of Sale application
for food and beverage businesses that integrates Full-Stack
Development, Generative AI, and Data Science.

The application addresses manual transaction recording,
payment calculation, order entry, stock management,
and sales reporting at the Teman Mulut MSME.

## Features

- Responsive Point of Sale for desktop and mobile
- Digital product catalog and stock management
- Automatic transaction calculation
- Cash and manual QRIS payment recording
- PostgreSQL transaction history
- Sales overview dashboard
- AI intent classification
- Natural language order extraction
- AI menu question answering
- AI bundle recommendations
- Cashier confirmation before checkout
- Telegram AI assistant prototype
- Context guardrails
- Streamlit analytics and sales forecasting

## Application and Deployment

| Component | Platform | URL |
| --- | --- | --- |
| Frontend | Vercel | https://teman-mulut-pos.vercel.app/ |
| Backend | Vercel | https://teman-mulut-api.vercel.app/ |
| Database | Neon PostgreSQL | Private connection |
| AI Service | FastAPI | Temporary HTTPS tunnel |
| Data Science Dashboard | Streamlit | https://teman-mulut-ds.streamlit.app/ |

The AI features require an active AI Service.
The temporary AI endpoint is not guaranteed to be available 24/7.

## Repository Structure

    frontend/    React, Vite, Tailwind CSS
    backend/     Express, Node.js, PostgreSQL
    ai-service/  Python, FastAPI, Gemini, RAG
    dashboard/   Streamlit, datasets, EDA and forecasting
    docs/        Final project documentation

## Architecture

    React Frontend
          |
          v
    Express REST API
       |       |
       v       v
    PostgreSQL FastAPI AI Service
                   |
                   v
               Intent Model / RAG / Gemini

    React Frontend --> Streamlit Analytics

The Streamlit dashboard also provides a read-only POS API
data adapter. Live transaction synchronization requires
additional deployment verification.

## Local Development

### Prerequisites

- Node.js and npm
- Python
- PostgreSQL
- Git
- AI provider credentials for AI features

### Backend

    cd backend
    npm ci
    npm test

Configure environment variables using backend/.env.example.

Initialize a development PostgreSQL database using
backend/src/db/schema.sql.

    npm run db:seed
    npm start

Set PORT=5050 for the frontend development proxy.

Use a separate development database for local testing.
Do not seed or reset the production database.

### Frontend

    cd frontend
    npm ci
    node --test
    npm run lint
    npm run build
    npm run dev

Configure environment variables using frontend/.env.example.

### AI Service

See:

- [AI Service README](ai-service/README.md)
- [AI API Handoff](ai-service/docs/AI_API_HANDOFF.md)

Configure the required environment variables privately.
Do not commit API keys, passwords or authentication tokens.

### Data Science

    cd dashboard
    python -m pip install -r requirements.txt
    python -m unittest discover -s tests -v
    streamlit run app.py

The dashboard supports explicitly selected simulated data,
CSV files and read-only POS API data.

See:

- [Dashboard README](dashboard/README.md)
- [Integration Verification](dashboard/INTEGRATION_VERIFICATION.md)
- [Data Dictionary](dashboard/DATA_DICTIONARY.md)

## Machine Learning Model Artifact

| Property | Description |
| --- | --- |
| Task | Intent classification |
| Algorithm | TF-IDF and Logistic Regression |
| Format | Joblib |
| File | intent_model.joblib |
| Size | 463149 bytes |
| Test accuracy | 92.31% |
| Macro F1-score | 92.30% |

- [Model in repository](ai-service/models/intent_model.joblib)
- [Model download via Google Drive](https://drive.google.com/file/d/1Froua_8Eo4QJ0CZQHa5IuiGzUCmf3vA8/view)

SHA256 checksum:

    a3f6dcf9d5f8e901e7f63350b4252003c275cff04c7e07080ea2bb3a83961335

The Google Drive artifact was verified against the repository
model using SHA256 on 20 December 2026.

The artifact is available with Viewer access for the
ASAH capstone reviewer.

Only load trusted Joblib model artifacts.

## Catalog Status

- 35 registered SKUs
- 9 product categories
- 29 SKUs eligible for sale subject to stock availability
- 6 variants pending confirmation

Pending variants are not available for checkout.

## Data Science

The analytics and forecasting dataset is simulated and
covers 183 days using eight menus from the initial interview.

It does not represent actual historical business revenue
or the complete 35-SKU POS catalog.

| Metric | Result |
| --- | --- |
| Simulated orders | 4324 |
| Completed orders | 4212 |
| Units sold | 15433 |
| Simulated revenue | IDR 351577000 |
| Selected forecasting model | Linear Regression |
| Forecast MAE | 4.820 |
| Forecast RMSE | 5.904 |

## Testing

Previously reported final integration results:

| Component | Result |
| --- | --- |
| Backend automated tests | 200 passed |
| Frontend automated tests | 57 passed |
| Data Science integration tests | 7 passed |
| Frontend lint | Passed |
| Frontend production build | Passed |

The results refer to the team's development and integration
test runs, not a guarantee of continuous production availability.

## Security and Data Integrity

- Server-side input validation
- Database-authoritative prices and stock
- Atomic database transactions
- Row-level locking
- Demo authentication
- API rate limiting
- Environment-based secret management
- Cashier review of AI-generated orders
- AI context guardrails
- Read-only analytics API access

Never commit production credentials, environment files,
database backups or private authentication tokens.

## Current Limitations

- AI availability depends on the active FastAPI service
  and temporary HTTPS tunnel.
- QRIS records a payment method and is not integrated
  with a payment gateway.
- Telegram is an AI assistant prototype and does not
  automatically create paid POS transactions.
- Data Science results are based on simulated data.
- End-to-end live POS-to-Streamlit transaction
  synchronization requires further verification.
- AI sentiment classification and persistent AI
  conversation history are not included in this release.
- Production-scale load testing and measured operational
  improvements at the MSME are outside the verified scope.

## Development Roadmap

- Improve production infrastructure and AI hosting
- Improve guardrails and WhatsApp Business integration
- Improve product catalog management
- Calibrate forecasting with actual historical sales
- Verify automatic POS-to-dashboard synchronization
- Develop bundling and promotion analytics

## Branch Strategy

- main: stable release
- dev: team integration
- feat/*: feature development
- fix/*: bug fixes
- release/*: release preparation
- docs/*: documentation updates

Changes are integrated through pull requests.

## Team

ASAH 2026 - A26-CS124

| Member | Role |
| --- | --- |
| Fahad Muhammad Alfarizi | Project Manager / Full-Stack Developer |
| Annisa Rasha Azaliyya Wafeeqa | Full-Stack Developer |
| Ghaniyah Salsabilla | Full-Stack Developer |
| Azkiya Fauzan Sri Hidayat | Next-Gen AI Engineer |
| Ahmad Fadhilah Gumantara | Next-Gen AI Engineer |
| Satria Dwi Cahya Fatiawan | Data Scientist |

## Repository

https://github.com/fahadalfarizik/teman-mulut-pos
