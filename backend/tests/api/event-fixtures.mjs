import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../../dist/app.js';
import { memoryStore, secret } from './support.mjs';
export const now = new Date('2030-01-01T00:00:00Z');
export const eventData = {eventCode:'LIVE01',name:'Live Music',venue:'Pune',category:'Music',startsAt:'2030-02-01T10:00:00Z',ticketPricePaise:50000,availableSeats:20};
export function setup() {
  const store=memoryStore();
  const admin={id:randomUUID(),name:'Admin',email:'admin@example.test',role:'ADMIN',passwordHash:'unused'};
  const customer={id:randomUUID(),name:'Customer',email:'user@example.test',role:'CUSTOMER',passwordHash:'unused'};
  store.users.push(admin,customer);
  const token=(user)=>'Bearer '+jwt.sign({},secret,{subject:user.id,algorithm:'HS256',expiresIn:'1h'});
  return {store,api:request(createApp({store,jwtSecret:secret,clock:()=>now})),admin:token(admin),customer:token(customer)};
}
