import { api } from './api.js';
export const pushPossible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (b64) => Uint8Array.from(atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function pushOn() {
  if (await Notification.requestPermission() !== 'granted') throw new Error('Allow notifications in your browser settings to get wicket alerts.');
  const reg = await navigator.serviceWorker.ready; const { key } = await api('/push/key');
  const old = await reg.pushManager.getSubscription();
  const sub = old || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  await api('/matches/demo/push', { method: 'POST', body: sub.toJSON() });
}
export async function pushOff() {
  const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
  if (!sub) return; await api('/matches/demo/push', { method: 'DELETE', body: { endpoint: sub.endpoint } }).catch(() => {}); await sub.unsubscribe();
}
