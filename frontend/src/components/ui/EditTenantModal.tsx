import { useState, useEffect } from 'react';
import { X, Loader2, ChevronDown, Save, User, Mail, Phone, CreditCard, Building2, AlertCircle, Trash2 } from 'lucide-react';
import { tenantsApi, propertiesApi } from '../../services/api';
import type { Tenant, TenantStatus, Property } from '../../types';

interface EditTenantModalProps {
  tenant: Tenant | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface ApiError {
  response?: {
    data?: {
      error?: {
        message?: string;
      };
    };
  };
}

const STATUS_CONFIG: Record<TenantStatus, { label: string; color: string; dot: string }> = {
  active: { label: 'Activo', color: 'text-emerald-400', dot: 'bg-emerald-400' },
  pending: { label: 'Pendiente', color: 'text-amber-400', dot: 'bg-amber-400' },
  inactive: { label: 'Inactivo', color: 'text-zinc-500', dot: 'bg-zinc-500' },
};

export function EditTenantModal({ tenant, isOpen, onClose, onSuccess }: EditTenantModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadingProps, setLoadingProps] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [availableProperties, setAvailableProperties] = useState<Property[]>([]);

  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', dni: '',
    property_id: '', monthly_rent: 0,
    status: 'active' as TenantStatus,
    notes: '',
  });

  const patch = (fields: Partial<typeof formData>) =>
    setFormData(prev => ({ ...prev, ...fields }));

  useEffect(() => {
    if (!isOpen || !tenant) return;
    setFormData({
      name: tenant.name || '',
      email: tenant.email || '',
      phone: tenant.phone || '',
      dni: tenant.dni || '',
      property_id: tenant.property_id || '',
      monthly_rent: Number(tenant.monthly_rent) || 0,
      status: tenant.status || 'active',
      notes: tenant.notes || '',
    });
    setError(null);

    (async () => {
      try {
        setLoadingProps(true);
        const res = await propertiesApi.list();
        const filtered = (res.data.data as Property[]).filter(
          p => p.status === 'available' || p.id === tenant.property_id
        );
        setAvailableProperties(filtered);
      } catch {
        setError('Error al cargar las propiedades disponibles.');
      } finally {
        setLoadingProps(false);
      }
    })();
  }, [isOpen, tenant]);

  if (!isOpen || !tenant) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await tenantsApi.update(tenant.id, {
        ...formData,
        monthly_rent: Number(formData.monthly_rent),
        property_id: formData.property_id || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) { // Cambiamos 'any' por 'unknown' (es la buena práctica)
      const axiosError = err as ApiError;
      setError(axiosError.response?.data?.error?.message ?? 'Error al procesar la solicitud');
    } finally {
      setLoading(false);
    } {
      setLoading(false);
    }
  };

  const handlePropertyChange = (propertyId: string) => {
    const selectedProp = availableProperties.find(p => p.id === propertyId);
    setFormData({
      ...formData,
      property_id: propertyId,
      monthly_rent: selectedProp ? selectedProp.price_per_month : 0
    });
  };

  const handleTerminate = async () => {
    // 1. Pedimos el motivo primero
    const reason = window.prompt("Motivo de la finalización (ej: Fin de contrato, Desalojo, Mudanza):");

    // Si cancela el prompt o lo deja vacío, frenamos.
    if (reason === null) return;
    if (reason.trim() === "") {
      alert("Es obligatorio ingresar un motivo para la auditoría.");
      return;
    }

    // 2. Confirmación final
    if (!confirm('¿Estás seguro? Se finalizará el contrato y la propiedad quedará disponible.')) {
      return;
    }

    setLoading(true);
    setError(null); // Limpiamos errores previos

    try {
      // 3. Enviamos el motivo como argumento a tu método de API
      // Asegurate de que tenantsApi.terminate acepte el objeto { reason }
      await tenantsApi.terminate(tenant.id, { reason });

      onSuccess();
      onClose();
    } catch (err: unknown) {
      const axiosError = err as ApiError;
      // Aquí es donde brillará el error de "Pagos pendientes" que programamos en el backend
      setError(axiosError.response?.data?.error?.message ?? 'Error al terminar contrato');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="relative w-full max-w-xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col">

        {/* Header */}
        <div className="px-6 py-5 border-b border-white/5 flex items-center justify-between bg-zinc-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
              <User className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-white font-bold text-lg">Perfil del Inquilino</h2>
              <p className="text-zinc-500 text-[10px] font-mono uppercase tracking-wider">ID: {tenant.id.slice(0, 8)}...</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
            {error && (
              <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-red-400 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Grid Principal */}
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nombre completo" icon={<User />}>
                <input required value={formData.name} onChange={e => patch({ name: e.target.value })} className="input-field" />
              </Field>

              <Field label="Estado" icon={<AlertCircle />}>
                <div className="relative">
                  <select value={formData.status} onChange={e => patch({ status: e.target.value as TenantStatus })} className="input-field appearance-none pr-10 capitalize">
                    {Object.entries(STATUS_CONFIG).map(([val, cfg]) => (
                      <option key={val} value={val} className="bg-zinc-900">{cfg.label}</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
                </div>
              </Field>

              <Field label="DNI / CUIT" icon={<CreditCard />}>
                <input required value={formData.dni} onChange={e => patch({ dni: e.target.value })} className="input-field" />
              </Field>

              <Field label="Teléfono" icon={<Phone />}>
                <input required value={formData.phone} onChange={e => patch({ phone: e.target.value })} className="input-field" />
              </Field>
            </div>

            <Field label="Email de contacto" icon={<Mail />}>
              <input required type="email" value={formData.email} onChange={e => patch({ email: e.target.value })} className="input-field" />
            </Field>

            <div className="pt-2 border-t border-white/5">
              <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-[0.2em] mb-4 block">Gestión de Unidad</span>
              <div className="grid grid-cols-[1fr_180px] gap-4">
                <Field label="Propiedad" icon={<Building2 />}>
                  <div className="relative">
                    <select value={formData.property_id} onChange={e => handlePropertyChange(e.target.value)} className="input-field appearance-none pr-10" disabled={loadingProps}>
                      <option value="">Sin propiedad</option>
                      {availableProperties.map(p => <option key={p.id} value={p.id} className="bg-zinc-900">{p.name}</option>)}
                    </select>
                    {loadingProps ? <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-zinc-500" /> : <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />}
                  </div>
                </Field>

                <Field label="Renta Mensual" icon={<CreditCard />}>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-500 font-bold">$</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.monthly_rent}
                      onChange={e => patch({ monthly_rent: Number(e.target.value) })}
                      className="input-field input-field-currency border-emerald-500/20 focus:border-emerald-500/50"
                    />
                  </div>
                </Field>
              </div>
            </div>
          </div>

          {/* Footer con acciones */}
          <div className="px-6 py-5 border-t border-white/5 bg-zinc-900/80 flex items-center justify-between gap-4">
            {tenant.property_id ? (
              <button type="button" onClick={handleTerminate} disabled={loading}
                className="flex items-center gap-2 px-4 py-2.5 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition-all text-sm font-semibold border border-transparent hover:border-red-500/20">
                <Trash2 className="w-4 h-4" />
                Finalizar Contrato
              </button>
            ) : <div />}

            <div className="flex items-center gap-3">
              <button type="button" onClick={onClose} className="px-5 py-2.5 text-zinc-400 hover:text-white transition-colors text-sm font-medium">
                Cancelar
              </button>
              <button type="submit" disabled={loading}
                className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-700 text-zinc-950 px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-emerald-500/10 active:scale-95 transition-all">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Actualizar Datos
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ label, icon, children }: { label: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5 flex-1">
      <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-1.5 ml-1">
        <span className="text-zinc-600 scale-75">{icon}</span>
        {label}
      </label>
      {children}
    </div>
  );
}