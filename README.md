# NEXUS CRM — Property Management Platform

![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178c6?style=flat-square&logo=typescript)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=flat-square&logo=nodedotjs)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=flat-square&logo=docker)

> A full-stack CRM platform for property management companies — built with React, Node.js, Express, and PostgreSQL. Multi-agent, role-based access control, lease lifecycle management, and automated payment tracking.

---

## Overview

Nexus CRM is designed for property management companies that need a centralized platform to manage their agents, property portfolio, tenants, leases, and payments. It supports multiple agents with different permission levels and enforces business rules at the API layer — for example, preventing property deletion when active leases exist, or blocking lease reassignment without properly terminating the existing contract first.

---

## Architecture

```
Frontend (React + Vite)          Backend (Express + TypeScript)
────────────────────────         ──────────────────────────────
src/
├── pages/                       src/
│   ├── DashboardPage.tsx        ├── modules/
│   ├── PropertiesPage.tsx       │   ├── auth/
│   ├── TenantsPage.tsx          │   ├── agents/
│   └── PaymentsPage.tsx         │   ├── properties/
├── services/                    │   ├── tenants/
│   └── api.ts                   │   ├── payments/
├── context/                     │   └── dashboard/
│   └── auth.context.tsx         ├── middleware/
└── types/                       │   ├── auth.ts
    └── index.ts                 │   └── error.ts
                                 └── db/
                                     ├── pool.ts
                                     ├── migrate.ts
                                     └── migrations/
```

---

## Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Node.js 20 | Runtime |
| TypeScript 5.9.3 | Type safety |
| Express 4 | HTTP framework |
| PostgreSQL 16 | Database |
| Zod | Request validation |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT auth |
| helmet + cors | Security headers |

### Frontend
| Technology | Purpose |
|---|---|
| React 18 | UI framework |
| TypeScript 5.9.3 | Type safety |
| Vite 5 | Bundler + dev server |
| Tailwind CSS v4 | Styling |
| React Router v6 | Client-side routing |
| Axios | HTTP client |
| Lucide React | Icons |

---

## Features

### Authentication & Authorization
- JWT-based authentication with 8-hour expiry
- Three roles: `admin`, `agent`, `viewer`
- Agents only see properties and tenants they manage
- Admins have full access across all agents

### Properties
- Full CRUD with status tracking (`available`, `occupied`, `maintenance`, `reserved`)
- Blocked deletion when active leases exist
- Automatic status update when tenant is assigned or lease is terminated
- Image URL support, area, bedrooms, bathrooms

### Tenants
- Full CRUD with status tracking (`active`, `pending`, `inactive`)
- Lease assignment with automatic payment generation
- Protected lease reassignment — must terminate current lease before assigning a new property
- One-click lease termination that releases the property and deactivates the tenant

### Payments
- Automatic payment generation on lease creation
- Status tracking: `paid`, `pending`, `overdue`, `partial`
- Mark payments as paid with timestamp
- Payment stats by agent

### Dashboard
- Real-time stats: total properties, occupancy rate, active tenants, monthly revenue
- Alerts for overdue and pending payments
- Property distribution by status
- Recent payments and property status overview

---

## Quick Start

### Prerequisites
- Node.js >= 20
- Docker Desktop

### 1. Clone and setup backend

```bash
git clone https://github.com/your-org/nexus-crm.git
cd crm-api
npm install
cp .env.example .env
```

### 2. Start PostgreSQL

```bash
docker compose up -d postgres
```

### 3. Run migrations

```bash
npm run migrate
```

This creates the schema and seeds demo data including two accounts:

| Email | Password | Role |
|---|---|---|
| admin@nexus.com | admin123 | Admin |
| agent@nexus.com | agent123 | Agent |

### 4. Start the API

```bash
npm run dev
```

API runs at **http://localhost:4000**

### 5. Start the frontend

```bash
cd ../frontend
npm install
npm run dev
```

Frontend runs at **http://localhost:5173**

---

## API Reference

All endpoints except `/api/v1/auth/login` require `Authorization: Bearer <token>`.

### Auth
| Method | Route | Description |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Login, returns JWT |
| `GET` | `/api/v1/auth/me` | Current agent info |

### Dashboard
| Method | Route | Description |
|---|---|---|
| `GET` | `/api/v1/dashboard/stats` | Aggregated stats |

### Properties
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/properties` | All | List (scoped by agent) |
| `GET` | `/api/v1/properties/:id` | All | Get single property |
| `POST` | `/api/v1/properties` | Admin, Agent | Create property |
| `PUT` | `/api/v1/properties/:id` | Admin, Agent | Update property |
| `DELETE` | `/api/v1/properties/:id` | Admin | Delete (no active leases) |

### Tenants
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/tenants` | All | List (scoped by agent) |
| `GET` | `/api/v1/tenants/:id` | All | Get single tenant |
| `POST` | `/api/v1/tenants` | Admin, Agent | Create tenant |
| `PUT` | `/api/v1/tenants/:id` | Admin, Agent | Update + assign property |
| `DELETE` | `/api/v1/tenants/:id` | Admin | Delete (no active leases) |
| `POST` | `/api/v1/tenants/:id/terminate` | Admin, Agent | Terminate lease |

### Payments
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/payments` | All | List payments |
| `POST` | `/api/v1/payments` | Admin, Agent | Create payment |
| `PATCH` | `/api/v1/payments/:id/status` | Admin, Agent | Mark paid/overdue |
| `GET` | `/api/v1/payments/stats` | All | Payment stats |

### Agents
| Method | Route | Access | Description |
|---|---|---|---|
| `GET` | `/api/v1/agents` | Admin | List all agents |
| `POST` | `/api/v1/agents` | Admin | Create agent |
| `PATCH` | `/api/v1/agents/:id/active` | Admin | Enable/disable agent |

---

## Database Schema

```
agents          → CRM users (admin, agent, viewer)
properties      → Property listings
tenants         → Tenant profiles
leases          → Active contracts linking tenants to properties
payments        → Monthly rent payments per lease
```

### Key Business Rules
- A tenant can only have one active lease at a time
- Terminating a lease automatically sets the property back to `available`
- Deleting a property or tenant with active leases is blocked at the API level
- Agents can only modify records they own; admins can modify everything

---

## Development

### Project Structure

```
crm-api/
├── src/
│   ├── config/         # Env validation (Zod)
│   ├── db/
│   │   ├── migrations/ # Versioned SQL files
│   │   ├── migrate.ts  # Migration runner
│   │   └── pool.ts     # PostgreSQL connection pool
│   ├── middleware/
│   │   ├── auth.ts     # JWT validation + role checks
│   │   └── error.ts    # Centralized error handler
│   └── modules/
│       ├── auth/
│       ├── agents/
│       ├── properties/
│       ├── tenants/
│       ├── payments/
│       └── dashboard/
├── tests/
├── Dockerfile
├── docker-compose.yml
└── package.json
```

### Environment Variables

```bash
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://crm:crm@localhost:5433/crm
JWT_SECRET=change-me-minimum-32-characters!!
JWT_EXPIRES_IN=8h
CORS_ORIGIN=http://localhost:5173
BCRYPT_ROUNDS=10
```

### Running Tests

```bash
npm test
```

---

## License

MIT © 2024
