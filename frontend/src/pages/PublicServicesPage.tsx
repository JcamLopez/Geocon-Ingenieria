import type { Service } from '@geocon/shared';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { QueryStatus } from '../components/QueryStatus';
import { textLink } from '../components/styles';
import { usePublicCategories } from '../features/categories/api';
import { usePublicServices } from '../features/services/api';
import { usePublicSiteConfig } from '../features/site-config/api';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatPrice } from '../utils/formatPrice';

function ServiceRow({ service }: { service: Service }) {
  return (
    <li className="grid gap-2 border-b border-metal/40 py-4 sm:grid-cols-[1fr_auto] sm:gap-8">
      <div>
        <h3 className="font-bold">{service.name}</h3>
        {service.description && <p className="mt-1 max-w-prose">{service.description}</p>}
        {service.standard && <p className="mt-1 text-sm text-ink/70">Norma: {service.standard}</p>}
        {service.notes && <p className="mt-1 text-sm text-ink/70">{service.notes}</p>}
      </div>
      <div className="flex items-baseline justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
        <p className="font-bold text-navy tabular-nums">
          {formatPrice(service)}
          {service.unit && <span className="font-normal text-ink/70"> {service.unit}</span>}
        </p>
        <Link
          to={`/contacto?servicio=${encodeURIComponent(service.name)}`}
          aria-label={`Cotizar ${service.name}`}
          className={textLink}
        >
          Cotizar
        </Link>
      </div>
    </li>
  );
}

export function PublicServicesPage() {
  usePageMeta(
    'Servicios y precios | GEOCON Ingeniería y Arquitectura',
    'Ensayos de suelos, concretos, agregados y mezclas asfálticas, consultoría y diseños en Florencia, Caquetá.',
  );
  const { hash } = useLocation();
  const services = usePublicServices();
  const categories = usePublicCategories();
  const disclaimer = usePublicSiteConfig().data?.pricesDisclaimer;
  const groups = (categories.data ?? [])
    .map((category) => ({
      ...category,
      services: services.data?.filter((service) => service.categoryId === category.id) ?? [],
    }))
    .filter((group) => group.services.length > 0);
  const ready = groups.length > 0;

  // Las secciones aparecen después de cargar: el navegador no puede saltar solo al ancla.
  useEffect(() => {
    if (ready && hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [ready, hash]);

  const loaded = services.data && categories.data;

  return (
    <>
      <PageHeader title="Servicios y precios">Elige un servicio y pide tu cotización.</PageHeader>
      {!loaded ? (
        <div className="wrap-page">
          <QueryStatus
            error={services.error ?? categories.error}
            retry={() => {
              void services.refetch();
              void categories.refetch();
            }}
          />
        </div>
      ) : !ready ? (
        <p className="wrap-page py-10">Pronto publicaremos nuestro catálogo de servicios.</p>
      ) : (
        <div className="wrap-page gap-12 py-10 lg:grid lg:grid-cols-[16rem_1fr]">
          <nav aria-label="Categorías" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0">
              {groups.map((group) => (
                <li key={group.id}>
                  <Link
                    to={`#${group.slug}`}
                    replace
                    className="block rounded border border-navy/30 px-3 py-1.5 text-sm font-semibold text-navy hover:bg-navy hover:text-white lg:rounded-none lg:border-0 lg:border-l-2 lg:py-2.5"
                  >
                    {group.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-8 space-y-12 lg:mt-0">
            {groups.map((group) => (
              <section key={group.id} id={group.slug} className="scroll-mt-24">
                <h2 className="display border-b-4 border-navy pb-2 text-2xl text-navy">
                  {group.name}
                </h2>
                <ul>
                  {group.services.map((service) => (
                    <ServiceRow key={service.id} service={service} />
                  ))}
                </ul>
              </section>
            ))}
            {disclaimer && <p className="text-sm text-ink/70">{disclaimer}</p>}
          </div>
        </div>
      )}
    </>
  );
}
