import { useEffect } from 'react';

/** Actualiza el título y la meta descripción de index.html en cada página. */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description]);
}
