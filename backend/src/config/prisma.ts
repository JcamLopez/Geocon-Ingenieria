// Primero las variables del proyecto, antes de que Prisma busque las suyas.
import './env.js';
import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();
