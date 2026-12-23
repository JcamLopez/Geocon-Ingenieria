/** Pide a Cloudinary formato y calidad automáticos y un ancho máximo. Otras URLs no cambian. */
export function cloudinaryUrl(url: string, width: number) {
  return url.replace('/upload/', `/upload/f_auto,q_auto,w_${width},c_limit/`);
}
