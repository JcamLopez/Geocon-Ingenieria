import { FieldError } from '../components/FieldError';
import { useSiteConfig } from '../features/site-config/api';
import { SiteConfigForm } from '../features/site-config/SiteConfigForm';
import { usePageMeta } from '../hooks/usePageMeta';

export function SiteConfigPage() {
  usePageMeta('Configuración | GEOCON', 'Panel de administración.');
  const { data, isLoading, error } = useSiteConfig();

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Configuración del sitio</h1>
      <FieldError message={error?.message} />
      {isLoading && <p>Cargando…</p>}
      {data && <SiteConfigForm config={data} />}
    </>
  );
}
