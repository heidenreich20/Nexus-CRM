-- Seed data for development
-- Migration: 002_seed_data
-- Passwords are 'admin123' and 'agent123' (bcrypt hashed)

INSERT INTO agents (id, name, email, password_hash, role, phone) VALUES
(
  'a1000000-0000-0000-0000-000000000001',
  'Valentina Sosa',
  'admin@nexus.com',
  '$2a$10$5Z.zhwSXrJXs67JPF.Hsv.b27lR1ZEOB/Ij0HQQlHNQtFIkzz48xW',
  'admin',
  '+54 11 4000-0001'
),
(
  'a1000000-0000-0000-0000-000000000002',
  'Martín Pérez',
  'agent@nexus.com',
  '$2a$10$Q.yI4NvB434B2sAvj0PBauFUmaVf2RpxF/jknBsGoAV1z8laTFaF2',
  'agent',
  '+54 11 4000-0002'
);

INSERT INTO properties (id, name, address, city, type, status, price_per_month, bedrooms, bathrooms, area, agent_id, image_url) VALUES
(
  'b1000000-0000-0000-0000-000000000001',
  'Departamento Palermo Hollywood',
  'Thames 1845, 3°B',
  'Buenos Aires',
  'apartment',
  'occupied',
  280000,
  2, 1, 65,
  'a1000000-0000-0000-0000-000000000002',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400'
),
(
  'b1000000-0000-0000-0000-000000000002',
  'Monoambiente Recoleta',
  'Av. Alvear 1820, 8°A',
  'Buenos Aires',
  'studio',
  'available',
  180000,
  1, 1, 38,
  'a1000000-0000-0000-0000-000000000002',
  'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400'
),
(
  'b1000000-0000-0000-0000-000000000003',
  'Casa San Telmo',
  'Defensa 923',
  'Buenos Aires',
  'house',
  'occupied',
  420000,
  3, 2, 120,
  'a1000000-0000-0000-0000-000000000001',
  'https://images.unsplash.com/photo-1480074568708-e7b720bb3f09?w=400'
),
(
  'b1000000-0000-0000-0000-000000000004',
  'Oficina Microcentro',
  'Florida 560, 4°',
  'Buenos Aires',
  'commercial',
  'maintenance',
  550000,
  0, 2, 85,
  'a1000000-0000-0000-0000-000000000001',
  'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400'
),
(
  'b1000000-0000-0000-0000-000000000005',
  'Loft Puerto Madero',
  'Azucena Villaflor 480',
  'Buenos Aires',
  'apartment',
  'occupied',
  680000,
  1, 1, 72,
  'a1000000-0000-0000-0000-000000000002',
  'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=400'
);

INSERT INTO tenants (id, name, email, phone, dni, status, agent_id) VALUES
(
  'c1000000-0000-0000-0000-000000000001',
  'María García',
  'maria.garcia@gmail.com',
  '+54 11 4567-8901',
  '30.456.789',
  'active',
  'a1000000-0000-0000-0000-000000000002'
),
(
  'c1000000-0000-0000-0000-000000000002',
  'Carlos Rodríguez',
  'c.rodriguez@outlook.com',
  '+54 11 3456-7890',
  '25.123.456',
  'active',
  'a1000000-0000-0000-0000-000000000001'
),
(
  'c1000000-0000-0000-0000-000000000003',
  'Diego Martínez',
  'diego.m@empresa.com',
  '+54 11 6789-0123',
  '28.345.678',
  'active',
  'a1000000-0000-0000-0000-000000000002'
);

INSERT INTO leases (id, property_id, tenant_id, monthly_rent, start_date, end_date, active) VALUES
(
  'd1000000-0000-0000-0000-000000000001',
  'b1000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000001',
  280000, '2024-01-15', '2025-01-14', true
),
(
  'd1000000-0000-0000-0000-000000000002',
  'b1000000-0000-0000-0000-000000000003',
  'c1000000-0000-0000-0000-000000000002',
  420000, '2024-01-20', '2025-01-19', true
),
(
  'd1000000-0000-0000-0000-000000000003',
  'b1000000-0000-0000-0000-000000000005',
  'c1000000-0000-0000-0000-000000000003',
  680000, '2024-01-08', '2025-01-07', true
);

INSERT INTO payments (id, lease_id, tenant_id, property_id, amount, due_date, paid_date, status, month) VALUES
(
  'e1000000-0000-0000-0000-000000000001',
  'd1000000-0000-0000-0000-000000000001',
  'c1000000-0000-0000-0000-000000000001',
  'b1000000-0000-0000-0000-000000000001',
  280000, '2024-03-01', '2024-03-01', 'paid', 'Marzo 2024'
),
(
  'e1000000-0000-0000-0000-000000000002',
  'd1000000-0000-0000-0000-000000000002',
  'c1000000-0000-0000-0000-000000000002',
  'b1000000-0000-0000-0000-000000000003',
  420000, '2024-03-01', null, 'overdue', 'Marzo 2024'
),
(
  'e1000000-0000-0000-0000-000000000003',
  'd1000000-0000-0000-0000-000000000003',
  'c1000000-0000-0000-0000-000000000003',
  'b1000000-0000-0000-0000-000000000005',
  680000, '2024-03-01', null, 'pending', 'Marzo 2024'
);
