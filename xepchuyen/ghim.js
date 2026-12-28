// Đọc vị trí từ chữ người dùng dán: toạ độ "10.73, 106.62", độ-phút-giây, hoặc link Google Maps dài. Link rút gọn (maps.app.goo.gl) không chứa toạ độ.
// Trả {lat, lon, nguon, canhBao?} hoặc {loi}. Chỉ nhận điểm trong khung TP.HCM và lân cận.
function docViTri(chu) {
  let s = String(chu || '').trim(); if (!s) return { loi: 'Chưa dán gì.' };
  try { s = decodeURIComponent(s); } catch (e) {}
  const trong = (lat, lon) => lat > 10.3 && lat < 11.2 && lon > 106.3 && lon < 107.1;
  const ra = (a, b, nguon, canhBao) => { a = +a; b = +b; if (!trong(a, b)) return trong(b, a) ? { lat: b, lon: a, nguon, canhBao: 'Đã đảo lại thứ tự vĩ độ, kinh độ.' } : { loi: 'Toạ độ ' + a + ', ' + b + ' nằm ngoài TP.HCM.' }; return { lat: a, lon: b, nguon, ...(canhBao ? { canhBao } : {}) }; };
  if (/(maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(s)) return { loi: 'Link rút gọn không chứa toạ độ. Mở link trong Google Maps, giữ ngón tay lên đúng điểm rồi chép dãy số toạ độ, dán vào đây.' };
  const so = '(-?\\d{1,3}\\.\\d{3,})';
  let m = s.match(new RegExp('!3d' + so + '!4d' + so)); if (m) return ra(m[1], m[2], 'link');   // điểm được chọn — ưu tiên hơn tâm màn hình
  m = s.match(new RegExp('[?&](?:q|query|ll|destination|daddr)=(?:loc:)?' + so + '\\s*[,+ ]\\s*' + so)); if (m) return ra(m[1], m[2], 'link');
  m = s.match(new RegExp('/(?:place|search|dir)/(?:[^@?]*?/)?' + so + ',\\+?\\s*' + so)); if (m) return ra(m[1], m[2], 'link');
  m = s.match(new RegExp('@' + so + ',' + so)); if (m) return ra(m[1], m[2], 'link', 'Link này chỉ có TÂM MÀN HÌNH, không chắc là đúng nhà khách. Xem lại trên bản đồ.');
  m = s.match(/(\d+)°\s*(\d+)['’]\s*([\d.]+)["”]?\s*N[^\d]+(\d+)°\s*(\d+)['’]\s*([\d.]+)["”]?\s*E/i); if (m) return ra(+m[1] + m[2] / 60 + m[3] / 3600, +m[4] + m[5] / 60 + m[6] / 3600, 'toạ độ');
  m = s.match(new RegExp('^\\(?\\s*' + so + '\\s*[,; ]\\s*' + so + '\\s*\\)?$')); if (m) return ra(m[1], m[2], 'toạ độ');
  return { loi: 'Không đọc được toạ độ trong đoạn này.' };
}
if (typeof module !== 'undefined') module.exports = docViTri;
// Ghim vị trí giao hàng cho bản thử D3 (chủ duyệt 23/12). Chỉ lưu trên máy này (khoá zaka_xc_ghim). Ghép sau doc-vi-tri.js (docViTri).
// Bản đồ tự vẽ từ đồ thị (R = DuongThat) + tên đường. © OpenStreetMap contributors (ODbL).
(function (G) {
'use strict';
const KHOA = 'zaka_xc_ghim';
let LUU = {}; try { LUU = JSON.parse(localStorage.getItem(KHOA)) || {}; } catch (e) {}
const ghi = () => { try { localStorage.setItem(KHOA, JSON.stringify(LUU)); return true; } catch (e) { return false; } };
const giai = async b64 => { const b = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); };
const C = .004, okh = (i, j) => i * 100000 + j;
let O = null, DG;
function mo({ R, ten, chu, dc, kho, uoc, tenDuong, xong }) {   // tenDuong = {idx: Uint16Array theo cạnh, ten: []}
  if (!O) { O = new Map(); for (let v = 0; v < R.x.length; v++) { const k = okh(Math.floor(R.x[v] / 1e7 / C), Math.floor(R.y[v] / 1e7 / C)); let a = O.get(k); if (!a) O.set(k, a = []); a.push(v); } }
  if (!DG) {
    DG = document.createElement('dialog'); DG.id = 'dmGhim'; document.body.appendChild(DG);
    const st = document.createElement('style'); st.textContent = '#dmGhim{width:min(680px,96vw);max-height:94vh;overflow:auto;padding:12px;border-radius:12px;border:1px solid var(--line,#888);background:var(--card,#fff);color:var(--tx,#111)}#dmGhim canvas{display:block;width:100%;height:min(48vh,420px);touch-action:none;border:1px solid var(--line,#888);border-radius:8px;cursor:grab}#dmGhim .h{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#dmGhim .h>*{min-height:44px}#dmGhim textarea{flex:1 1 220px;font:inherit;padding:8px}#dmGhim p{margin:4px 0}';
    document.head.appendChild(st);
  }
  DG.innerHTML = '<h3 style="margin:0">Ghim vị trí giao</h3><p><b></b></p><p></p><canvas aria-label="Bản đồ đường; kéo để di chuyển, chữ thập giữa là chỗ sẽ ghim"></canvas>' +
    '<p class="sm">Vòng cam: máy đang ước. Chấm xanh: ghim. Ô đặc: kho. Chữ thập: chỗ sẽ ghim.</p>' +
    '<div class="h"><button type="button" class="btn" data-n="to" aria-label="Phóng to">＋</button><button type="button" class="btn" data-n="nho" aria-label="Thu nhỏ">－</button><button type="button" class="btn" data-n="ghim">Ghim vào chữ thập</button></div>' +
    '<div class="h"><textarea rows="2" aria-label="Toạ độ hoặc link Google Maps" placeholder="Hoặc dán toạ độ / link Google Maps"></textarea><button type="button" class="btn" data-n="doc">Đọc chữ vừa dán</button></div>' +
    '<p role="status"></p><p data-km></p><div class="h"><button type="button" class="btn" data-n="luu" disabled></button><button type="button" class="btn" data-n="bo">Bỏ ghim</button><button type="button" class="btn" data-n="dong">Đóng</button></div>';
  const P = DG.querySelectorAll('p'), cv = DG.querySelector('canvas'), cx = cv.getContext('2d'), bao = DG.querySelector('[role=status]'), nut = n => DG.querySelector('[data-n=' + n + ']');
  P[0].firstChild.textContent = chu; P[1].textContent = dc;
  const cu = LUU[ten];
  let nhap = null, rong = 1.6, cho = false, tam = cu ? [...cu.xy] : uoc ? [...uoc] : [...kho];
  const kmC = q => { const a = R.km(kho, q), b = R.km(q, kho); return a >= 0 && b >= 0 ? 'đi ' + a.toFixed(1) + ' km, về ' + b.toFixed(1) + ' km' : 'không có đường tới'; };
  const chuKm = () => { DG.querySelector('[data-km]').textContent = 'Từ kho (đường thật). ' + [uoc && 'Máy ước: ' + kmC(uoc), cu && 'Ghim đã lưu: ' + kmC(cu.xy), nhap && 'Đang chọn, chưa lưu: ' + kmC(nhap.xy)].filter(Boolean).join(' · ');
    nut('luu').disabled = !nhap; nut('luu').textContent = cu ? 'Lưu đè ghim cũ' : 'Lưu ghim'; nut('bo').disabled = !cu; };
  const khung = () => { const W = cv.clientWidth, H = cv.clientHeight, pk = W / rong, kx = 111.32 * Math.cos(tam[1] * Math.PI / 180);
    return { W, H, pk, kx, X: lon => W / 2 + (lon - tam[0]) * kx * pk, Y: lat => H / 2 - (lat - tam[1]) * 110.57 * pk }; };
  function veThat() { cho = false; const { W, H, pk, kx, X, Y } = khung(), dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const mau = getComputedStyle(DG).color, dx = W / 2 / pk / kx + C, dy = H / 2 / pk / 110.57 + C, nhan = new Map();
    cx.strokeStyle = mau; cx.globalAlpha = .35; cx.lineWidth = rong < 1.2 ? 3 : rong < 3 ? 2 : 1; cx.beginPath();
    for (let i = Math.floor((tam[0] - dx) / C); i <= Math.floor((tam[0] + dx) / C); i++) for (let j = Math.floor((tam[1] - dy) / C); j <= Math.floor((tam[1] + dy) / C); j++) for (const v of O.get(okh(i, j)) || []) for (let e = R.off[v]; e < R.off[v + 1]; e++) {
      const u = R.toi[e], ax = X(R.x[v] / 1e7), ay = Y(R.y[v] / 1e7), bx = X(R.x[u] / 1e7), by = Y(R.y[u] / 1e7); cx.moveTo(ax, ay); cx.lineTo(bx, by);
      const t = rong < 2.5 && tenDuong.idx[e]; if (t) { const l = Math.hypot(bx - ax, by - ay), mx = (ax + bx) / 2, my = (ay + by) / 2; if (l > 24 && mx > 20 && mx < W - 20 && my > 12 && my < H - 12) { const c = nhan.get(t); if (!c || l > c.l) nhan.set(t, { l, mx, my, g: Math.atan2(by - ay, bx - ax) }); } } }
    cx.stroke(); cx.globalAlpha = 1; cx.fillStyle = mau; cx.font = '12px system-ui,sans-serif'; cx.textAlign = 'center'; const da = [];
    for (const [t, c] of [...nhan].sort((a, b) => b[1].l - a[1].l)) { if (da.some(p => Math.abs(p.mx - c.mx) < 70 && Math.abs(p.my - c.my) < 22)) continue; da.push(c); cx.save(); cx.translate(c.mx, c.my); cx.rotate(c.g > Math.PI / 2 ? c.g - Math.PI : c.g < -Math.PI / 2 ? c.g + Math.PI : c.g); cx.fillText(tenDuong.ten[t], 0, -3); cx.restore(); }
    if (uoc) { cx.strokeStyle = '#d97706'; cx.lineWidth = 3; cx.beginPath(); cx.arc(X(uoc[0]), Y(uoc[1]), 11, 0, 7); cx.stroke(); }
    const q = nhap || cu; if (q) { cx.fillStyle = '#16a34a'; cx.beginPath(); cx.arc(X(q.xy[0]), Y(q.xy[1]), 8, 0, 7); cx.fill(); }
    cx.fillStyle = mau; cx.fillRect(X(kho[0]) - 6, Y(kho[1]) - 6, 12, 12);
    cx.strokeStyle = mau; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(W / 2 - 14, H / 2); cx.lineTo(W / 2 + 14, H / 2); cx.moveTo(W / 2, H / 2 - 14); cx.lineTo(W / 2, H / 2 + 14); cx.stroke();
    cx.textAlign = 'left'; cx.fillText('© OpenStreetMap contributors', 6, H - 6); }
  const ve = () => { if (!cho) { cho = true; requestAnimationFrame(veThat); } };
  const tro = new Map(), gioi = v => Math.min(14, Math.max(.4, v));
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); tro.set(e.pointerId, [e.clientX, e.clientY]); };
  cv.onpointermove = e => { const c = tro.get(e.pointerId); if (!c) return; const { pk, kx } = khung();
    if (tro.size === 1) tam = [tam[0] - (e.clientX - c[0]) / pk / kx, tam[1] + (e.clientY - c[1]) / pk / 110.57];
    else { const b = tro.get([...tro.keys()].find(i => i !== e.pointerId)), moi = Math.hypot(e.clientX - b[0], e.clientY - b[1]); if (moi > 0) rong = gioi(rong * Math.hypot(c[0] - b[0], c[1] - b[1]) / moi); }
    tro.set(e.pointerId, [e.clientX, e.clientY]); ve(); };
  cv.onpointerup = cv.onpointercancel = e => tro.delete(e.pointerId);
  cv.onwheel = e => { e.preventDefault(); rong = gioi(rong * (e.deltaY > 0 ? 1.25 : .8)); ve(); };
  const dat = (lat, lon, cach, loi) => { nhap = { xy: [lon, lat], cach }; tam = [lon, lat];
    const g = R.gan(nhap.xy), m = Math.hypot((R.x[g] / 1e7 - lon) * 109.4, (R.y[g] / 1e7 - lat) * 111.2) * 1000;
    bao.textContent = (loi || 'Đã chọn điểm. Kiểm trên bản đồ rồi bấm Lưu.') + (m > 150 ? ' Điểm này cách đường gần nhất ' + Math.round(m) + ' m, xem lại.' : ''); chuKm(); ve(); };
  nut('to').onclick = () => { rong = gioi(rong / 1.6); ve(); }; nut('nho').onclick = () => { rong = gioi(rong * 1.6); ve(); };
  nut('ghim').onclick = () => dat(tam[1], tam[0], 'ghim');
  nut('doc').onclick = () => { const r = docViTri(DG.querySelector('textarea').value); if (r.loi) { bao.textContent = r.loi; return; } dat(r.lat, r.lon, r.nguon, r.canhBao); };
  const dong = doi => { DG.close(); if (doi) xong(); };
  nut('luu').onclick = () => { LUU[ten] = { ...nhap, luc: new Date().toLocaleString('vi-VN') }; if (!ghi()) { bao.textContent = 'Máy không cho lưu, tải lại trang sẽ mất ghim.'; } dong(true); };
  nut('bo').onclick = () => { delete LUU[ten]; ghi(); dong(true); };
  nut('dong').onclick = () => dong(false);
  chuKm(); DG.showModal(); ve();
}
G.ZakaGhim = { mo, giai, xy: ma => LUU[ma] && LUU[ma].xy, xoaHet: () => { LUU = {}; } };
})(window);
