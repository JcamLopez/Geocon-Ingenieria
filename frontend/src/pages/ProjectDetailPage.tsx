import type { Project } from '@geocon/shared';
import { Link, useParams } from 'react-router';
import { QueryStatus } from '../components/QueryStatus';
import { accentCta, textLink } from '../components/styles';
import { usePublicProject } from '../features/projects/api';
import { Gallery } from '../features/projects/Gallery';
import { usePageMeta } from '../hooks/usePageMeta';
import { ApiError } from '../services/api';
import { formatDateRange } from '../utils/formatDateRange';
import { NotFoundPage } from './NotFoundPage';

function Detail({ project }: { project: Project }) {
  usePageMeta(`${project.title} | GEOCON`, project.excerpt);
  const facts = [
    ...(project.client ? [{ label: 'Cliente', value: project.client }] : []),
    { label: 'Ubicación', value: project.location },
    { label: 'Ejecución', value: formatDateRange(project) },
    { label: 'Categoría', value: project.category.name },
  ];

  return (
    <article>
      <header className="bg-navy py-12 text-white md:py-16">
        <div className="wrap-page">
          <Link to="/proyectos" className="underline underline-offset-4">
            Volver a proyectos
          </Link>
          <h1 className="display mt-4 text-3xl md:text-5xl">{project.title}</h1>
          <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(({ label, value }) => (
              <div key={label} className="border-t border-white/30 pt-2">
                <dt className="text-sm text-white/70">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      <div
        className={`wrap-page grid gap-10 py-12 ${project.technicalSpecs.length > 0 ? 'lg:grid-cols-[1.5fr_1fr]' : ''}`}
      >
        <p className="max-w-prose text-lg leading-relaxed whitespace-pre-line">
          {project.description}
        </p>
        {project.technicalSpecs.length > 0 && (
          <table className="h-fit w-full border-t-4 border-accent bg-white text-left">
            <caption className="display mb-3 text-left text-xl text-navy">Ficha técnica</caption>
            <tbody>
              {project.technicalSpecs.map(({ label, value }, index) => (
                <tr key={index} className="border-b border-metal/40 align-top">
                  <th scope="row" className="w-2/5 p-3 font-semibold">
                    {label}
                  </th>
                  <td className="p-3 break-words">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {project.media.length > 0 && (
        <section className="wrap-page pb-12">
          <h2 className="display mb-5 text-2xl text-navy">Galería</h2>
          <Gallery media={project.media} title={project.title} />
        </section>
      )}

      <div className="wrap-page flex flex-wrap items-center gap-5 pb-16">
        <Link to="/contacto" className={accentCta}>
          Solicitar cotización
        </Link>
        <Link to={`/proyectos?categoria=${project.category.slug}`} className={textLink}>
          Más proyectos de {project.category.name}
        </Link>
      </div>
    </article>
  );
}

export function ProjectDetailPage() {
  const { slug = '' } = useParams();
  const project = usePublicProject(slug);

  if (project.data) return <Detail project={project.data} />;
  if (project.error instanceof ApiError && project.error.status === 404) {
    return (
      <NotFoundPage
        title="Proyecto no encontrado"
        back="/proyectos"
        backLabel="Volver a proyectos"
      />
    );
  }
  return (
    <div className="wrap-page">
      <QueryStatus error={project.error} retry={() => void project.refetch()} />
    </div>
  );
}
