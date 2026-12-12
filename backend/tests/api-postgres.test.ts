import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { connectStore } from '../src/prisma-store.js';
import { withTestDatabase } from './helpers/database.js';

describe('API with PostgreSQL', () => {
  it('persists accounts and events and filters through Prisma', async () => {
    const url = process.env.TEST_DATABASE_URL;
    if (!url || new URL(url).pathname !== '/ticketly_test') throw new Error('Use ticketly_test only');
    const unique = randomUUID();
    const email = `${unique}@example.test`;
    const code = `TEST-${unique}`.toUpperCase();
    const {store,close} = connectStore(url);
    const secret = 'integration-test-secret-with-at-least-32-bytes';
    const api = request(createApp({store,jwtSecret:secret}));
    try {
      const registered = await api.post('/api/auth/register').send({name:'Test User',email,password:'test-password-123'});
      expect(registered.status).toBe(201);
      expect(registered.body.user.role).toBe('CUSTOMER');
      await withTestDatabase(async client => {
        await client.query(`UPDATE users SET role='ADMIN' WHERE email=$1`,[email]);
      });
      const loggedIn = await api.post('/api/auth/login').send({email,password:'test-password-123'});
      expect(loggedIn.status).toBe(200);
      const authorization = `Bearer ${loggedIn.body.token}`;
      const data = {eventCode:code,name:`Concert ${unique}`,venue:'Pune',category:'Music',startsAt:new Date(Date.now()+86400000).toISOString(),ticketPricePaise:50000,availableSeats:12};
      const created = await api.post('/api/events').set('Authorization',authorization).send(data);
      expect(created.status).toBe(201);
      const duplicate = await api.post('/api/events').set('Authorization',authorization).send(data);
      expect(duplicate.status).toBe(409);
      const searched = await api.get('/api/events/search').set('Authorization',authorization).query({name:unique.toUpperCase(),venue:'pune',minPricePaise:50000,maxPricePaise:50000});
      expect(searched.status).toBe(200);
      expect(searched.body.map((event: {id:string})=>event.id)).toEqual([created.body.id]);
      const deleted = await api.delete(`/api/events/${created.body.id}`).set('Authorization',authorization);
      expect(deleted.status).toBe(204);
    } finally {
      try {
        await withTestDatabase(async client=>{
          await client.query(`DELETE FROM events WHERE "eventCode"=$1`,[code]);
          await client.query('DELETE FROM users WHERE email=$1',[email]);
        });
      } finally { await close(); }
    }
  });
});
