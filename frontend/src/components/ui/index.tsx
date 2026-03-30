import type { ReactNode } from 'react';
import type { PropertyStatus, TenantStatus, PaymentStatus } from '../../types';

// ─── Card ─────────────────────────────────────────────────────────────────────

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-xl ${className}`}>
      {children}
    </div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  trendUp?: boolean;
  accent?: string;
}

export function StatCard({ label, value, icon, trend, trendUp, accent = 'text-emerald-400' }: StatCardProps) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-zinc-400 text-sm">{label}</p>
        <div className={`${accent} opacity-80`}>{icon}</div>
      </div>
      <p className="text-white text-2xl font-bold mb-1">{value}</p>
      {trend && (
        <p className={`text-xs ${trendUp ? 'text-emerald-400' : 'text-red-400'}`}>
          {trendUp ? '↑' : '↓'} {trend}
        </p>
      )}
    </Card>
  );
}

// ─── Property Status Badge ────────────────────────────────────────────────────

const PROPERTY_STATUS: Record<PropertyStatus, { label: string; className: string }> = {
  available:   { label: 'Disponible',   className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  occupied:    { label: 'Ocupado',      className: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
  maintenance: { label: 'Mantenimiento',className: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  reserved:    { label: 'Reservado',    className: 'bg-purple-500/10 text-purple-400 border-purple-500/20' },
};

export function PropertyStatusBadge({ status }: { status: PropertyStatus }) {
  const cfg = PROPERTY_STATUS[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

// ─── Tenant Status Badge ──────────────────────────────────────────────────────

const TENANT_STATUS: Record<TenantStatus, { label: string; className: string }> = {
  active:   { label: 'Activo',   className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  inactive: { label: 'Inactivo', className: 'bg-zinc-700/50 text-zinc-400 border-zinc-700' },
  pending:  { label: 'Pendiente',className: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
};

export function TenantStatusBadge({ status }: { status: TenantStatus }) {
  const cfg = TENANT_STATUS[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

// ─── Payment Status Badge ─────────────────────────────────────────────────────

const PAYMENT_STATUS: Record<PaymentStatus, { label: string; className: string }> = {
  paid:    { label: 'Pagado',   className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' },
  pending: { label: 'Pendiente',className: 'bg-amber-500/10 text-amber-400 border-amber-500/20' },
  overdue: { label: 'Vencido', className: 'bg-red-500/10 text-red-400 border-red-500/20' },
  partial: { label: 'Parcial', className: 'bg-blue-500/10 text-blue-400 border-blue-500/20' },
};

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const cfg = PAYMENT_STATUS[status];
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${cfg.className}`}>
      {cfg.label}
    </span>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

export function EmptyState({ icon, title, description }: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="text-zinc-700 mb-3">{icon}</div>
      <p className="text-zinc-300 font-medium mb-1">{title}</p>
      <p className="text-zinc-500 text-sm">{description}</p>
    </div>
  );
}

// ─── Avatar ───────────────────────────────────────────────────────────────────

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['bg-emerald-500/20 text-emerald-400', 'bg-blue-500/20 text-blue-400',
    'bg-purple-500/20 text-purple-400', 'bg-amber-500/20 text-amber-400'];
  const color = colors[name.charCodeAt(0) % colors.length];
  const sizeClass = size === 'sm' ? 'w-7 h-7 text-xs' : 'w-9 h-9 text-sm';
  return (
    <div className={`${sizeClass} ${color} rounded-full flex items-center justify-center font-semibold shrink-0`}>
      {initials}
    </div>
  );
}
