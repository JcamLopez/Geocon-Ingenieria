import { Link } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { accentCta } from '../components/styles';
import { usePageMeta } from '../hooks/usePageMeta';

export function NotFoundPage({
  title = 'Página no encontrada',
  back = '/',
  backLabel = 'Volver al inicio',
}) {
  usePageMeta(`${title} | GEOCON`, 'La página que buscas no existe o ya no está disponible.');
  return (
    <>
      <PageHeader title={title}>
        Puede que el enlace haya cambiado o ya no esté publicado.
      </PageHeader>
      <div className="wrap-page py-12">
        <Link to={back} className={accentCta}>
          {backLabel}
        </Link>
      </div>
    </>
  );
}
