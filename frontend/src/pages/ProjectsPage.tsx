import type { ProjectListItem } from '@geocon/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { FieldError } from '../components/FieldError';
import { dangerButton, inputClass, primaryButton, secondaryButton } from '../components/styles';
import { useCategories } from '../features/categories/api';
import { useDeleteProject, usePatchProject, useProjects } from '../features/projects/api';
import { usePageMeta } from '../hooks/usePageMeta';
import { cloudinaryUrl } from '../utils/cloudinaryUrl';
import { formatDateRange } from '../utils/formatDateRange';

interface Filters {
  category: string;
  status: '' | 'published' | 'draft';
  featured: boolean;
  search: string;
  page: number;
}

function Cover({ project }: { project: ProjectListItem }) {
  const { cover } = project;
  const src = cover && (cover.type === 'IMAGE' ? cover.url : cover.thumbnailUrl);
  if (!src) {
    return (
      <span className="grid h-14 w-20 shrink-0 place-items-center bg-surface text-xs">
        Sin foto
      </span>
    );
  }
  return (
    <img
      src={cloudinaryUrl(src, 160)}
      alt=""
      loading="lazy"
      className="h-14 w-20 shrink-0 rounded-lg object-cover"
    />
  );
}

export function ProjectsPage() {
  usePageMeta('Proyectos | GEOCON', 'Panel de administración.');
  const [filters, setFilters] = useState<Filters>({
    category: '',
    status: '',
    featured: false,
    search: '',
    page: 1,
  });
  /** Cualquier cambio de filtro vuelve a la primera página. */
  const change = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, page: 1, ...patch }));

  const categories = useCategories();
  const projects = useProjects({
    ...filters,
    status: filters.status || undefined,
    search: filters.search.trim(),
    featured: filters.featured || undefined,
  });
  const patch = usePatchProject();
  const remove = useDeleteProject();
  const busy = patch.isPending || remove.isPending || projects.isPlaceholderData;

  const list = projects.data?.data ?? [];
  const meta = projects.data?.meta;
  const error = categories.error ?? projects.error ?? patch.error ?? remove.error;

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Proyectos</h1>
        <Link to="/admin/proyectos/nuevo" className={primaryButton}>
          Nuevo proyecto
        </Link>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          Categoría
          <select
            value={filters.category}
            onChange={(event) => change({ category: event.target.value })}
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
          Estado
          <select
            value={filters.status}
            onChange={(event) => change({ status: event.target.value as Filters['status'] })}
            className={inputClass}
          >
            <option value="">Todos</option>
            <option value="published">Publicados</option>
            <option value="draft">Borradores</option>
          </select>
        </label>
        <label className="block">
          Buscar
          <input
            type="search"
            value={filters.search}
            maxLength={200}
            onChange={(event) => change({ search: event.target.value })}
            placeholder="Título"
            className={inputClass}
          />
        </label>
        <label className="flex items-center gap-2 sm:col-span-3">
          <input
            type="checkbox"
            checked={filters.featured}
            onChange={(event) => change({ featured: event.target.checked })}
          />
          Solo destacados
        </label>
      </div>

      <FieldError message={error?.message} />
      {projects.isLoading && <p>Cargando…</p>}
      {projects.data && list.length === 0 && <p>No hay proyectos que mostrar.</p>}

      <ul className="divide-y divide-metal/40 rounded-xl border border-metal bg-white empty:hidden">
        {list.map((project) => (
          <li key={project.id} className="flex flex-wrap items-center gap-3 p-3">
            <Cover project={project} />
            <div className="min-w-0 flex-1 basis-60">
              <p className="font-semibold">
                <Link to={`/admin/proyectos/${project.id}`} className="text-navy underline">
                  {project.title}
                </Link>
              </p>
              <p className="text-sm text-steel">
                {[project.category.name, project.location, formatDateRange(project)].join(' · ')}
              </p>
              <p className="text-sm">
                <span className={project.isPublished ? 'text-navy' : 'text-red-700'}>
                  {project.isPublished ? 'Publicado' : 'Borrador'}
                </span>
                {project.isFeatured && <span className="ml-2 text-navy">★ Destacado</span>}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={`/admin/proyectos/${project.id}`} className={secondaryButton}>
                Editar
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={() => patch.mutate({ id: project.id, isPublished: !project.isPublished })}
                className={secondaryButton}
              >
                {project.isPublished ? 'Pasar a borrador' : 'Publicar'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => patch.mutate({ id: project.id, isFeatured: !project.isFeatured })}
                className={secondaryButton}
              >
                {project.isFeatured ? 'Quitar destacado' : 'Destacar'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  window.confirm(
                    `¿Eliminar «${project.title}»? También se borrarán sus fotos y videos.`,
                  ) && remove.mutate(project.id)
                }
                className={dangerButton}
              >
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>

      {meta && meta.totalPages > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={busy || meta.page <= 1}
            onClick={() => change({ page: meta.page - 1 })}
            className={secondaryButton}
          >
            Anterior
          </button>
          <span>
            Página {meta.page} de {meta.totalPages}
          </span>
          <button
            type="button"
            disabled={busy || meta.page >= meta.totalPages}
            onClick={() => change({ page: meta.page + 1 })}
            className={secondaryButton}
          >
            Siguiente
          </button>
        </nav>
      )}
    </>
  );
}
