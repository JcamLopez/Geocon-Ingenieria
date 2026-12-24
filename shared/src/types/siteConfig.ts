import type { z } from 'zod';
import type {
  companyValuesSchema,
  highlightsSchema,
  siteConfigSchema,
} from '../schemas/siteConfig.js';

export type Highlights = z.infer<typeof highlightsSchema>;
export type CompanyValues = z.infer<typeof companyValuesSchema>;
export type SiteConfigInput = z.infer<typeof siteConfigSchema>;
/** Valores del formulario, antes de que el esquema los normalice. */
export type SiteConfigFormValues = z.input<typeof siteConfigSchema>;

/** Respuesta del panel. */
export interface SiteConfig extends SiteConfigInput {
  updatedAt: string;
}

/** Respuesta pública: sin el correo receptor. */
export type PublicSiteConfig = Omit<SiteConfig, 'contactRecipientEmail'>;
