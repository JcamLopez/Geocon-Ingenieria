import type { z } from 'zod';
import type { companyValuesSchema, highlightsSchema } from '../schemas/siteConfig.js';

export type Highlights = z.infer<typeof highlightsSchema>;
export type CompanyValues = z.infer<typeof companyValuesSchema>;
