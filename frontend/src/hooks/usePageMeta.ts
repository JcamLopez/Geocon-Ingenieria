import { useEffect } from 'react';

/** Actualiza el título, la meta descripción y Open Graph de index.html en cada página. */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    const set = (selector: string, value: string) =>
      document.querySelector(selector)?.setAttribute('content', value);
    set('meta[name="description"]', description);
    set('meta[property="og:title"]', title);
    set('meta[property="og:description"]', description);
  }, [title, description]);
}
