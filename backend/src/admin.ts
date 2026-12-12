import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import { z } from 'zod';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is required');
const email = z.string().trim().email().transform(value=>value.toLowerCase()).parse(process.argv[2]);
const prisma = new PrismaClient({adapter:new PrismaPg({connectionString:url})});
try {
  const user = await prisma.user.update({where:{email},data:{role:'ADMIN'},select:{id:true,email:true,role:true}});
  console.log(`Promoted ${user.email} to ${user.role}`);
} finally {
  await prisma.$disconnect();
}
