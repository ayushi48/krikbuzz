// The Match Centre's 20 demo matches (m01 to m20) are played in the browser, but each has its own fan chat room here.
export const CHAT_ROOMS = Array.from({ length: 20 }, (_, i) => `m${String(i + 1).padStart(2, '0')}`);
