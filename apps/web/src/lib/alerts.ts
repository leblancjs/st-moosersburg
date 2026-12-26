import { api } from './api.ts';
import { app } from './app.svelte.ts';

export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);
export const isInstalled = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
export const canRing = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const keyBytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const current = async () => (canRing() ? (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null : null);
export const isOn = async () => canRing() && Notification.permission === 'granted' && !!(await current());

/** Must be called from a tap. Returns why it failed, or nothing. */
export async function turnOn(): Promise<string> {
  if (!canRing()) return isApple() && !isInstalled() ? 'install' : window.isSecureContext ? 'This browser can’t do alerts.' : 'Alerts need a secure address (https).';
  if (!app.config?.pushKey) return 'Alerts are not set up on this server yet.';
  if ((await Notification.requestPermission()) !== 'granted') return 'Your browser is blocking alerts. You can change that in its settings.';
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(app.config.pushKey) }));
    await api('/push', sub.toJSON());
    return '';
  } catch { return 'The alert service said no. Try again in a minute.'; }
}
export async function turnOff() { const sub = await current(); if (sub) { await api('/push/off', { endpoint: sub.endpoint }); await sub.unsubscribe(); } }
