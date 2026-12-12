import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import type { Store } from './store.js';
import { eventWhere } from './event-query.js';

export function connectStore(connectionString: string) {
  const prisma = new PrismaClient({adapter:new PrismaPg({connectionString})});
  const store: Store = {
    findUserByEmail: email => prisma.user.findUnique({where:{email}}),
    findUserById: id => prisma.user.findUnique({where:{id}}),
    createUser: data => prisma.user.create({data}),
    createEvent: data => prisma.event.create({data}),
    updateEvent: (id,data) => prisma.event.update({where:{id},data}),
    deleteEvent: async id => { await prisma.event.delete({where:{id}}); },
    listEvents: filter => prisma.event.findMany({where:eventWhere(filter),orderBy:[{startsAt:'asc'},{id:'asc'}]}),
  };
  return {store, close: () => prisma.$disconnect()};
}
