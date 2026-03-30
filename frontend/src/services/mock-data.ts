import type { Property, Tenant, Payment, DashboardStats } from '../types';

export const MOCK_PROPERTIES: Property[] = [
  {
    id: 'p1', name: 'Departamento Palermo Hollywood', address: 'Thames 1845, 3°B',
    city: 'Buenos Aires', type: 'apartment', status: 'occupied',
    pricePerMonth: 280000, bedrooms: 2, bathrooms: 1, area: 65,
    agentId: 'a1', tenantId: 't1',
    imageUrl: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=400',
    createdAt: '2024-01-15',
  },
  {
    id: 'p2', name: 'Monoambiente Recoleta', address: 'Av. Alvear 1820, 8°A',
    city: 'Buenos Aires', type: 'studio', status: 'available',
    pricePerMonth: 180000, bedrooms: 1, bathrooms: 1, area: 38,
    agentId: 'a1',
    imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=400',
    createdAt: '2024-02-01',
  },
  {
    id: 'p3', name: 'Casa San Telmo', address: 'Defensa 923',
    city: 'Buenos Aires', type: 'house', status: 'occupied',
    pricePerMonth: 420000, bedrooms: 3, bathrooms: 2, area: 120,
    agentId: 'a2', tenantId: 't2',
    imageUrl: 'https://images.unsplash.com/photo-1480074568708-e7b720bb3f09?w=400',
    createdAt: '2024-01-20',
  },
  {
    id: 'p4', name: 'Oficina Microcentro', address: 'Florida 560, 4°',
    city: 'Buenos Aires', type: 'commercial', status: 'maintenance',
    pricePerMonth: 550000, bedrooms: 0, bathrooms: 2, area: 85,
    agentId: 'a2',
    imageUrl: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400',
    createdAt: '2023-11-10',
  },
  {
    id: 'p5', name: 'Departamento Belgrano', address: 'Cabildo 2150, 1°C',
    city: 'Buenos Aires', type: 'apartment', status: 'reserved',
    pricePerMonth: 320000, bedrooms: 3, bathrooms: 2, area: 90,
    agentId: 'a1', tenantId: 't3',
    imageUrl: 'https://images.unsplash.com/photo-1555636222-cae831e670b3?w=400',
    createdAt: '2024-03-05',
  },
  {
    id: 'p6', name: 'Loft Puerto Madero', address: 'Azucena Villaflor 480',
    city: 'Buenos Aires', type: 'apartment', status: 'occupied',
    pricePerMonth: 680000, bedrooms: 1, bathrooms: 1, area: 72,
    agentId: 'a2', tenantId: 't4',
    imageUrl: 'https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=400',
    createdAt: '2024-01-08',
  },
];

export const MOCK_TENANTS: Tenant[] = [
  {
    id: 't1', name: 'María García', email: 'maria.garcia@gmail.com',
    phone: '+54 11 4567-8901', dni: '30.456.789', status: 'active',
    propertyId: 'p1', propertyName: 'Departamento Palermo Hollywood',
    leaseStart: '2024-01-15', leaseEnd: '2025-01-14',
    monthlyRent: 280000, createdAt: '2024-01-15',
  },
  {
    id: 't2', name: 'Carlos Rodríguez', email: 'c.rodriguez@outlook.com',
    phone: '+54 11 3456-7890', dni: '25.123.456', status: 'active',
    propertyId: 'p3', propertyName: 'Casa San Telmo',
    leaseStart: '2024-01-20', leaseEnd: '2025-01-19',
    monthlyRent: 420000, createdAt: '2024-01-20',
  },
  {
    id: 't3', name: 'Laura Fernández', email: 'laura.fernandez@gmail.com',
    phone: '+54 11 5678-9012', dni: '33.789.012', status: 'pending',
    propertyId: 'p5', propertyName: 'Departamento Belgrano',
    leaseStart: '2024-04-01', leaseEnd: '2025-03-31',
    monthlyRent: 320000, createdAt: '2024-03-05',
  },
  {
    id: 't4', name: 'Diego Martínez', email: 'diego.m@empresa.com',
    phone: '+54 11 6789-0123', dni: '28.345.678', status: 'active',
    propertyId: 'p6', propertyName: 'Loft Puerto Madero',
    leaseStart: '2024-01-08', leaseEnd: '2025-01-07',
    monthlyRent: 680000, createdAt: '2024-01-08',
  },
  {
    id: 't5', name: 'Ana López', email: 'ana.lopez@hotmail.com',
    phone: '+54 11 7890-1234', dni: '35.901.234', status: 'inactive',
    createdAt: '2023-06-01',
  },
];

export const MOCK_PAYMENTS: Payment[] = [
  {
    id: 'pay1', tenantId: 't1', tenantName: 'María García',
    propertyId: 'p1', propertyName: 'Dpto Palermo Hollywood',
    amount: 280000, dueDate: '2024-03-01', paidDate: '2024-03-01',
    status: 'paid', month: 'Marzo 2024',
  },
  {
    id: 'pay2', tenantId: 't2', tenantName: 'Carlos Rodríguez',
    propertyId: 'p3', propertyName: 'Casa San Telmo',
    amount: 420000, dueDate: '2024-03-01', paidDate: '2024-03-03',
    status: 'paid', month: 'Marzo 2024',
  },
  {
    id: 'pay3', tenantId: 't4', tenantName: 'Diego Martínez',
    propertyId: 'p6', propertyName: 'Loft Puerto Madero',
    amount: 680000, dueDate: '2024-03-01',
    status: 'pending', month: 'Marzo 2024',
  },
  {
    id: 'pay4', tenantId: 't1', tenantName: 'María García',
    propertyId: 'p1', propertyName: 'Dpto Palermo Hollywood',
    amount: 280000, dueDate: '2024-02-01', paidDate: '2024-02-01',
    status: 'paid', month: 'Febrero 2024',
  },
  {
    id: 'pay5', tenantId: 't2', tenantName: 'Carlos Rodríguez',
    propertyId: 'p3', propertyName: 'Casa San Telmo',
    amount: 420000, dueDate: '2024-02-01',
    status: 'overdue', month: 'Febrero 2024',
    notes: 'Segundo aviso enviado el 15/02',
  },
  {
    id: 'pay6', tenantId: 't4', tenantName: 'Diego Martínez',
    propertyId: 'p6', propertyName: 'Loft Puerto Madero',
    amount: 680000, dueDate: '2024-02-01', paidDate: '2024-02-05',
    status: 'paid', month: 'Febrero 2024',
  },
];

export const MOCK_STATS: DashboardStats = {
  totalProperties: 6,
  occupiedProperties: 3,
  totalTenants: 5,
  activeTenants: 3,
  monthlyRevenue: 1380000,
  pendingPayments: 1,
  overduePayments: 1,
  occupancyRate: 75,
};
