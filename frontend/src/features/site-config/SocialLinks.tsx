import type { PublicSiteConfig } from '@geocon/shared';

const networks = [
  ['facebookUrl', 'Facebook'],
  ['instagramUrl', 'Instagram'],
  ['linkedinUrl', 'LinkedIn'],
  ['youtubeUrl', 'YouTube'],
  ['tiktokUrl', 'TikTok'],
] as const;

export function SocialLinks({ config }: { config: PublicSiteConfig }) {
  const links = networks.filter(([key]) => config[key]);
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {links.map(([key, name]) => (
        <li key={key}>
          <a href={config[key]!} target="_blank" rel="noreferrer" className="underline">
            {name}
          </a>
        </li>
      ))}
    </ul>
  );
}
