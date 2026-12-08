/* Cinematic intro: galaxy -> black hole -> Earth, drawn as dither pixel art. */
(function () {
  const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const cl = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - cl(t), 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mixc = (a, b, t, x, y) => (t > bay(x, y) ? b : a);
  const ramp = (st, tone, x, y) => { const t = cl(tone) * (st.length - 1); const i = Math.min(st.length - 2, Math.floor(t)); return mixc(st[i], st[i + 1], t - i, x, y); };
  const BG = hex('#070914');
  const HALO = ['#4a2512', '#b55a24', '#ee9a3a', '#fbd28a', '#fff6dc'].map(hex);
  const GAL = ['#161a44', '#4a54a8', '#9aa8ec', '#e2eaff', '#ffffff'].map(hex);
  const HOT = hex('#fffaf0'), BLACK = [0, 0, 0], RING = hex('#3c4d78');
  const STARS = [hex('#454b7a'), hex('#9aa0c8'), hex('#f3f1ea')];
  const OCEAN = [hex('#1d3a74'), hex('#3e6fb5')], LAND = [hex('#2c6641'), hex('#5fa06b')], AIR = hex('#8db8f0');

  function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const r = mulberry(9);
  const stars = Array.from({ length: 360 }, () => ({ a: r() * 6.2832, r0: 0.02 + Math.pow(r(), 0.8), ph: r() * 6.28, sp: 0.8 + r() * 2 }));

  function put(d, w, h, x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }

  // zoom integral for stars: slow drift, a push into warp, then a stop
  function velocity(t) { return 0.03 + 0.55 * Math.sin(Math.PI * cl((t - 2.2) / 5.2)) ** 2 * (t < 9.5 ? 1 : 0); }
  let zCache = { t: -1, z: 0 };
  function zoomAt(t) { let z = 0; const dt = 1 / 30; for (let s = 0; s < t; s += dt) z += velocity(s) * dt; return z; }

  function galaxy(d, w, h, t, cx, cy, a, alpha) {
    const tilt = -0.55 + t * 0.12; const cs = Math.cos(tilt), sn = Math.sin(tilt);
    const b = a * 0.42; const box = Math.ceil(a * 1.05);
    for (let y = Math.floor(cy - box); y <= cy + box; y++) for (let x = Math.floor(cx - box); x <= cx + box; x++) {
      const dx = x - cx, dy = y - cy; const qx = dx * cs + dy * sn, qy = -dx * sn + dy * cs;
      const e = Math.hypot(qx / a, qy / b); if (e > 1) continue;
      const phi = Math.atan2(qy / b, qx / a);
      const arms = 0.5 + 0.5 * Math.cos(2 * phi - 7 * e + t * 0.9);
      const dust = Math.sin(e * 22 + phi) > 0.85 && e > 0.3 && e < 0.8 ? 0.7 : 1;
      const tone = (Math.pow(1 - e, 1.4) * (0.45 + 0.75 * arms) + Math.exp(-e * 9) * 0.9) * dust;
      if (tone < 0.08) continue;
      if (alpha < 1 && alpha < bay(x, y)) continue;
      put(d, w, h, x, y, ramp(GAL, tone, x, y));
    }
  }

  function hole(d, w, h, t, cx, cy, R, alpha) {
    if (R < 1.5) return;
    const tilt = (-7 * Math.PI) / 180, cs = Math.cos(tilt), sn = Math.sin(tilt);
    const a = 4.6 * R, b0 = 0.42 * R, drop = 0.28 * R;
    const x0 = Math.max(0, Math.floor(cx - a - 2)), x1 = Math.min(w - 1, Math.ceil(cx + a + 2));
    const y0 = Math.max(0, Math.floor(cy - 2.2 * R)), y1 = Math.min(h - 1, Math.ceil(cy + 2.2 * R));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (alpha < 1 && alpha < bay(x, y)) continue;
      const dx = x - cx, dy = y - cy, rr = Math.hypot(dx, dy);
      if (rr < R) { put(d, w, h, x, y, BLACK); continue; }
      const up = dy < 0; const flow = 0.5 + 0.5 * Math.sin(rr * 2.1 - t * 2.2 + (dx / (rr || 1)) * 2);
      if (rr < R * 1.07) put(d, w, h, x, y, HOT);
      else if (rr < R * (up ? 1.65 : 1.42)) {
        const reach = R * (up ? 0.58 : 0.35); const k = (rr - R * 1.07) / reach;
        const tone = (1 - k) * (0.9 + 0.1 * flow) * (0.8 + 0.2 * (dx / (rr || 1))) * (up ? 1 : 0.8);
        if (tone > 0.06) put(d, w, h, x, y, ramp(HALO, tone * 1.1, x, y));
      } else if (rr > R * 1.78 && rr < R * 1.93) {
        const k = (rr - R * 1.78) / (R * 0.15);
        if (0.55 * Math.sin(k * Math.PI) > ((x * 3 + y * 7) & 3) / 4 + 0.05) put(d, w, h, x, y, RING);
      }
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (alpha < 1 && alpha < bay(x, y)) continue;
      const dx = x - cx, dy = y - cy; const qx = dx * cs + dy * sn, qy = -dx * sn + dy * cs - drop;
      const e = Math.abs(qx) / a; if (e > 1) continue;
      const thick = b0 * Math.pow(1 - e, 0.85) * (0.55 + 0.45 * Math.min(1, e * 4)) + 0.4;
      const v = qy / thick; if (Math.abs(v) > 1) continue;
      const near = cl(1 - e * 1.05); const streak = 0.5 + 0.5 * Math.sin(Math.abs(qx) * 0.8 + qy * 3.4 - t * 2.4);
      const tone = near * (0.55 + 0.45 * (1 - Math.abs(v))) * (0.8 + 0.2 * streak) + (qy > 0 ? -0.08 : 0.06);
      if (tone < 0.1) continue;
      put(d, w, h, x, y, ramp(HALO, tone * 1.15, x, y));
    }
  }

  function earth(d, w, h, t, cx, cy, R) {
    for (let y = Math.max(0, Math.floor(cy - R * 1.06)); y < h; y++) for (let x = Math.max(0, Math.floor(cx - R * 1.06)); x < w && x <= cx + R * 1.06; x++) {
      const nx = (x - cx) / R, ny = (y - cy) / R, r2 = nx * nx + ny * ny; if (r2 > 1.1) continue;
      if (r2 > 1) { const k = (1.05 - Math.sqrt(r2)) / 0.05; if (k > 0 && k * 0.6 > ((x * 5 + y * 3) & 3) / 4 + 0.15) put(d, w, h, x, y, AIR); continue; }
      const z = Math.sqrt(1 - r2); const shade = Math.max(0, nx * -0.5 + ny * -0.55 + z * 0.67);
      const lon = Math.atan2(nx, z) + t * 0.12; const lat = Math.asin(ny);
      const f = Math.sin(lon * 2 + 1.3) * Math.cos(lat * 2.4) + 0.6 * Math.sin(lon * 4.7 + lat * 3 + 0.5) + 0.4 * Math.sin(lon * 7 + 2) * Math.cos(lat * 5);
      const pair = f > 0.5 ? LAND : OCEAN; let c = mixc(pair[0], pair[1], Math.pow(shade, 0.8), x, y);
      const rim = (Math.sqrt(r2) - 0.93) / 0.07; if (rim > 0 && rim * 0.9 > ((x + y * 2) & 3) / 4 + 0.1) c = AIR;
      put(d, w, h, x, y, c);
    }
  }

  window.Intro = {hole,earth,put,bay,BG,STARS,mulberry,
    draw(d, w, h, t) {
      const m = Math.min(w, h);
      for (let i = 0; i < d.length; i += 4) { d[i] = BG[0]; d[i + 1] = BG[1]; d[i + 2] = BG[2]; d[i + 3] = 255; }
      const cx = w / 2, cy = h / 2, diag = Math.hypot(w, h) * 0.55;
      const z = zoomAt(t);
      const settle = cl((t - 8.6) / 2.2);
      // stars rush outward from the centre, then ease to rest
      for (const s of stars) {
        const rad = ((s.r0 * Math.exp(z * 1.6)) % 1.25) * diag;
        const px = cx + Math.cos(s.a) * rad, py = cy + Math.sin(s.a) * rad * 0.9;
        const tw = 0.5 + 0.5 * Math.sin(t * s.sp + s.ph);
        const c = STARS[tw > 0.66 ? 2 : tw > 0.33 ? 1 : 0];
        const v = velocity(t);
        const len = Math.round(cl((v - 0.12) * 14) * (rad / diag) * 10 * (1 - settle));
        for (let k = 0; k <= len; k++) put(d, w, h, px - Math.cos(s.a) * k, py - Math.sin(s.a) * k * 0.9, k > len * 0.5 ? STARS[0] : c);
        if (!len) put(d, w, h, px, py, c);
      }
      // galaxy: grows as we approach, then dissolves
      const gAlpha = 1 - cl((t - 3.4) / 2.4);
      if (gAlpha > 0) galaxy(d, w, h, t, cx, cy, m * lerp(0.1, 0.62, easeOut(t / 5.8)), gAlpha * cl(t / 0.9));
      // black hole: blooms from the centre, then slides to the corner
      const bIn = cl((t - 3.3) / 3.4);
      if (bIn > 0) {
        const move = ease((t - 7.4) / 2.6);
        const R = lerp(m * 0.018, m * 0.2, easeOut(bIn)) * lerp(1, 0.625, move);
        const Rb = m * 0.125;
        const hx = lerp(cx, Rb * 0.88, move), hy = lerp(cy, Rb * 0.88, move);
        hole(d, w, h, t, hx, hy, R, cl(bIn * 2.2));
      }
      // Earth rises from the bottom right
      const eUp = ease((t - 8.0) / 2.8);
      if (eUp > 0) { const Re = m * 0.25; earth(d, w, h, t, w * 0.82, lerp(h + Re * 1.3, h + Re * 0.15, eUp), Re); }
    },
  };
})();
