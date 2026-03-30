import { useState, useEffect } from 'react';
import { Search, Plus, Users, Phone, Mail, FileText, X, Loader2, Pencil } from 'lucide-react';
import { Card, TenantStatusBadge, EmptyState, Avatar } from '../components/ui';
import { tenantsApi } from '../services/api';
import type { Tenant, TenantStatus } from '../types';
import { AddTenantModal } from '../components/ui/AddTenantModal';
import { EditTenantModal } from '../components/ui/EditTenantModal';

const STATUS_FILTERS: { label: string; value: TenantStatus | 'all' }[] = [
  { label: 'Todos',     value: 'all'      },
  { label: 'Activos',   value: 'active'   },
  { label: 'Pendientes',value: 'pending'  },
  { label: 'Inactivos', value: 'inactive' },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0,
  }).format(amount);
}

/* ──────────────────────────────────────────────
   Drawer de detalle del inquilino
────────────────────────────────────────────── */
function TenantDrawer({
  tenant,
  onClose,
  onEdit,
}: {
  tenant: Tenant;
  onClose: () => void;
  onEdit: (tenant: Tenant) => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-end sm:items-center justify-center sm:justify-end p-0 sm:p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-t-2xl sm:rounded-2xl w-full sm:w-96 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="p-6">
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-3">
              <Avatar name={tenant.name} />
              <div>
                <h2 className="text-white font-bold text-lg">{tenant.name}</h2>
                <TenantStatusBadge status={tenant.status} />
              </div>
            </div>
            <button onClick={onClose} className="text-zinc-500 hover:text-white p-1">
              <X className="w-6 h-6" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Contacto */}
            <div className="bg-zinc-800/30 border border-zinc-800 rounded-xl p-4 space-y-3">
              <h3 className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Contacto</h3>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-emerald-500/70" />
                <span className="text-zinc-200 text-sm">{tenant.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-emerald-500/70" />
                <span className="text-zinc-200 text-sm">{tenant.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="w-4 h-4 text-emerald-500/70" />
                <span className="text-zinc-200 text-sm">DNI {tenant.dni}</span>
              </div>
            </div>

            {/* Contrato activo */}
            {tenant.property_name && (
              <div className="bg-zinc-800/30 border border-zinc-800 rounded-xl p-4 space-y-3">
                <h3 className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Contrato Activo</h3>
                <p className="text-zinc-200 text-sm font-semibold">{tenant.property_name}</p>

                <div className="grid grid-cols-2 gap-4 pt-1">
                  <div>
                    <span className="text-zinc-500 text-[10px] uppercase block">Desde</span>
                    <span className="text-zinc-300 text-xs">
                      {tenant.start_date ? new Date(tenant.start_date).toLocaleDateString('es-AR') : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500 text-[10px] uppercase block">Hasta</span>
                    <span className="text-zinc-300 text-xs">
                      {tenant.end_date ? new Date(tenant.end_date).toLocaleDateString('es-AR') : 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-800 flex justify-between items-center">
                  <span className="text-zinc-500 text-xs">Alquiler mensual</span>
                  <span className="text-emerald-400 font-bold">
                    {formatCurrency(Number(tenant.monthly_rent || 0))}
                  </span>
                </div>
              </div>
            )}

            {/* Acciones */}
            <div className="flex gap-3 pt-4">
              <button className="flex-1 py-2.5 bg-zinc-800 text-zinc-300 text-sm font-bold rounded-lg hover:bg-zinc-700 transition-all border border-zinc-700">
                Historial
              </button>
              <button
                onClick={() => onEdit(tenant)}
                className="flex-1 py-2.5 bg-emerald-500 text-black text-sm font-bold rounded-lg hover:bg-emerald-400 transition-all shadow-[4px_4px_0px_0px_rgba(16,185,129,0.2)] flex items-center justify-center gap-1.5"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar Perfil
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────
   Página principal
────────────────────────────────────────────── */
export function TenantsPage() {
  const [tenants, setTenants]           = useState<Tenant[]>([]);
  const [loading, setLoading]           = useState(true);
  const [search, setSearch]             = useState('');
  const [filter, setFilter]             = useState<TenantStatus | 'all'>('all');
  const [selected, setSelected]         = useState<Tenant | null>(null);
  const [isAddModalOpen, setIsAddModalOpen]   = useState(false);
  const [editingTenant, setEditingTenant]     = useState<Tenant | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await tenantsApi.list();
      setTenants(res.data.data);
    } catch (err) {
      console.error('Error cargando inquilinos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const filtered = tenants.filter(t => {
    const query = search.toLowerCase();
    const matchesSearch =
      t.name.toLowerCase().includes(query) ||
      t.email.toLowerCase().includes(query) ||
      t.dni.includes(query);
    const matchesFilter = filter === 'all' || t.status === filter;
    return matchesSearch && matchesFilter;
  });

  const handleEditSuccess = () => {
    setEditingTenant(null);
    setSelected(null);   // cierra el drawer también
    loadData();
  };

  const openEdit = (tenant: Tenant) => {
    setEditingTenant(tenant);
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-32 space-y-4">
      <Loader2 className="w-10 h-10 text-emerald-500 animate-spin" />
      <p className="text-zinc-500 text-sm animate-pulse">Sincronizando inquilinos...</p>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-white text-2xl font-bold tracking-tight">Inquilinos</h1>
          <p className="text-zinc-500 text-sm">Gestioná los contratos y perfiles de tu cartera.</p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-500 text-black text-sm font-bold rounded-xl hover:bg-emerald-400 transition-all shadow-[4px_4px_0px_0px_rgba(16,185,129,0.2)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
        >
          <Plus className="w-4 h-4 stroke-[3px]" />
          Nuevo Inquilino
        </button>
      </header>

      {/* Filtros */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
          <input
            name="search"
            type="text"
            placeholder="Buscar por nombre, email o DNI..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-zinc-900/50 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/10 transition-all"
          />
        </div>
        <div className="flex p-1 bg-zinc-900/80 border border-zinc-800 rounded-xl">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === f.value
                  ? 'bg-zinc-800 text-emerald-400 shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tabla */}
      <Card className="overflow-hidden border-zinc-800/50">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="w-12 h-12 text-zinc-700" />}
            title="No hay resultados"
            description="No encontramos inquilinos que coincidan con tu búsqueda."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 bg-zinc-900/30">
                  <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Inquilino</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest hidden md:table-cell">Contacto</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Propiedad / Renta</th>
                  <th className="px-6 py-4 text-[10px] font-bold text-zinc-500 uppercase tracking-widest text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {filtered.map(tenant => (
                  <tr
                    key={tenant.id}
                    onClick={() => setSelected(tenant)}
                    className="hover:bg-zinc-800/30 cursor-pointer transition-colors group"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={tenant.name} size="sm" />
                        <div>
                          <p className="text-zinc-200 font-semibold text-sm group-hover:text-emerald-400 transition-colors">
                            {tenant.name}
                          </p>
                          <p className="text-zinc-600 text-[10px]">ID: {tenant.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 hidden md:table-cell">
                      <p className="text-zinc-400 text-xs">{tenant.email}</p>
                      <p className="text-zinc-600 text-[10px]">{tenant.phone}</p>
                    </td>
                    <td className="px-6 py-4">
                      {tenant.property_name ? (
                        <>
                          <p className="text-zinc-300 text-xs font-medium truncate max-w-45">{tenant.property_name}</p>
                          <p className="text-emerald-500/80 text-[10px] font-bold">
                            {formatCurrency(Number(tenant.monthly_rent || 0))}
                          </p>
                        </>
                      ) : (
                        <p className="text-zinc-700 text-xs italic">Sin asignar</p>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <TenantStatusBadge status={tenant.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Drawer de detalle */}
      {selected && (
        <TenantDrawer
          tenant={selected}
          onClose={() => setSelected(null)}
          onEdit={openEdit}
        />
      )}

      {/* Modal: Agregar inquilino */}
      <AddTenantModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={loadData}
      />

      {/* Modal: Editar inquilino */}
      <EditTenantModal
        tenant={editingTenant}
        isOpen={editingTenant !== null}
        onClose={() => setEditingTenant(null)}
        onSuccess={handleEditSuccess}
      />
    </div>
  );
}
