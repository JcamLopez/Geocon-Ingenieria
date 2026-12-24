import type { PublicSiteConfig } from '@geocon/shared';

/** Datos de contacto que tengan valor. Nunca incluye el correo receptor del formulario. */
export function ContactList({ config }: { config: PublicSiteConfig }) {
  const phones = [config.phonePrimary, config.phoneSecondary].filter((phone) => phone !== null);
  return (
    <dl className="space-y-3">
      {phones.length > 0 && (
        <div>
          <dt className="text-sm opacity-70">Teléfonos</dt>
          {phones.map((phone) => (
            <dd key={phone}>
              <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="underline">
                {phone}
              </a>
            </dd>
          ))}
        </div>
      )}
      {config.publicEmail && (
        <div>
          <dt className="text-sm opacity-70">Correo</dt>
          <dd className="break-words">
            <a href={`mailto:${config.publicEmail}`} className="underline">
              {config.publicEmail}
            </a>
          </dd>
        </div>
      )}
      {(config.address || config.city) && (
        <div>
          <dt className="text-sm opacity-70">Dirección</dt>
          {config.address && <dd>{config.address}</dd>}
          {config.city && <dd>{config.city}</dd>}
        </div>
      )}
      {config.businessHours && (
        <div>
          <dt className="text-sm opacity-70">Horario</dt>
          <dd>{config.businessHours}</dd>
        </div>
      )}
    </dl>
  );
}
