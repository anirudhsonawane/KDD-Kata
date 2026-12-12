import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import type { Prisma } from './generated/prisma/client.js';
import type { EventFilter, Store } from './store.js';

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, char => '\\' + char);
}

function eventWhere(filter: EventFilter): Prisma.EventWhereInput {
  return {
    startsAt:{gt:filter.now,gte:filter.from,lte:filter.to},
    ...(filter.name ? {name:{contains:escapeLike(filter.name),mode:'insensitive'}} : {}),
    ...(filter.venue ? {venue:{contains:escapeLike(filter.venue),mode:'insensitive'}} : {}),
    ...(filter.category ? {category:{equals:filter.category,mode:'insensitive'}} : {}),
    ticketPricePaise:{gte:filter.minPricePaise,lte:filter.maxPricePaise},
  };
}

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
