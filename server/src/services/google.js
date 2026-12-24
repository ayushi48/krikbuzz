// "Continue with Google". Google's button gives the browser a signed ID token.
// We never trust it blindly: the signature, the audience, the issuer and the expiry are all checked here.
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { col, isDuplicate } from '../db.js';

const googleKeys = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

export async function verifyGoogle(credential, clientId, keys = googleKeys) {
  const { payload } = await jwtVerify(credential, keys, {
    algorithms: ['RS256'],
    audience: clientId, // made for OUR site, not for some other site
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    requiredClaims: ['exp', 'sub', 'email'],
  });
  if (payload.email_verified !== true) throw new Error('Google has not verified this email');
  return { googleId: payload.sub, email: payload.email.toLowerCase(), name: String(payload.name || payload.email.split('@')[0]).slice(0, 40) };
}

// Finds the account of this Google user, or makes a new fan account.
export async function googleUser({ googleId, email, name }) {
  const known = await col('users').findOne({ googleId });
  if (known) return known;
  const doc = { email, name, role: 'fan', googleId, createdAt: new Date() }; // no password at all
  try {
    await col('users').insertOne(doc);
    return doc;
  } catch (e) {
    if (!isDuplicate(e)) throw e;
    const again = await col('users').findOne({ googleId }); // two clicks at the same moment
    if (again) return again;
    // This email already has a password account. We do not join them by ourselves: we never checked who
    // owns that email, so joining could let a stranger who signed up with it first into this account.
    throw Object.assign(new Error('This email already uses a password here. Log in with your password.'), { status: 409, code: 'use_password' });
  }
}
