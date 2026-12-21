import { companyValuesSchema } from '@geocon/shared';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import '../src/config/env.js';

const prisma = new PrismaClient();

const seedEnv = z
  .object({
    SUPER_ADMIN_EMAIL: z.email(),
    SUPER_ADMIN_PASSWORD: z.string().min(12),
    SUPER_ADMIN_NAME: z.string().min(1).default('Desarrollador'),
  })
  .parse(process.env);

const siteConfig = {
  companyName: 'GEOCON INGENIERÍA Y ARQUITECTURA S.A.S',
  city: 'Florencia, Caquetá, Colombia',
  aboutUs:
    'GEOCON INGENIERÍA Y ARQUITECTURA S.A.S es una empresa familiar con sólida experiencia en consultorías, diseños geotécnicos y arquitectura. Contamos con un laboratorio especializado en suelos, concretos y pavimentos, ofreciendo soluciones técnicas de alta calidad para el desarrollo de proyectos de ingeniería civil.',
  mission:
    'Trabajamos junto a entidades constructoras brindando soluciones a problemas relacionados con terrenos y materiales, garantizando control de calidad y aportando al desarrollo de las construcciones civiles.',
  vision:
    'Ser el laboratorio de suelos y consultoría más confiable y reconocido del país, con soluciones prácticas y económicas para el estudio y control de obras.',
  values: companyValuesSchema.parse([
    'Respeto',
    'Responsabilidad',
    'Trabajo en equipo',
    'Compromiso institucional',
  ]),
  phonePrimary: '312 582 4848',
  phoneSecondary: '321 499 9793',
  whatsappNumber: '573125824848',
  // PENDIENTE: confirmar con el cliente si es "geocon" o "geoecon".
  contactRecipientEmail: 'geoeconingenieriasas@gmail.com',
  // PENDIENTE (se editan en el panel): textos del hero, cifras de respaldo, redes, dirección y horario.
};

const catalog: { name: string; slug: string; services: [slug: string, name: string][] }[] = [
  {
    name: 'Consultorías y Diseños',
    slug: 'consultorias-y-disenos',
    services: [
      ['estudios-de-suelos-y-canteras', 'Estudios de suelos y canteras'],
      ['caracterizacion-de-suelos', 'Caracterización de suelos'],
      [
        'diseno-de-fundaciones-excavaciones-taludes-y-presas',
        'Diseño de fundaciones, excavaciones, taludes y presas',
      ],
      ['diseno-de-pavimentos-flexibles-y-rigidos', 'Diseño de pavimentos flexibles y rígidos'],
      ['mezclas-en-caliente-y-frio', 'Mezclas en caliente y frío'],
      ['control-de-calidad-de-obras-civiles', 'Control de calidad de obras civiles'],
      ['mejoramiento-de-suelos', 'Mejoramiento de suelos'],
      ['estudios-geotecnicos-viales', 'Estudios geotécnicos viales'],
      ['consultorias-e-interventorias', 'Consultorías e interventorías'],
      ['pozos-para-agua', 'Pozos para agua'],
    ],
  },
  {
    name: 'Ensayos en Concretos',
    slug: 'ensayos-en-concretos',
    services: [
      ['diseno-de-mezcla', 'Diseño de mezcla'],
      ['compresion-y-flexion-de-concreto', 'Ensayo a la compresión y flexión de concreto'],
      ['ensayo-con-esclerometro', 'Ensayo con esclerómetro'],
      ['morteros-y-bloques-de-arcilla', 'Ensayo a morteros y bloques de arcilla'],
      ['extraccion-y-analisis-de-nucleos', 'Extracción y análisis de núcleos'],
      ['compresion-sobre-nucleos', 'Prueba de compresión sobre núcleos'],
    ],
  },
  {
    name: 'Ensayos en Suelos',
    slug: 'ensayos-en-suelos',
    services: [
      ['proctor-modificado', 'Proctor modificado'],
      ['clasificacion-de-suelos', 'Clasificación de suelos'],
      ['contraccion-expansion-y-permeabilidad', 'Límite de contracción, expansión y permeabilidad'],
      ['cbr', 'CBR'],
      ['densidades-de-campo', 'Densidades de campo'],
      ['diseno-de-subbase-y-base-granular', 'Diseño de subbase y base granular'],
      ['diseno-de-suelo-cemento', 'Diseño de suelo-cemento'],
    ],
  },
  {
    name: 'Caracterización de Agregados',
    slug: 'caracterizacion-de-agregados',
    services: [
      [
        'caracterizacion-completa-de-agregados',
        'Caracterización completa para sub-base, base y concretos',
      ],
      [
        'ensayos-individuales-de-agregados',
        'Ensayos individuales (granulometría, solidez, desgaste Los Ángeles, equivalente de arena, micro-deval, contenido orgánico y más)',
      ],
    ],
  },
  {
    name: 'Mezcla Asfáltica',
    slug: 'mezcla-asfaltica',
    services: [
      ['diseno-de-mezcla-asfaltica', 'Diseño de mezcla asfáltica'],
      ['ensayo-marshall', 'Ensayo Marshall'],
      ['ensayo-de-adherencia', 'Ensayo de adherencia'],
      ['analisis-granulometrico', 'Análisis granulométrico'],
    ],
  },
  {
    name: 'Estudios de Suelos con Perforación',
    slug: 'estudios-de-suelos-con-perforacion',
    services: [
      [
        'perforacion-manual',
        'Perforación manual (SPT, perfil estratigráfico, registro fotográfico, ensayos)',
      ],
      [
        'perforacion-mecanica',
        'Perforación mecánica (SPT, perfil estratigráfico, registro fotográfico, ensayos)',
      ],
      [
        'apique-para-vias',
        'Apique para vías (CBR in-situ, límites de Atterberg, cono dinámico, nivel freático, entre otros)',
      ],
    ],
  },
  // PENDIENTE: el cliente enviará el detalle de servicios.
  { name: 'Ingeniería', slug: 'ingenieria', services: [] },
  { name: 'Arquitectura', slug: 'arquitectura', services: [] },
  { name: 'Patología', slug: 'patologia', services: [] },
];

// Repetible: solo crea lo que falta y nunca pisa lo editado desde el panel.
async function main() {
  if (!(await prisma.user.findFirst({ where: { role: 'SUPER_ADMIN' } }))) {
    await prisma.user.create({
      data: {
        email: seedEnv.SUPER_ADMIN_EMAIL.toLowerCase(),
        name: seedEnv.SUPER_ADMIN_NAME,
        passwordHash: await bcrypt.hash(seedEnv.SUPER_ADMIN_PASSWORD, 12),
        role: 'SUPER_ADMIN',
      },
    });
  }

  await prisma.siteConfig.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, ...siteConfig },
  });

  if ((await prisma.category.count()) === 0) {
    // Transacción: o se carga el catálogo completo o nada.
    await prisma.$transaction(
      catalog.map(({ name, slug, services }, index) =>
        prisma.category.create({
          data: {
            name,
            slug,
            sortOrder: index,
            services: {
              create: services.map(([serviceSlug, serviceName], sortOrder) => ({
                slug: serviceSlug,
                name: serviceName,
                priceType: 'QUOTE',
                sortOrder,
              })),
            },
          },
        }),
      ),
    );
  }
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
