// Kleiner MQTT-3.1.1-Vermittler über WebSocket (nur Node-Bordmittel) für den Online-Duell-Test.
// Störungen: trennen() kappt alle Leitungen, einfrieren(true) lässt sie offen, aber stumm (Handy wechselt vom WLAN ins Mobilnetz), aus()/an() = Vermittler weg/wieder da
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
export function vermittler() {
  const C = new Set(), retained = new Map(); let port = 0, srv = null, offen = true; const stat = { pub: 0, bytes: 0, max: 0 };
  const frame = b => { const n = b.length, h = n < 126 ? Buffer.from([0x82, n]) : n < 65536 ? Buffer.from([0x82, 126, n >> 8, n & 255]) : (() => { const x = Buffer.alloc(10); x[0] = 0x82; x[1] = 127; x.writeBigUInt64BE(BigInt(n), 2); return x; })(); return Buffer.concat([h, b]); };
  const pkt = (h, body) => { const L = []; let n = body.length; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; L.push(d); } while (n); return Buffer.concat([Buffer.from([h, ...L]), body]); };
  const str = (b, o) => { const n = b.readUInt16BE(o); return [b.subarray(o + 2, o + 2 + n).toString(), o + 2 + n]; };
  const passt = (f, t) => f.endsWith('/+') ? t.startsWith(f.slice(0, -1)) && !t.slice(f.length - 1).includes('/') : f === t;
  const sende = (c, t, body, ret) => { if (c.stumm) return; const tb = Buffer.from(t); c.s.write(frame(pkt(0x30 | (ret ? 1 : 0), Buffer.concat([Buffer.from([tb.length >> 8, tb.length & 255]), tb, body])))); };
  const mqtt = (c, h, p) => { const ty = h >> 4;
    if (ty === 1) { let o = 10; [c.id] = str(p, o); c.s.write(frame(Buffer.from([0x20, 2, 0, 0]))); }
    else if (ty === 8) { const [f] = str(p, 2); c.subs.push(f); c.s.write(frame(Buffer.from([0x90, 3, p[0], p[1], 0]))); for (const [t, b] of retained) if (passt(f, t)) sende(c, t, b, true); }
    else if (ty === 3) { const [t, o] = str(p, 0), body = Buffer.from(p.subarray(o)); stat.pub++; stat.bytes += body.length; stat.max = Math.max(stat.max, body.length); if (h & 1) { if (body.length) retained.set(t, body); else retained.delete(t); } for (const d of C) if (d.subs.some(f => passt(f, t))) sende(d, t, body, false); }
    else if (ty === 12) c.s.write(frame(Buffer.from([0xD0, 0]))); else if (ty === 14) c.s.end(); };
  const auf = p => new Promise(ok => { srv = createServer((q, r) => { r.writeHead(404); r.end(); }); srv.on('upgrade', (q, s) => {
    if (!offen) { s.destroy(); return; }
    s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Protocol: mqtt\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const c = { s, subs: [], id: '', stumm: false }; C.add(c); let buf = Buffer.alloc(0), mb = Buffer.alloc(0); s.on('error', () => {}); s.on('close', () => C.delete(c));
    s.on('data', d => { if (c.stumm) return; buf = Buffer.concat([buf, d]);
      for (;;) { if (buf.length < 2) return; let n = buf[1] & 127, o = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); o = 10; } if (buf.length < o + 4 + n) return;
        const op = buf[0] & 15, m = buf.subarray(o, o + 4), pl = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) pl[i] ^= m[i & 3]; buf = buf.subarray(o + 4 + n); if (op === 8) { s.end(); return; } if (op === 9) continue;
        mb = Buffer.concat([mb, pl]); for (;;) { if (mb.length < 2) break; let k = 1, len = 0, i = 1, x; do { x = mb[i++]; len += (x & 127) * k; k *= 128; } while (x & 128); if (mb.length < i + len) break; const p = mb.subarray(i, i + len), h = mb[0]; mb = mb.subarray(i + len); mqtt(c, h, p); } } });
  }); srv.listen(p, () => { port = srv.address().port; ok(); }); });
  return { start: () => auf(0), get url() { return `ws://localhost:${port}/mqtt`; }, stat, get n() { return C.size; },
    trennen() { for (const c of C) c.s.destroy(); }, einfrieren(j) { for (const c of C) c.stumm = j; }, aus() { offen = false; for (const c of C) c.s.destroy(); }, an() { offen = true; }, ende() { for (const c of C) c.s.destroy(); srv.close(); } };
}
