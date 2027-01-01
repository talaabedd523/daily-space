// Everything personal is stored encrypted. The key needs BOTH the long secret
// in the private link and the passcode, so the public files are unreadable alone.
const Box = {
  async key(secret, code) {
    const te = new TextEncoder();
    const base = await crypto.subtle.importKey('raw', te.encode(code + ':' + secret), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode('daily-space-v1'), iterations: 250000 },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async seal(key, bytes) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes));
    const out = new Uint8Array(12 + body.length);
    out.set(iv); out.set(body, 12);
    return out;
  },
  async open(key, buf) {
    const b = new Uint8Array(buf);
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)));
  },
  // accepts a whole private link or only its secret
  secretFrom(text) {
    const m = /(?:#k=|^)([A-Za-z0-9_-]{24,})\s*$/.exec((text || '').trim());
    return m ? m[1] : '';
  }
};
