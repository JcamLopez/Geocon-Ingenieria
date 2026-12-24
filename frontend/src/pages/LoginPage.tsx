import { loginSchema, type LoginInput } from '@geocon/shared';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate, useSearchParams } from 'react-router';
import { Logo } from '../components/Logo';
import { inputClass } from '../components/styles';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';

export function LoginPage() {
  usePageMeta('Ingresar | GEOCON', 'Acceso al panel de administración.');
  const { user, login } = useAuth();
  const [params] = useSearchParams();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  // Solo rutas internas del panel como destino.
  const next = params.get('next');
  if (user) return <Navigate to={next?.startsWith('/admin') ? next : '/admin'} replace />;

  const onSubmit = handleSubmit(async (input) => {
    try {
      await login(input);
    } catch (error) {
      setError('root', { message: (error as Error).message });
    }
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-navy px-4">
      <form
        onSubmit={onSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6"
      >
        <header className="space-y-3 text-center">
          <Logo className="mx-auto h-20 w-auto" />
          <h1 className="text-xl font-bold text-navy">Panel de administración</h1>
        </header>

        <label className="block">
          Correo
          <input
            type="email"
            autoComplete="username"
            className={inputClass}
            {...register('email')}
          />
          {errors.email && <span className="text-sm text-red-700">{errors.email.message}</span>}
        </label>

        <label className="block">
          Contraseña
          <input
            type="password"
            autoComplete="current-password"
            className={inputClass}
            {...register('password')}
          />
          {errors.password && (
            <span className="text-sm text-red-700">{errors.password.message}</span>
          )}
        </label>

        {errors.root && (
          <p role="alert" className="text-sm text-red-700">
            {errors.root.message}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-accent px-4 py-2 font-semibold text-ink disabled:opacity-60"
        >
          {isSubmitting ? 'Ingresando…' : 'Ingresar'}
        </button>
      </form>
    </main>
  );
}
