import {
  changePasswordSchema,
  userResetPasswordSchema,
  type ChangePasswordInput,
  type User,
  type UserResetPasswordInput,
} from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FieldError } from '../../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { useChangeOwnPassword, useResetPassword } from './api';

/** Restablece la contraseña de un ADMIN (solo SUPER_ADMIN). */
export function ResetPasswordForm({ user, onClose }: { user: User; onClose: () => void }) {
  const reset = useResetPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<UserResetPasswordInput>({
    resolver: zodResolver(userResetPasswordSchema),
    defaultValues: { newPassword: '' },
  });

  return (
    <form
      onSubmit={handleSubmit(({ newPassword }) =>
        reset.mutate({ id: user.id, newPassword }, { onSuccess: onClose }),
      )}
      noValidate
      className="space-y-3 rounded-xl border border-metal bg-white p-4"
    >
      <h2 className="font-bold text-navy">Restablecer contraseña de {user.name}</h2>
      <label className="block">
        Nueva contraseña
        <input
          type="password"
          autoFocus
          autoComplete="new-password"
          className={inputClass}
          {...register('newPassword')}
        />
        <FieldError message={errors.newPassword?.message} />
      </label>
      <FieldError message={reset.error?.message} />
      <div className="flex gap-2">
        <button type="submit" disabled={reset.isPending} className={primaryButton}>
          {reset.isPending ? 'Guardando…' : 'Restablecer'}
        </button>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/** Cambia la contraseña de quien tiene la sesión abierta. */
export function ChangePasswordForm({ onClose }: { onClose: () => void }) {
  const change = useChangeOwnPassword();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '' },
  });

  return (
    <form
      onSubmit={handleSubmit((input) => change.mutate(input, { onSuccess: onClose }))}
      noValidate
      className="space-y-3 rounded-xl border border-metal bg-white p-4"
    >
      <h2 className="font-bold text-navy">Cambiar mi contraseña</h2>
      <label className="block">
        Contraseña actual
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          className={inputClass}
          {...register('currentPassword')}
        />
        <FieldError message={errors.currentPassword?.message} />
      </label>
      <label className="block">
        Nueva contraseña
        <input
          type="password"
          autoComplete="new-password"
          className={inputClass}
          {...register('newPassword')}
        />
        <FieldError message={errors.newPassword?.message} />
      </label>
      <FieldError message={change.error?.message} />
      <div className="flex gap-2">
        <button type="submit" disabled={change.isPending} className={primaryButton}>
          {change.isPending ? 'Guardando…' : 'Cambiar contraseña'}
        </button>
        <button type="button" onClick={onClose} className={secondaryButton}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
