import type { MediaType } from '@geocon/shared';

const startsWith = (buffer: Buffer, bytes: number[], offset = 0) =>
  bytes.every((byte, i) => buffer[offset + i] === byte);

const ascii = (buffer: Buffer, start: number, end: number) =>
  buffer.subarray(start, end).toString('latin1');

/**
 * Tipo real del archivo según sus primeros bytes. El `Content-Type` y la extensión
 * los controla el cliente, así que no sirven para decidir qué se acepta.
 */
export function detectFileType(buffer: Buffer): { mime: string; type: MediaType } | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', type: 'IMAGE' };
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: 'image/png', type: 'IMAGE' };
  }
  if (ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP') {
    return { mime: 'image/webp', type: 'IMAGE' };
  }
  if (startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3])) return { mime: 'video/webm', type: 'VIDEO' };
  if (ascii(buffer, 4, 8) === 'ftyp') {
    const mime = ascii(buffer, 8, 12) === 'qt  ' ? 'video/quicktime' : 'video/mp4';
    return { mime, type: 'VIDEO' };
  }
  return null;
}
