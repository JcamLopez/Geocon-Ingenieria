import { updateProfileSchema, type UpdateProfileInput, type User } from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useUpdateProfile } from './api';

export function ProfileForm({ user, onClose }: { user: User; onClose: () => void }) {
  const update = useUpdateProfile();
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: user.name, email: user.email, currentPassword: '' },
  });
  const email = useWatch({ control, name: 'email' });
  const emailChanged = email.trim().toLowerCase() !== user.email;

  const onSubmit = handleSubmit((input) => {
    if (emailChanged && !input.currentPassword) {
      setError('currentPassword', {
        message: 'Ingresa tu contraseña actual para cambiar el correo',
      });
      return;
    }
    update.mutate(
      { ...input, currentPassword: emailChanged ? input.currentPassword : undefined },
      { onSuccess: onClose },
    );
  });

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="space-y-3 rounded-xl border border-metal bg-white p-4"
    >
      <h2 className="font-bold text-navy">Mi perfil</h2>
      <label className="block">
        Nombre
        <input autoFocus className={inputClass} {...register('name')} />
        <FieldError message={errors.name?.message} />
      </label>
      <label className="block">
        Correo (usuario de acceso)
        <input type="email" className={inputClass} {...register('email')} />
        <FieldError message={errors.email?.message} />
      </label>
      {emailChanged && (
        <label className="block">
          Contraseña actual
          <input
            type="password"
            autoComplete="current-password"
            className={inputClass}
            {...register('currentPassword')}
          />
          <FieldError message={errors.currentPassword?.message} />
        </label>
      )}
      <FieldError message={update.error?.message} />
      <div className="flex gap-2">
        <button type="submit" disabled={update.isPending} className={primaryButton}>
          {update.isPending ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
