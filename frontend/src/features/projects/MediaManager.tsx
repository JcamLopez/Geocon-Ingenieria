import {
  MAX_FILES_PER_UPLOAD,
  MAX_IMAGE_BYTES,
  MAX_VIDEO_BYTES,
  type ProjectMedia,
} from '@geocon/shared';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { FieldError } from '../../components/FieldError';
import { dangerButton, inputClass, primaryButton, secondaryButton } from '../../components/styles';
import { cloudinaryUrl } from '../../utils/cloudinaryUrl';
import { moveItem } from '../../utils/moveItem';
import {
  useAddExternalMedia,
  useDeleteMedia,
  useReorderMedia,
  useUpdateMedia,
  useUploadMedia,
} from './api';

const ACCEPT = '.jpg,.jpeg,.png,.webp,.mp4,.webm,.mov';

/** Mismos límites que la API, para avisar antes de enviar. */
function checkFiles(files: File[]) {
  if (files.length > MAX_FILES_PER_UPLOAD)
    return `Máximo ${MAX_FILES_PER_UPLOAD} archivos por envío`;
  if (files.filter((file) => file.type.startsWith('video/')).length > 1) {
    return 'Solo puedes subir un video por envío';
  }
  for (const file of files) {
    const isVideo = file.type.startsWith('video/');
    if (file.size > (isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES)) {
      return `«${file.name}» supera los ${isVideo ? 50 : 10} MB. Para videos grandes usa un enlace de YouTube o Vimeo.`;
    }
  }
  return null;
}

function Thumbnail({ media }: { media: ProjectMedia }) {
  const src = media.type === 'IMAGE' ? media.url : media.thumbnailUrl;
  if (!src) {
    return (
      <span className="grid h-16 w-24 shrink-0 place-items-center rounded-lg bg-surface text-sm">
        Video
      </span>
    );
  }
  return (
    <img
      src={cloudinaryUrl(src, 200)}
      alt={media.altText ?? ''}
      loading="lazy"
      className="h-16 w-24 shrink-0 rounded-lg object-cover"
    />
  );
}

export function MediaManager({ projectId, media }: { projectId: number; media: ProjectMedia[] }) {
  const upload = useUploadMedia(projectId);
  const addExternal = useAddExternalMedia(projectId);
  const update = useUpdateMedia(projectId);
  const reorder = useReorderMedia(projectId);
  const remove = useDeleteMedia(projectId);
  const [fileError, setFileError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState('');

  const busy =
    upload.isPending ||
    addExternal.isPending ||
    update.isPending ||
    reorder.isPending ||
    remove.isPending;
  const actionError =
    upload.error ?? addExternal.error ?? update.error ?? reorder.error ?? remove.error;

  function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    const error = checkFiles(files);
    setFileError(error);
    if (files.length && !error) upload.mutate(files);
  }

  function onAddVideo(event: FormEvent) {
    event.preventDefault();
    addExternal.mutate({ url: videoUrl }, { onSuccess: () => setVideoUrl('') });
  }

  return (
    <section className="space-y-3 rounded-xl border border-metal bg-white p-4">
      <h2 className="font-bold text-navy">Galería</h2>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          Subir fotos o un video
          <input
            type="file"
            multiple
            accept={ACCEPT}
            disabled={busy}
            onChange={onFiles}
            className={inputClass}
          />
          <span className="text-sm text-steel">
            Fotos hasta 10 MB y un video hasta 50 MB por envío (JPG, PNG, WebP, MP4, WebM, MOV).
          </span>
        </label>

        <form onSubmit={onAddVideo} noValidate>
          <label className="block">
            Video de YouTube o Vimeo
            <input
              type="url"
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
              placeholder="https://www.youtube.com/watch?v=…"
              className={inputClass}
            />
          </label>
          <button
            type="submit"
            disabled={busy || !videoUrl.trim()}
            className={`mt-2 ${primaryButton}`}
          >
            Agregar video
          </button>
        </form>
      </div>

      {upload.isPending && <p role="status">Subiendo archivos… no cierres esta página.</p>}
      <FieldError message={fileError ?? actionError?.message} />
      {media.length === 0 && <p>Este proyecto aún no tiene fotos ni videos.</p>}

      <ul className="divide-y divide-metal/40">
        {media.map((item, index) => (
          <li key={item.id} className="flex flex-wrap items-center gap-3 py-3">
            <Thumbnail media={item} />
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-semibold">
                {item.type === 'IMAGE' ? 'Foto' : 'Video'}
                {item.isCover && <span className="ml-2 text-sm text-steel">Portada</span>}
              </p>
              <input
                aria-label={`Texto alternativo del medio ${index + 1}`}
                placeholder="Texto alternativo"
                maxLength={200}
                defaultValue={item.altText ?? ''}
                disabled={busy}
                onBlur={(event) => {
                  if (event.target.value.trim() !== (item.altText ?? '')) {
                    update.mutate({ mediaId: item.id, altText: event.target.value });
                  }
                }}
                className={inputClass}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy || item.isCover}
                onClick={() => update.mutate({ mediaId: item.id, isCover: true })}
                className={secondaryButton}
              >
                Portada
              </button>
              <button
                type="button"
                aria-label={`Subir medio ${index + 1}`}
                disabled={busy || index === 0}
                onClick={() => reorder.mutate(moveItem(media, index, -1))}
                className={secondaryButton}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`Bajar medio ${index + 1}`}
                disabled={busy || index === media.length - 1}
                onClick={() => reorder.mutate(moveItem(media, index, 1))}
                className={secondaryButton}
              >
                ↓
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  window.confirm('¿Eliminar este medio? No se puede deshacer.') &&
                  remove.mutate(item.id)
                }
                className={dangerButton}
              >
                Eliminar
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
