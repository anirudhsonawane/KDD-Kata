import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setup, eventData } from './event-fixtures.mjs';

async function seeded() {
  const ctx=setup();
  const rows=[
    eventData,
    {...eventData,eventCode:'ART',name:'Design Forward',venue:'Mumbai',category:'Conference',startsAt:'2030-03-01T10:00:00Z',ticketPricePaise:150000},
    {...eventData,eventCode:'ROCK',name:'Rock Music Night',venue:'Pune',category:'Music',startsAt:'2030-03-15T10:00:00Z',ticketPricePaise:90000},
    {...eventData,eventCode:'PAST',name:'Old Music',startsAt:'2029-01-01T00:00:00Z'},
  ];
  for(const row of rows) assert.equal((await ctx.api.post('/api/events').set('Authorization',ctx.admin).send(row)).status,201);
  return ctx;
}
test('search requires authentication',async()=>{
  const {api}=setup();
  assert.equal((await api.get('/api/events/search')).status,401);
});
test('search matches name and venue case-insensitively and category exactly, excluding past events',async()=>{
  const {api,customer}=await seeded();
  const r=await api.get('/api/events/search').query({name:'music',venue:'pUn',category:'mUsIc'}).set('Authorization',customer);
  assert.equal(r.status,200);
  assert.deepEqual(r.body.map(e=>e.eventCode),['LIVE01','ROCK']);
});
test('combines inclusive date and price ranges',async()=>{
  const {api,customer}=await seeded();
  const r=await api.get('/api/events/search').query({from:'2030-03-01',to:'2030-03-15',minPricePaise:90000,maxPricePaise:90000}).set('Authorization',customer);
  assert.equal(r.status,200);
  assert.deepEqual(r.body.map(e=>e.eventCode),['ROCK']);
});
test('invalid, inverted or repeated range parameters return 400',async()=>{
  const {api,customer}=setup();
  for(const qs of ['from=bad','from=2030-02-31','from=2030-04-01&to=2030-03-01','minPricePaise=-1','maxPricePaise=1.5','minPricePaise=20&maxPricePaise=10','name=a&name=b','minPricePaise=','unexpected=1']) {
    assert.equal((await api.get('/api/events/search?'+qs).set('Authorization',customer)).status,400,qs);
  }
});
test('returns an empty array when no events match',async()=>{
  const {api,customer}=await seeded();
  const r=await api.get('/api/events/search').query({name:'unmatched'}).set('Authorization',customer);
  assert.equal(r.status,200);
  assert.deepEqual(r.body,[]);
});
