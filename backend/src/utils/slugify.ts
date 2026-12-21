export function slugify(text: string) {
  return (
    text
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 110)
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

/** Añade sufijo numérico si el slug ya existe. */
export async function uniqueSlug(text: string, exists: (slug: string) => Promise<unknown>) {
  const base = slugify(text);
  let slug = base;
  for (let i = 2; await exists(slug); i++) slug = `${base}-${i}`;
  return slug;
}
