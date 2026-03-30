import { useState, useCallback } from 'react';
import { Search, Plus, Building2, BedDouble, Bath, Maximize, X, Loader2 } from 'lucide-react';
import { Card, PropertyStatusBadge, EmptyState } from '../components/ui';
import { propertiesApi } from '../services/api';
import type { Property, PropertyStatus } from '../types';
import { useEffect } from 'react';
import axios from 'axios';

const STATUS_FILTERS: { label: string; value: PropertyStatus | 'all' }[] = [
  { label: 'Todas', value: 'all' },
  { label: 'Disponibles', value: 'available' },
  { label: 'Ocupadas', value: 'occupied' },
  { label: 'Reservadas', value: 'reserved' },
  { label: 'Mantenimiento', value: 'maintenance' },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(amount);
}

function PropertyModal({ property, onClose }: { property: Property; onClose: () => void }) {

  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      '¿Estás seguro de que querés eliminar esta propiedad?\n\nEsta acción la archivará y no se mostrará en la lista.'
    );

    if (!confirmed) return;

    try {
      setIsDeleting(true);

      await propertiesApi.remove(id);

      alert('Propiedad archivada correctamente');
      onClose();

    } catch (err: unknown) {
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const message =
      err.response?.data?.message ||
      err.response?.data?.error ||
      err.message;

    if (status === 400) {
      alert(message || 'No se puede eliminar la propiedad.');
    } else if (status === 404) {
      alert('La propiedad ya no existe.');
    } else if (status === 401) {
      alert('Tu sesión expiró.');
    } else {
      alert('Error inesperado.');
    }

  } else {
    // Error no es de Axios (raro pero posible)
    console.error(err);
    alert('Error desconocido.');
  }
}
  };


  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg" onClick={e => e.stopPropagation()}>
        {property.image_url && (
          <div className="aspect-video rounded-t-2xl overflow-hidden">
            <img src={property.image_url} alt={property.name} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-white font-bold text-lg">{property.name}</h2>
              <p className="text-zinc-400 text-sm">{property.address}, {property.city}</p>
            </div>
            <button onClick={onClose} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
          </div>
          <div className="flex items-center gap-3 mb-4">
            <PropertyStatusBadge status={property.status} />
            <span className="text-zinc-500 text-sm capitalize">{property.type}</span>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-4">
            {property.bedrooms > 0 && (
              <div className="bg-zinc-800 rounded-lg p-3 text-center">
                <BedDouble className="w-4 h-4 text-zinc-400 mx-auto mb-1" />
                <p className="text-white font-bold">{property.bedrooms}</p>
                <p className="text-zinc-500 text-xs">Dormitorios</p>
              </div>
            )}
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <Bath className="w-4 h-4 text-zinc-400 mx-auto mb-1" />
              <p className="text-white font-bold">{property.bathrooms}</p>
              <p className="text-zinc-500 text-xs">Baños</p>
            </div>
            <div className="bg-zinc-800 rounded-lg p-3 text-center">
              <Maximize className="w-4 h-4 text-zinc-400 mx-auto mb-1" />
              <p className="text-white font-bold">{property.area}</p>
              <p className="text-zinc-500 text-xs">m²</p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
            <div>
              <p className="text-zinc-400 text-sm">Alquiler mensual</p>
              <p className="text-emerald-400 text-xl font-bold">{formatCurrency(Number(property.price_per_month))}</p>
            </div>
            <button
              onClick={() => handleDelete(property.id)}
    disabled={isDeleting}
              className="flex items-center gap-2 px-4 py-2 bg-red-500 text-white text-sm font-medium rounded-lg hover:bg-red-600 transition-colors"
            >
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreatePropertyModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const [form, setForm] = useState({
    name: '', address: '', city: '', type: 'apartment',
    price_per_month: '', bedrooms: '1', bathrooms: '1', area: '', image_url: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await propertiesApi.create({
      name: form.name,
      address: form.address,
      city: form.city,
      type: form.type as Property['type'],
      price_per_month: Number(form.price_per_month),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      area: form.area ? Number(form.area) : undefined,
      image_url: form.image_url || undefined,
    });
      onCreated();
      onClose();
    } catch {
      setError('Error al crear la propiedad');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-white font-bold text-lg">Nueva propiedad</h2>
            <button onClick={onClose} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-zinc-400 text-sm mb-1">Nombre</label>
              <input
                value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                required className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                placeholder="Departamento Palermo"
              />
            </div>
            <div>
              <label className="block text-zinc-400 text-sm mb-1">Dirección</label>
              <input
                value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                required className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                placeholder="Thames 1845, 3°B"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-zinc-400 text-sm mb-1">Ciudad</label>
                <input
                  value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                  required className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                  placeholder="Buenos Aires"
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-sm mb-1">Tipo</label>
                <select
                  value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                >
                  <option value="apartment">Departamento</option>
                  <option value="house">Casa</option>
                  <option value="studio">Monoambiente</option>
                  <option value="commercial">Comercial</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-zinc-400 text-sm mb-1">Precio mensual (ARS)</label>
              <input
                type="number" value={form.price_per_month}
                onChange={e => setForm(f => ({ ...f, price_per_month: e.target.value }))}
                required className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                placeholder="280000"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-zinc-400 text-sm mb-1">Dormitorios</label>
                <input
                  type="number" min="0" value={form.bedrooms}
                  onChange={e => setForm(f => ({ ...f, bedrooms: e.target.value }))}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-sm mb-1">Baños</label>
                <input
                  type="number" min="1" value={form.bathrooms}
                  onChange={e => setForm(f => ({ ...f, bathrooms: e.target.value }))}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                />
              </div>
              <div>
                <label className="block text-zinc-400 text-sm mb-1">m²</label>
                <input
                  type="number" value={form.area}
                  onChange={e => setForm(f => ({ ...f, area: e.target.value }))}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                  placeholder="65"
                />
              </div>
            </div>
            <div>
              <label className="block text-zinc-400 text-sm mb-1">URL de imagen (opcional)</label>
              <input
                value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-200 text-sm focus:outline-none focus:border-emerald-500/50"
                placeholder="https://..."
              />
            </div>
            {error && <p className="text-red-400 text-sm">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={onClose} className="flex-1 py-2 bg-zinc-800 text-zinc-300 text-sm font-medium rounded-lg hover:bg-zinc-700">
                Cancelar
              </button>
              <button type="submit" disabled={loading} className="flex-1 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 disabled:opacity-50 flex items-center justify-center gap-2">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                Crear propiedad
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<PropertyStatus | 'all'>('all');
  const [selected, setSelected] = useState<Property | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const fetchProperties = useCallback(async () => {
    setLoading(true);
    try {
      const res = await propertiesApi.list({
        status: filter !== 'all' ? filter : undefined,
        search: search || undefined,
      });
      setProperties(res.data.data);
    } catch (err) {
      console.error('Error loading properties', err);
    } finally {
      setLoading(false);
    }
  }, [filter, search]); // 2. Agregamos las dependencias que usa la función

  // 3. Ahora el useEffect puede incluir fetchProperties de forma segura
  useEffect(() => {
    void fetchProperties();
  }, [fetchProperties]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchProperties();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-white text-xl font-bold">Propiedades</h1>
          <p className="text-zinc-400 text-sm">{properties.length} propiedades en cartera</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva propiedad
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <form onSubmit={handleSearch} className="relative flex-1 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text" placeholder="Buscar por nombre, ciudad o dirección..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-4 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-emerald-500/50"
            />
          </div>
          <button type="submit" className="px-3 py-2 bg-zinc-800 text-zinc-300 rounded-lg hover:bg-zinc-700 text-sm">
            Buscar
          </button>
        </form>
        <div className="flex gap-1 bg-zinc-900 border border-zinc-800 rounded-lg p-1">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.value} onClick={() => setFilter(f.value)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${filter === f.value ? 'bg-emerald-500 text-white' : 'text-zinc-400 hover:text-white'}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden animate-pulse">
              <div className="aspect-video bg-zinc-800" />
              <div className="p-4 space-y-2">
                <div className="h-4 bg-zinc-800 rounded w-3/4" />
                <div className="h-3 bg-zinc-800 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : properties.length === 0 ? (
        <Card>
          <EmptyState icon={<Building2 className="w-12 h-12" />} title="No se encontraron propiedades" description="Creá una nueva propiedad para comenzar" />
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {properties.map(property => (
            <div
              key={property.id} onClick={() => setSelected(property)}
              className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden cursor-pointer hover:border-zinc-700 hover:bg-zinc-800/50 transition-all group"
            >
              <div className="aspect-video bg-zinc-800 overflow-hidden">
                {property.image_url ? (
                  <img src={property.image_url} alt={property.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center"><Building2 className="w-8 h-8 text-zinc-700" /></div>
                )}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h3 className="text-zinc-200 font-semibold text-sm leading-snug line-clamp-1">{property.name}</h3>
                  <PropertyStatusBadge status={property.status} />
                </div>
                <p className="text-zinc-500 text-xs mb-3">{property.address}</p>
                <div className="flex items-center gap-3 text-xs text-zinc-500 mb-3">
                  {property.bedrooms > 0 && <span className="flex items-center gap-1"><BedDouble className="w-3 h-3" />{property.bedrooms}</span>}
                  <span className="flex items-center gap-1"><Bath className="w-3 h-3" />{property.bathrooms}</span>
                  {property.area && <span className="flex items-center gap-1"><Maximize className="w-3 h-3" />{property.area}m²</span>}
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                  <p className="text-emerald-400 font-bold text-sm">
                    {formatCurrency(Number(property.price_per_month))}
                    <span className="text-zinc-600 font-normal">/mes</span>
                  </p>
                  <span className="text-zinc-500 text-xs capitalize">{property.type}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {selected && <PropertyModal property={selected} onClose={() => setSelected(null)} />}
      {showCreate && <CreatePropertyModal onClose={() => setShowCreate(false)} onCreated={fetchProperties} />}
    </div>
  );
}