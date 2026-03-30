import { useState, useEffect } from 'react';
import { X, Loader2, ChevronDown } from 'lucide-react';
import { tenantsApi, propertiesApi } from '../../services/api';
import type { TenantStatus, Property } from '../../types';

export function AddTenantModal({ isOpen, onClose, onSuccess }: { isOpen: boolean; onClose: () => void; onSuccess: () => void }) {
  const [loading, setLoading] = useState(false);
  const [loadingProps, setLoadingProps] = useState(false);
  const [availableProperties, setAvailableProperties] = useState<Property[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    dni: '',
    property_id: '',
    monthly_rent: 0,
    status: 'active' as TenantStatus
  });

  useEffect(() => {
    if (isOpen) {
      const loadAvailableProperties = async () => {
        try {
          setLoadingProps(true);
          const res = await propertiesApi.list(); 
          const available = res.data.data.filter((p: Property) => p.status === 'available');
          setAvailableProperties(available);
        } catch (err) {
          console.error("Error cargando propiedades:", err);
        } finally {
          setLoadingProps(false);
        }
      };
      loadAvailableProperties();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePropertyChange = (propertyId: string) => {
    const selectedProp = availableProperties.find(p => p.id === propertyId);
    setFormData({
      ...formData,
      property_id: propertyId,
      monthly_rent: selectedProp ? selectedProp.price_per_month : 0
    });
  };

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await tenantsApi.create(formData);
      onSuccess();
      onClose();
      setFormData({ name: '', email: '', phone: '', dni: '', property_id: '', monthly_rent: 0, status: 'active' });
    } catch (err) {
      console.error("Error creando inquilino:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/50">
          <h2 className="text-white font-bold text-lg">Nuevo Inquilino</h2>
          <button onClick={onClose} className="text-zinc-500 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Nombre Completo</label>
            <input
              name="tenant_name"
              required
              className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-zinc-700"
              placeholder="Ej: Julián Álvarez"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">DNI</label>
              <input 
                name="dni"
                required
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
                value={formData.dni}
                onChange={e => setFormData({...formData, dni: e.target.value})}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Teléfono</label>
              <input 
                name="phone"
                required
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
                value={formData.phone}
                onChange={e => setFormData({...formData, phone: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Email</label>
            <input 
              name="email"
              required
              type="email"
              className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest flex justify-between">
              Asignar Propiedad
              {loadingProps && <Loader2 className="w-3 h-3 animate-spin text-emerald-500" />}
            </label>
            <div className="relative">
              <select 
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-emerald-500/50 appearance-none cursor-pointer disabled:opacity-50"
                value={formData.property_id}
                onChange={e => handlePropertyChange(e.target.value)}
                disabled={loadingProps}
              >
                <option value="" className="bg-zinc-900 text-zinc-500">Sin asignar / Pendiente</option>
                {availableProperties.map(prop => (
                  <option key={prop.id} value={prop.id} className="bg-zinc-900">
                    {prop.name} — {prop.address.slice(0, 20)}...
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-zinc-500 text-[10px] font-bold uppercase tracking-widest">Renta Mensual Acordada</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 text-sm">$</span>
              <input 
                type="number"
                className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg pl-8 pr-4 py-2 text-white text-sm focus:outline-none focus:border-emerald-500/50 transition-all"
                value={formData.monthly_rent}
                onChange={e => setFormData({...formData, monthly_rent: Number(e.target.value)})}
              />
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-zinc-800 text-zinc-400 text-sm font-bold rounded-xl hover:bg-zinc-700 transition-all"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-emerald-500 text-black text-sm font-bold rounded-xl hover:bg-emerald-400 transition-all flex items-center justify-center gap-2 shadow-[4px_4px_0px_0px_rgba(16,185,129,0.2)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirmar Registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}