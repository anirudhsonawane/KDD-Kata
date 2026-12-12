import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import { createApp } from '../../dist/app.js';
import { memoryStore, secret } from './support.mjs';

const credentials = { name:'Ada', email:'ADA@example.test', password:'secure-pass-123' };
function setup() {
  const store = memoryStore();
  return { store, api: request(createApp({ store, jwtSecret: secret })) };
}

test('registers a customer, hashes the password, and never returns the hash', async () => {
  const { api, store } = setup();
  const r = await api.post('/api/auth/register').send({...credentials, role:'ADMIN'});
  assert.equal(r.status, 201);
  assert.equal(r.body.user.email, 'ada@example.test');
  assert.equal(r.body.user.role, 'CUSTOMER');
  assert.equal(r.body.user.passwordHash, undefined);
  assert.notEqual(store.users[0].passwordHash, credentials.password);
  assert.equal(typeof r.body.token, 'string');
});

test('rejects duplicate email regardless of case', async () => {
  const { api } = setup();
  assert.equal((await api.post('/api/auth/register').send(credentials)).status,201);
  assert.equal((await api.post('/api/auth/register').send({...credentials,email:'ada@example.test'})).status,409);
});

test('rejects invalid registration data', async () => {
  const { api } = setup();
  assert.equal((await api.post('/api/auth/register').send({name:'',email:'bad',password:'x'})).status,400);
});

test('logs in with correct credentials and rejects invalid credentials', async () => {
  const { api } = setup();
  assert.equal((await api.post('/api/auth/register').send(credentials)).status,201);
  const ok = await api.post('/api/auth/login').send({email:'ada@example.test',password:credentials.password});
  assert.equal(ok.status,200);
  assert.equal(typeof ok.body.token,'string');
  assert.equal(ok.body.user.passwordHash,undefined);
  assert.equal((await api.post('/api/auth/login').send({email:credentials.email,password:'wrong-pass'})).status,401);
  assert.equal((await api.post('/api/auth/login').send({email:'missing@example.test',password:'wrong-pass'})).status,401);
});
