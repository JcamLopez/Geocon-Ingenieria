const format = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

export const formatDateTime = (iso: string) => format.format(new Date(iso));
