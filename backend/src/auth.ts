import { Router, type RequestHandler } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { UserRecord, UserStore } from './store.js';
import { HttpError, isDatabaseError } from './http.js';

const email = z.string().trim().email().max(254).transform(value => value.toLowerCase());
const password = z.string().min(8).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password exceeds bcrypt byte limit');
const registration = z.object({name:z.string().trim().min(1).max(100),email,password});
const login = z.object({email,password:z.string().min(1).refine(value => Buffer.byteLength(value,'utf8') <= 72)});

function publicUser(user: UserRecord) {
  return {id:user.id,name:user.name,email:user.email,role:user.role};
}

export function authRouter(store: UserStore, secret: string) {
  const router = Router();
  const session = (user: UserRecord) => ({
    user: publicUser(user),
    token: jwt.sign({},secret,{subject:user.id,algorithm:'HS256',expiresIn:'8h'}),
  });

  router.post('/register', async (req,res) => {
    const data = registration.parse(req.body);
    try {
      const user = await store.createUser({ name:data.name,email:data.email,passwordHash:await bcrypt.hash(data.password,12) });
      res.status(201).json(session(user));
    } catch (error) {
      if (isDatabaseError(error,'P2002')) throw new HttpError(409,'EMAIL_EXISTS','Email is already registered');
      throw error;
    }
  });
  router.post('/login', async (req,res) => {
    const data = login.parse(req.body);
    const user = await store.findUserByEmail(data.email);
    if (!user || !(await bcrypt.compare(data.password,user.passwordHash))) {
      throw new HttpError(401,'INVALID_CREDENTIALS','Invalid email or password');
    }
    res.json(session(user));
  });
  return router;
}

export function authenticate(store: UserStore, secret: string): RequestHandler {
  return async (req,res,next) => {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw new HttpError(401,'UNAUTHENTICATED','Bearer token required');
    let subject: string;
    try {
      const payload = jwt.verify(token,secret,{algorithms:['HS256']});
      if (typeof payload === 'string' || !payload.sub || !z.uuid().safeParse(payload.sub).success) throw new Error('Invalid subject');
      subject = payload.sub;
    } catch {
      throw new HttpError(401,'UNAUTHENTICATED','Invalid or expired token');
    }
    const user = await store.findUserById(subject);
    if (!user) throw new HttpError(401,'UNAUTHENTICATED','Account no longer exists');
    res.locals.user = publicUser(user);
    next();
  };
}

export const requireAdmin: RequestHandler = (_req,res,next) => {
  if (res.locals.user?.role !== 'ADMIN') throw new HttpError(403,'FORBIDDEN','Administrator access required');
  next();
};
