import { Link } from 'react-router';
import { accentCta, outlineCta, textLink } from '../components/styles';
import { usePublicProjects } from '../features/projects/api';
import { ProjectCard } from '../features/projects/ProjectCard';
import { StrataColumn } from '../features/services/StrataColumn';
import { usePublicSiteConfig } from '../features/site-config/api';
import { usePageMeta } from '../hooks/usePageMeta';

export function HomePage() {
  usePageMeta(
    'GEOCON Ingeniería y Arquitectura | Florencia, Caquetá',
    'Laboratorio de suelos, concretos y pavimentos, consultoría y diseños geotécnicos en Florencia, Caquetá.',
  );
  const config = usePublicSiteConfig().data;
  const featured = usePublicProjects({ featured: true, limit: 6 }).data?.data ?? [];
  const purpose = [
    ['Misión', config?.mission],
    ['Visión', config?.vision],
  ].filter((item): item is [string, string] => Boolean(item[1]));

  return (
    <>
      <section className="bg-navy py-14 text-white md:py-20">
        <div className="wrap-page grid items-center gap-12 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <h1 className="display text-[2rem] sm:text-4xl md:text-6xl">
              {config?.heroTitle ?? 'Conocemos el suelo antes de que construyas sobre él'}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-white/85">
              {config?.heroSubtitle ??
                'Laboratorio de suelos, concretos y pavimentos, consultoría y diseños geotécnicos en Florencia, Caquetá.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/servicios" className={accentCta}>
                Ver servicios
              </Link>
              <Link to="/contacto" className={outlineCta}>
                Contáctanos
              </Link>
            </div>
          </div>
          <StrataColumn />
        </div>
      </section>

      {config && config.highlights.length > 0 && (
        <section aria-label="Respaldo técnico" className="border-b border-metal/40 bg-white py-10">
          <dl className="wrap-page grid grid-cols-2 gap-8 md:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
            {config.highlights.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse justify-end">
                <dt>{label}</dt>
                <dd className="display text-3xl text-navy">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {config?.valueProposition && (
        <section className="wrap-page pt-16">
          <p className="max-w-3xl text-2xl leading-snug whitespace-pre-line text-navy">
            {config.valueProposition}
          </p>
        </section>
      )}

      {config && (config.aboutUs || purpose.length > 0 || config.values.length > 0) && (
        <section className="wrap-page grid gap-10 py-16 lg:grid-cols-2">
          <div>
            <h2 className="display text-3xl text-navy">Quiénes somos</h2>
            {config.aboutUs && (
              <p className="mt-4 max-w-prose leading-relaxed whitespace-pre-line">
                {config.aboutUs}
              </p>
            )}
            {config.values.length > 0 && (
              <>
                <h3 className="mt-8 font-bold text-navy">Nuestros valores</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {config.values.map((value) => (
                    <li key={value} className="rounded border border-steel/40 px-3 py-1">
                      {value}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className="space-y-8">
            {purpose.map(([title, text]) => (
              <div key={title} className="border-l-4 border-steel pl-5">
                <h3 className="display text-xl text-navy">{title}</h3>
                <p className="mt-2 max-w-prose leading-relaxed whitespace-pre-line">{text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="bg-white py-16">
          <div className="wrap-page">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="display text-3xl text-navy">Proyectos destacados</h2>
              <Link to="/proyectos" className={textLink}>
                Ver todos los proyectos
              </Link>
            </div>
            <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((project) => (
                <ProjectCard key={project.id} project={project} heading="h3" />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-steel py-14 text-white">
        <div className="wrap-page flex flex-wrap items-center justify-between gap-6">
          <div>
            <h2 className="display text-3xl">¿Necesitas un estudio o un ensayo?</h2>
            <p className="mt-2 max-w-xl">Cuéntanos sobre tu obra y te enviamos la cotización.</p>
          </div>
          <Link to="/contacto" className={accentCta}>
            Solicitar cotización
          </Link>
        </div>
      </section>
    </>
  );
}
