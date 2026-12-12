export type Role = 'CUSTOMER' | 'ADMIN';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserStore {
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  createUser(data: { name: string; email: string; passwordHash: string }): Promise<UserRecord>;
}

export interface EventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: Date;
  ticketPricePaise: number;
  availableSeats: number;
}
export interface EventRecord extends EventInput {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}
export interface EventFilter {
  now: Date;
  name?: string;
  venue?: string;
  category?: string;
  from?: Date;
  to?: Date;
  minPricePaise?: number;
  maxPricePaise?: number;
}
export interface EventStore {
  createEvent(data: EventInput): Promise<EventRecord>;
  updateEvent(id: string, data: EventInput): Promise<EventRecord>;
  deleteEvent(id: string): Promise<void>;
  listEvents(filter: EventFilter): Promise<EventRecord[]>;
}
export type Store = UserStore & EventStore;
