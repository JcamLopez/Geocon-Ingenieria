import { zodResolver } from '@hookform/resolvers/zod';
import { contactMessageSchema, type ContactMessageInput } from '@geocon/shared';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { FieldError } from '../../components/FieldError';
import { accentCta, inputClass, textLink } from '../../components/styles';
import { ApiError } from '../../services/api';
import { usePublicServices } from '../services/api';
import { useSendMessage } from './api';

type FormValues = z.input<typeof contactMessageSchema>;

const fields = [
  { name: 'name', label: 'Nombre', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'Correo', type: 'email', autoComplete: 'email' },
  { name: 'phone', label: 'Teléfono (opcional)', type: 'tel', autoComplete: 'tel' },
  { name: 'company', label: 'Empresa (opcional)', type: 'text', autoComplete: 'organization' },
] as const;

export function ContactForm({ service }: { service: string }) {
  const services = usePublicServices();
  const send = useSendMessage();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues, unknown, ContactMessageInput>({
    resolver: zodResolver(contactMessageSchema),
    defaultValues: { serviceInterest: service },
  });

  if (send.isSuccess) {
    return (
      <div role="status" className="rounded-md border-l-4 border-accent bg-white p-6">
        <h2 className="display text-2xl text-navy">Mensaje enviado</h2>
        <p className="mt-2">Recibimos tu solicitud y te contactaremos pronto.</p>
        <button
          type="button"
          onClick={() => {
            reset({ serviceInterest: '' });
            send.reset();
          }}
          className={`mt-4 ${textLink}`}
        >
          Enviar otro mensaje
        </button>
      </div>
    );
  }

  // Las opciones se pintan antes de montar el select para que respete el servicio preseleccionado.
  const names = [...new Set(services.data?.map((item) => item.name))];
  const tooMany = send.error instanceof ApiError && send.error.status === 429;

  return (
    <form
      onSubmit={handleSubmit((values) => send.mutate(values))}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
    >
      {fields.map(({ name, label, ...input }) => (
        <label key={name} className="block font-semibold">
          {label}
          <input
            {...register(name)}
            {...input}
            aria-invalid={!!errors[name]}
            className={inputClass}
          />
          <FieldError message={errors[name]?.message} />
        </label>
      ))}
      <label className="block font-semibold sm:col-span-2">
        Servicio de interés (opcional)
        {services.isPending ? (
          <select key="loading" disabled className={inputClass}>
            <option>Cargando servicios…</option>
          </select>
        ) : (
          <select key="ready" {...register('serviceInterest')} className={inputClass}>
            <option value="">Sin definir</option>
            {names.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
      </label>
      <label className="block font-semibold sm:col-span-2">
        Asunto (opcional)
        <input {...register('subject')} className={inputClass} />
        <FieldError message={errors.subject?.message} />
      </label>
      <label className="block font-semibold sm:col-span-2">
        Mensaje
        <textarea
          {...register('message')}
          rows={6}
          aria-invalid={!!errors.message}
          className={inputClass}
        />
        <FieldError message={errors.message?.message} />
      </label>

      {/* Honeypot: fuera de la vista y del orden de tabulación. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label>
          Sitio web
          <input {...register('website')} tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="sm:col-span-2">
        <label className="flex gap-3">
          <input
            type="checkbox"
            {...register('acceptsDataPolicy')}
            className="mt-1 size-5 shrink-0"
          />
          <span>
            Autorizo el tratamiento de mis datos personales para responder esta solicitud (Ley 1581
            de 2012).
          </span>
        </label>
        <FieldError message={errors.acceptsDataPolicy?.message} />
      </div>

      {send.error && (
        <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800 sm:col-span-2">
          {tooMany
            ? 'Ya recibimos varios mensajes desde tu conexión. Espera 15 minutos o escríbenos por WhatsApp.'
            : `No pudimos enviar tu mensaje: ${send.error.message}. Inténtalo de nuevo.`}
        </p>
      )}
      <button
        type="submit"
        disabled={send.isPending}
        className={`${accentCta} sm:col-span-2 disabled:opacity-60`}
      >
        {send.isPending ? 'Enviando…' : 'Enviar mensaje'}
      </button>
    </form>
  );
}
