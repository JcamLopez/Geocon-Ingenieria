import { prisma } from '../config/prisma.js';

export async function getSummary() {
  const [newMessages, publishedProjects, draftProjects, activeServices, categories] =
    await prisma.$transaction([
      prisma.contactMessage.count({ where: { status: 'NEW' } }),
      prisma.project.count({ where: { isPublished: true } }),
      prisma.project.count({ where: { isPublished: false } }),
      prisma.servicePrice.count({ where: { isActive: true } }),
      prisma.category.count(),
    ]);
  return { newMessages, publishedProjects, draftProjects, activeServices, categories };
}
