export type Role = "CUSTOMER" | "ADMIN";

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

  createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
  }): Promise<UserRecord>;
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

  addSeats(eventId: string, seats: number): Promise<EventRecord>;
}

export interface BookingRecord {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  totalPricePaise: number;
  status: "CONFIRMED" | "CANCELLED";
  bookedAt: Date;
}

export interface BookingStore {
  bookEvent(
    eventId: string,
    userId: string,
    tickets: number,
    clock: () => Date,
  ): Promise<BookingRecord>;

  listBookings(userId: string): Promise<BookingRecord[]>;

  cancelBooking(
    bookingId: string,
    userId: string,
    clock: () => Date,
  ): Promise<BookingRecord>;
}

export type Store = UserStore & EventStore & BookingStore;
