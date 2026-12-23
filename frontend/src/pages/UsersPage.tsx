import type { User } from '@geocon/shared';
import { useState } from 'react';
import { FieldError } from '../components/FieldError';
import { primaryButton, secondaryButton } from '../components/styles';
import { useAuth } from '../context/AuthContext';
import { useSetUserStatus, useUsers } from '../features/users/api';
import { ChangePasswordForm, ResetPasswordForm } from '../features/users/PasswordForms';
import { ProfileForm } from '../features/users/ProfileForm';
import { UserForm } from '../features/users/UserForm';
import { usePageMeta } from '../hooks/usePageMeta';

type Panel = { kind: 'create' | 'own' | 'profile' } | { kind: 'reset'; user: User } | null;

const dateFormat = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' });

export function UsersPage() {
  usePageMeta('Usuarios | GEOCON', 'Panel de administración.');
  const { user: me } = useAuth();
  const { data: users = [], isLoading, error } = useUsers();
  const setStatus = useSetUserStatus();
  const [panel, setPanel] = useState<Panel>(null);
  const [notice, setNotice] = useState('');
  const isSuperAdmin = me?.role === 'SUPER_ADMIN';

  const open = (next: Panel) => {
    setNotice('');
    setPanel(next);
  };
  const close = () => setPanel(null);

  const toggle = (user: User) => {
    const verb = user.isActive ? 'desactivar' : 'activar';
    if (window.confirm(`¿Seguro que quieres ${verb} a «${user.name}»?`)) {
      setStatus.mutate({ id: user.id, isActive: !user.isActive });
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">Usuarios</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => open({ kind: 'profile' })}
            className={secondaryButton}
          >
            Mi perfil
          </button>
          <button type="button" onClick={() => open({ kind: 'own' })} className={secondaryButton}>
            Cambiar mi contraseña
          </button>
          <button type="button" onClick={() => open({ kind: 'create' })} className={primaryButton}>
            Nuevo administrador
          </button>
        </div>
      </header>

      {notice && (
        <p role="status" className="text-sm text-navy">
          {notice}
        </p>
      )}

      {panel?.kind === 'create' && <UserForm onClose={close} />}
      {panel?.kind === 'profile' && me && (
        <ProfileForm
          user={me}
          onClose={() => {
            close();
            setNotice('Tu perfil se actualizó.');
          }}
        />
      )}
      {panel?.kind === 'own' && (
        <ChangePasswordForm
          onClose={() => {
            close();
            setNotice('Tu contraseña se actualizó.');
          }}
        />
      )}
      {panel?.kind === 'reset' && (
        <ResetPasswordForm
          key={panel.user.id}
          user={panel.user}
          onClose={() => {
            close();
            setNotice(`Se restableció la contraseña de ${panel.user.name}.`);
          }}
        />
      )}

      <FieldError message={error?.message ?? setStatus.error?.message} />
      {isLoading && <p>Cargando…</p>}

      <ul className="divide-y divide-metal/40 rounded-xl border border-metal bg-white empty:hidden">
        {users.map((user) => (
          <li key={user.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
            <div>
              <p className="font-semibold">
                {user.name}
                <span className="ml-2 text-sm font-normal text-steel">
                  {user.role === 'SUPER_ADMIN' ? 'Superadministrador' : 'Administrador'}
                </span>
                {!user.isActive && <span className="ml-2 text-sm text-red-700">Inactivo</span>}
              </p>
              <p className="text-sm text-steel">
                {user.email} · Creado el {dateFormat.format(new Date(user.createdAt))}
              </p>
            </div>
            {isSuperAdmin && user.role === 'ADMIN' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => open({ kind: 'reset', user })}
                  className={secondaryButton}
                >
                  Restablecer contraseña
                </button>
                <button
                  type="button"
                  onClick={() => toggle(user)}
                  disabled={setStatus.isPending}
                  className={secondaryButton}
                >
                  {user.isActive ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
