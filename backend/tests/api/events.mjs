import assert from 'node:assert/strict';
import { test } from 'node:test';

import { setup, eventData } from './event-fixtures.mjs';
test('events require a valid JWT and administrative writes require admin', async () => {
  const {api,customer,admin}=setup();
  assert.equal((await api.get('/api/events')).status,401);
  assert.equal((await api.get('/api/events').set('Authorization','Bearer invalid')).status,401);
  assert.equal((await api.get('/api/events').set('Authorization',customer)).status,200);
  assert.equal((await api.post('/api/events').set('Authorization',customer).send(eventData)).status,403);
  const created=await api.post('/api/events').set('Authorization',admin).send(eventData);
  assert.equal(created.status,201);
  assert.equal((await api.put('/api/events/'+created.body.id).set('Authorization',customer).send(eventData)).status,403);
  assert.equal((await api.delete('/api/events/'+created.body.id).set('Authorization',customer)).status,403);
});
test('admin can create, update and delete an event', async () => {
  const {api,admin}=setup();
  const created=await api.post('/api/events').set('Authorization',admin).send(eventData);
  assert.equal(created.status,201);
  assert.equal(created.body.eventCode,'LIVE01');
  const updated=await api.put('/api/events/'+created.body.id).set('Authorization',admin).send({...eventData,name:'New Name'});
  assert.equal(updated.status,200);
  assert.equal(updated.body.name,'New Name');
  assert.equal((await api.delete('/api/events/'+created.body.id).set('Authorization',admin)).status,204);
  assert.equal((await api.delete('/api/events/'+created.body.id).set('Authorization',admin)).status,404);
});
test('rejects duplicate event codes on create and update', async () => {
  const {api,admin}=setup();
  assert.equal((await api.post('/api/events').set('Authorization',admin).send(eventData)).status,201);
  assert.equal((await api.post('/api/events').set('Authorization',admin).send({...eventData,eventCode:'live01'})).status,409);
  const second=await api.post('/api/events').set('Authorization',admin).send({...eventData,eventCode:'SECOND'});
  assert.equal(second.status,201);
  assert.equal((await api.put('/api/events/'+second.body.id).set('Authorization',admin).send(eventData)).status,409);
});
test('rejects invalid inventory and invalid resource ID', async () => {
  const {api,admin}=setup();
  for (const invalid of [{availableSeats:-1},{availableSeats:1.5},{ticketPricePaise:-1},{startsAt:'bad'}]) {
    assert.equal((await api.post('/api/events').set('Authorization',admin).send({...eventData,...invalid})).status,400);
  }
  assert.equal((await api.delete('/api/events/not-a-uuid').set('Authorization',admin)).status,400);
});
test('list returns future events in chronological order and excludes past events', async () => {
  const {api,admin,customer}=setup();
  for(const e of [{...eventData,eventCode:'LATE',startsAt:'2030-03-01T10:00:00Z'},{...eventData,eventCode:'PAST',startsAt:'2029-01-01T00:00:00Z'},eventData]) {
    assert.equal((await api.post('/api/events').set('Authorization',admin).send(e)).status,201);
  }
  const r=await api.get('/api/events').set('Authorization',customer);
  assert.equal(r.status,200);
  assert.deepEqual(r.body.map(e=>e.eventCode),['LIVE01','LATE']);
});

test('rejects stale inventory during administrator event updates', async () => {
  const { api, admin, customer } = setup();

  const created = await api.post('/api/events')
    .set('Authorization', admin)
    .send(eventData);

  assert.equal(created.status, 201);

  const path = '/api/events/' + created.body.id;

  const booked = await api.post(path + '/book')
    .set('Authorization', customer)
    .send({ tickets: 3 });

  assert.equal(booked.status, 201);

  const stale = await api.put(path)
    .set('Authorization', admin)
    .send({ ...eventData, name: 'Stale edit' });

  assert.equal(stale.status, 409);
  assert.equal(stale.body.error.code, 'STALE_INVENTORY');

  const current = await api.put(path)
    .set('Authorization', admin)
    .send({
      ...eventData,
      name: 'Current edit',
      availableSeats: eventData.availableSeats - 3,
    });

  assert.equal(current.status, 200);
  assert.equal(current.body.availableSeats, 17);
  assert.equal(current.body.name, 'Current edit');
});
