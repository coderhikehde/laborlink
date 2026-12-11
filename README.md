# LaborLink

A digital labor-rights platform that connects **workers**, **contractors**, and **government departments** in one system: registration, job matching, attendance, wages, payments, disputes, benefits, and emergency support.

## Overview

LaborLink digitizes the day-to-day records of informal and construction labor. Workers get a portable digital identity and access to jobs, wages, schemes, and help. Contractors manage sites, attendance, and payments. Government and supervisor dashboards provide oversight, audits, and grievance handling.

## Features

**Workers**
- Worker registration and public worker profile
- Job feed and applications
- Wage history and advance requests
- Attendance tracking (QR based)
- Benefits and government scheme discovery
- Dispute raising and anonymous rating
- SOS / helpline and CSC lookup & registration

**Contractors**
- Contractor login and portal
- Site and worker management
- Attendance, wage, and payment workflows
- Contractor audit trail

**Government / supervisors**
- Government dashboard with analytics
- Supervisor dashboard
- BOCW and scheme-related flows
- IVR / SMS integrations

**Demo**
- Seeded demo data and a demo control page for walkthroughs

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite, Tailwind CSS, React Router, Axios, Chart.js, Leaflet, QR code / QR scanning, jsPDF, IndexedDB (`idb`), `otplib` |
| Backend | Node.js + Express, MongoDB + Mongoose, JWT auth, bcrypt, Helmet, CORS, rate limiting, Multer uploads |
| Integrations | SMS (Fast2SMS), IVR, CSC agent flows |

## Project structure

```
laborlink-backend/    Express API, models, routes, services, cron jobs
laborlink-frontend/   React + Vite single-page app
TESTING_GUIDE.md      Manual end-to-end test script
audit.sh              Backend audit helper
healthcheck.sh        Health check helper
```

> The active applications are `laborlink-backend/` and `laborlink-frontend/`. The nested `laborlink/` folder contains earlier snapshots of the same apps.

## Getting started

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Backend

```bash
cd laborlink-backend
npm install
npm run seed          # load demo data (use seed:reset to reset)
npm run dev           # http://localhost:5000
```

Create a `.env` file with:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth tokens |
| `PORT` | API port (default `5000`) |
| `ADMIN_PASSWORD` | Admin/demo login password |
| `DEMO_PASSWORD` | Password used by seeded demo accounts |
| `FAST2SMS_API_KEY` | SMS gateway key (optional) |
| `CSC_AGENT_KEY` | CSC agent integration key (optional) |

### Frontend

```bash
cd laborlink-frontend
npm install
npm run dev           # http://localhost:5173
```

Environment variables (`.env.local`):

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend base URL (e.g. `http://localhost:5000`) |
| `VITE_DEMO_PASSWORD` | Enables the demo flows |

Production preview: `npm run build && npm run preview` (http://localhost:4173).

## Demo data

After seeding:

- Worker: `LL-KA-BLR-000001`
- Site: `DEMO-SITE-001`
- Contractor: `DEMO-CONT-001`, login `contractor@demo.com` (see the contractor login page for credentials)

## Testing

Follow [`TESTING_GUIDE.md`](./TESTING_GUIDE.md) for a feature-by-feature manual test pass.

## Security notes

- Keep `.env` files out of version control.
- Rotate `JWT_SECRET` and integration keys if they are ever exposed.
- Demo passwords are for local walkthroughs only.

## License

Private project. All rights reserved.
