import type { ReactNode } from 'react';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="bg-navy py-12 text-white md:py-16">
      <div className="wrap-page">
        <h1 className="display text-3xl md:text-5xl">{title}</h1>
        {children && <div className="mt-4 max-w-2xl text-lg text-white/85">{children}</div>}
      </div>
    </header>
  );
}
