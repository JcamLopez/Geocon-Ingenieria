import {
  priceTypeSchema,
  serviceUpdateSchema,
  type AdminCategory,
  type PriceType,
  type Service,
  type ServiceFormValues,
  type ServiceUpdateInput,
} from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useSaveService } from './api';

const priceTypeLabels: Record<PriceType, string> = {
  FIXED: 'Precio fijo',
  FROM: 'Desde $X',
  QUOTE: 'Bajo cotización',
};

/** Campo numérico o lista vacíos → sin valor, para que el esquema muestre su mensaje. */
const toNumber = (value: unknown) =>
  value === '' || value === null || value === undefined ? undefined : Number(value);

interface Props {
  service?: Service;
  categories: AdminCategory[];
  onClose: () => void;
}

export function ServiceForm({ service, categories, onClose }: Props) {
  const save = useSaveService();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<ServiceFormValues, unknown, ServiceUpdateInput>({
    resolver: zodResolver(serviceUpdateSchema),
    defaultValues: service ?? { priceType: 'QUOTE', price: null, isActive: true },
  });
  const isQuote = useWatch({ control, name: 'priceType' }) === 'QUOTE';

  const onSubmit = handleSubmit((input) =>
    save.mutate({ ...input, id: service?.id }, { onSuccess: onClose }),
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="grid gap-3 rounded-xl border border-metal bg-white p-4 sm:grid-cols-2"
    >
      <h2 className="font-bold text-navy sm:col-span-2">
        {service ? 'Editar servicio' : 'Nuevo servicio'}
      </h2>

      <label className="block sm:col-span-2">
        Nombre
        <input autoFocus className={inputClass} {...register('name')} />
        <FieldError message={errors.name?.message} />
      </label>

      <label className="block">
        Categoría
        <select className={inputClass} {...register('categoryId', { setValueAs: toNumber })}>
          <option value="">Selecciona…</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <FieldError message={errors.categoryId?.message} />
      </label>

      <label className="block">
        Unidad
        <input placeholder="por muestra" className={inputClass} {...register('unit')} />
        <FieldError message={errors.unit?.message} />
      </label>

      <label className="block">
        Tipo de precio
        <select
          className={inputClass}
          {...register('priceType', {
            onChange: (event) => {
              if (event.target.value === 'QUOTE') setValue('price', null);
            },
          })}
        >
          {priceTypeSchema.options.map((type) => (
            <option key={type} value={type}>
              {priceTypeLabels[type]}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        Valor (COP)
        <input
          type="number"
          min="0"
          step="any"
          inputMode="decimal"
          readOnly={isQuote}
          placeholder={isQuote ? 'No aplica' : ''}
          className={`${inputClass} read-only:bg-surface`}
          {...register('price', { setValueAs: toNumber })}
        />
        <FieldError message={errors.price?.message} />
      </label>

      <label className="block sm:col-span-2">
        Norma de referencia
        <input placeholder="INV E-142" className={inputClass} {...register('standard')} />
        <FieldError message={errors.standard?.message} />
      </label>

      <label className="block sm:col-span-2">
        Descripción
        <textarea rows={3} className={inputClass} {...register('description')} />
        <FieldError message={errors.description?.message} />
      </label>

      <label className="block sm:col-span-2">
        Notas
        <input className={inputClass} {...register('notes')} />
        <FieldError message={errors.notes?.message} />
      </label>

      <label className="flex items-center gap-2 sm:col-span-2">
        <input type="checkbox" {...register('isActive')} />
        Activo (visible en el sitio)
      </label>

      <div className="space-y-2 sm:col-span-2">
        <FieldError message={save.error?.message} />
        <div className="flex gap-2">
          <button type="submit" disabled={save.isPending} className={primaryButton}>
            {save.isPending ? 'Guardando…' : 'Guardar'}
          </button>
          <button type="button" onClick={onClose} className={secondaryButton}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
