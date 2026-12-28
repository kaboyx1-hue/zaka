// Khoảng cách đường xe máy CÓ HƯỚNG giữa các điểm, tính ngay trong trang/worker từ gói đồ thị (goi.py). Cách nén và Dijkstra theo nghiên cứu Codex pagesMap/worker.js.
// Đường NHANH NHẤT, lấy chiều dài theo mét. Dùng: const R = DuongThat(arrayBufferĐãGiảiNén); ZakaXep.setDuongThat(R). © OpenStreetMap contributors (ODbL).
(function (G) {
  function DuongThat(ab) {
    const h = new Uint32Array(ab, 0, 2), n = h[0], m = h[1]; let p = 8;
    const lay = (T, k) => { const a = new T(ab, p, k); p += 4 * k; return a; };
    const x = lay(Int32Array, n), y = lay(Int32Array, n), off = lay(Uint32Array, n + 1), toi = lay(Uint32Array, m), dai = lay(Uint32Array, m), giay = lay(Uint32Array, m);
    const dist = new Float64Array(n), len = new Float64Array(n), loc = new Int32Array(n), heap = new Uint32Array(n + 1); let size = 0;
    const nut = new Map(), lech = new Map(), D = new Map();   // điểm → nút · nút → mét tới điểm · "a>b" → km
    const khoa = q => q[0] + ',' + q[1];
    function gan(q) {   // nút đồ thị gần điểm [lon, lat] nhất
      const k = khoa(q); let id = nut.get(k); if (id !== undefined) return id;
      let tot = Infinity; const X = q[0] * 1e7, Y = q[1] * 1e7;
      for (let i = 0; i < n; i++) { const dx = (x[i] - X) * .010923, dy = (y[i] - Y) * .0111195, d = dx * dx + dy * dy; if (d < tot) { tot = d; id = i; } }
      nut.set(k, id); lech.set(k, Math.sqrt(tot)); return id;
    }
    function day(v, d) { dist[v] = d; let j = loc[v] > 0 ? loc[v] : ++size; while (j > 1 && dist[heap[j >> 1]] > d) { heap[j] = heap[j >> 1]; loc[heap[j]] = j; j >>= 1; } heap[j] = v; loc[v] = j; }
    function rut() { const v = heap[1], z = heap[size--]; loc[v] = -1; let j = 1; while (2 * j <= size) { let k = 2 * j; if (k < size && dist[heap[k + 1]] < dist[heap[k]]) k++; if (dist[z] <= dist[heap[k]]) break; heap[j] = heap[k]; loc[heap[j]] = j; j = k; } if (size) { heap[j] = z; loc[z] = j; } return v; }
    function mot(s, dich) {   // 1 nguồn → các nút đích; ghi km
      dist.fill(Infinity); loc.fill(0); size = 0; len[s] = 0; day(s, 0); const con = new Set(dich);
      while (size && con.size) { const v = rut(); con.delete(v); for (let e = off[v]; e < off[v + 1]; e++) { const u = toi[e], d = dist[v] + giay[e]; if (d < dist[u]) { len[u] = len[v] + dai[e]; day(u, d); } } }
      for (const t of dich) D.set(s + '>' + t, dist[t] === Infinity ? NaN : len[t] / 10000);
    }
    return {
      n, m,
      chuanBi(ds) { const ids = [...new Set(ds.map(gan))]; for (const s of ids) { const thieu = ids.filter(t => !D.has(s + '>' + t)); if (thieu.length) mot(s, thieu); } },
      km(a, b) { const s = gan(a), t = gan(b); let v = D.get(s + '>' + t); if (v === undefined) { mot(s, [t]); v = D.get(s + '>' + t); } return v; },
      lechM(q) { gan(q); return lech.get(khoa(q)); },
      // để vẽ bản đồ và tuyến: mảng đồ thị + danh sách nút dọc đường nhanh nhất a → b
      x, y, off, toi, gan,
      tuyen(a, b) { const s = gan(a), t = gan(b), cha = new Int32Array(n).fill(-1); dist.fill(Infinity); loc.fill(0); size = 0; day(s, 0);
        while (size) { const v = rut(); if (v === t) break; for (let e = off[v]; e < off[v + 1]; e++) { const u = toi[e], d = dist[v] + giay[e]; if (d < dist[u]) { cha[u] = v; day(u, d); } } }
        const ra = []; for (let v = t; v >= 0; v = v === s ? -1 : cha[v]) ra.push(v); return ra.reverse(); },
    };
  }
  if (typeof module !== 'undefined') module.exports = DuongThat; else G.DuongThat = DuongThat;
})(typeof self !== 'undefined' ? self : globalThis);
