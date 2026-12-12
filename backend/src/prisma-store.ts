import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import type { UserStore } from './store.js';

export function connectStore(connectionString: string) {
  const prisma = new PrismaClient({adapter:new PrismaPg({connectionString})});
  const store: UserStore = {
    findUserByEmail: email => prisma.user.findUnique({where:{email}}),
    findUserById: id => prisma.user.findUnique({where:{id}}),
    createUser: data => prisma.user.create({data}),
  };
  return {store, close: () => prisma.$disconnect()};
}
