import { buildPushPayload } from '@block65/webcrypto-web-push';
import { expect, it } from 'vitest';

const b64 = (b: ArrayBuffer | Uint8Array) => Buffer.from(b as ArrayBuffer).toString('base64url');
/* The same key format scripts/serve.mjs writes. A mismatch would only show up as silence on a phone. */
it('signs and encrypts an alert with our keys', async () => {
  const make = async () => { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair; return { pair: k, pub: b64(await crypto.subtle.exportKey('raw', k.publicKey)), priv: (await crypto.subtle.exportKey('jwk', k.privateKey)).d! }; };
  const server = await make(), phone = await make();
  const r = await buildPushPayload({ data: { title: 'HONK' }, options: { ttl: 60, urgency: 'high' } }, { endpoint: 'https://push.example/abc', expirationTime: null, keys: { p256dh: phone.pub, auth: b64(crypto.getRandomValues(new Uint8Array(16))) } }, { subject: 'https://moose.example', publicKey: server.pub, privateKey: server.priv });
  const h = new Headers(r.headers as HeadersInit), [, t, k] = /vapid t=([^,]+), ?k=(.+)/.exec(h.get('authorization')!)!, [head, body, sig] = t!.split('.');
  expect(h.get('content-encoding')).toBe('aes128gcm'); expect(k).toBe(server.pub); expect(JSON.parse(Buffer.from(body!, 'base64url').toString()).aud).toBe('https://push.example');
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, server.pair.publicKey, Buffer.from(sig!, 'base64url'), Buffer.from(`${head}.${body}`))).toBe(true);
});
