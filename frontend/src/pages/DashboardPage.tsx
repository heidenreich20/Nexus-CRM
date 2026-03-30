import { useState, useEffect } from 'react';
import { Building2, Users, CreditCard, TrendingUp, AlertCircle } from 'lucide-react';
import { StatCard, Card, PropertyStatusBadge, PaymentStatusBadge, Avatar } from '../components/ui';
import { dashboardApi, propertiesApi, paymentsApi } from '../services/api';
import { useAuth } from '../context/auth.context';
import type { DashboardStats } from '../types';
import type { Property, Payment } from '../types';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount);
}

export function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentProperties, setRecentProperties] = useState<Property[]>([]);
  const [recentPayments, setRecentPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  Promise.all([
    dashboardApi.stats(),
    propertiesApi.list(),
    paymentsApi.list(),
  ]).then(([statsRes, propsRes, paysRes]) => {
    const rawStats = statsRes.data.data;
    const allPayments = paysRes.data.data;

    // Calculamos el ingreso real sumando los pagos con status 'paid'
    const realMonthlyRevenue = allPayments
      .filter((p: Payment) => p.status === 'paid')
      .reduce((acc: number, curr: Payment) => acc + Number(curr.amount), 0);

    // Inyectamos el cálculo en el estado de stats
    setStats({
      ...rawStats,
      monthlyRevenue: realMonthlyRevenue
    });

    setRecentProperties(propsRes.data.data.slice(0, 4));
    setRecentPayments(allPayments.slice(0, 5));
    console.log(paysRes.data.data);
  }).catch(console.error)
    .finally(() => setLoading(false));
}, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
    </div>
  );

  if (!stats) return (
    <div className="text-zinc-400 text-center py-20">Error al cargar el dashboard</div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-white text-2xl font-bold">
          Buen día, {user?.name.split(' ')[0]} 👋
        </h1>
        <p className="text-zinc-400 text-sm mt-1">Resumen de tu cartera al día de hoy</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Propiedades"
          value={stats.totalProperties}
          icon={<Building2 className="w-5 h-5" />}
        />
        <StatCard
          label="Ocupación"
          value={`${stats.occupancyRate}%`}
          icon={<TrendingUp className="w-5 h-5" />}
          accent="text-blue-400"
        />
        <StatCard
          label="Inquilinos activos"
          value={stats.activeTenants}
          icon={<Users className="w-5 h-5" />}
          accent="text-purple-400"
        />
        <StatCard
          label="Ingresos del mes"
          value={formatCurrency(stats.monthlyRevenue)}
          icon={<CreditCard className="w-5 h-5" />}
          accent="text-emerald-400"
        />
      </div>

      {(stats.overduePayments > 0 || stats.pendingPayments > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {stats.overduePayments > 0 && (
            <div className="flex items-center gap-3 bg-red-500/5 border border-red-500/20 rounded-xl px-4 py-3">
              <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
              <div>
                <p className="text-red-400 text-sm font-medium">{stats.overduePayments} pago{stats.overduePayments > 1 ? 's' : ''} vencido{stats.overduePayments > 1 ? 's' : ''}</p>
                <p className="text-zinc-500 text-xs">Requiere acción inmediata</p>
              </div>
            </div>
          )}
          {stats.pendingPayments > 0 && (
            <div className="flex items-center gap-3 bg-amber-500/5 border border-amber-500/20 rounded-xl px-4 py-3">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-amber-400 text-sm font-medium">{stats.pendingPayments} pago{stats.pendingPayments > 1 ? 's' : ''} pendiente{stats.pendingPayments > 1 ? 's' : ''}</p>
                <p className="text-zinc-500 text-xs">Vence esta semana</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm">Pagos recientes</h2>
            <a href="/payments" className="text-emerald-400 text-xs hover:underline">Ver todos</a>
          </div>
          <div className="divide-y divide-zinc-800">
            {recentPayments.map(payment => (
              <div key={payment.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={payment.tenant_name ?? 'N/A'} size="sm" />
                  <div className="min-w-0">
                    <p className="text-zinc-200 text-sm font-medium truncate">{payment.tenant_name}</p>
                    <p className="text-zinc-500 text-xs truncate">{payment.property_name}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-zinc-200 text-sm font-medium">{formatCurrency(Number(payment.amount))}</p>
                  <PaymentStatusBadge status={payment.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm">Estado de propiedades</h2>
            <a href="/properties" className="text-emerald-400 text-xs hover:underline">Ver todas</a>
          </div>
          <div className="divide-y divide-zinc-800">
            {recentProperties.map(property => (
              <div key={property.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-zinc-200 text-sm font-medium truncate">{property.name}</p>
                  <p className="text-zinc-500 text-xs truncate">{property.city}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <p className="text-zinc-300 text-sm">
                    {formatCurrency(Number(property.price_per_month))}
                    <span className="text-zinc-600">/mes</span>
                  </p>
                  <PropertyStatusBadge status={property.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-white font-semibold text-sm">Distribución de propiedades</h2>
          <span className="text-zinc-400 text-xs">{stats.totalProperties} en total</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Ocupadas',      count: stats.occupiedProperties,    color: 'bg-blue-500' },
            { label: 'Disponibles',   count: stats.availableProperties,   color: 'bg-emerald-500' },
            { label: 'Reservadas',    count: stats.reservedProperties,    color: 'bg-purple-500' },
            { label: 'Mantenimiento', count: stats.maintenanceProperties, color: 'bg-amber-500' },
          ].map(({ label, count, color }) => (
            <div key={label} className="text-center">
              <div className="flex items-center justify-center mb-2">
                <div className={`w-2 h-2 rounded-full ${color} mr-2`} />
                <span className="text-zinc-400 text-xs">{label}</span>
              </div>
              <p className="text-white text-2xl font-bold">{count}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 h-2 bg-zinc-800 rounded-full overflow-hidden flex">
          <div className="bg-blue-500 h-full" style={{ width: `${(stats.occupiedProperties / stats.totalProperties) * 100}%` }} />
          <div className="bg-emerald-500 h-full" style={{ width: `${(stats.availableProperties / stats.totalProperties) * 100}%` }} />
          <div className="bg-purple-500 h-full" style={{ width: `${(stats.reservedProperties / stats.totalProperties) * 100}%` }} />
          <div className="bg-amber-500 h-full" style={{ width: `${(stats.maintenanceProperties / stats.totalProperties) * 100}%` }} />
        </div>
      </Card>
    </div>
  );
}