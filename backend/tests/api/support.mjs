import { randomUUID } from 'node:crypto';
export const secret = 'test-only-secret-at-least-32-characters-long';
export function memoryStore() {
  const users = [], events = [];
  return {
    users, events,
    async findUserByEmail(email) { return users.find(u=>u.email===email) ?? null; },
    async findUserById(id) { return users.find(u=>u.id===id) ?? null; },
    async createUser(data) {
      if(users.some(u=>u.email===data.email)) throw Object.assign(new Error('duplicate'), {code:'P2002'});
      const user={id:randomUUID(), role:'CUSTOMER', ...data}; users.push(user); return user;
    },
    async createEvent(data) {
      if(events.some(e=>e.eventCode===data.eventCode)) throw Object.assign(new Error('duplicate'),{code:'P2002'});
      const event={id:randomUUID(),createdAt:new Date(),updatedAt:new Date(),...data}; events.push(event); return event;
    },
    async updateEvent(id,data) {
      const event=events.find(e=>e.id===id);
      if(!event) throw Object.assign(new Error('missing'),{code:'P2025'});
      if(events.some(e=>e.id!==id && e.eventCode===data.eventCode)) throw Object.assign(new Error('duplicate'),{code:'P2002'});
      Object.assign(event,data,{updatedAt:new Date()}); return event;
    },
    async deleteEvent(id) {
      const i=events.findIndex(e=>e.id===id);
      if(i<0) throw Object.assign(new Error('missing'),{code:'P2025'});
      events.splice(i,1);
    },
    async listEvents(filter) {
      return events.filter(e=>e.startsAt>filter.now
        && (!filter.name || e.name.toLowerCase().includes(filter.name.toLowerCase()))
        && (!filter.venue || e.venue.toLowerCase().includes(filter.venue.toLowerCase()))
        && (!filter.category || e.category.toLowerCase()===filter.category.toLowerCase())
        && (!filter.from || e.startsAt>=filter.from)
        && (!filter.to || e.startsAt<=filter.to)
        && (filter.minPricePaise===undefined || e.ticketPricePaise>=filter.minPricePaise)
        && (filter.maxPricePaise===undefined || e.ticketPricePaise<=filter.maxPricePaise)
      ).sort((a,b)=>a.startsAt-b.startsAt || a.id.localeCompare(b.id));
    },
  };
}
