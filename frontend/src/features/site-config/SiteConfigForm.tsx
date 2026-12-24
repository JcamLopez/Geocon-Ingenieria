import {
  siteConfigSchema,
  type SiteConfig,
  type SiteConfigFormValues,
  type SiteConfigInput,
} from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useController, useFieldArray, useForm, type Control } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { dangerButton, inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useSaveSiteConfig } from './api';

type TextName = Exclude<keyof SiteConfigFormValues, 'values' | 'highlights'>;

interface Field {
  name: TextName;
  label: string;
  type?: 'email' | 'tel' | 'url';
  rows?: number;
  hint?: string;
}

const identity: Field[] = [
  { name: 'companyName', label: 'Nombre de la empresa' },
  { name: 'aboutUs', label: 'Quiénes somos', rows: 4 },
  { name: 'mission', label: 'Misión', rows: 3 },
  { name: 'vision', label: 'Visión', rows: 3 },
];

const hero: Field[] = [
  { name: 'heroTitle', label: 'Título principal' },
  { name: 'heroSubtitle', label: 'Subtítulo' },
  { name: 'valueProposition', label: 'Propuesta de valor', rows: 3 },
  { name: 'pricesDisclaimer', label: 'Nota legal de precios', hint: 'Precios no incluyen IVA' },
];

const contact: Field[] = [
  { name: 'phonePrimary', label: 'Teléfono principal', type: 'tel' },
  { name: 'phoneSecondary', label: 'Teléfono secundario', type: 'tel' },
  {
    name: 'whatsappNumber',
    label: 'Número de WhatsApp',
    type: 'tel',
    hint: 'Con indicativo: 57 312 582 4848',
  },
  { name: 'whatsappMessage', label: 'Mensaje predeterminado de WhatsApp' },
  { name: 'publicEmail', label: 'Correo público', type: 'email' },
  { name: 'address', label: 'Dirección' },
  { name: 'city', label: 'Ciudad' },
  { name: 'businessHours', label: 'Horario de atención' },
  { name: 'mapEmbedUrl', label: 'URL del mapa (para incrustar)', type: 'url' },
  { name: 'facebookUrl', label: 'Facebook', type: 'url' },
  { name: 'instagramUrl', label: 'Instagram', type: 'url' },
  { name: 'linkedinUrl', label: 'LinkedIn', type: 'url' },
  { name: 'youtubeUrl', label: 'YouTube', type: 'url' },
  { name: 'tiktokUrl', label: 'TikTok', type: 'url' },
];

const recipient: Field[] = [
  {
    name: 'contactRecipientEmail',
    label: 'Correo que recibe los mensajes del formulario',
    type: 'email',
    hint: 'No se muestra en el sitio público',
  },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-3 rounded-xl border border-metal bg-white p-4">
      <legend className="px-1 font-bold text-navy">{title}</legend>
      {children}
    </fieldset>
  );
}

/** Lista de textos; `useFieldArray` solo admite listas de objetos. */
function ValuesList({ control }: { control: Control<SiteConfigFormValues, unknown> }) {
  const { field, fieldState } = useController({ control, name: 'values' });
  const errors = fieldState.error as unknown as ({ message?: string } | undefined)[] | undefined;
  const values = field.value;

  return (
    <div className="space-y-2">
      <p>Valores</p>
      {values.map((value, index) => (
        <div key={index}>
          <div className="flex items-center gap-2">
            <input
              aria-label={`Valor ${index + 1}`}
              value={value}
              onChange={(event) =>
                field.onChange(values.map((v, i) => (i === index ? event.target.value : v)))
              }
              className={inputClass}
            />
            <button
              type="button"
              aria-label={`Quitar valor ${index + 1}`}
              onClick={() => field.onChange(values.filter((_, i) => i !== index))}
              className={dangerButton}
            >
              Quitar
            </button>
          </div>
          <FieldError message={errors?.[index]?.message} />
        </div>
      ))}
      <button
        type="button"
        onClick={() => field.onChange([...values, ''])}
        className={secondaryButton}
      >
        Añadir valor
      </button>
    </div>
  );
}

export function SiteConfigForm({ config }: { config: SiteConfig }) {
  const save = useSaveSiteConfig();
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<SiteConfigFormValues, unknown, SiteConfigInput>({
    resolver: zodResolver(siteConfigSchema),
    defaultValues: config,
  });
  const highlights = useFieldArray({ control, name: 'highlights' });

  // `reset` muestra los datos tal como quedaron guardados (p. ej. el WhatsApp sin espacios).
  const onSubmit = handleSubmit((input) =>
    save.mutate(input, { onSuccess: (saved) => reset(saved) }),
  );

  const render = (fields: Field[]) =>
    fields.map(({ name, label, type, rows, hint }) => (
      <label key={name} className="block">
        {label}
        {rows ? (
          <textarea rows={rows} className={inputClass} {...register(name)} />
        ) : (
          <input type={type ?? 'text'} className={inputClass} {...register(name)} />
        )}
        {hint && <span className="block text-sm text-steel">{hint}</span>}
        <FieldError message={errors[name]?.message} />
      </label>
    ));

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <Section title="Datos de la empresa e identidad">
        {render(identity)}
        <ValuesList control={control} />
      </Section>

      <Section title="Portada y cifras">
        {render(hero)}
        <div className="space-y-2">
          <p>Respaldo técnico (cifras y credenciales)</p>
          {highlights.fields.map((item, index) => (
            <div key={item.id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
              <div>
                <input
                  aria-label={`Etiqueta de la cifra ${index + 1}`}
                  placeholder="Años de experiencia"
                  className={inputClass}
                  {...register(`highlights.${index}.label`)}
                />
                <FieldError message={errors.highlights?.[index]?.label?.message} />
              </div>
              <div>
                <input
                  aria-label={`Valor de la cifra ${index + 1}`}
                  placeholder="15"
                  className={inputClass}
                  {...register(`highlights.${index}.value`)}
                />
                <FieldError message={errors.highlights?.[index]?.value?.message} />
              </div>
              <button
                type="button"
                aria-label={`Quitar cifra ${index + 1}`}
                onClick={() => highlights.remove(index)}
                className={`${dangerButton} sm:mt-1`}
              >
                Quitar
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => highlights.append({ label: '', value: '' })}
            className={secondaryButton}
          >
            Añadir cifra
          </button>
        </div>
      </Section>

      <Section title="Contacto y redes">{render(contact)}</Section>
      <Section title="Correo receptor de mensajes">{render(recipient)}</Section>

      <FieldError message={save.error?.message} />
      {save.isSuccess && !isDirty && (
        <p role="status" className="text-sm text-navy">
          Configuración guardada.
        </p>
      )}
      <button type="submit" disabled={save.isPending} className={primaryButton}>
        {save.isPending ? 'Guardando…' : 'Guardar cambios'}
      </button>
    </form>
  );
}
