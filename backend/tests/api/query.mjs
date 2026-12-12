import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventWhere } from '../../dist/event-query.js';

test('maps filters to Prisma and escapes SQL pattern wildcards',()=>{
  const now=new Date('2030-01-01T00:00:00Z');
  const from=new Date('2030-02-01T00:00:00Z');
  const to=new Date('2030-03-01T00:00:00Z');
  assert.deepEqual(eventWhere({now,from,to,name:'50%_off',venue:'Pune',category:'Music',minPricePaise:0,maxPricePaise:100}),{
    startsAt:{gt:now,gte:from,lte:to},
    name:{contains:'50\\%\\_off',mode:'insensitive'},
    venue:{contains:'Pune',mode:'insensitive'},
    category:{equals:'Music',mode:'insensitive'},
    ticketPricePaise:{gte:0,lte:100},
  });
});
