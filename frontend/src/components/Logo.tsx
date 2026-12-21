/** El JPG tiene fondo blanco: usarlo solo sobre superficies blancas. */
export function Logo({ className }: { className: string }) {
  return (
    <img src="/logo-geocon.jpg" alt="GEOCON Ingeniería y Arquitectura" className={className} />
  );
}
