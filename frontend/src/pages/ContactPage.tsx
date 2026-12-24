import { useSearchParams } from 'react-router';
import { PageHeader } from '../components/PageHeader';
import { accentCta } from '../components/styles';
import { ContactForm } from '../features/contact/ContactForm';
import { usePublicSiteConfig } from '../features/site-config/api';
import { ContactList } from '../features/site-config/ContactList';
import { SocialLinks } from '../features/site-config/SocialLinks';
import { usePageMeta } from '../hooks/usePageMeta';
import { whatsappUrl } from '../utils/whatsappUrl';

export function ContactPage() {
  usePageMeta(
    'Contacto | GEOCON Ingeniería y Arquitectura',
    'Solicita tu cotización de estudios de suelos y ensayos en Florencia, Caquetá.',
  );
  const [params] = useSearchParams();
  const service = params.get('servicio') ?? '';
  const config = usePublicSiteConfig().data;

  return (
    <>
      <PageHeader title="Contacto">Cuéntanos qué necesitas y te respondemos.</PageHeader>
      <div className="wrap-page grid gap-10 py-12 lg:grid-cols-[1.6fr_1fr]">
        <ContactForm key={service} service={service} />
        {config && (
          <aside className="h-fit space-y-5 border-t-4 border-accent bg-white p-6">
            <h2 className="display text-xl text-navy">Habla con nosotros</h2>
            {config.whatsappNumber && (
              <a
                href={whatsappUrl(config.whatsappNumber, config.whatsappMessage)}
                target="_blank"
                rel="noreferrer"
                className={`w-full ${accentCta}`}
              >
                Escribir por WhatsApp
              </a>
            )}
            <ContactList config={config} />
            <SocialLinks config={config} />
          </aside>
        )}
      </div>
      {config?.mapEmbedUrl && (
        <iframe
          src={config.mapEmbedUrl}
          title={`Mapa de ${config.companyName}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-96 w-full"
        />
      )}
    </>
  );
}
