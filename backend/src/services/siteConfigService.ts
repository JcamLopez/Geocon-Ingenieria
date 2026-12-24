import { companyValuesSchema, highlightsSchema, type SiteConfigInput } from '@geocon/shared';
import type { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError } from '../errors/AppError.js';

/** Los campos Json se validan al leer: uno dañado se descarta, no rompe la API. */
function toSiteConfig<T extends { values: Prisma.JsonValue; highlights: Prisma.JsonValue }>({
  id: _id,
  values,
  highlights,
  ...config
}: T & { id: number }) {
  return {
    ...config,
    values: companyValuesSchema.catch([]).parse(values ?? []),
    highlights: highlightsSchema.catch([]).parse(highlights ?? []),
  };
}

const notFound = () => new AppError(404, 'NOT_FOUND', 'Configuración del sitio no encontrada');

export async function getPublicSiteConfig() {
  const config = await prisma.siteConfig.findUnique({
    where: { id: 1 },
    omit: { contactRecipientEmail: true },
  });
  if (!config) throw notFound();
  return toSiteConfig(config);
}

export async function getSiteConfig() {
  const config = await prisma.siteConfig.findUnique({ where: { id: 1 } });
  if (!config) throw notFound();
  return toSiteConfig(config);
}

export async function updateSiteConfig(input: SiteConfigInput) {
  return toSiteConfig(
    await prisma.siteConfig.upsert({
      where: { id: 1 },
      update: input,
      create: { id: 1, ...input },
    }),
  );
}
