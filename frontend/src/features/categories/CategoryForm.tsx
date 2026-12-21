import { categoryUpdateSchema, type AdminCategory, type CategoryUpdateInput } from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useSaveCategory } from './api';

interface Props {
  category?: AdminCategory;
  onClose: () => void;
}

export function CategoryForm({ category, onClose }: Props) {
  const save = useSaveCategory();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryUpdateInput>({
    resolver: zodResolver(categoryUpdateSchema),
    defaultValues: { name: category?.name ?? '', isActive: category?.isActive ?? true },
  });

  const onSubmit = handleSubmit((input) =>
    save.mutate({ ...input, id: category?.id }, { onSuccess: onClose }),
  );

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-3 rounded-xl border border-metal bg-white p-4"
    >
      <h2 className="font-bold text-navy">{category ? 'Editar categoría' : 'Nueva categoría'}</h2>
      <label className="block">
        Nombre
        <input autoFocus className={inputClass} {...register('name')} />
        <FieldError message={errors.name?.message} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" {...register('isActive')} />
        Activa (visible en el sitio)
      </label>
      <FieldError message={save.error?.message} />
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending} className={primaryButton}>
          {save.isPending ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
