import { webcrypto } from 'node:crypto';

/** The key pair that signs phone alerts. */
export async function alertKeys() {
  const k = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  return { VAPID_PUBLIC_KEY: Buffer.from(await webcrypto.subtle.exportKey('raw', k.publicKey)).toString('base64url'), VAPID_PRIVATE_KEY: (await webcrypto.subtle.exportKey('jwk', k.privateKey)).d };
}
