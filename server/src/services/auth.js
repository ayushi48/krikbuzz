import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { config } from '../config.js';
import { col, isDuplicate } from '../db.js';

export const publicUser = (u) => ({ id: String(u._id), email: u.email, name: u.name, role: u.role });
export const issueToken = (u) => jwt.sign({ sub: String(u._id) }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '7d' });

// The role is a parameter of our own code only. It is never read from the request.
export async function createUser({ email, password, name, role = 'fan', guest = false }) {
  const doc = { email, name, role, guest, passwordHash: await bcrypt.hash(password, 10), createdAt: new Date() };
  await col('users').insertOne(doc);
  return doc;
}

// Test logins from the environment, so reviewers can sign in.
export async function seedUsers() {
  for (const [who, role, name] of [[config.admin, 'admin', 'Match Admin'], [config.fan, 'fan', 'Demo Fan']]) {
    if (!who.email || !who.password) continue;
    const old = await col('users').findOne({ email: who.email });
    if (!old) await createUser({ ...who, name, role }).catch((e) => { if (!isDuplicate(e)) throw e; });
    else if (old.role !== role || !(await bcrypt.compare(who.password, old.passwordHash || ''))) {
      await col('users').updateOne({ _id: old._id }, { $set: { role, passwordHash: await bcrypt.hash(who.password, 10) } });
    }
  }
}

async function userFrom(req) {
  const [kind, token] = (req.get('authorization') || '').split(' ');
  if (kind !== 'Bearer' || !token) return null;
  try {
    const { sub } = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    // Read the user every time: a changed role works at once, not when the token ends.
    return await col('users').findOne({ _id: new ObjectId(sub) });
  } catch { return null; }
}

export const optionalAuth = async (req, _res, next) => { req.user = await userFrom(req); next(); };
export const requireAuth = async (req, res, next) => {
  req.user = await userFrom(req);
  if (!req.user) return res.status(401).json({ error: 'Log in first', code: 'unauthorized' });
  next();
};
export const requireAdmin = [requireAuth, (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admins only', code: 'forbidden' });
  next();
}];
