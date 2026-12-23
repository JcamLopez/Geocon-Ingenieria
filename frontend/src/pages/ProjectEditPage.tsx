import { Link, useNavigate, useParams } from 'react-router';
import { FieldError } from '../components/FieldError';
import { useCategories } from '../features/categories/api';
import { MediaManager } from '../features/projects/MediaManager';
import { ProjectForm } from '../features/projects/ProjectForm';
import { useProject } from '../features/projects/api';
import { usePageMeta } from '../hooks/usePageMeta';

const LIST = '/admin/proyectos';

export function ProjectEditPage() {
  usePageMeta('Proyecto | GEOCON', 'Panel de administración.');
  const navigate = useNavigate();
  // Sin :id (ruta /nuevo) se está creando.
  const param = useParams().id;
  const id = param === undefined ? undefined : Number(param);
  const categories = useCategories();
  // El id 0 nunca existe: la consulta solo se usa al editar.
  const project = useProject(id ?? 0);
  const editing = id !== undefined;
  const ready = categories.data && (!editing || project.data);

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">
          {editing ? 'Editar proyecto' : 'Nuevo proyecto'}
        </h1>
        <Link to={LIST} className="font-semibold text-navy underline">
          ← Proyectos
        </Link>
      </header>

      <FieldError
        message={categories.error?.message ?? (editing ? project.error?.message : undefined)}
      />
      {!ready && !categories.error && !project.error && <p>Cargando…</p>}

      {ready && (
        <ProjectForm
          key={project.data?.id ?? 'new'}
          project={editing ? project.data : undefined}
          categories={categories.data!}
          // Al crear se pasa a la edición para poder subir las fotos.
          onSaved={(saved) => !editing && navigate(`${LIST}/${saved.id}`, { replace: true })}
          onCancel={() => navigate(LIST)}
        />
      )}

      {editing && project.data && (
        <MediaManager projectId={project.data.id} media={project.data.media} />
      )}
      {!editing && ready && <p>Guarda el proyecto para agregar fotos y videos.</p>}
    </>
  );
}
