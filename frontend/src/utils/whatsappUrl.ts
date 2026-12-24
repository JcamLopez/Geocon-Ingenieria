export function whatsappUrl(number: string, message?: string | null) {
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}
