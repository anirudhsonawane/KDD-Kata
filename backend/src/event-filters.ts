import { z } from 'zod';
import { HttpError } from './http.js';
import type { EventFilter } from './store.js';

const text = z.string().trim().min(1).max(200).optional();
const price = z.string().regex(/^\d{1,10}$/).transform(Number).pipe(z.number().int().min(0).max(2147483647)).optional();
const date = z.union([z.iso.date(),z.iso.datetime({offset:true})]).optional();
const searchQuery = z.object({
  name:text, venue:text, category:text,
  from:date, to:date, minPricePaise:price, maxPricePaise:price,
}).strict();

function boundary(value: string, end: boolean): Date {
  return new Date(value.length===10 ? value+(end?'T23:59:59.999Z':'T00:00:00.000Z') : value);
}

export function parseEventFilters(query: unknown, now: Date): EventFilter {
  const parsed=searchQuery.parse(query);
  const from=parsed.from ? boundary(parsed.from,false) : undefined;
  const to=parsed.to ? boundary(parsed.to,true) : undefined;
  if(from && to && from>to) throw new HttpError(400,'INVALID_RANGE','from must not be after to');
  if(parsed.minPricePaise!==undefined && parsed.maxPricePaise!==undefined && parsed.minPricePaise>parsed.maxPricePaise) {
    throw new HttpError(400,'INVALID_RANGE','Minimum price must not exceed maximum price');
  }
  return {...parsed,now,from,to};
}
