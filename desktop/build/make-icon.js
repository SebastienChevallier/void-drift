// Génère build/icon.png (256×256) sans dépendance : node build/make-icon.js
// Un vaisseau en flèche, cyan sur fond noir, avec un cadre façon terminal.
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const S = 256, px = Buffer.alloc(S * S * 4);
const set = (x, y, r, g, b, a = 255) => { const i = (y * S + x) * 4; px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a; };
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  const r = 36, cx = Math.max(r - x, x - (S - 1 - r), 0), cy = Math.max(r - y, y - (S - 1 - r), 0);
  const d = Math.hypot(cx, cy);
  if (d > r) { set(x, y, 0, 0, 0, 0); continue; }                 // coins arrondis
  const border = d > r - 10 && (cx || cy) || x < 10 || y < 10 || x > S - 11 || y > S - 11;
  // vaisseau : triangle pointé vers la droite, avec une encoche à l'arrière
  const u = (x - 60) / 140, v = Math.abs(y - 128) / 70;
  const ship = u >= 0 && u <= 1 && v <= 1 - u && !(u < 0.25 && v < 0.35);
  const flame = x >= 30 && x < 60 && Math.abs(y - 128) < 14 - (60 - x) * 0.3;
  const scan = (y >> 2) % 2 ? 0.8 : 1;
  if (border) set(x, y, 0x50, 0xff, 0xe0);
  else if (ship) set(x, y, 0x88 * scan | 0, 0xff * scan | 0, 0xee * scan | 0);
  else if (flame) set(x, y, 0xff, 0x9a, 0x40);
  else set(x, y, 0x05, 0x0a, 0x0c);
}
const raw = Buffer.alloc(S * (S * 4 + 1));
for (let y = 0; y < S; y++) { raw[y * (S * 4 + 1)] = 0; px.copy(raw, y * (S * 4 + 1) + 1, y * S * 4, (y + 1) * S * 4); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(S, 0); ihdr.writeUInt32BE(S, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(path.join(__dirname, 'icon.png'), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('icon.png écrit');
