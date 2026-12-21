import { prisma } from '../config/prisma.js';

export async function getHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: 'ok', database: 'up' };
  } catch {
    return { status: 'ok', database: 'down' };
  }
}
