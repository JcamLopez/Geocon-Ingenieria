import type { ProjectListItem } from '@geocon/shared';
import { Link } from 'react-router';
import { cloudinaryUrl } from '../../utils/cloudinaryUrl';
import { formatDateRange } from '../../utils/formatDateRange';

export function ProjectCard({
  project,
  heading: Heading = 'h2',
}: {
  project: ProjectListItem;
  heading?: 'h2' | 'h3';
}) {
  const { cover } = project;
  const src = cover && (cover.type === 'IMAGE' ? cover.url : cover.thumbnailUrl);
  return (
    <article className="relative flex flex-col">
      <div className="aspect-[4/3] overflow-hidden rounded-md bg-navy/10">
        {src ? (
          <img
            src={cloudinaryUrl(src, 800)}
            alt={cover.altText ?? project.title}
            loading="lazy"
            className="size-full object-cover"
          />
        ) : (
          <div className="stratum-clay size-full" />
        )}
      </div>
      <p className="mt-3 text-sm font-semibold text-steel">{project.category.name}</p>
      <Heading className="display mt-1 text-xl text-navy">
        {/* El enlace cubre toda la tarjeta. */}
        <Link
          to={`/proyectos/${project.slug}`}
          className="after:absolute after:inset-0 hover:underline"
        >
          {project.title}
        </Link>
      </Heading>
      <p className="mt-1 text-sm">{project.location}</p>
      <p className="text-sm text-ink/70">{formatDateRange(project)}</p>
      <p className="mt-2 text-ink/80">{project.excerpt}</p>
    </article>
  );
}
