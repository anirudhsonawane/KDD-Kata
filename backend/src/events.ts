import { Router } from 'express';
import { z } from 'zod';
import { authenticate, requireAdmin } from './auth.js';
import { HttpError, isDatabaseError } from './http.js';
import { parseEventFilters } from './event-filters.js';
import type { Store } from './store.js';

const money = z.number().int().min(0).max(2147483647);
const eventInput = z.object({
  eventCode: z.string().trim().min(1).max(80).transform(v=>v.toUpperCase()),
  name:z.string().trim().min(1).max(200),
  venue:z.string().trim().min(1).max(200),
  category:z.string().trim().min(1).max(100),
  startsAt:z.iso.datetime({offset:true}).transform(v=>new Date(v)),
  ticketPricePaise:money,
  availableSeats:money,
});
const idSchema = z.uuid();

function eventError(error: unknown): never {
  if(isDatabaseError(error,'P2002')) throw new HttpError(409,'EVENT_CODE_EXISTS','Event code already exists');
  if(isDatabaseError(error,'P2025')) throw new HttpError(404,'EVENT_NOT_FOUND','Event not found');
  if(isDatabaseError(error,'P2003')) throw new HttpError(409,'EVENT_HAS_BOOKINGS','Event has existing bookings');
  throw error;
}

export function eventRouter(store: Store, secret: string, clock: ()=>Date) {
  const router = Router();
  router.use(authenticate(store,secret));
  router.get('/',async (_req,res)=>{
    res.json(await store.listEvents({now:clock()}));
  });
  router.get('/search',async (req,res)=>{
    res.json(await store.listEvents(parseEventFilters(req.query,clock())));
  });
  router.post('/',requireAdmin,async (req,res)=>{
    const data=eventInput.parse(req.body);
    try { res.status(201).json(await store.createEvent(data)); }
    catch(error) { eventError(error); }
  });
  router.put('/:id',requireAdmin,async (req,res)=>{
    const id=idSchema.parse(req.params.id), data=eventInput.parse(req.body);
    try { res.json(await store.updateEvent(id,data)); }
    catch(error) { eventError(error); }
  });
  router.delete('/:id',requireAdmin,async (req,res)=>{
    const id=idSchema.parse(req.params.id);
    try { await store.deleteEvent(id); res.status(204).end(); }
    catch(error) { eventError(error); }
  });
  return router;
}
