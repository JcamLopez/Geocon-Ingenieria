import type { Service } from '@geocon/shared';
import { useState } from 'react';
import { FieldError } from '../components/FieldError';
import { RowActions } from '../components/RowActions';
import { inputClass, primaryButton } from '../components/styles';
import { useCategories } from '../features/categories/api';
import {
  useDeleteService,
  useReorderServices,
  useSaveService,
  useServices,
} from '../features/services/api';
import { ServiceForm } from '../features/services/ServiceForm';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatPrice } from '../utils/formatPrice';
import { moveItem } from '../utils/moveItem';

export function ServicesPage() {
  usePageMeta('Servicios | GEOCON', 'Panel de administración.');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const categories = useCategories();
  const services = useServices({ category, search: search.trim() });
  const save = useSaveService();
  const reorder = useReorderServices();
  const remove = useDeleteService();
  /** 'new' = creando; un servicio = editándolo. */
  const [editing, setEditing] = useState<Service | 'new' | null>(null);

  const list = services.data ?? [];
  // La API ya los entrega ordenados por categoría y orden manual.
  const groups = new Map<number, Service[]>();
  for (const service of list) {
    groups.set(service.categoryId, [...(groups.get(service.categoryId) ?? []), service]);
  }
  // Con una búsqueda activa la categoría está incompleta: no se puede reordenar.
  const canReorder = !search.trim() && !services.isPlaceholderData;
  const busy = save.isPending || reorder.isPending || remove.isPending;
  const loadError = categories.error ?? services.error;
  const actionError = save.error ?? reorder.error ?? remove.error;

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Servicios y precios</h1>
        <button
          type="button"
          onClick={() => setEditing('new')}
          disabled={!categories.data?.length}
          className={primaryButton}
        >
          Nuevo servicio
        </button>
      </header>

      {editing && categories.data && (
        <ServiceForm
          key={editing === 'new' ? 'new' : editing.id}
          service={editing === 'new' ? undefined : editing}
          categories={categories.data}
          onClose={() => setEditing(null)}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          Categoría
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className={inputClass}
          >
            <option value="">Todas</option>
            {categories.data?.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          Buscar
          <input
            type="search"
            value={search}
            maxLength={200}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Nombre, norma o descripción"
            className={inputClass}
          />
        </label>
      </div>

      <FieldError message={loadError?.message ?? actionError?.message} />
      {services.isLoading && <p>Cargando…</p>}
      {services.data?.length === 0 && <p>No hay servicios que mostrar.</p>}

      {[...groups].map(([categoryId, items]) => (
        <section key={categoryId} className="space-y-2">
          <h2 className="font-bold text-navy">{items[0]!.category.name}</h2>
          <ul className="divide-y divide-metal/40 rounded-xl border border-metal bg-white">
            {items.map((service, index) => (
              <li
                key={service.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <p className="font-semibold">
                    {service.name}
                    {!service.isActive && (
                      <span className="ml-2 text-sm text-red-700">Inactivo</span>
                    )}
                  </p>
                  <p className="text-sm text-steel">
                    {[formatPrice(service), service.unit, service.standard]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <RowActions
                  name={service.name}
                  isActive={service.isActive}
                  disabled={busy}
                  onUp={
                    canReorder && index > 0
                      ? () => reorder.mutate(moveItem(items, index, -1))
                      : undefined
                  }
                  onDown={
                    canReorder && index < items.length - 1
                      ? () => reorder.mutate(moveItem(items, index, 1))
                      : undefined
                  }
                  onEdit={() => setEditing(service)}
                  onToggle={() => save.mutate({ ...service, isActive: !service.isActive })}
                  onDelete={() => remove.mutate(service.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
