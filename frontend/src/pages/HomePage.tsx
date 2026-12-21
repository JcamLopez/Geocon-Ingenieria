import { usePageMeta } from '../hooks/usePageMeta';

export function HomePage() {
  usePageMeta(
    'GEOCON Ingeniería y Arquitectura | Florencia, Caquetá',
    'Laboratorio de suelos, concretos y pavimentos, consultoría y diseños geotécnicos en Florencia, Caquetá.',
  );

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-navy px-4 text-center text-white">
      <h1 className="text-3xl font-bold md:text-5xl">GEOCON Ingeniería y Arquitectura S.A.S</h1>
      <p className="max-w-xl">
        Laboratorio de suelos, concretos y pavimentos en Florencia, Caquetá.
      </p>
      <a
        href="https://wa.me/573125824848"
        className="rounded-lg bg-accent px-6 py-3 font-semibold text-ink"
      >
        Escríbenos por WhatsApp
      </a>
    </main>
  );
}
