// ZakaXep: bộ xếp chuyến giao hàng chạy trong trang (viết lại từ giai.py + luat_xe.py, 16/12/2026).
// Dữ liệu bản đồ © OpenStreetMap contributors (ODbL). Không chứa SĐT, tên khách, giá hay giá vốn.
(function (G) {
'use strict';
// ---------- LUẬT CHỞ (luat_xe.py) ----------
const HE_SO = 0.32, SUC_CHO = 260, CAN_GHEP = 260;
const LIT = { mun_nen: 82*50*26/1000, mun_thom: 85*71*22/1000, go30: 75*40*16/1000, go50: 78*56*17/1000, thung_bys: 40*24*24/1000 };
const HS = { go30: 0.24 };
const MEM = ['tai', 'bao20', 'le', 'bys_tui'];
const XH = {   // xep_hang.json: truoc = tối đa đặt phía trước; toi_da = tối đa 1 xe máy
  tai: { truoc: 3, toi_da: 10 }, thung_bys: { truoc: 4, toi_da: 10 }, bys_tui: { truoc: 4, toi_da: 10 },
  mun_nen: { truoc: 0, toi_da: 4 }, mun_thom: { truoc: 0, toi_da: 3 }, go30: { truoc: 0, toi_da: 6 },
  go50: { truoc: 0, toi_da: 3 }, bao20: { truoc: 0, toi_da: 6 }, le: { truoc: 0, toi_da: null } };
const TEN_LOAI = { tai: 'tải cát', thung_bys: 'thùng BYS', bys_tui: 'BYS túi (quy thùng)', mun_nen: 'bao mùn nén', mun_thom: 'bao mùn thơm', go30: 'bao gỗ xá 30kg', go50: 'bao gỗ 50kg', bao20: 'bao cát/hạt lớn' };
const nfc = s => String(s == null ? '' : s).normalize('NFC');
function kgTen(t) {
  const m = [...nfc(t).toLowerCase().matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|gr|g)(?![a-zà-ỹ0-9])/g)];
  if (!m.length) return 0.5;
  const x = /chiết/.test(nfc(t).toLowerCase()) ? m[0] : m[m.length - 1];
  const v = parseFloat(x[1].replace(',', '.')); return x[2] === 'kg' ? v : v / 1000;
}
function monCu(ten, sl, dv, hs) {
  const t = nfc(ten).toLowerCase(), d = nfc(dv).toLowerCase(); sl = +sl || 0; hs = +hs || 1;
  if (/citycat|bigpaw|neko|cát nhật|mikat/.test(t) && (d.includes('tải') || hs > 1)) return ['tai', sl, 26 * sl];
  if (t.includes('citycat') || t.includes('bigpaw')) return ['tai', sl / 7, 3.7 * sl];
  if (t.includes('cát tắm') && d.includes('kg')) return ['tai', sl / 50, sl];
  const k1 = kgTen(ten);
  if (d.includes('bao') && k1 <= 5 && !/cát tắm|gỗ|bys/.test(t)) return ['le', k1 * sl / 180, k1 * sl];
  if (t.includes('mùn') && t.includes('nén') && d.includes('bao')) return ['mun_nen', sl, 25 * sl];
  if (t.includes('mùn') && t.includes('thơm') && d.includes('bao')) return ['mun_thom', sl, 20 * sl];
  if (t.includes('gỗ') && t.includes('50kg')) return ['go50', sl, 50 * sl];
  if (t.includes('gỗ') && t.includes('30kg')) return ['go30', sl, 30 * sl];
  if (/bys|đậu nành|cát sắn/.test(t)) return ['thung_bys', sl / 8, 2 * sl];
  const k = k1 * sl * hs;
  if (d.includes('bao') && k1 >= 15) return ['bao20', sl, k];
  return ['le', k / 400, k];
}
function monLoai(ten, sl, dv, hs) {   // BYS bán theo túi = mềm (bài 4)
  const x = monCu(ten, sl, dv, hs);
  if (x[0] === 'thung_bys' && !nfc(dv).toLowerCase().includes('thùng')) x[0] = 'bys_tui';
  return x;
}
const qd = x => MEM.includes(x[0]) ? x[2] : x[2] + (HS[x[0]] ?? HE_SO) * LIT[x[0]] * x[1];
function choDuocItems(ds, suc = SUC_CHO) {   // ds: [[loai, so, kg]]
  const kg = ds.reduce((a, x) => a + x[2], 0), q = ds.reduce((a, x) => a + qd(x), 0), loi = [];
  if (q > suc + 0.01) loi.push(`quá tải ${Math.round(q)}kg quy đổi`);
  const sl = {}; ds.forEach(x => sl[x[0]] = (sl[x[0]] || 0) + x[1]);
  for (const k in sl) { const t = XH[k]; if (t.toi_da && sl[k] > t.toi_da + 1e-6) loi.push(`${TEN_LOAI[k]}: ${+sl[k].toFixed(1)} > ${t.toi_da}`); }
  let con = 1, phan = Math.max(0, ds.filter(x => x[0] === 'le').reduce((a, x) => a + x[2], 0) - 60) / 400;
  for (const k in sl) { if (k === 'le') continue; const t = XH[k]; const tr = t.truoc ? Math.min(sl[k], con * t.truoc) : 0; if (t.truoc) con -= tr / t.truoc; phan += (sl[k] - tr) / (t.toi_da - t.truoc); }
  if (phan > 1.0001 && !loi.length) loi.push('không đủ chỗ xếp');
  return { ok: !loi.length, kg, kgQuyDoi: q, loi };
}
// ---------- CÂN TỪ MÓN (giai.py phần đọc đơn) ----------
let CAN = {};   // CAI_DAT_QL 'cannang' {sku: kg 1 đơn vị lẻ}, app nạp qua ZakaXep.can()
function monDon(m) {   // m: {sku,ten,sl,dv,hs} -> [loai, so, kg, quyDoi, uoc]
  if (nfc(m.ten).includes('TẶNG')) return null;   // như giai.py: chỉ bỏ dòng ghi HOA 'TẶNG'; quà ghi thường vẫn tính cân (vẫn chở theo)
  const T = nfc(m.ten).toUpperCase();
  let hs = +m.hs || 1, sl = +m.sl || 0; const tm = T.match(/TẢI (\d+)/);
  if (tm && hs === 1 && !nfc(m.dv).toLowerCase().includes('tải')) hs = +tm[1];   // mã tải cũ = 1 tải
  const x = (hs > 1 && tm) ? monLoai(m.ten, sl * hs, 'Túi', 1) : monLoai(m.ten, sl, m.dv, m.hs);
  const k = nfc(m.sku).replace(/^'/, '').trim(); let uoc = 0;
  if (CAN[k] != null) x[2] = CAN[k] * sl * hs; else uoc = 1;
  return [x[0], x[1], x[2], qd(x), uoc];
}
// ---------- XẾP CHUYẾN (giai.py) ----------
const popc = S => { let c = 0; while (S) { S &= S - 1; c++; } return c; };
function giai(o) {
  // o: {L:['KHO',...], KM, XY:{ma:[lon,lat]}, MON:{ma:[[loai,so,kg]]}, nguoi:2, WQ,QT,WB,WK, suc}
  let L = [...o.L], KM = o.KM.map(r => [...r]); const XY = { ...o.XY }, MON = {};
  L.slice(1).forEach(m => MON[m] = (o.MON[m] || []).map(x => x.slice(0, 3)));
  const suc = o.suc || SUC_CHO, cd = d => choDuocItems(d, suc);
  // đơn vượt sức 1 xe: chia đều k phần
  for (let i = 1, n0 = L.length; i < n0; i++) {
    if (cd(MON[L[i]]).ok) continue;
    let k = 2, pt; for (; k <= 8; k++) { pt = MON[L[i]].map(x => [x[0], x[1] / k, x[2] / k]); if (cd(pt).ok) break; }
    MON[L[i]] = pt;
    for (let c = 1; c < k; c++) { const nm = L[i] + '#' + (c + 1); L.push(nm); MON[nm] = pt; XY[nm] = XY[L[i]];
      KM.forEach(r => r.push(r[i])); KM.push(KM[i].slice()); KM[KM.length - 1][i] = 0; KM.forEach(r => r[KM.length - 1] = r[i]); KM[KM.length - 1][KM.length - 1] = 0; }
  }
  const n = L.length, m = n - 1, full = (1 << m) - 1, INF = 1e18;
  const [kx, ky] = XY.KHO, cl = Math.cos(ky * Math.PI / 180);
  const gocA = [0, ...L.slice(1).map(x => ((Math.atan2(XY[x][1] - ky, (XY[x][0] - kx) * cl) * 180 / Math.PI) % 360 + 360) % 360)];
  const ds = S => { const r = []; for (let i = 1; i < n; i++) if (S >> (i - 1) & 1) r.push(...MON[L[i]]); return r; };
  const ok = new Uint8Array(full + 1), kgS = new Float64Array(full + 1);
  for (let S = 1; S <= full; S++) { const c = cd(ds(S)); kgS[S] = c.kg; ok[S] = c.ok && (popc(S) === 1 || c.kg <= CAN_GHEP) ? 1 : 0; }
  // Held-Karp trên tập chở được
  const dp = new Float64Array((full + 1) * n).fill(INF), par = new Int8Array((full + 1) * n).fill(-1);
  for (let i = 1; i < n; i++) if (ok[1 << (i - 1)]) dp[(1 << (i - 1)) * n + i] = KM[0][i];
  for (let S = 1; S <= full; S++) { if (!ok[S]) continue;
    for (let j = 1; j < n; j++) { const c = dp[S * n + j]; if (c >= INF) continue;
      for (let k = 1; k < n; k++) { const b = 1 << (k - 1); if (S & b || !ok[S | b]) continue;
        const v = c + KM[j][k], id = (S | b) * n + k; if (v < dp[id]) { dp[id] = v; par[id] = j; } } } }
  const tourKm = new Float64Array(full + 1).fill(INF), tourEnd = new Int8Array(full + 1);
  for (let S = 1; S <= full; S++) if (ok[S]) for (let j = 1; j < n; j++) { const v = dp[S * n + j] + KM[j][0]; if (v < tourKm[S]) { tourKm[S] = v; tourEnd[S] = j; } }
  const tourPath = S => { const p = []; let j = tourEnd[S], T = S; while (j > 0) { p.unshift(j); const pj = par[T * n + j]; T &= ~(1 << (j - 1)); j = pj; } return p; };
  const quat = S => { const a = []; for (let i = 1; i < n; i++) if (S >> (i - 1) & 1) a.push(gocA[i]); if (a.length < 2) return 0; a.sort((x, y) => x - y);
    let mx = 0; for (let k = 0; k < a.length; k++) mx = Math.max(mx, ((a[(k + 1) % a.length] - a[k]) % 360 + 360) % 360); return 360 - mx; };
  const WQ = o.WQ ?? 1, QT = o.QT ?? 0, WB = o.WB ?? 2, WK = o.WK ?? 0;
  const diem = new Float64Array(full + 1);
  for (let S = 1; S <= full; S++) if (tourKm[S] < INF) diem[S] = WQ * Math.max(0, quat(S) - QT) + WB * (Math.max(0, kgS[S] - 100) / 40) ** 2 + WK * tourKm[S];
  const memo = new Map();
  function P(S, k) {   // đúng k chuyến: [điểm, km, [tập]]
    if (S === 0) return k === 0 ? [0, 0, []] : [INF, INF, []]; if (k === 0) return [INF, INF, []];
    const key = S * 16 + k; if (memo.has(key)) return memo.get(key);
    const low = S & -S; let best = [INF, INF, []];
    for (let sub = S; sub; sub = (sub - 1) & S) { if (!(sub & low) || tourKm[sub] >= INF) continue;
      const r = P(S ^ sub, k - 1); if (r[0] >= INF) continue;
      const v = r[0] + diem[sub], km = r[1] + tourKm[sub];
      if (v < best[0] || (v === best[0] && km < best[1])) best = [v, km, [sub, ...r[2]]]; }
    memo.set(key, best); return best;
  }
  const gio = S => tourKm[S] / TOC + BOC / 60 + popc(S) * 5 / 60;
  function chia(tr, ng) { let b = null; const N = tr.length, g = new Array(N).fill(0);
    const xet = () => { const t = new Array(ng).fill(0); tr.forEach((S, i) => t[g[i]] += gio(S)); const mx = Math.max(...t);
      if (!b || mx < b[0]) b = [mx, ng, g.slice(), t]; };
    const rec = i => { if (i === N) return xet(); for (let p = 0; p < ng; p++) { g[i] = p; rec(i + 1); } }; rec(0); return b; }
  const lt = (a, b) => a[0] < b[0] || (a[0] === b[0] && (a[1] < b[1]));
  let kmin = 0; for (let k = 1; k <= m; k++) if (P(full, k)[0] < INF) { kmin = k; break; }
  if (!kmin) return null;
  const NG = o.nguoi || 2; let pa = [];
  for (const k of [kmin, kmin + 1, kmin + 2]) { if (k > m) continue; const sc = P(full, k); if (sc[0] >= INF) continue;
    let b = chia(sc[2], 2); if (b[0] > (o.gioCa ?? 4) || NG >= 3) { const b3 = chia(sc[2], 3); if (b3[0] < b[0] || (b3[0] === b[0] && b3[1] < b[1])) b = b3; }
    pa.push([b, sc]); }
  const gon = pa.filter(x => Math.max(...x[1][2].map(quat)) <= 45); if (gon.length) pa = gon;
  let [best, sc] = pa[0];
  if (pa.length > 1 && (pa[1][0][1] < pa[0][0][1] || (pa[1][0][1] === pa[0][0][1] && pa[1][0][0] + 0.5 < pa[0][0][0]))) [best, sc] = pa[1];
  if (NG >= 3) { const x = pa.find(x => x[1][2].length === 3); if (x && (best[0] > (o.gioCa ?? 4) || x[1][2].every(S => popc(S) >= 2))) [best, sc] = x; }   // 3 người: 3 chuyến khi quá ca, hoặc chuyến nào cũng ≥ 2 đơn (không chạy 1 đơn lẻ)
  if (o.k) { const s2 = P(full, o.k); if (s2[0] < INF) { sc = s2; best = chia(sc[2], Math.min(NG, o.k)); } }   // ép đúng k chuyến (xep: còn người rảnh)
  const tr = sc[2];
  const xe = []; for (let p = 0; p < best[1]; p++) tr.forEach((S, k) => { if (best[2][k] === p) xe.push({ nguoi: p, don: tourPath(S).map(i => L[i]), km: tourKm[S], kg: kgS[S], quat: quat(S) }); });
  return { xe, km: sc[1], soNguoi: best[1], phut: best[3].map(h => Math.round(h * 60)), MON, duyetHet: true };
}
// Thứ tự đi ngắn nhất (Held-Karp, chuyến ≤ 12 điểm; dài hơn thì giữ nguyên thứ tự). d(a,b) = km, 'KHO' là kho.
const kmBy = (ds, d) => { let s = 0, p = 'KHO'; for (const m of [...ds, 'KHO']) { s += d(p, m); p = m; } return s; };
function hk(ds, d) {
  const n = ds.length; if (n < 2 || n > 12) return ds.slice();
  const F = new Float64Array((1 << n) * n).fill(1e18), P = new Int8Array((1 << n) * n).fill(-1);
  for (let i = 0; i < n; i++) F[(1 << i) * n + i] = d('KHO', ds[i]);
  for (let S = 1; S < 1 << n; S++) for (let j = 0; j < n; j++) { const c = F[S * n + j]; if (c >= 1e18) continue;
    for (let k = 0; k < n; k++) if (!(S >> k & 1)) { const id = (S | 1 << k) * n + k, v = c + d(ds[j], ds[k]); if (v < F[id]) { F[id] = v; P[id] = j; } } }
  const A = (1 << n) - 1; let bj = 0, bv = 1e18; for (let j = 0; j < n; j++) { const v = F[A * n + j] + d(ds[j], 'KHO'); if (v < bv) { bv = v; bj = j; } }
  const p = []; let S = A, j = bj; while (j >= 0) { p.unshift(ds[j]); const pj = P[S * n + j]; S &= ~(1 << j); j = pj; } return p;
}
// ---------- BUỔI ĐÔNG (> NGUONG đơn): chia nhóm theo hướng, duyệt hết từng nhóm, rồi sửa chéo ----------
const NGUONG = 15;
function giaiLon(o, maxNhom = 12, xoay = 0) {
  const L0 = o.L, I = {}; L0.forEach((x, i) => I[x] = i);
  const goc0 = x => x.replace(/#\d+$/, '');
  const ix = a => I[a] ?? (I[a] = I[goc0(a)]), d = (a, b) => o.KM[ix(a)][ix(b)];   // tra mã '#2' một lần
  const [kx, ky] = o.XY.KHO, cl = Math.cos(ky * Math.PI / 180);
  const ANG = {}, ang = x => ANG[x] ?? (ANG[x] = ((Math.atan2(o.XY[goc0(x)][1] - ky, (o.XY[goc0(x)][0] - kx) * cl) * 180 / Math.PI) % 360 + 360) % 360);
  // 1. chia nhóm: xếp theo góc, mở vòng ở khoảng trống lớn nhất, cắt tiếp ở khoảng trống lớn nhất tới khi mỗi nhóm ≤ maxNhom
  const ds = L0.slice(1).sort((a, b) => ang(a) - ang(b));
  const gaps = ds.map((x, i) => [((ang(ds[(i + 1) % ds.length]) - ang(x)) % 360 + 360) % 360, i]).sort((a, b) => b[0] - a[0]);
  const st = gaps[xoay % gaps.length][1] + 1, vong = [...ds.slice(st), ...ds.slice(0, st)];
  const tach = g => { if (g.length <= maxNhom) return [g]; let bi = 1, bg = -1;
    for (let i = 1; i < g.length; i++) { const gp = ((ang(g[i]) - ang(g[i - 1])) % 360 + 360) % 360, can = Math.min(i, g.length - i) >= Math.min(4, g.length / 3) ? gp : -1; if (can > bg) { bg = can; bi = i; } }
    return [...tach(g.slice(0, bi)), ...tach(g.slice(bi))]; };
  const nhom = tach(vong);
  // 2. duyệt hết từng nhóm
  let tr = []; const MON = {};
  for (const g of nhom) {
    const idx = [0, ...g.map(x => I[x])], r = giai({ ...o, L: ['KHO', ...g], KM: idx.map(i => idx.map(j => o.KM[i][j])), XY: o.XY, nguoi: 2 });
    if (!r) return null; Object.assign(MON, r.MON); r.xe.forEach(x => tr.push(x.don.slice()));
  }
  const suc = o.suc || SUC_CHO, WQ = o.WQ ?? 1, WB = o.WB ?? 2;
  const items = t => t.flatMap(m => MON[m] || []);
  const NHO = new Map(), nho = (t, f) => { const k = f.name + [...t].sort().join(','); if (!NHO.has(k)) NHO.set(k, f(t)); return NHO.get(k); };   // nhớ theo tập đơn
  const duoc = t => nho(t, function cd(t) { const c = choDuocItems(items(t), suc); return c.ok && (t.length === 1 || c.kg <= CAN_GHEP) ? c : null; });
  const quatT = t => nho(t, function qt(t) { const a = t.map(ang).sort((x, y) => x - y); if (a.length < 2) return 0; let mx = 0; for (let k = 0; k < a.length; k++) mx = Math.max(mx, ((a[(k + 1) % a.length] - a[k]) % 360 + 360) % 360); return 360 - mx; });
  const TSP = new Map(), tsp = t => { const k = [...t].sort().join(','); if (!TSP.has(k)) { const p = hk(t, d); TSP.set(k, [p, kmBy(p, d)]); } return TSP.get(k); };
  const cost = t => { const c = duoc(t); return WQ * quatT(t) + WB * (Math.max(0, c.kg - 100) / 40) ** 2; };   // không giải đường đi lúc dò (chậm); chỉ giải cho chuyến cuối
  const tot = T => T.reduce((a, t) => a + cost(t), 0);
  // 3. sửa chéo: gộp 2 chuyến (ít chuyến hơn, nếu gọn hướng ≤ 45°), rồi chuyển 1 đơn / đổi 2 đơn nếu điểm tốt hơn
  for (let lap = 0; lap < 200; lap++) {
    let doi = false;
    for (let a = 0; a < tr.length && !doi; a++) for (let b = a + 1; b < tr.length && !doi; b++) {
      const g = [...tr[a], ...tr[b]]; if (g.length <= 12 && duoc(g) && quatT(g) <= 45) { tr[a] = g; tr.splice(b, 1); doi = true; } }
    if (doi) continue;
    // giải tán 1 chuyến: chia từng đơn của nó vào các chuyến khác (chỗ tăng điểm ít nhất), bớt được 1 chuyến mà vẫn gọn hướng thì nhận
    for (let a = 0; a < tr.length && !doi; a++) {
      let T = tr.filter((_, k) => k !== a).map(t => t.slice()), duocHet = true;
      for (const m of tr[a]) { let bk = -1, bv = 1e18;
        T.forEach((t, k) => { if (t.length >= 12) return; const g = [...t, m]; if (!duoc(g) || quatT(g) > 45) return; const v = cost(g) - cost(t); if (v < bv) { bv = v; bk = k; } });
        if (bk < 0) { duocHet = false; break; } T[bk].push(m); }
      if (duocHet) { tr = T; doi = true; } }
    if (doi) continue;
    const goc = tot(tr);
    outer: for (let a = 0; a < tr.length; a++) for (let i = 0; i < tr[a].length; i++) for (let b = 0; b < tr.length; b++) { if (a === b || tr[b].length >= 12) continue;
      const A = tr[a].filter((_, k) => k !== i), B = [...tr[b], tr[a][i]];
      if (duoc(B) && (!A.length || duoc(A))) { const T = tr.map((t, k) => k === a ? A : k === b ? B : t).filter(t => t.length);
        if ((T.length < tr.length && T.every(t => quatT(t) <= 45)) || (T.length === tr.length && tot(T) < goc - 1e-9)) { tr = T; doi = true; break outer; } }   // bớt được 1 chuyến mà vẫn gọn hướng = tốt hơn (giai.py ưu tiên ít chuyến)
      for (let j = 0; j < tr[b].length; j++) { const A2 = [...A, tr[b][j]], B2 = tr[b].map((x, k) => k === j ? tr[a][i] : x); if (!duoc(A2) || !duoc(B2)) continue;
        const T2 = tr.map((t, k) => k === a ? A2 : k === b ? B2 : t); if (tot(T2) < goc - 1e-9) { tr = T2; doi = true; break outer; } } }
    if (!doi) break;
  }
  // 4. thứ tự đi + chia người (như giai.py: 2 người; quá 4 giờ hoặc có ≥ 3 người thì thử 3)
  const tour = tr.map(t => { const [p, km] = tsp(t); return { don: p, km, kg: duoc(t).kg, quat: quatT(t) }; });
  const gio = x => x.km / TOC + BOC / 60 + x.don.length * 5 / 60, NG = o.nguoi || 2;
  const chia = ng => { let b = null; const g = new Array(tour.length).fill(0);
    const rec = i => { if (i === tour.length) { const t = new Array(ng).fill(0); tour.forEach((x, k) => t[g[k]] += gio(x)); const mx = Math.max(...t); if (!b || mx < b[0]) b = [mx, ng, g.slice(), t]; return; } for (let p = 0; p < ng; p++) { g[i] = p; rec(i + 1); } };
    rec(0); return b; };
  let best = chia(2); if (best[0] > (o.gioCa ?? 4) || NG >= 3) { const b3 = chia(3); if (b3[0] < best[0]) best = b3; }
  const xe = []; for (let p = 0; p < best[1]; p++) tour.forEach((x, k) => { if (best[2][k] === p) xe.push({ nguoi: p, ...x }); });
  return { xe, km: tour.reduce((a, x) => a + x.km, 0), soNguoi: best[1], phut: best[3].map(h => Math.round(h * 60)), MON, duyetHet: false, nhom: nhom.length };
}
// ---------- ĐỌC ĐỊA CHỈ (dinh_vi.py, trên lưới ô 500m của xep/duong.json) ----------
let D = null, IX = null;
const kd = s => String(s ?? '').normalize('NFD').toLowerCase().replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tu = (a, t, i) => i >= 0 && !/\w/.test(a[i - 1] || ' ') && !/\w/.test(a[i + t.length] || ' ');   // t đứng riêng (\b..\b)
const coTu = (a, t) => { for (let i = a.indexOf(t); i >= 0; i = a.indexOf(t, i + 1)) if (tu(a, t, i)) return true; return false; };
function setDuong(d) {
  D = d; const by = new Map(), qi = new Map(d.quan.map((n, i) => [n, i]));
  for (let i = 0; i < d.dp.length; i += 3) { const k = d.dp[i]; if (!by.has(k)) by.set(k, []); by.get(k).push([d.dp[i + 1], d.dp[i + 2]]); }
  IX = { by, qi, qn: new Map(d.qn), tv: new Set(d.tenvung), pk: d.phuong.map(p => kd(p[0])) };
}
const oXY = o => { const [W, S, DX, DY, NC] = D.luoi, r = Math.floor(o / NC), c = o % NC; return [W + (c + .5) * DX, S + (r + .5) * DY]; };   // [lon, lat]
function timQuan(a) { const m = a.match(/\b(?:q|quan)\.?\s*(\d{1,2})\b/); if (m) return IX.qn.get('q' + m[1]);
  for (const [k, n] of D.qn) if (!k.startsWith('q') && a.includes(k)) return n; }
function timPhuongCu(a, quan) {
  const m = a.match(/\b(?:p|f|phuong)\.?\s*(\d{1,2})\b/);
  if (m && quan) { const i = D.phuong.findIndex((p, i) => i < D.ncu && p[1] === quan && IX.pk[i] === 'phuong ' + m[1]); if (i >= 0) return [i, 'phường ' + m[1] + ' ' + quan]; }
  for (let i = 0; i < D.ncu; i++) { const k = IX.pk[i]; if (!/\d/.test(k) && k.length > 10 && a.includes(k) && (!quan || D.phuong[i][1] === quan)) return [i, D.phuong[i][0] + (D.phuong[i][1] ? ' ' + D.phuong[i][1] : '')]; }
}
function timPhuongMoi(a) { for (let i = D.ncu; i < D.phuong.length; i++) { const k = IX.pk[i].replaceAll('phuong ', '').replaceAll('xa ', ''); if (k.length > 3 && coTu(a, k)) return [i, D.phuong[i][0]]; } }
function phanHcm(a) { const p = a.split(/\s+-\s+|:/).filter(x => x.trim()), h = p.filter(x => /\b(q|quan)\.?\s*\d{1,2}\b|tan binh|binh tan|phu nhuan/.test(x)); return p.length > 1 && h.length ? h[h.length - 1] : a; }
// Đơn gửi chành: app ghi dòng cuối "Chành: <tên> — <địa chỉ nhà xe ở HCM>" -> giao tới nhà xe.
const dcGiao = dc => { const m = String(dc ?? '').match(/^\s*chành\s*:\s*(.*)$/im); if (!m) return dc; const p = m[1].split(/\s+[—–-]\s+/); return p.length > 1 ? p.slice(1).join(' - ') : m[1]; };
function dinhVi(diachi) {   // -> {muc, nhan, o?, xy?:[lon,lat], km?, quan?}
  diachi = dcGiao(diachi);
  const k0 = kd(diachi).replace(/\bba thang hai\b/g, '3 thang 2'), a = phanHcm(k0), quan = timQuan(a), x = timPhuongCu(a, quan) || timPhuongMoi(a);
  let p = null, nhan = ''; if (x) [p, nhan] = x; else if (quan) nhan = quan;
  const coVung = x || quan;
  if (D.tinh.some(t => a.includes(t)) && a === k0 && !quan) return { muc: 'không định vị', nhan: 'tỉnh (gửi chành, không có điểm TP.HCM)' };
  let ti = -1; const m = a.match(/\d[\w\/.,-]*\s+(?:d\.|duong)?\s*([a-z0-9 ]+)/);
  if (m) { const g = m[1].trim(); ti = D.duong.findIndex(t => t.length >= 4 && g.startsWith(t) && tu(g, t, 0)); }
  if (ti < 0) ti = D.duong.findIndex(t => t.length >= 5 && !IX.tv.has(t) && coTu(a, t));
  const ra = (o, muc, nh) => ({ muc, nhan: nh, o, xy: oXY(o), km: D.o[o][0], quan: D.quan[D.o[o][1]] || '' });
  if (ti >= 0) {
    let e = IX.by.get(ti) || [];
    if (coVung) { const qi = IX.qi.get(quan), hq = ([pp, o]) => D.phuong[pp][1] === quan || D.o[o][1] === qi, e2 = p != null ? e.filter(([pp]) => pp === p) : []; e = e2.length ? e2 : e.filter(hq).length ? e.filter(hq) : e; }   // không khớp phường thì lùi về quận, không lấy cả thành phố
    if (e.length) { const xy = e.map(([, o]) => oXY(o)), med = v => v.sort((u, w) => u - w)[v.length >> 1], mx = med(xy.map(v => v[0])), my = med(xy.map(v => v[1]));
      const o = e.map(([, o]) => o).reduce((b, o) => { const [u, v] = oXY(o), [U, V] = oXY(b); return (u - mx) ** 2 + (v - my) ** 2 < (U - mx) ** 2 + (V - my) ** 2 ? o : b; });
      return ra(o, coVung ? 'tốt' : 'chỉ tên đường', 'đường ' + D.duong[ti] + (nhan ? ' · ' + nhan : '')); }
  }
  if (p != null) return ra(D.po[p], 'chỉ vùng', nhan);
  if (quan) return ra(D.qo[IX.qi.get(quan)], 'chỉ vùng', nhan);
  return { muc: 'không định vị', nhan: '' };
}
// Buổi đông: thử 3 cỡ nhóm × 4 chỗ mở vòng (mỗi lần ~60ms), lấy ít chuyến nhất rồi ít km nhất.
function xepLoi(o, nguong = NGUONG) {
  if (o.L.length - 1 <= nguong) return giai(o);
  let b = null;
  const lan = o.L.length - 1 > 40 ? [[12, 0], [12, 1], [10, 0], [10, 1]] : [8, 10, 12].flatMap(m => [0, 1, 2, 3].map(x => [m, x]));   // > 40 đơn: thử ít lần hơn cho nhanh
  for (const [mx, x] of lan) { const r = giaiLon(o, mx, x); if (r && (!b || r.xe.length < b.xe.length || (r.xe.length === b.xe.length && r.km < b.km - 1e-9))) b = r; }
  return b;
}
// ---------- HÀM CÔNG KHAI (thống nhất với kỹ sư PM 16/12) ----------
const HS_KM = 1.25;   // km đường / km chim bay giữa 2 khách (trung vị đo 872 cặp; 9 bài: dư ~0,6 km/buổi so với km thật)
const hv = (a, b) => { const r = Math.PI / 180, dl = (b[1] - a[1]) * r, dn = (b[0] - a[0]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
let CT = { xy: {}, km0: {}, mon: {} };
let TOC = 25, BOC = 30;   // km/giờ xe máy, phút gọi khách + lên hàng mỗi chuyến; lấy từ doiXe.xemay.toc / bocPhut nếu có (Đội xe)   // ngữ cảnh lần xếp gần nhất, cho kéo thả
const g0 = m => String(m).replace(/#\d+$/, '');
const kmAB = (a, b) => a === b ? 0 : a === 'KHO' ? CT.km0[g0(b)] : b === 'KHO' ? CT.km0[g0(a)] : hv(CT.xy[g0(a)], CT.xy[g0(b)]) * HS_KM;
const kmDs = ds => kmBy(ds, kmAB);
const gioDs = ds => Math.round((kmDs(ds) / TOC + BOC / 60 + ds.length * 5 / 60) * 60);
const nganNhat = ds => hk(ds, kmAB);
const items = mon => (mon || []).map(monDon).filter(Boolean);
function choDuoc(x, suc = SUC_CHO) {   // x: danh sách món, hoặc danh sách mã đơn của lần xếp gần nhất
  const it = (x || []).flatMap(v => typeof v === 'object' ? items([v]) : (CT.mon[v] || []));
  const c = choDuocItems(it, suc); return { ok: c.ok, kg: Math.round(c.kg * 10) / 10, kgQuyDoi: Math.round(c.kgQuyDoi * 10) / 10, loi: c.loi };
}
function loaiXe(mon, doiXe = {}) {   // xe nhỏ nhất chở được 1 đơn; bán tải/xe tải tạm so theo kg (thể tích thùng: thêm khi có số)
  if (choDuoc(mon, doiXe.xemay?.maxKg || SUC_CHO).ok) return 'Xe máy';
  const kg = choDuoc(mon).kg;
  if (!doiXe.bantai?.maxKg || kg <= doiXe.bantai.maxKg) return 'Xe bán tải';
  return doiXe.xetai ? 'Xe tải' : 'Xe bán tải';
}
const QUAN_GON = q => q.replace(/^Quận (\d+)$/, 'Q$1').replace(/^(Quận|Huyện|Thành phố) /, '');
function khu(diachi) {
  const t = String(diachi ?? '').trim(), k = kd(t);
  if (!t) return { cach: 'Thiếu địa chỉ', khu: '' };
  if (t.split('\n').some(l => /^chanh\s*:/.test(kd(l))) || /\bnha xe\b|\bgui xe\b|\bra xe\b|\bben xe\b/.test(k)) return { cach: 'Gửi chành', khu: '' };
  if (/\b(tu|khach) book\b|\bbook xe\b/.test(k)) return { cach: 'Khách tự book', khu: '' };
  const r = D ? dinhVi(t) : null;
  if (r && /^tỉnh/.test(r.nhan)) return { cach: 'Gửi chành', khu: '' };
  return { cach: 'Xe máy', khu: r && r.quan ? QUAN_GON(r.quan) : 'chưa rõ khu vực' };
}
// Giờ tới từng đơn khi xuất phát lúc t (phút): -> [giờ về, phút trễ, [{ma, luc, tre}]]. Dùng hẹn + giờ nghỉ của lần xep gần nhất.
const henCua = m => CT.hen && CT.hen[g0(m)];
function chay(ds, t) {
  const n = CT.nghi, A = n && n.tu * 60, B = n && n.den * 60;
  if (n && t >= A && t < B) t = B;
  let p = 'KHO', tre = 0, nghiRoi = !n || t >= B, sau = false; t += BOC; const dg = [];
  const qua = () => { if (!nghiRoi && t > A) { t += B - A; nghiRoi = sau = true; } };   // sau: đang giao thì tới giờ nghỉ, đơn sau đó giao sau nghỉ trưa   // chạy qua giờ trưa: cộng khoảng nghỉ
  for (const m of ds) { t += kmAB(p, m) / TOC * 60; qua(); const h = henCua(m); if (h?.tu != null && t < h.tu * 60) t = h.tu * 60;
    const tr = h?.den != null ? Math.max(0, Math.round(t - h.den * 60)) : 0; tre += tr; dg.push(sau ? { ma: m, luc: hhmm(t), tre: tr, sauNghi: true } : { ma: m, luc: hhmm(t), tre: tr }); t += 5; p = m; }
  t += kmAB(p, 'KHO') / TOC * 60; return [t, tre, dg];   // đường về kho: về tới rồi mới nghỉ trưa
}
// Chủ 16/12: đơn hẹn chèn vào ĐÚNG CHỖ trên tuyến đã sắp (kể cả tuyến nhân viên kéo tay), các đơn khác giữ nguyên thứ tự.
// Đơn hẹn bị trễ thì dời lùi lên sớm hơn: trong các chỗ kịp giờ chọn chỗ ít km nhất (A trên đường tới B thì vẫn A -> B).
// Không chỗ nào kịp thì để ở chỗ trễ ít nhất (lúc đó lịch người mới đổi người chở / báo trễ).
function chenHen(ds, t) {
  let cur = ds.slice();
  const hs = cur.filter(henCua).sort((a, b) => (henCua(a).den ?? 99) - (henCua(b).den ?? 99));
  for (const m of hs) {
    const v0 = chay(cur, t); if (!v0[2].find(d => d.ma === m).tre) continue;
    const i0 = cur.indexOf(m), bo = cur.filter(x => x !== m); let best = null;
    for (let j = i0 - 1; j >= 0; j--) { const c = [...bo.slice(0, j), m, ...bo.slice(j)], v = chay(c, t), km = kmDs(c);
      if (!best || v[1] < best[1] || (v[1] === best[1] && km < best[2] - 1e-9)) best = [c, v[1], km]; }
    if (best && best[1] < v0[1]) cur = best[0];
  }
  return cur;
}
const hhmm = p => (p = Math.round(p), Math.floor(p / 60) + ':' + String(p % 60).padStart(2, '0'));
// Còn người rảnh mà giờ về lệch > 60 phút (đơn ít, đi đường DP): xếp lại với số chuyến = số người, lấy cách lệch ít hơn (chủ 17/12).
function xep(a = {}) {
  const r = xep1(a), ten = a.nguoi || [], b0 = (a.batDau ?? 8.25) * 60, hm = s => s.split(':').reduce((h, m) => h * 60 + +m);
  const kt = a.ketThuc != null ? a.ketThuc * 60 : Infinity, lech = x => { const v = {}; ten.forEach(t => v[typeof t === 'object' ? t.ten : t] = b0); x.xe.forEach(c => v[c.tx] = Math.max(v[c.tx] ?? b0, hm(c.veLuc))); const a = Object.values(v); return a.length && Math.max(...a) > kt - 60 ? Math.max(...a) - Math.min(...a) : 0; };
  const k = ten.length, n = (a.don || []).length;
  if (!r.xe.length || k < 2 || n > NGUONG || n < k) return r;
  const r2 = xep1({ ...a, _k: k }), km = x => x.xe.reduce((s, c) => s + c.km, 0);
  const d = x => [x.xe.reduce((s, c) => Math.max(s, c.quaCa), 0) + (x.tre || []).reduce((s, t) => s + t.phut, 0), Math.max(0, lech(x) - 60), km(x)];   // quá ca/trễ, lệch quá 60 phút, km
  const [p, q] = [d(r), d(r2)], hon = q[0] < p[0] || (q[0] === p[0] && (q[1] < p[1] || (q[1] === p[1] && q[2] < p[2] - 0.5)));
  return hon ? r2 : xep1(a);   // chạy lại để ngữ cảnh kéo thả khớp kết quả trả về
}
function xep1({ don = [], nguoi = [], ky = [], batDau = 8.25, ketThuc = null, nghi = null, doiXe = {}, themNguoi = true, _k = 0 } = {}) {
  if (!D) throw new Error('chưa tải duong.json (setDuong)');
  const ten = nguoi.map(x => typeof x === 'object' ? x.ten : x), suc = doiXe.xemay?.maxKg || SUC_CHO;
  TOC = +doiXe.xemay?.toc > 0 ? +doiXe.xemay.toc : 25; const bp = doiXe.xemay?.bocPhut; BOC = bp !== '' && bp != null && +bp >= 0 ? +bp : 30;
  const HEN = {}, khongXep = [], canhBao = [], XY = { KHO: [D.kho[1], D.kho[0]] }, km0 = {}, MON = {}, L = ['KHO'];
  for (const d of don) {
    const ma = String(d.ma), v = d.xy ? { muc: 'tay', xy: d.xy } : dinhVi(d.diachi);
    if (!v.xy) { khongXep.push({ ma, lydo: 'chưa định vị' }); continue; }
    const it = ky.includes(ma) ? [] : items(d.mon);
    if (it.some(x => x[4])) canhBao.push({ ma, loai: 'cân đang ước' });
    if (v.muc === 'chỉ vùng' || v.muc === 'chỉ tên đường') canhBao.push({ ma, loai: 'địa chỉ ' + v.muc });
    let ok = choDuocItems(it, suc).ok; for (let k = 2; !ok && k <= 2; k++) ok = choDuocItems(it.map(x => [x[0], x[1] / k, x[2] / k]), suc).ok;
    if (!ok) { khongXep.push({ ma, lydo: 'quá sức xe máy (' + Math.round(it.reduce((t, x) => t + x[2], 0)) + ' kg)' }); continue; }
    const h = d.hen == null ? null : typeof d.hen === 'object' ? d.hen : { den: d.hen };
    if (h && ketThuc != null && (h.tu ?? 0) >= ketThuc) { khongXep.push({ ma, lydo: 'hẹn ' + hhmm(h.tu * 60) + (h.den != null ? '–' + hhmm(h.den * 60) : '') + ', sau giờ hết ca' }); continue; }
    if (h) HEN[ma] = h;
    L.push(ma); XY[ma] = v.xy; km0[ma] = v.km ?? hv(XY.KHO, v.xy) * HS_KM; MON[ma] = it.map(x => x.slice(0, 3));
  }
  CT = { xy: XY, km0, mon: {}, hen: HEN, nghi };
  if (L.length === 1) return { xe: [], khongXep, canhBao, duyetHet: true, xy: XY };
  const KM = L.map(a => L.map(b => kmAB(a, b)));
  const r = xepLoi({ L, KM, XY, MON, nguoi: Math.max(2, ten.length), suc, gioCa: ketThuc ? ketThuc - batDau : undefined, k: _k });
  if (!r) { L.slice(1).forEach(ma => khongXep.push({ ma, lydo: 'không xếp được' })); return { xe: [], khongXep, canhBao, duyetHet: true, xy: XY }; }
  Object.assign(CT.mon, r.MON);
  // Lịch từng người: thử mọi cách giao chuyến cho người + thứ tự chuyến; ưu tiên không trễ hẹn, không quá ca, rồi ít người, rồi về sớm.
  const KT = ketThuc ? ketThuc * 60 : Infinity, CAP = KT - batDau * 60;
  // Chuyến dài hơn cả ca (vd 10 đơn ~3,5 giờ cho ca sáng 3,25 giờ) thì không người nào chạy kịp: cắt đôi theo hướng tới khi vừa ca.
  const goc = m => { const [x, y] = XY[g0(m)], [kx, ky] = XY.KHO; return Math.atan2(y - ky, x - kx); };
  const cat = ds => { if (ds.length < 2 || gioDs(ds) <= CAP) return [ds]; const t = ds.slice().sort((a, b) => goc(a) - goc(b)), h = t.length >> 1;
    return [...cat(nganNhat(t.slice(0, h))), ...cat(nganNhat(t.slice(h)))]; };
  const TR = r.xe.flatMap(x => cat(x.don));
  const lich = ng => {   // gán chuyến cho ng người, mỗi người thử mọi thứ tự chuyến (≤ 4 chuyến); đơn hẹn được chèn vào đúng chỗ trên tuyến
    let best = null; const g = new Array(TR.length).fill(0);
    const motNguoi = ks => { const per = a => a.length < 2 ? [a] : a.flatMap((x, i) => per([...a.slice(0, i), ...a.slice(i + 1)]).map(q => [x, ...q]));
      let b = null; for (const o of ks.length <= 4 ? per(ks) : [ks]) { let t = batDau * 60, tre = 0; const ra = [];
        for (const k of o) { const ds = chenHen(TR[k], t), v = chay(ds, t);
          t = v[0]; tre += v[1]; ra.push({ k, ds, ve: t, dg: v[2] }); }
        const d = [tre + Math.max(0, t - KT), t]; if (!b || d[0] < b.d[0] || (d[0] === b.d[0] && d[1] < b.d[1])) b = { d, ra, tre, quaCa: Math.max(0, Math.round(t - KT)) }; }
      return b; };
    const rec = i => { if (i === TR.length) { const ps = []; for (let p = 0; p < ng; p++) ps.push(motNguoi(TR.map((_, k) => k).filter(k => g[k] === p)));
        const loi = ps.reduce((a, x) => a + x.tre, 0) + Math.max(...ps.map(x => x.quaCa)), qc = ps.reduce((a, x) => a + x.quaCa, 0), ve = Math.max(...ps.map(x => x.d[1]));   // trễ cộng dồn; quá ca lấy người quá nhiều nhất (chia đều)
        if (!best || loi < best.loi || (loi === best.loi && (qc < best.qc || (qc === best.qc && ve < best.ve)))) best = { loi, qc, ve, ps }; return; }
      for (let p = 0; p < ng; p++) { g[i] = p; rec(i + 1); if (i === 0) break; } };   // chuyến đầu luôn của người 1 (bỏ cách hoán đổi người)
    if (ng ** (TR.length - 1) <= 4000) { rec(0); return best; }
    // nhiều chuyến: chia tham lam — chuyến có hẹn trước, rồi chuyến dài trước; ai rảnh sớm nhất nhận (ponytail: không tối ưu tuyệt đối, đủ nhanh cho ~70 đơn)
    const rong = new Array(ng).fill(batDau * 60), thu = TR.map((_, k) => k).sort((a, b) => (TR[b].some(henCua) - TR[a].some(henCua)) || gioDs(TR[b]) - gioDs(TR[a]));
    for (const k of thu) { let p = 0; for (let q = 1; q < ng; q++) if (rong[q] < rong[p]) p = q; g[k] = p; rong[p] += gioDs(TR[k]); }
    const ps = []; for (let p = 0; p < ng; p++) ps.push(motNguoi(TR.map((_, k) => k).filter(k => g[k] === p)));
    return { loi: ps.reduce((a, x) => a + x.tre, 0) + Math.max(...ps.map(x => x.quaCa)), ve: Math.max(...ps.map(x => x.d[1])), ps }; };
  const n0 = Math.max(1, Math.min(ten.length, TR.length)); let L0 = null, Lt = null;
  for (let ng = n0; ng <= Math.min(n0 + 2, TR.length); ng++) { const l = lich(ng); if (ng === n0) L0 = l; if (!Lt || l.loi < Lt.loi) Lt = l; if (Lt.loi === 0) break; }   // thêm người chỉ khi trễ hẹn / quá ca
  // themNguoi:false vẫn tính thử để gợi ý "cần thêm N người" (Lt), nhưng lịch trả về giữ đúng số người có
  const canThem = Lt.loi < L0.loi ? Lt.ps.length - n0 : 0, duKhiThem = Lt.loi === 0; if (themNguoi) L0 = Lt;
  // Sửa sau lịch: chuyến được dựng theo sức chở trước nên có người quá ca trong khi người khác rảnh.
  const danh = trips => { let t = batDau * 60, tre = 0; const ra = trips.map(ds0 => { const ds = chenHen(ds0, t), v = chay(ds, t); t = v[0]; tre += v[1]; return { ds, ve: t, dg: v[2] }; });
    return { ra, tre, quaCa: Math.max(0, Math.round(t - KT)), d: [0, t] }; };
  const P = L0.ps.map(p => p.ra.map(r => r.ds)); while (P.length < ten.length) P.push([]);   // người có tên mà chưa có chuyến vẫn nhận được đơn
  const Q = P.map(danh), veN = q => q.ra.length ? q.d[1] : batDau * 60;
  const diem = QQ => { const v = QQ.map(veN), mx = Math.max(...v); return [Math.max(...QQ.map(q => q.quaCa)) + QQ.reduce((s, q) => s + q.tre, 0), mx > KT - 60 ? mx - Math.min(...v) : 0]; };   // chỉ chia đều khi có người về sát giờ hết ca (< 60 phút)
  const chen = (ds, m) => { let b = null; for (let j = 0; j <= ds.length; j++) { const c = [...ds.slice(0, j), m, ...ds.slice(j)], k = kmDs(c); if (!b || k < b[1]) b = [c, k]; } return b[0]; };
  for (let lan = 0; lan < 80; lan++) { let doi = false;
    // a) người về muộn nhất nhường 1 đơn chuyến cuối cho người khác (vào chuyến cuối của họ nếu chở nổi, không thì chuyến mới).
    //    Nhận khi bớt quá ca/trễ hẹn; hoặc không đổi mà giờ về giữa mọi người đang chênh > 60 phút và chênh ít đi (chủ 17/12: còn người rảnh thì chia đều).
    const a = Q.reduce((x, q, i) => veN(q) > veN(Q[x]) ? i : x, 0), d0 = diem(Q);
    if (P[a].length && (d0[0] > 0 || d0[1] > 60)) { let best = null; const last = P[a][P[a].length - 1];
      for (const m of last) for (let b = 0; b < P.length; b++) { if (b === a) continue;
        const Pa = P[a].map((t, k) => k === P[a].length - 1 ? t.filter(x => x !== m) : t).filter(t => t.length), qa = danh(Pa);
        for (const Pb of [[...P[b], [m]], P[b].length && choDuoc([...P[b][P[b].length - 1], m], suc).ok ? [...P[b].slice(0, -1), chen(P[b][P[b].length - 1], m)] : null]) { if (!Pb) continue;
          const qb = danh(Pb), QQ = Q.map((q, i) => i === a ? qa : i === b ? qb : q), d = diem(QQ);
          const tot = d[0] < d0[0] || (d[0] === d0[0] && d[1] < d0[1] - 1), dk = Pa.concat(Pb).reduce((s, t) => s + kmDs(t), 0) - P[a].concat(P[b]).reduce((s, t) => s + kmDs(t), 0);
          if (tot && (!best || d[0] < best[0][0] || (d[0] === best[0][0] && dk < best[7]))) best = [d, a, Pa, qa, b, Pb, qb, dk]; } }   // cùng mức quá ca: chọn cách thêm ít km nhất (giữ chuyến gọn hướng)
      if (best) { const [, x, Px, qx, y, Py, qy] = best; P[x] = Px; Q[x] = qx; P[y] = Py; Q[y] = qy; doi = true; } }
    // b) chuyến 1 đơn: gộp vào chuyến khác của cùng người nếu chở nổi và không về muộn hơn / không trễ thêm
    if (!doi) outer: for (let i = 0; i < P.length; i++) for (let k = 0; k < P[i].length; k++) { if (P[i][k].length !== 1) continue;
      for (let j = 0; j < P[i].length; j++) { if (j === k || !choDuoc([...P[i][j], P[i][k][0]], suc).ok) continue;
        const Pi = P[i].map((t, q) => q === j ? chen(t, P[i][k][0]) : t).filter((_, q) => q !== k), qi = danh(Pi);
        if (qi.d[1] <= Q[i].d[1] && qi.tre <= Q[i].tre) { P[i] = Pi; Q[i] = qi; doi = true; break outer; } } }
    // c) chuyển 1 đơn sang chuyến của người khác nếu bớt km mà không quá ca / trễ / lệch giờ về thêm (giữ chuyến gọn hướng)
    if (!doi) { const d0 = diem(Q), km0 = P.flat().reduce((s, t) => s + kmDs(t), 0);
      outer2: for (let i = 0; i < P.length; i++) for (let k = 0; k < P[i].length; k++) for (const m of P[i][k]) for (let j = 0; j < P.length; j++) { if (j === i) continue;
        for (let h = 0; h < P[j].length; h++) { if (!choDuoc([...P[j][h], m], suc).ok) continue;
          const Pi = P[i].map((t, q) => q === k ? t.filter(x => x !== m) : t).filter(t => t.length), Pj = P[j].map((t, q) => q === h ? chen(t, m) : t);
          const km = Pi.concat(Pj).reduce((s, t) => s + kmDs(t), 0) - P[i].concat(P[j]).reduce((s, t) => s + kmDs(t), 0); if (km > -0.5) continue;
          const qi = danh(Pi), qj = danh(Pj), d = diem(Q.map((q, x) => x === i ? qi : x === j ? qj : q));
          if (d[0] <= d0[0] && d[1] <= Math.max(d0[1], 60)) { P[i] = Pi; Q[i] = qi; P[j] = Pj; Q[j] = qj; doi = true; break outer2; } } } }
    if (!doi) break; }
  // thứ tự đi trong từng chuyến: tính lại ngắn nhất sau khi nhường/gộp (đơn hẹn vẫn được chenHen dời đúng chỗ)
  for (let i = 0; i < P.length; i++) { const Pi = P[i].map(t => nganNhat(t)), qi = danh(Pi); if (qi.tre <= Q[i].tre && qi.d[1] <= Q[i].d[1] + 0.5) { P[i] = Pi; Q[i] = qi; } }
  L0.ps = Q.filter((q, i) => q.ra.length || i < ten.length);
  const xe = [];
  L0.ps.forEach((p, i) => p.ra.forEach(({ ds, ve, dg }) => { const c = choDuoc(ds, suc);
    xe.push({ tx: ten[i] ?? 'Xe thêm ' + (i - ten.length + 1), xe: 'xemay', don: ds, km: Math.round(kmDs(ds) * 10) / 10, phut: gioDs(ds), veLuc: hhmm(ve), quaCa: ve > KT ? Math.round(ve - KT) : 0, dung: dg, kg: c.kg, kgQuyDoi: c.kgQuyDoi, loi: c.loi }); }));
  const tre = xe.flatMap(x => x.dung.filter(d => d.tre > 0).map(d => ({ ma: d.ma, phut: d.tre })));
  // Gợi ý khi ca không kham nổi: thêm người (số người thêm cần, đủ hết hay chưa) hoặc dời các đơn không hẹn giờ tới sau giờ hết ca sang ca sau
  const doiCa = KT < Infinity ? xe.flatMap(x => x.dung.filter(d => !henCua(d.ma) && d.luc.split(':').reduce((h, m) => h * 60 + +m) > KT).map(d => g0(d.ma))) : [];
  const goiY = { canThem, duKhiThem, doiCa: [...new Set(doiCa)] };
  return { xe, khongXep, canhBao, tre, themNguoi: Math.max(0, L0.ps.length - ten.length), goiY, duyetHet: r.duyetHet, xy: XY };
}
// Tải lười khi bấm Xếp chuyến. Lỗi (mất mạng) thì ném ra để app báo "chưa tải được bộ xếp chuyến" và cho kéo tay.
async function nap(goc = 'xep/') {
  if (D) return;
  const r = await fetch(goc + 'duong.json'); if (!r.ok) throw new Error('duong.json ' + r.status); setDuong(await r.json());
}
const API = { nap, san: () => !!D, xep, chenHen: (ds, batDau = 8.25) => { const d = chenHen(ds, batDau * 60), v = chay(d, batDau * 60); return { don: d, dung: v[2], ve: hhmm(v[0]) }; }, km: kmDs, gio: gioDs, nganNhat, choDuoc, loaiXe, khu, giai, giaiLon, xepLoi, dinhVi, setDuong, monDon, can: c => { CAN = c || {}; } };
if (typeof module !== 'undefined') module.exports = API; else G.ZakaXep = Object.assign(G.ZakaXep || {}, API);
})(typeof window !== 'undefined' ? window : globalThis);
