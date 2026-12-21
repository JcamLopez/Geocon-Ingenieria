import { z } from 'zod';

/** Cifras y credenciales de respaldo técnico (SiteConfig.highlights). */
export const highlightsSchema = z.array(
  z.object({ label: z.string().min(1).max(100), value: z.string().min(1).max(100) }),
);

/** Valores institucionales (SiteConfig.values). */
export const companyValuesSchema = z.array(z.string().min(1).max(100));
