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
  };
}
