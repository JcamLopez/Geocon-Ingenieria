import type { AdminCategory } from '@geocon/shared';
import { useState } from 'react';
import { FieldError } from '../components/FieldError';
import { RowActions } from '../components/RowActions';
import { primaryButton } from '../components/styles';
import {
  useCategories,
  useDeleteCategory,
  useReorderCategories,
  useSaveCategory,
} from '../features/categories/api';
import { CategoryForm } from '../features/categories/CategoryForm';
import { usePageMeta } from '../hooks/usePageMeta';
import { moveItem } from '../utils/moveItem';

export function CategoriesPage() {
  usePageMeta('Categorías | GEOCON', 'Panel de administración.');
  const { data: categories = [], isLoading, error } = useCategories();
  const save = useSaveCategory();
  const reorder = useReorderCategories();
  const remove = useDeleteCategory();
  /** 'new' = creando; una categoría = editándola. */
  const [editing, setEditing] = useState<AdminCategory | 'new' | null>(null);
  const busy = save.isPending || reorder.isPending || remove.isPending;
  const actionError = save.error ?? reorder.error ?? remove.error;

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Categorías</h1>
        <button type="button" onClick={() => setEditing('new')} className={primaryButton}>
          Nueva categoría
        </button>
      </header>

      {editing && (
        <CategoryForm
          key={editing === 'new' ? 'new' : editing.id}
          category={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}

      <FieldError message={error?.message ?? actionError?.message} />
      {isLoading && <p>Cargando…</p>}
      {!isLoading && !error && categories.length === 0 && <p>Aún no hay categorías.</p>}

      <ul className="divide-y divide-metal/40 rounded-xl border border-metal bg-white empty:hidden">
        {categories.map((category, index) => {
          const inUse = category.serviceCount + category.projectCount > 0;
          return (
            <li key={category.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div>
                <p className="font-semibold">
                  {category.name}
                  {!category.isActive && (
                    <span className="ml-2 text-sm text-red-700">Inactiva</span>
                  )}
                </p>
                <p className="text-sm text-steel">
                  Servicios: {category.serviceCount} · Proyectos: {category.projectCount}
                </p>
              </div>
              <RowActions
                name={category.name}
                isActive={category.isActive}
                disabled={busy}
                onUp={index > 0 ? () => reorder.mutate(moveItem(categories, index, -1)) : undefined}
                onDown={
                  index < categories.length - 1
                    ? () => reorder.mutate(moveItem(categories, index, 1))
                    : undefined
                }
                onEdit={() => setEditing(category)}
                onToggle={() =>
                  save.mutate({
                    id: category.id,
                    name: category.name,
                    isActive: !category.isActive,
                  })
                }
                onDelete={inUse ? undefined : () => remove.mutate(category.id)}
                deleteHint="Tiene servicios o proyectos asociados"
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
