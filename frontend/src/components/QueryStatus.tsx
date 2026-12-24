/** Estado de carga o de error de una consulta del sitio público. */
export function QueryStatus({ error, retry }: { error: Error | null; retry: () => void }) {
  if (!error) {
    return (
      <p role="status" className="py-10 text-ink/70">
        Cargando…
      </p>
    );
  }
  return (
    <div role="alert" className="py-10">
      <p>No pudimos cargar esta información. Revisa tu conexión.</p>
      <button type="button" onClick={retry} className="mt-2 font-semibold text-steel underline">
        Volver a intentar
      </button>
    </div>
  );
}
