import type { MessageStatus } from '@geocon/shared';
import { useState } from 'react';
import { Link } from 'react-router';
import { FieldError } from '../components/FieldError';
import { inputClass, primaryButton, secondaryButton } from '../components/styles';
import { useMessages } from '../features/messages/api';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatDateTime } from '../utils/formatDateTime';

const tabs: { status?: MessageStatus; label: string }[] = [
  { label: 'Todos' },
  { status: 'NEW', label: 'Sin leer' },
  { status: 'READ', label: 'Leídos' },
  { status: 'ARCHIVED', label: 'Archivados' },
];

export function MessagesPage() {
  usePageMeta('Mensajes | GEOCON', 'Panel de administración.');
  const [status, setStatus] = useState<MessageStatus>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const messages = useMessages({ status, search: search.trim(), page });

  const list = messages.data?.data ?? [];
  const meta = messages.data?.meta;

  return (
    <>
      <h1 className="text-2xl font-bold text-navy">Mensajes</h1>

      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button
            key={tab.label}
            type="button"
            aria-pressed={status === tab.status}
            onClick={() => {
              setStatus(tab.status);
              setPage(1);
            }}
            className={status === tab.status ? primaryButton : secondaryButton}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <label className="block">
        Buscar
        <input
          type="search"
          value={search}
          maxLength={200}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Nombre o correo"
          className={inputClass}
        />
      </label>

      <FieldError message={messages.error?.message} />
      {messages.isLoading && <p>Cargando…</p>}
      {messages.data && list.length === 0 && <p>No hay mensajes que mostrar.</p>}

      <ul className="divide-y divide-metal/40 rounded-xl border border-metal bg-white empty:hidden">
        {list.map((message) => {
          const isNew = message.status === 'NEW';
          return (
            <li key={message.id}>
              <Link
                to={`/admin/mensajes/${message.id}`}
                className={`block p-3 ${isNew ? 'border-l-4 border-accent' : ''}`}
              >
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className={isNew ? 'font-bold text-navy' : 'text-navy'}>
                    {message.name}
                    {isNew && <span className="ml-2 text-sm">Sin leer</span>}
                  </span>
                  <span className="text-sm text-steel">{formatDateTime(message.createdAt)}</span>
                </p>
                <p className="truncate text-sm">{message.subject ?? message.message}</p>
                {!message.emailSent && (
                  <p className="text-sm text-red-700">No se envió el correo de aviso</p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      {meta && meta.totalPages > 1 && (
        <nav aria-label="Paginación" className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={messages.isPlaceholderData || meta.page <= 1}
            onClick={() => setPage(meta.page - 1)}
            className={secondaryButton}
          >
            Anterior
          </button>
          <span>
            Página {meta.page} de {meta.totalPages}
          </span>
          <button
            type="button"
            disabled={messages.isPlaceholderData || meta.page >= meta.totalPages}
            onClick={() => setPage(meta.page + 1)}
            className={secondaryButton}
          >
            Siguiente
          </button>
        </nav>
      )}
    </>
  );
}
