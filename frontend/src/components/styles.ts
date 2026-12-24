/** Clases compartidas del panel. */
export const inputClass = 'mt-1 w-full rounded-lg border border-metal bg-white px-3 py-2';

const button = 'rounded-lg border px-3 py-2 text-sm font-semibold disabled:opacity-40';

export const primaryButton = `${button} border-accent bg-accent text-ink`;
export const secondaryButton = `${button} border-navy text-navy`;
export const dangerButton = `${button} border-red-700 text-red-700`;

/** Botones y enlaces del sitio público. */
const cta = 'inline-flex items-center justify-center rounded-md px-5 py-3 font-semibold';

export const accentCta = `${cta} bg-accent text-ink hover:brightness-105`;
export const outlineCta = `${cta} border border-current hover:bg-current/10`;
export const textLink = 'font-semibold text-steel underline underline-offset-4 hover:text-navy';
