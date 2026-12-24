import type { ContactMessage } from '@geocon/shared';
import { Link, useNavigate, useParams } from 'react-router';
import { FieldError } from '../components/FieldError';
import { dangerButton, primaryButton, secondaryButton } from '../components/styles';
import { useDeleteMessage, useMessage, useSetMessageStatus } from '../features/messages/api';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatDateTime } from '../utils/formatDateTime';

/** `wa.me` exige el indicativo: a un celular colombiano (10 dígitos) se le antepone 57. */
function whatsappLink(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length === 10 ? `57${digits}` : digits}`;
}

function Detail({ message }: { message: ContactMessage }) {
  const navigate = useNavigate();
  const setStatus = useSetMessageStatus(message.id);
  const remove = useDeleteMessage(message.id);
  const busy = setStatus.isPending || remove.isPending;
  const back = () => navigate('/admin/mensajes');
  const whatsapp = message.phone && whatsappLink(message.phone);
  const subject = encodeURIComponent(`Re: ${message.subject ?? 'Tu mensaje a GEOCON'}`);

  const fields = [
    ['Correo', message.email],
    ['Teléfono', message.phone],
    ['Empresa', message.company],
    ['Servicio de interés', message.serviceInterest],
    ['Recibido', formatDateTime(message.createdAt)],
  ].filter((field): field is [string, string] => Boolean(field[1]));

  return (
    <>
      <article className="space-y-3 rounded-xl border border-metal bg-white p-4 wrap-anywhere">
        <h1 className="text-2xl font-bold text-navy">{message.name}</h1>
        {message.subject && <p className="font-semibold">{message.subject}</p>}
        <dl className="text-sm">
          {fields.map(([label, value]) => (
            <div key={label} className="flex flex-wrap gap-x-2">
              <dt className="text-steel">{label}:</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="whitespace-pre-wrap">{message.message}</p>
        <p className={`text-sm ${message.emailSent ? 'text-steel' : 'text-red-700'}`}>
          {message.emailSent
            ? 'Aviso enviado por correo.'
            : `No se envió el aviso por correo${message.emailError ? `: ${message.emailError}` : '.'}`}
        </p>
      </article>

      <FieldError message={setStatus.error?.message ?? remove.error?.message} />

      <div className="flex flex-wrap gap-2">
        <a href={`mailto:${message.email}?subject=${subject}`} className={primaryButton}>
          Responder por correo
        </a>
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className={secondaryButton}>
            Responder por WhatsApp
          </a>
        )}
        <button
          type="button"
          disabled={busy}
          // Al marcar como no leído se vuelve al listado.
          onClick={() =>
            setStatus.mutate(message.status === 'NEW' ? 'READ' : 'NEW', {
              onSuccess: (updated) => {
                if (updated.status === 'NEW') void back();
              },
            })
          }
          className={secondaryButton}
        >
          {message.status === 'NEW' ? 'Marcar como leído' : 'Marcar como no leído'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            setStatus.mutate(message.status === 'ARCHIVED' ? 'READ' : 'ARCHIVED', {
              onSuccess: back,
            })
          }
          className={secondaryButton}
        >
          {message.status === 'ARCHIVED' ? 'Desarchivar' : 'Archivar'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            window.confirm(`¿Eliminar el mensaje de «${message.name}»?`) &&
            remove.mutate(undefined, { onSuccess: back })
          }
          className={dangerButton}
        >
          Eliminar
        </button>
      </div>
    </>
  );
}

export function MessageDetailPage() {
  usePageMeta('Mensaje | GEOCON', 'Panel de administración.');
  const id = Number(useParams().id);
  const { data, isLoading, error } = useMessage(id);

  return (
    <>
      <Link to="/admin/mensajes" className="text-navy underline">
        ← Volver a mensajes
      </Link>
      <FieldError message={error?.message} />
      {isLoading && <p>Cargando…</p>}
      {data && <Detail key={data.id} message={data} />}
    </>
  );
}
