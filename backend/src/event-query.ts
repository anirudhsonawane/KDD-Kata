import type { Prisma } from './generated/prisma/client.js';
import type { EventFilter } from './store.js';

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, char => '\\' + char);
}

export function eventWhere(filter: EventFilter): Prisma.EventWhereInput {
  return {
    startsAt:{gt:filter.now,gte:filter.from,lte:filter.to},
    ...(filter.name ? {name:{contains:escapeLike(filter.name),mode:'insensitive'}} : {}),
    ...(filter.venue ? {venue:{contains:escapeLike(filter.venue),mode:'insensitive'}} : {}),
    ...(filter.category ? {category:{equals:filter.category,mode:'insensitive'}} : {}),
    ticketPricePaise:{gte:filter.minPricePaise,lte:filter.maxPricePaise},
  };
}

