import { userCreateSchema, type UserCreateInput } from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useCreateUser } from './api';

export function UserForm({ onClose }: { onClose: () => void }) {
  const create = useCreateUser();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UserCreateInput>({
    resolver: zodResolver(userCreateSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  return (
    <form
      onSubmit={handleSubmit((input) => create.mutate(input, { onSuccess: onClose }))}
      noValidate
      className="space-y-3 rounded-xl border border-metal bg-white p-4"
    >
      <h2 className="font-bold text-navy">Nuevo administrador</h2>
      <label className="block">
        Nombre
        <input autoFocus className={inputClass} {...register('name')} />
        <FieldError message={errors.name?.message} />
      </label>
      <label className="block">
        Correo
        <input type="email" autoComplete="off" className={inputClass} {...register('email')} />
        <FieldError message={errors.email?.message} />
      </label>
      <label className="block">
        Contraseña
        <input
          type="password"
          autoComplete="new-password"
          className={inputClass}
          {...register('password')}
        />
        <FieldError message={errors.password?.message} />
      </label>
      <FieldError message={create.error?.message} />
      <div className="flex gap-2">
        <button type="submit" disabled={create.isPending} className={primaryButton}>
          {create.isPending ? 'Guardando…' : 'Crear'}
        </button>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
