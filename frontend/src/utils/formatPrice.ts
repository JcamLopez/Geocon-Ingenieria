import type { Service } from '@geocon/shared';

export function formatPrice({ priceType, price, currency }: Service) {
  if (priceType === 'QUOTE' || price === null) return 'Bajo cotización';
  const value = new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(price);
  return priceType === 'FROM' ? `Desde ${value}` : value;
}
