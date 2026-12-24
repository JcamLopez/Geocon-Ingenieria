import type { ProjectMedia } from '@geocon/shared';
import { useEffect, useRef, useState } from 'react';
import { cloudinaryUrl } from '../../utils/cloudinaryUrl';

const arrow =
  'absolute top-1/2 -translate-y-1/2 rounded-full bg-white/90 px-4 py-2 text-2xl text-ink';

/** `<dialog>` nativo: atrapa el foco y cierra con Escape sin código adicional. */
function Lightbox({
  photos,
  start,
  title,
  onClose,
}: {
  photos: ProjectMedia[];
  start: number;
  title: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(start);
  const photo = photos[index]!;
  const move = (step: number) => setIndex((index + step + photos.length) % photos.length);

  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label="Visor de fotos"
      onClose={onClose}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
      }}
      className="m-0 size-full max-h-none max-w-none bg-ink/95 p-4 text-white"
    >
      <figure className="flex size-full flex-col items-center justify-center gap-3">
        <img
          src={cloudinaryUrl(photo.url, 1920)}
          alt={photo.altText ?? `${title}, foto ${index + 1}`}
          className="min-h-0 max-w-full object-contain"
        />
        <figcaption className="text-center text-sm">
          {photo.caption && <span className="block">{photo.caption}</span>}
          Foto {index + 1} de {photos.length}
        </figcaption>
      </figure>
      <button
        type="button"
        onClick={() => ref.current?.close()}
        className="absolute top-3 right-3 rounded-md bg-white px-3 py-2 font-semibold text-ink"
      >
        Cerrar
      </button>
      {photos.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Foto anterior"
            className={`${arrow} left-3`}
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Foto siguiente"
            className={`${arrow} right-3`}
          >
            ›
          </button>
        </>
      )}
    </dialog>
  );
}

export function Gallery({ media, title }: { media: ProjectMedia[]; title: string }) {
  const [selected, setSelected] = useState<number | null>(null);
  const photos = media.filter((item) => item.type === 'IMAGE');
  const videos = media.filter((item) => item.type === 'VIDEO');

  return (
    <div className="space-y-6">
      {photos.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {photos.map((photo, index) => (
            <li key={photo.id}>
              <button
                type="button"
                onClick={() => setSelected(index)}
                className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-md bg-navy/10"
              >
                <img
                  src={cloudinaryUrl(photo.url, 600)}
                  alt={photo.altText ?? `${title}, foto ${index + 1}`}
                  loading="lazy"
                  className="size-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {videos.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {videos.map((video, index) => (
            <li key={video.id} className="aspect-video overflow-hidden rounded-md bg-ink">
              {video.source === 'EXTERNAL' ? (
                <iframe
                  src={video.url}
                  title={video.altText ?? `${title}, video ${index + 1}`}
                  loading="lazy"
                  allow="fullscreen; encrypted-media; picture-in-picture"
                  className="size-full"
                />
              ) : (
                <video
                  src={video.url}
                  poster={video.thumbnailUrl ?? undefined}
                  aria-label={video.altText ?? `${title}, video ${index + 1}`}
                  controls
                  preload="none"
                  className="size-full"
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {selected !== null && (
        <Lightbox
          photos={photos}
          start={selected}
          title={title}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
