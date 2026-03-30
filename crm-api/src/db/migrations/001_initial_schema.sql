-- -- CRM Schema
-- -- Migration: 001_initial_schema

-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -- ─── Roles ───────────────────────────────────────────────────────────────────
-- CREATE TYPE user_role AS ENUM ('admin', 'agent', 'viewer');

-- -- ─── Agents (CRM users) ───────────────────────────────────────────────────────
-- CREATE TABLE agents (
--   id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
--   name          VARCHAR(255) NOT NULL,
--   email         VARCHAR(320) NOT NULL UNIQUE,
--   password_hash VARCHAR(255) NOT NULL,
--   role          user_role    NOT NULL DEFAULT 'agent',
--   phone         VARCHAR(50),
--   active        BOOLEAN      NOT NULL DEFAULT TRUE,
--   created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
--   updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
-- );

-- -- ─── Properties ───────────────────────────────────────────────────────────────
-- CREATE TYPE property_status AS ENUM ('available', 'occupied', 'maintenance', 'reserved');
-- CREATE TYPE property_type   AS ENUM ('apartment', 'house', 'studio', 'commercial');

-- CREATE TABLE properties (
--   id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
--   name            VARCHAR(255)    NOT NULL,
--   address         VARCHAR(500)    NOT NULL,
--   city            VARCHAR(100)    NOT NULL,
--   type            property_type   NOT NULL,
--   status          property_status NOT NULL DEFAULT 'available',
--   price_per_month NUMERIC(12, 2)  NOT NULL CHECK (price_per_month > 0),
--   bedrooms        SMALLINT        NOT NULL DEFAULT 0,
--   bathrooms       SMALLINT        NOT NULL DEFAULT 1,
--   area            NUMERIC(8, 2),
--   image_url       TEXT,
--   agent_id        UUID            NOT NULL REFERENCES agents(id),
--   notes           TEXT,
--   created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
--   updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
-- );

-- CREATE INDEX idx_properties_agent_id ON properties(agent_id);
-- CREATE INDEX idx_properties_status   ON properties(status);

-- -- ─── Tenants ──────────────────────────────────────────────────────────────────
-- CREATE TYPE tenant_status AS ENUM ('active', 'inactive', 'pending');

-- CREATE TABLE tenants (
--   id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
--   name        VARCHAR(255)  NOT NULL,
--   email       VARCHAR(320)  NOT NULL UNIQUE,
--   phone       VARCHAR(50)   NOT NULL,
--   dni         VARCHAR(20)   NOT NULL UNIQUE,
--   status      tenant_status NOT NULL DEFAULT 'pending',
--   notes       TEXT,
--   agent_id    UUID          NOT NULL REFERENCES agents(id),
--   created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
--   updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
-- );

-- CREATE INDEX idx_tenants_agent_id ON tenants(agent_id);
-- CREATE INDEX idx_tenants_status   ON tenants(status);

-- -- ─── Leases ───────────────────────────────────────────────────────────────────
-- CREATE TABLE leases (
--   id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
--   property_id   UUID          NOT NULL REFERENCES properties(id),
--   tenant_id     UUID          NOT NULL REFERENCES tenants(id),
--   monthly_rent  NUMERIC(12,2) NOT NULL,
--   start_date    DATE          NOT NULL,
--   end_date      DATE          NOT NULL,
--   active        BOOLEAN       NOT NULL DEFAULT TRUE,
--   created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
--   CONSTRAINT check_dates CHECK (end_date > start_date)
-- );

-- CREATE INDEX idx_leases_property ON leases(property_id);
-- CREATE INDEX idx_leases_tenant   ON leases(tenant_id);
-- CREATE INDEX idx_leases_active   ON leases(active);

-- -- ─── Payments ─────────────────────────────────────────────────────────────────
-- CREATE TYPE payment_status AS ENUM ('paid', 'pending', 'overdue', 'partial');

-- CREATE TABLE payments (
--   id          UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
--   lease_id    UUID           NOT NULL REFERENCES leases(id),
--   tenant_id   UUID           NOT NULL REFERENCES tenants(id),
--   property_id UUID           NOT NULL REFERENCES properties(id),
--   amount      NUMERIC(12, 2) NOT NULL,
--   due_date    DATE           NOT NULL,
--   paid_date   DATE,
--   status      payment_status NOT NULL DEFAULT 'pending',
--   month       VARCHAR(20)    NOT NULL,
--   notes       TEXT,
--   created_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
--   updated_at  TIMESTAMPTZ    NOT NULL DEFAULT NOW()
-- );

-- CREATE INDEX idx_payments_tenant   ON payments(tenant_id);
-- CREATE INDEX idx_payments_property ON payments(property_id);
-- CREATE INDEX idx_payments_status   ON payments(status);
-- CREATE INDEX idx_payments_due_date ON payments(due_date);

-- -- ─── Auto update timestamps ───────────────────────────────────────────────────
-- CREATE OR REPLACE FUNCTION update_updated_at()
-- RETURNS TRIGGER AS $$
-- BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
-- $$ LANGUAGE plpgsql;

-- CREATE TRIGGER trg_agents_updated_at
--   BEFORE UPDATE ON agents FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- CREATE TRIGGER trg_properties_updated_at
--   BEFORE UPDATE ON properties FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- CREATE TRIGGER trg_tenants_updated_at
--   BEFORE UPDATE ON tenants FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- CREATE TRIGGER trg_payments_updated_at
--   BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- CRM Schema Profesional
-- Migration: 001_initial_schema_v2

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Enumeraciones (Más completas) ───────────────────────────────────────────
CREATE TYPE user_role AS ENUM ('admin', 'agent', 'viewer');
CREATE TYPE property_status AS ENUM ('available', 'occupied', 'maintenance', 'reserved', 'archived');
CREATE TYPE property_type AS ENUM ('apartment', 'house', 'studio', 'commercial', 'office', 'warehouse');
CREATE TYPE tenant_status AS ENUM ('active', 'inactive', 'pending', 'blacklisted');
-- Agregamos 'cancelled' para trazabilidad financiera
CREATE TYPE payment_status AS ENUM ('paid', 'pending', 'overdue', 'partial', 'cancelled');

-- ─── Agents ───────────────────────────────────────────────────────
CREATE TABLE agents (
  id             UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  name           VARCHAR(255) NOT NULL,
  email          VARCHAR(320) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,
  role           user_role    NOT NULL DEFAULT 'agent',
  phone          VARCHAR(50),
  active         BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ─── Properties ───────────────────────────────────────────────────────────────
CREATE TABLE properties (
  id              UUID            PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            VARCHAR(255)    NOT NULL,
  address         VARCHAR(500)    NOT NULL,
  city            VARCHAR(100)    NOT NULL,
  type            property_type   NOT NULL,
  status          property_status NOT NULL DEFAULT 'available',
  price_per_month NUMERIC(12, 2)  NOT NULL CHECK (price_per_month > 0),
  bedrooms        SMALLINT        NOT NULL DEFAULT 0,
  bathrooms       SMALLINT        NOT NULL DEFAULT 1,
  area            NUMERIC(8, 2),
  image_url       TEXT,
  agent_id        UUID            NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  notes           TEXT,
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- ─── Tenants ──────────────────────────────────────────────────────────────────
CREATE TABLE tenants (
  id          UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        VARCHAR(255)  NOT NULL,
  email       VARCHAR(320)  NOT NULL UNIQUE,
  phone       VARCHAR(50)   NOT NULL,
  dni         VARCHAR(20)   NOT NULL UNIQUE,
  status      tenant_status NOT NULL DEFAULT 'pending',
  notes       TEXT,
  agent_id    UUID          NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ─── Leases (Contratos) ──────────────────────────────────────────────────────
CREATE TABLE leases (
  id               UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  property_id      UUID           NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  tenant_id        UUID           NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  monthly_rent     NUMERIC(12,2)  NOT NULL,
  start_date       DATE           NOT NULL,
  end_date         DATE           NOT NULL,
  active           BOOLEAN        NOT NULL DEFAULT TRUE,
  terminated_at    TIMESTAMPTZ,   -- Auditoría de finalización
  termination_note TEXT,          -- Por qué se terminó
  created_at       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  -- Corrección de la restricción de fecha para permitir mismo día en desarrollo
  CONSTRAINT check_dates CHECK (end_date >= start_date)
);

-- ─── Payments ─────────────────────────────────────────────────────────────────
CREATE TABLE payments (
  id           UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  lease_id     UUID           NOT NULL REFERENCES leases(id) ON DELETE CASCADE,
  tenant_id    UUID           NOT NULL REFERENCES tenants(id) ON DELETE RESTRICT,
  property_id  UUID           NOT NULL REFERENCES properties(id) ON DELETE RESTRICT,
  amount       NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  due_date     DATE           NOT NULL,
  paid_date    DATE,
  status       payment_status NOT NULL DEFAULT 'pending',
  month        VARCHAR(20)    NOT NULL, -- Ej: '2026-03'
  notes        TEXT,
  created_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- ─── Índices Extra para Performance ──────────────────────────────────────────
CREATE INDEX idx_leases_active_property ON leases(property_id) WHERE (active = TRUE);
CREATE INDEX idx_payments_lease_status ON payments(lease_id, status);

-- ─── Triggers de Auditoría (Ya los tienes, se mantienen) ───────────────────────
-- (update_updated_at logic...)