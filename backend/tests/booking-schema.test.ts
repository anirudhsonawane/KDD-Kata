import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { withTestDatabase } from './helpers/database.js';

describe('Booking schema', () => {
  it('stores booking snapshots, status and foreign keys', async () => {
    await withTestDatabase(async client => {
      await client.query('BEGIN');
      try {
        const user = randomUUID(), event = randomUUID(), booking = randomUUID();
        await client.query(`INSERT INTO users (id,name,email,"passwordHash","updatedAt") VALUES ($1,'Test',$2,'hash',NOW())`, [user, `${user}@example.test`]);
        await client.query(`INSERT INTO events (id,"eventCode",name,venue,category,"startsAt","ticketPricePaise","availableSeats","updatedAt") VALUES ($1,$2,'Test','Pune','Music',NOW()+interval '1 day',500,10,NOW())`, [event,event]);
        const result = await client.query(`INSERT INTO bookings (id,"userId","eventId",tickets,"totalPricePaise") VALUES ($1,$2,$3,2,1000) RETURNING status,"totalPricePaise","bookedAt"`, [booking,user,event]);
        expect(result.rows[0]).toMatchObject({status:'CONFIRMED',totalPricePaise:1000});
        expect(result.rows[0].bookedAt).toBeInstanceOf(Date);
        await expect(client.query(`INSERT INTO bookings (id,"userId","eventId",tickets,"totalPricePaise") VALUES ($1,$2,$3,1,500)`, [randomUUID(),randomUUID(),event])).rejects.toMatchObject({code:'23503'});
      } finally { await client.query('ROLLBACK'); }
    });
  });

  it('rejects negative event inventory at the database boundary', async () => {
    await withTestDatabase(async client => {
      await client.query('BEGIN');
      try {
        await expect(client.query(`INSERT INTO events (id,"eventCode",name,venue,category,"startsAt","ticketPricePaise","availableSeats","updatedAt") VALUES ($1,$2,'Test','Pune','Music',NOW(),500,-1,NOW())`, [randomUUID(),randomUUID()])).rejects.toMatchObject({code:'23514'});
      } finally { await client.query('ROLLBACK'); }
    });
  });
});
