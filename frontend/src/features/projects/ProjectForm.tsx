import {
  projectUpdateSchema,
  type AdminCategory,
  type Project,
  type ProjectFormValues,
  type ProjectUpdateInput,
} from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useSaveProject } from './api';

/** Lista vacía → sin valor, para que el esquema muestre su mensaje. */
const toNumber = (value: unknown) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

interface Props {
  project?: Project;
  categories: AdminCategory[];
  onSaved: (project: Project) => void;
  onCancel: () => void;
}

export function ProjectForm({ project, categories, onSaved, onCancel }: Props) {
  const save = useSaveProject();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ProjectFormValues, unknown, ProjectUpdateInput>({
    resolver: zodResolver(projectUpdateSchema),
    defaultValues: project ?? {
      technicalSpecs: [],
      startDate: '',
      endDate: '',
      isOngoing: false,
      isPublished: false,
      isFeatured: false,
    },
  });
  const isOngoing = useWatch({ control, name: 'isOngoing' });
  const specs = useFieldArray({ control, name: 'technicalSpecs' });

  const onSubmit = handleSubmit((input) =>
    save.mutate({ ...input, id: project?.id }, { onSuccess: onSaved }),
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-3 rounded-xl border border-metal bg-white p-4 sm:grid-cols-2"
    >
      <label className="block sm:col-span-2">
        Título
        <input autoFocus className={inputClass} {...register('title')} />
        <FieldError message={errors.title?.message} />
      </label>

      <label className="block sm:col-span-2">
        Categoría
        <select className={inputClass} {...register('categoryId', { setValueAs: toNumber })}>
          <option value="">Selecciona…</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {category.isActive ? '' : ' (inactiva)'}
            </option>
          ))}
        </select>
        <FieldError message={errors.categoryId?.message} />
      </label>

      <label className="block sm:col-span-2">
        Descripción
        <textarea rows={6} className={inputClass} {...register('description')} />
        <FieldError message={errors.description?.message} />
      </label>

      <label className="block">
        Ubicación
        <input
          placeholder="Ej: Florencia, Caquetá"
          className={inputClass}
          {...register('location')}
        />
        <FieldError message={errors.location?.message} />
      </label>

      <label className="block">
        Cliente (opcional)
        <input className={inputClass} {...register('client')} />
        <FieldError message={errors.client?.message} />
      </label>

      <label className="block">
        Fecha de inicio
        <input type="month" className={inputClass} {...register('startDate')} />
        <FieldError message={errors.startDate?.message} />
      </label>

      <div>
        {!isOngoing && (
          <label className="block">
            Fecha de fin
            <input type="month" className={inputClass} {...register('endDate')} />
            <FieldError message={errors.endDate?.message} />
          </label>
        )}
        <label className="mt-2 flex items-center gap-2">
          <input type="checkbox" {...register('isOngoing')} />
          En ejecución
        </label>
      </div>

      <fieldset className="space-y-2 sm:col-span-2">
        <legend className="font-semibold">Ficha técnica</legend>
        <p className="text-sm text-steel">Opcional: agrega datos clave de la obra</p>
        {specs.fields.map((field, index) => (
          <div key={field.id} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
            <div>
              <input
                aria-label={`Etiqueta ${index + 1}`}
                placeholder="Ej: Profundidad"
                className={inputClass}
                {...register(`technicalSpecs.${index}.label`)}
              />
              <FieldError message={errors.technicalSpecs?.[index]?.label?.message} />
            </div>
            <div>
              <input
                aria-label={`Valor ${index + 1}`}
                placeholder="Ej: 12 metros"
                className={inputClass}
                {...register(`technicalSpecs.${index}.value`)}
              />
              <FieldError message={errors.technicalSpecs?.[index]?.value?.message} />
            </div>
            <div className="mt-1 flex gap-2 self-start">
              <button
                type="button"
                aria-label={`Subir fila ${index + 1}`}
                disabled={index === 0}
                onClick={() => specs.move(index, index - 1)}
                className={secondaryButton}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Bajar fila ${index + 1}`}
                disabled={index === specs.fields.length - 1}
                onClick={() => specs.move(index, index + 1)}
                className={secondaryButton}
              >
                ↓
              </button>
              <button
                type="button"
                aria-label={`Quitar fila ${index + 1}`}
                onClick={() => specs.remove(index)}
                className={secondaryButton}
              >
                ✕
              </button>
            </div>
          </div>
        ))}
        <FieldError message={errors.technicalSpecs?.message} />
        <button
          type="button"
          onClick={() => specs.append({ label: '', value: '' })}
          className={secondaryButton}
        >
          Añadir fila
        </button>
      </fieldset>

      {project && (
        <label className="flex items-center gap-2">
          <input type="checkbox" {...register('isPublished')} />
          Publicado (requiere al menos una foto o video)
        </label>
      )}

      <label className="flex items-center gap-2">
        <input type="checkbox" {...register('isFeatured')} />
        Destacado en el inicio
      </label>

      <div className="space-y-2 sm:col-span-2">
        <FieldError message={save.error?.message} />
        {save.isSuccess && project && <p role="status">Cambios guardados.</p>}
        <div className="flex gap-2">
          <button type="submit" disabled={save.isPending} className={primaryButton}>
            {save.isPending ? 'Guardando…' : 'Guardar'}
          </button>
          <button type="button" onClick={onCancel} className={secondaryButton}>
            Volver al listado
          </button>
        </div>
      </div>
    </form>
  );
}
