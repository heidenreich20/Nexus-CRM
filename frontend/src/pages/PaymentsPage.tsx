import { useState, useEffect, useMemo } from 'react';
import { Search, CreditCard, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { Card, PaymentStatusBadge, EmptyState, Avatar } from '../components/ui';
import { paymentsApi } from '../services/api';
import type { Payment, PaymentStatus, PaymentStats } from '../types';
import Fuse from 'fuse.js';

const STATUS_FILTERS: { label: string; value: PaymentStatus | 'all' }[] = [
  { label: 'Todos', value: 'all' },
  { label: 'Pagados', value: 'paid' },
  { label: 'Pendientes', value: 'pending' },
  { label: 'Vencidos', value: 'overdue' },
];

function formatCurrency(amount: string | number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(Number(amount || 0));
}

function formatDate(isoString: string) {
  return new Date(isoString).toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

export function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PaymentStatus | 'all'>('all');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const [paymentsRes, statsRes] = await Promise.all([
        paymentsApi.list(),
        paymentsApi.stats()
      ]);
      setPayments(paymentsRes.data.data);
      setStats(statsRes.data.data);
    } catch (err) {
      console.error("Error cargando dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleMarkAsPaid = async (id: string) => {
    try {
      setProcessingId(id);
      const today = new Date().toISOString().split('T')[0];
      await paymentsApi.updateStatus(id, 'paid', today);
      await loadDashboardData();
    } catch (err) {
      console.error("Error en PATCH status:", err);
    } finally {
      setProcessingId(null);
    }
  };

  const fuse = useMemo(() => {
    return new Fuse(payments, {
      keys: [
        { name: 'tenant_name', weight: 0.5 },
        { name: 'property_name', weight: 0.3 },
        { name: 'month', weight: 0.2 }
      ],
      threshold: 0.3,
      distance: 100,
      ignoreLocation: true
    });
  }, [payments]);

  const filtered = useMemo(() => {
    let result = payments;
    if (search.trim()) {
      result = fuse.search(search).map(res => res.item);
    }
    return result.filter(p => filter === 'all' || p.status === filter);
  }, [fuse, search, filter, payments]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-white text-2xl font-bold tracking-tight">Pagos</h1>
        <p className="text-zinc-500 text-sm">Panel de control de ingresos y morosidad.</p>
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Cobrado', val: stats?.total_paid, color: 'text-emerald-400', Icon: CheckCircle, bg: 'bg-emerald-500/5' },
          { label: 'Pendiente', val: stats?.total_pending, color: 'text-amber-400', Icon: Clock, bg: 'bg-amber-500/5' },
          { label: 'Vencido', val: stats?.total_overdue, color: 'text-red-400', Icon: AlertCircle, bg: 'bg-red-500/5' }
        ].map((stat, i) => (
          <div key={i} className={`${stat.bg} border border-white/5 rounded-2xl p-5 flex items-center gap-4`}>
            <stat.Icon className={`w-6 h-6 ${stat.color} opacity-70`} />
            <div>
              <p className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">{stat.label}</p>
              <p className={`${stat.color} font-bold text-xl`}>{formatCurrency(stat.val || 0)}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
          <input
            type="text"
            placeholder="Buscar por inquilino, propiedad o mes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 focus:outline-none focus:border-emerald-500/50 transition-all"
          />
        </div>
        <div className="flex p-1 bg-zinc-900 border border-zinc-800 rounded-xl">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${filter === f.value ? 'bg-zinc-800 text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
      <Card className="overflow-hidden border-zinc-800/50">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-zinc-800 bg-zinc-900/30">
              <tr>
                <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Inquilino</th>
                <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest hidden md:table-cell">Propiedad</th>
                <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Vencimiento</th>
                <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-right">Monto</th>
                <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-center">Estado</th>
                <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {loading && payments.length === 0 ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="px-6 py-4"><div className="h-10 w-10 bg-zinc-800 rounded-full" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-32 bg-zinc-800 rounded-lg" /></td>
                    <td className="px-6 py-4"><div className="h-4 w-20 bg-zinc-800 rounded-lg" /></td>
                    <td className="px-6 py-4 text-right"><div className="h-4 w-16 bg-zinc-800 rounded-lg ml-auto" /></td>
                    <td className="px-6 py-4"><div className="h-6 w-20 bg-zinc-800 rounded-full mx-auto" /></td>
                    <td className="px-6 py-4 text-right"><div className="h-8 w-16 bg-zinc-800 rounded-lg ml-auto" /></td>
                  </tr>
                ))
              ) : (
                filtered.map(payment => (
                  <tr key={payment.id} className="hover:bg-zinc-800/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={payment.tenant_name || 'U'} size="sm" />
                        <div>
                          <p className="text-zinc-200 font-semibold text-sm">{payment.tenant_name || 'N/A'}</p>
                          <p className="text-zinc-600 text-[10px] uppercase">{payment.month}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell">
                      <p className="text-zinc-400 text-xs truncate max-w-50">{payment.property_name}</p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-zinc-400 text-xs">{formatDate(payment.due_date)}</p>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-sm text-white">
                      {formatCurrency(payment.amount)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <PaymentStatusBadge status={payment.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      {payment.status !== 'paid' && (
                        <button
                          onClick={() => handleMarkAsPaid(payment.id)}
                          disabled={processingId === payment.id}
                          className="px-3 py-1.5 bg-emerald-500/10 text-emerald-500 text-[10px] font-bold rounded-lg hover:bg-emerald-500 hover:text-black transition-all disabled:opacity-50"
                        >
                          {processingId === payment.id ? '...' : 'Cobrar'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-20 text-center">
              <EmptyState
                icon={<CreditCard className="w-12 h-12 text-zinc-800 mx-auto" />}
                title="Sin movimientos"
                description="No se encontraron registros para tu búsqueda."
              />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}