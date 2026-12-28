/* Kiểm: node thu.js · node khop64.js (343 chuyến của máy tính lại phải khớp) · xem đề xuất: node xem3.js [3954 = coi là sỉ] [h3958 = được hoãn] */
/* ZAKA — phần tính cho màn điều phối bán tự động (chủ 28/12, chu-2812-dieu-phoi-ban-tu-dong.md). Không đụng DOM, không ghi gì ra ngoài.
   Dùng: const DP = DieuPhoi({ Z, don, bang, kho, km, ca, doiXe, nguoi });
   - Z: ZakaXep (cần Z.soat, Z.kgDon)      - km(a, b): km đường thật có hướng giữa 2 điểm [lon, lat]; trả < 0 hoặc NaN nếu không có đường
   - don: [{ ma, xy, viTri: 'ghim'|'duong'|'vung', kenh, ca: 'sang'|'chieu', hen: { tu, den } (giờ thập phân), mon: [{ sku, ten, sl, dv, hs }] }]
   - ca: { sang: { bd }, nghi: { tu, den }, chieu: { kt } }      - nguoi: [{ ten, vai: 'chinh'|'duphong' }]
   Phương án (plan): { chuyen: [{ tx, xe: 'xemay'|'bantai', ca?: 'sang'|'chieu', roi?: phút sớm nhất, don: [{ ma, n } | { ma, lay: [số lượng từng dòng hàng] }] }], hoan: [ma] }
   TUYẾN ĐÃ CHỐT (chủ 28/12): chuyến có chot = { roi, chay, ve, km, luc: {ma: phút}, nghi } là cố định: giờ, km, thứ tự, người lấy nguyên, không tính lại; người đó chỉ rảnh từ chot.ve. Tạo bằng DP.chot(P, [vị trí chuyến]).
     Biết giờ về thật thì gán chot.ve. Đơn rớt: đặt rot: true vào đúng đơn trong chuyến đã chốt → hàng của phần đó tính là chưa giao, xếp lại được từ lúc chuyến ấy về kho.
     P.bayGio (phút) = giờ hiện tại: chuyến chưa chốt không rời kho trước giờ này. Đơn phát sinh: thêm vào don khi khởi tạo, rồi DP.deXuat(a, moc, P).
   Giờ (chủ 28/12: buổi sáng mô phỏng từ 9:00): roi = lúc bắt đầu lên hàng, chay = lúc xe chạy. Chuyến đầu của mỗi người rời kho đúng đầu ca thì hàng đã soạn sẵn: chay = roi (chờ giờ khách hẹn cũng vậy, tới trước giờ nghỉ trưa).
     Chuyến đầu đi muộn vì bayGio, roi tự đặt hoặc hàng rớt vừa về (điều phối chốt 28/12) và mọi chuyến khác: cộng phút lên hàng.
     ca 'sang' = quản lý xếp cho buổi sáng: chuyến đầu không lùi giờ, đơn hẹn từ giờ nghỉ trưa trở đi không phải chờ (màn hình tự cảnh báo tới sớm).
     Bộ xếp Z.xep luôn cộng phút lên hàng, nên batDau gửi cho nó = giờ vào ca trừ phút lên hàng (9:00 − 30 phút = 8.5).
   n = số tải (đơn toàn cát đất sét) hoặc số kiện; bỏ trống = lấy hết phần còn lại. Thứ tự chuyen = thứ tự chạy của mỗi người. */
(function (root, f) { if (typeof module !== 'undefined') module.exports = f(); else root.DieuPhoi = f(); })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
// Số chủ đã chốt (nguồn: chu-2312-demo-D2.md). Không thêm số mới ở đây.
const LUAT = { kgXeTron: 200, taiCatNhe: 10, sangVe: 13.5, choLe: 60, diVong: 3, tangCa: 30, btCity: 30, btKhac: [35, 40] };
const LYDO = ['Thuận tuyến hơn', 'Ưu tiên khách lẻ', 'Khách cần hàng gấp', 'Khách có thể chờ', 'Tận dụng sức chứa', 'Giảm số chuyến', 'Giảm chi phí', 'Gần kho để giao sau', 'Tránh đường kẹt hoặc khó đi',
  'Shipper quen địa bàn', 'Cân bằng công việc', 'Đặc điểm riêng của khách hàng', 'Kinh nghiệm thực tế của quản lý', 'Lý do khác'];
const nfc = s => String(s == null ? '' : s).normalize('NFC'), so = (x, n = 1) => String(Math.round(x * 10 ** n) / 10 ** n).replace('.', ','), tong = (a, f) => a.reduce((s, x) => s + f(x), 0);
const gio = p => { p = Math.round(p); return Math.floor(p / 60) + ':' + String(p % 60).padStart(2, '0'); };

function DieuPhoi(V) {
  const { Z, bang, kho } = V, D = new Map(V.don.map(d => [String(d.ma), d])), xm = (V.doiXe || {}).xemay || {}, bt = (V.doiXe || {}).bantai || {};
  const C = V.ca || {}, BD = (C.sang && C.sang.bd != null ? C.sang.bd : 8.25) * 60, NG = C.nghi || { tu: 12, den: 13 }, KT = (C.chieu && C.chieu.kt != null ? C.chieu.kt : 17.5) * 60, NT = NG.tu * 60, ND = NG.den * 60, LN = ND - NT;
  const TOC = +xm.toc || 25, BOC = +xm.bocPhut || 30, NHA = 5, CHO = 30, KG = +xm.maxKg || LUAT.kgXeTron;
  const ten = m => (V.ten ? V.ten(m) : '#' + m), si = m => nfc((D.get(m) || {}).kenh).trim().toLowerCase() === 'sỉ';
  const nhoDon = new Map();
  // Mỗi đơn: đơn vị chia (tải nếu toàn cát đất sét, còn lại là kiện = đơn vị bán trên dòng), tổng, kg
  function donVi(ma) {
    if (nhoDon.has(ma)) return nhoDon.get(ma);
    const d = D.get(ma); if (!d) return null;
    const s = Z.soat(d.mon, bang, KG), dong = d.mon.map((m, i) => ({ i, sl: +m.sl || 0, hs: +m.hs > 1 ? +m.hs : +(nfc(m.ten).match(/tải (\d+)/i) || [])[1] && /^tải/i.test(nfc(m.dv)) ? +nfc(m.ten).match(/tải (\d+)/i)[1] : 1, m, ...s.dong[i] })), hang = dong.filter(x => !x.tang && x.sl > 0), tai = hang.length > 0 && hang.every(x => x.catNhe);
    const o = { ma, dong, hang, tai, dv: tai ? 'tải' : 'kiện', n: tai ? tong(hang, x => x.dinhMuc) : tong(hang, x => x.sl), kg: s.kg, uoc: dong.filter(x => x.uoc).length }; o.n = Math.round(o.n * 1000) / 1000;
    nhoDon.set(ma, o); return o; }
  const thuTu = P => { const a = P.chuyen.map((_, i) => i); return a.filter(i => P.chuyen[i].chot).concat(a.filter(i => !P.chuyen[i].chot)); };   // chuyến đã chốt luôn tính trước
  // n màn hình gửi về đã làm tròn 3 số lẻ, nên lệch dưới 0,002 thì coi là tròn túi (1 túi ít nhất 0,1 tải).
  // Cấp hàng cho từng phần theo thứ tự trong phương án; quà tặng đi cùng phần đầu. Trả { lay, loi }
  function capHang(P) {
    const con = {}, kq = [], loi = [];
    const lo = ma => con[ma] || (con[ma] = { r: donVi(ma).dong.map(x => x.sl), qua: false });
    thuTu(P).forEach(i => { const c = P.chuyen[i]; kq[i] = []; c.don.forEach((p, j) => { const o = donVi(p.ma); if (!o) { loi.push({ i, ma: p.ma, chu: ten(p.ma) + ' không có trong danh sách.' }); kq[i][j] = null; return; }
      if (p.rot) { kq[i][j] = p.lay; return; }
      const L = lo(p.ma), lay = o.dong.map(() => 0);
      if (p.lay) o.dong.forEach((x, k) => { const v = +p.lay[k] || 0; if (v > L.r[k] + 1e-6) loi.push({ i, ma: p.ma, chu: ten(p.ma) + ' xếp nhiều hơn số hàng của đơn.' }); lay[k] = Math.min(v, L.r[k]); L.r[k] -= lay[k]; });
      else { let can = p.n == null ? Infinity : +p.n; const conLai = tong(o.hang, x => L.r[x.i] * (o.tai ? x.dinhMuc / x.sl : 1)); if (p.n != null && can > conLai + 2e-3) loi.push({ i, ma: p.ma, chu: ten(p.ma) + ' xếp ' + so(can) + ' ' + o.dv + ', chỉ còn ' + so(conLai) + '.' });
        for (const x of o.hang) { if (can <= 2e-3) break; const u = o.tai ? x.dinhMuc / x.sl : 1, w = can / u, k = Math.round(w * x.hs) / x.hs, v = Math.min(Math.abs(w - k) * u < 2e-3 ? k : w, L.r[x.i]); lay[x.i] = v; L.r[x.i] -= v; can -= v * u; } }
      if (!L.qua) { o.dong.forEach((x, k) => { if (x.tang && !p.lay) { lay[k] = L.r[k]; L.r[k] = 0; } }); L.qua = true; }
      if (o.hang.some(x => !/^(kg|kí|ký|gram|gr|g|lạng)$/i.test(nfc(x.m.dv).trim()) && Math.abs(lay[x.i] * x.hs - Math.round(lay[x.i] * x.hs)) > 1e-6 && Math.abs(lay[x.i] - x.sl) > 1e-6)) loi.push({ i, ma: p.ma, chu: ten(p.ma) + ' bị chia lẻ, phải theo túi hoặc kiện nguyên.' });
      kq[i][j] = lay; }); });
    const thieu = []; for (const [ma] of D) { const o = donVi(ma), r = con[ma] ? con[ma].r : null, c = r ? tong(o.hang, x => r[x.i] * (o.tai ? x.dinhMuc / x.sl : 1)) : o.n; if (c > 1e-6 && !(P.hoan || []).includes(ma)) thieu.push({ ma, n: Math.round(c * 1000) / 1000, dv: o.dv, het: !r }); }
    return { lay: kq, loi, thieu, con }; }
  const monPhan = (ma, lay) => donVi(ma).dong.map((x, k) => ({ ...x.m, sl: lay[k] })).filter(m => m.sl > 1e-9);
  const kmA = (a, b) => { if (!a || !b) return NaN; if (a === b || (a[0] === b[0] && a[1] === b[1])) return 0; const v = V.km(a, b); return v >= 0 ? v : NaN; };

  // Sức chứa 1 chuyến
  function taiXe(xe, mon) {
    const s = Z.soat(mon, bang, KG), nhe = s.dong.filter(x => x.catNhe && !x.tang), khac = s.dong.filter((x, i) => !x.catNhe && !x.tang), tai = tong(nhe, x => x.dinhMuc), kgKhac = tong(khac, x => x.kg);
    const kien = tong(mon.filter((m, i) => !s.dong[i].tang), m => +m.sl || 0), o = { kg: s.kg, kien: Math.round(kien * 100) / 100, tai, kgKhac, uoc: s.dong.some(x => x.uoc), loi: [], chuaRo: [] };
    if (xe === 'bantai') {   // chủ 28/12: 30 tải CITYCAT; các mẫu khác 35–40
      let thap = 0, cao = 0, kgL = 0; mon.forEach((m, i) => { const x = s.dong[i]; if (x.tang) return; if (x.loai === 'tai' && !/cát tắm/i.test(nfc(m.ten))) { const city = /citycat/i.test(nfc(m.ten)); thap += x.dinhMuc / (city ? LUAT.btCity : LUAT.btKhac[1]); cao += x.dinhMuc / (city ? LUAT.btCity : LUAT.btKhac[0]); } else kgL += x.kg; });
      o.dung = cao; if (thap > 1 + 1e-6) o.loi.push('Bán tải quá đầy: ' + Math.round(thap * 100) + '% (đầy xe là 30 tải CITYCAT, cát khác 35–40 tải).'); else if (cao > 1 + 1e-6) o.chuaRo.push('Bán tải ở khoảng 35–40 tải, chưa rõ loại cát này đầy xe ở mức nào.');
      if (kgL > 0.5) o.chuaRo.push('Bán tải chở được bao nhiêu hàng không phải cát: chưa có số.'); o.con = cao < 1 ? { taiCity: Math.floor((1 - cao) * LUAT.btCity + 1e-6) } : {}; return o; }
    for (const l of s.loi) { if (/không đủ chỗ xếp/.test(l)) o.chuaRo.push('Có thể không đủ chỗ xếp trên xe (máy ước theo loại hàng).');
      else if (/^đủ 10 tải/.test(l)) o.loi.push('Đã đủ 10 tải cát, không chất thêm hàng khác.'); else if (/^quá/.test(l)) o.loi.push('Nặng ' + Math.round(s.kg) + ' kg, quá ' + KG + ' kg.'); else o.loi.push('Quá số lượng một xe: ' + l + '.'); }
    const thuan = nhe.length > 0 && !khac.length; o.dung = thuan ? tai / LUAT.taiCatNhe : s.kg / KG;
    o.con = thuan ? { tai: Math.max(0, Math.round((LUAT.taiCatNhe - tai) * 100) / 100), kgKhac: Math.max(0, Math.floor(KG - s.kg)) } : { kg: Math.max(0, Math.floor(KG - s.kg)) };
    if (s.kg > KG + 0.5 && !o.loi.length) o.chuaRo.push('Chở ' + Math.round(s.kg) + ' kg theo mức 10 tải cát; xe máy chở mức này có an toàn không thì chưa kiểm.'); return o; }

  // Chạy 1 chuyến theo ĐÚNG thứ tự người dùng xếp (không tự đảo điểm)
  const henCua = m => { const d = D.get(m), h = d.hen == null ? null : typeof d.hen === 'object' ? d.hen : { den: d.hen }; return h || (d.ca === 'chieu' ? { tu: NG.den, ca: 1 } : null); };
  function chay(c, t0, toc, boc) {
    let t = t0 + boc, p = kho, km = 0, x = t, canDoi = -Infinity; const dung = [];
    for (const q of c.don) { const xy = (D.get(q.ma) || {}).xy, k = kmA(p, xy); let h = henCua(q.ma); if (c.ca === 'sang' && h && h.tu >= NG.tu) h = null; km += k; t += k / toc * 60; x += k / toc * 60; const toi = t; if (h && h.tu != null) { canDoi = Math.max(canDoi, h.tu * 60 - x); if (t < h.tu * 60) t = h.tu * 60; }
      dung.push({ ma: q.ma, luc: t, cho: t - toi, tre: h && h.den != null ? Math.max(0, t - h.den * 60) : 0 }); t += NHA; x += NHA; p = xy; }
    const kv = kmA(p, kho); return { km: km + kv, ve: t + kv / toc * 60, dung, canDoi }; }
  const phaiCho = v => (v.canDoi > CHO + 0.5 ? v.canDoi - CHO : 0);

  // chiGio = chỉ cần giờ và km (dò nhiều cách): bỏ phần cân tải, kg và n trả về 0
  function tinh(P, chiGio) {
    const H = capHang(P), nguoi = {}, chuyen = [], khach = {};
    const rotVe = {};   // đơn rớt: hàng về tới kho lúc nào
    thuTu(P).forEach(i => { const c = P.chuyen[i];
      const L = nguoi[c.tx] || (nguoi[c.tx] = { tx: c.tx, t: BD, nghi: null, km: 0, kg: 0, chuyen: 0, phutChay: 0 }), bai = c.xe === 'bantai', toc = bai ? +bt.toc || TOC : TOC, len = bai ? +bt.bocPhut || BOC : BOC, dau = !L.chuyen && c.ca !== 'chieu'; let boc = len;
      const mon = chiGio ? [] : c.don.flatMap((p, j) => (H.lay[i][j] ? monPhan(p.ma, H.lay[i][j]) : []));
      if (!c.don.length) { chuyen[i] = { i, tx: c.tx, xe: c.xe || 'xemay', rong: true, km: 0, kg: 0, kien: 0, dung: [], tai: taiXe(c.xe, []) }; return; }
      let t = L.t, v; const nghi = tu => { L.nghi = { tu, den: tu + LN }; };
      if (c.chot) { const h = c.chot; t = h.roi; if (h.nghi) L.nghi = h.nghi; v = chay(c, t, toc, boc); v.km = h.km; v.ve = h.ve; v.dung.forEach(d => { const w = henCua(d.ma); d.luc = h.luc[d.ma]; d.tre = w && w.den != null ? Math.max(0, d.luc - w.den * 60) : 0; }); }
      else { const roi = Math.max(c.roi || 0, P.bayGio || 0, ...c.don.map(p => rotVe[p.ma] || 0));
      if (c.ca === 'chieu' && !L.nghi) { const s = Math.max(ND, t + LN); nghi(s - LN); t = s; }
      if (!L.nghi && t >= NT) { nghi(t); t += LN; }
      if (roi > t) { if (!L.nghi && roi >= NT && roi - Math.max(t, NT) >= LN) nghi(Math.max(t, NT)); t = roi; }
      if (dau && t <= BD) boc = 0; v = chay(c, t, toc, boc); let dl = dau && c.ca === 'sang' ? 0 : phaiCho(v); if (!boc && dl > 0 && t + dl >= NT) { boc = len; v = chay(c, t, toc, boc); dl = phaiCho(v); }
      if (dl > 0) { let t2 = t + dl; if (!L.nghi && t2 >= NT) { const tu = Math.max(t, NT); if (t2 - tu < LN) t2 = tu + LN; nghi(tu); } t = t2; v = chay(c, t, toc, boc); }
      if (!L.nghi && t >= NT - 60 && Math.round(v.ve) > ND + 30) { nghi(t); t += LN; boc = len; v = chay(c, t, toc, boc); }   // chưa ăn trưa thì không nhận chuyến kéo quá 13:30
      }
      v.ve = Math.round(v.ve); v.dung.forEach(d => { d.luc = Math.round(d.luc); d.tre = Math.round(d.tre); });
      if (c.chot) c.don.forEach(p => { if (p.rot) rotVe[p.ma] = Math.max(rotVe[p.ma] || 0, v.ve); });
      const T = chiGio ? { kg: 0, kien: 0, dung: 0 } : taiXe(c.xe, mon), kq = { i, tx: c.tx, chot: !!c.chot, nghi: L.nghi, xe: c.xe || 'xemay', roi: Math.round(t), chay: c.chot ? c.chot.chay || c.chot.roi : Math.round(t + boc), ve: v.ve, km: v.km, kg: T.kg, kien: T.kien, tai: T, dung: v.dung.map((d, j) => { const xy = q => (q ? (D.get(q.ma) || {}).xy : kho), a = xy(c.don[j - 1]), b = xy(c.don[j]), e = xy(c.don[j + 1]), o = donVi(d.ma), lay = H.lay[i][j];
        const m = lay && !chiGio ? monPhan(d.ma, lay) : [], s = m.length ? Z.soat(m, bang, KG) : { kg: 0, dong: [] };
        return { ...d, rot: !!c.don[j].rot, xy: b, kmThem: c.don.length > 1 ? kmA(a, b) + kmA(b, e) - kmA(a, e) : v.km, kg: s.kg, n: Math.round((o ? (o.tai ? tong(s.dong.filter(x => !x.tang), x => x.dinhMuc) : tong(m.filter((_, k) => !s.dong[k].tang), x => x.sl)) : 0) * 1000) / 1000, dv: o ? o.dv : '' }; }) };
      chuyen[i] = kq; L.t = v.ve; L.km += v.km; L.kg += T.kg; L.chuyen++; L.phutChay += v.ve - kq.roi;
      kq.dung.forEach(d => d.rot || (khach[d.ma] = khach[d.ma] || []).push({ luc: d.luc, chuyen: i, n: d.n })); });
    const N = Object.values(nguoi).filter(x => x.chuyen).map(x => ({ tx: x.tx, chuyen: x.chuyen, km: x.km, kg: x.kg, phutChay: x.phutChay, ve: x.t, nghi: x.nghi || (x.t < KT ? { tu: Math.max(x.t, NT), den: Math.max(x.t, NT) + LN, sau: true } : null), tangCa: Math.max(0, x.t - KT) }));
    const K = Object.entries(khach).map(([ma, v]) => { v.sort((a, b) => a.luc - b.luc); return { ma, dau: v[0].luc, du: v[v.length - 1].luc, lan: v.length, choGiua: v[v.length - 1].luc - v[0].luc }; });
    const co = chuyen.filter(c => !c.rong), f = (a, g) => (a.length ? tong(a, g) / a.length : 0);
    return { chuyen, nguoi: N, khach: K, loiHang: H.loi, chuaXep: H.thieu, hoan: (P.hoan || []).slice(),
      tong: { km: tong(co, c => c.km), chuyen: co.length, nguoi: N.length, kg: tong(co, c => c.kg), kien: tong(co, c => c.kien), sucDung: f(co, c => c.tai.dung), veCuoi: Math.max(0, ...N.map(x => x.ve)), tangCa: tong(N, x => x.tangCa), tangCaMax: Math.max(0, ...N.map(x => x.tangCa)), phutChay: tong(N, x => x.phutChay),
        lechViec: N.length > 1 ? Math.max(...N.map(x => x.phutChay)) - Math.min(...N.map(x => x.phutChay)) : 0, tbDau: f(K, k => k.dau), tbDu: f(K, k => k.du), choGiua: tong(K, k => k.choGiua) } }; }

  // Admin chốt tuyến: đóng băng các chuyến đã chọn (bỏ trống = mọi chuyến có đơn). Trả phương án mới, không sửa bản cũ.
  function chot(P, vt) { const k = tinh(P), H = capHang(P); return { ...P, chuyen: P.chuyen.map((c, i) => { const q = k.chuyen[i]; if (c.chot || q.rong || (vt && !vt.includes(i))) return c;
    return { ...c, don: c.don.map((p, j) => ({ ma: p.ma, lay: H.lay[i][j] })), chot: { roi: q.roi, chay: q.chay, ve: q.ve, km: q.km, luc: Object.fromEntries(q.dung.map(d => [d.ma, d.luc])), nghi: q.nghi } }; }) }; }

  /* Kiểm 3 mức: 'batBuoc' (tải, hàng: phải sửa), 'canhBao' (giờ, tuyến: quản lý quyết), 'chuaXacMinh' (thiếu số hoặc số chưa kiểm). */
  function kiem(P, kq) {
    kq = kq || tinh(P); const R = [], them = (muc, loai, chu, x = {}) => R.push({ muc, loai, chu, ...x });
    kq.loiHang.forEach(l => them('batBuoc', 'hang', l.chu, { chuyen: l.i, ma: l.ma }));
    P.chuyen.forEach((c, i) => (c.don || []).forEach(p => { if ((P.hoan || []).includes(p.ma)) them('batBuoc', 'hoan', ten(p.ma) + ' vừa hoãn vừa nằm trong chuyến.', { chuyen: i, ma: p.ma }); }));
    for (const c of kq.chuyen) { if (c.rong) continue; const x = { chuyen: c.i };
      c.tai.loi.forEach(l => them('batBuoc', 'tai', l, x)); c.tai.chuaRo.forEach(l => them('chuaXacMinh', 'tai', l, x)); if (c.tai.uoc) them('chuaXacMinh', 'can', 'Có món chưa có số cân, đang dùng số ước.', x);
      if (!c.tx) them('canhBao', 'nguoi', 'Chưa chọn người đi.', x);
      if (!(c.km >= 0)) them('chuaXacMinh', 'viTri', 'Có đơn chưa rõ vị trí nên chưa tính được km và giờ.', x);
      if (c.xe === 'bantai') them('chuaXacMinh', 'banTai', 'Giờ bán tải là số ước, đường tính theo đường xe máy.', x);
      for (const d of c.dung) { if (d.rot) continue; if (d.tre > 0) them('canhBao', 'hen', ten(d.ma) + ' trễ hẹn ' + d.tre + ' phút.', { ...x, ma: d.ma, phut: d.tre }); const o = D.get(d.ma); if (o && o.viTri && o.viTri !== 'ghim' && o.viTri !== 'duong') them('chuaXacMinh', 'viTri', ten(d.ma) + ' mới biết khoảng khu vực, nên ghim lại.', { ...x, ma: d.ma }); }
      const N = kq.nguoi.find(n => n.tx === c.tx), chuaNghi = !N.nghi || N.nghi.sau || N.nghi.tu >= c.roi;
      if (c.roi < NT && chuaNghi && c.ve > LUAT.sangVe * 60 + 0.5) them('canhBao', 'sang', 'Chuyến sáng về ' + gio(c.ve) + ', trễ hơn ' + gio(LUAT.sangVe * 60) + '.', { ...x, phut: c.ve - LUAT.sangVe * 60 }); }
    for (const n of kq.nguoi) if (n.tangCa > 0) them('canhBao', 'tangCa', n.tx + ' về ' + gio(n.ve) + ', tăng ca ' + Math.round(n.tangCa) + ' phút' + (n.tangCa > LUAT.tangCa ? ' (quá mức ' + LUAT.tangCa + ' phút)' : '') + '.', { tx: n.tx, phut: n.tangCa });
    // Khách sỉ lớn (quá 1 xe thường, như bộ xếp) làm khách lẻ trễ / đi vòng: so với chính phương án này khi bỏ các đơn đó ra
    const siLon = m => si(m) && donVi(m).kg > KG + 0.01;
    if (P.chuyen.some(c => c.don.some(p => siLon(p.ma)))) { const P0 = { ...P, chuyen: P.chuyen.map(c => (c.chot ? c : { ...c, don: c.don.filter(p => !siLon(p.ma)) })) }, k0 = tinh(P0), g = new Map(k0.khach.map(k => [k.ma, k.du]));
      for (const k of kq.khach) if (g.has(k.ma) && !si(k.ma) && k.du - g.get(k.ma) > LUAT.choLe + 0.5) them('canhBao', 'leCho', ten(k.ma) + ' (khách lẻ) nhận trễ thêm ' + Math.round(k.du - g.get(k.ma)) + ' phút vì khách sỉ, quá ' + LUAT.choLe + ' phút.', { ma: k.ma, phut: k.du - g.get(k.ma) });
      kq.chuyen.forEach((c, i) => { const a = k0.chuyen[i]; if (!c.rong && !a.rong && c.dung.some(d => siLon(d.ma)) && c.km - a.km > LUAT.diVong + 0.05) them('canhBao', 'diVong', 'Chuyến đi vòng thêm ' + so(c.km - a.km) + ' km vì ghép khách sỉ, quá ' + LUAT.diVong + ' km.', { chuyen: i, km: c.km - a.km }); }); }
    for (const t of kq.chuaXep) them('canhBao', 'chuaXep', ten(t.ma) + (t.het ? ' chưa xếp.' : ' còn ' + so(t.n) + ' ' + t.dv + ' chưa xếp.'), { ma: t.ma, n: t.n });
    const thu = { batBuoc: 0, canhBao: 1, chuaXacMinh: 2 }; return R.sort((a, b) => thu[a.muc] - thu[b.muc]); }

  // Kết quả bộ xếp → phương án (giữ đúng thứ tự giao và đúng số hàng từng phần)
  function tuMay(r) {
    const g0 = m => String(m).replace(/#\d+$/, '');
    const chuyen = r.xe.map(x => ({ tx: x.tx, xe: 'xemay', don: x.don.map(k => { const ma = g0(k), ph = (r.phan || {})[k]; if (!ph) return { ma }; const o = donVi(ma), lay = o.dong.map(() => 0);
      ph.forEach(l => { const i = o.dong.findIndex((y, j) => String(y.m.sku) === String(l.sku) && nfc(y.m.ten) === nfc(l.ten) && nfc(y.m.dv) === nfc(l.dv) && lay[j] + l.sl <= y.sl + 1e-6); if (i >= 0) lay[i] += l.sl; }); return { ma, lay }; }) }));
    (r.banTai || []).forEach(b => chuyen.push({ tx: '', xe: 'bantai', don: [{ ma: b.ma }] })); return { chuyen, hoan: [] }; }

  // Dấu nhận dạng để gộp phương án trùng: không phân biệt tên người, chỉ xét nhóm chuyến theo từng người
  function dau(P) { const H = capHang(P), o = {}; P.chuyen.forEach((c, i) => { if (c.don.length) (o[c.tx] = o[c.tx] || []).push(c.xe + ':' + c.don.map((p, j) => p.ma + '/' + (H.lay[i][j] || []).map(x => so(x, 2)).join(',')).join('>')); }); return Object.values(o).map(x => x.join('|')).sort().join('||') + '~' + (P.hoan || []).slice().sort().join(); }

  // So hai phương án: chênh = B trừ A
  function soSanh(A, B) {
    const a = tinh(A), b = tinh(B), t = {}; for (const k in b.tong) t[k] = b.tong[k] - a.tong[k];
    const ka = new Map(a.khach.map(k => [k.ma, k])), khach = b.khach.filter(k => ka.has(k.ma)).map(k => ({ ma: k.ma, dau: k.dau - ka.get(k.ma).dau, du: k.du - ka.get(k.ma).du })).filter(k => k.dau || k.du), kb = new Set(b.khach.map(k => k.ma));
    const nhin = (P, q) => { const o = {}; q.chuyen.forEach(c => c.dung.forEach(d => { const x = o[d.ma] = o[d.ma] || { tx: [], cung: new Set(), phan: [], buoi: [] }; x.tx.push(c.tx); c.dung.forEach(e => e.ma !== d.ma && x.cung.add(e.ma)); x.phan.push(d.n); x.buoi.push(c.roi < NT ? 'sang' : 'chieu'); })); return o; };
    const x = nhin(A, a), y = nhin(B, b), doi = []; for (const ma of new Set([...Object.keys(x), ...Object.keys(y)])) { const p = x[ma], q = y[ma];
      if (!p || !q) { doi.push({ ma, loai: q ? 'themVao' : (B.hoan || []).includes(ma) ? 'hoan' : 'boRa' }); continue; }
      const s = v => v.slice().sort().join(); if (s(p.tx) !== s(q.tx)) doi.push({ ma, loai: 'doiNguoi', tu: p.tx, den: q.tx }); if (s([...p.cung]) !== s([...q.cung])) doi.push({ ma, loai: 'doiGhep', tu: [...p.cung], den: [...q.cung] });
      if (s(p.phan) !== s(q.phan)) doi.push({ ma, loai: 'doiChia', tu: p.phan, den: q.phan }); if (s(p.buoi) !== s(q.buoi)) doi.push({ ma, loai: 'doiBuoi', tu: p.buoi, den: q.buoi }); }
    const cu = c => c.dung.map(d => d.ma).join('>'), tap = c => c.dung.map(d => d.ma).sort().join(); b.chuyen.forEach(c => { if (c.rong || c.dung.length < 2) return; const z = a.chuyen.find(e => !e.rong && tap(e) === tap(c)); if (z && cu(z) !== cu(c)) doi.push({ loai: 'doiThuTu', tu: z.dung.map(d => d.ma), den: c.dung.map(d => d.ma) }); });
    return { chenh: t, khach, thieu: a.khach.filter(k => !kb.has(k.ma)).map(k => k.ma), doi, a, b }; }

  // ===== V2: tối đa 3 phương án, dựng từ bộ xếp đang có =====
  // cachChay(a): các bộ tham số để gọi Z.xep (chạy trong worker của màn hình). a = đầu vào D3 như đang dùng.
  function cachChay(a) {
    const chinh = (a.nguoi || []).filter(n => typeof n !== 'object' || n.vai !== 'duphong'), b = { ...a, toanNgay: true };
    return [{ ten: 'D3', a: b }, { ten: 'D3 giao đủ sớm', a: { ...b, giaoPhanSauGap: true } }, { ten: 'D2 cả ngày', a: { ...a, toanNgay: false, leTruoc: false } }]
      .concat(chinh.length > 1 ? [{ ten: 'D3 một người', a: { ...b, nguoi: [chinh[0]] } }] : [])
      .concat(((h) => (h.length && h.length < a.don.length ? [{ ten: 'D3 hoãn đơn được phép', hoan: h, a: { ...b, don: a.don.filter(d => !h.includes(String(d.ma))) } }] : []))(a.don.filter(d => { const x = D.get(String(d.ma)) || {}; return x.coTheHoan && !x.gap; }).map(d => String(d.ma)))); }
  // Đầu vào cho bộ xếp: chỉ phần hàng CHƯA chốt, chưa hoãn. Mọi người rảnh từ 13:00 trở đi thì đơn sáng gộp chung với đơn chiều.
  const nen = P => (P ? { ...P, chuyen: P.chuyen.filter(c => c.chot), hoan: (P.hoan || []).slice() } : { chuyen: [], hoan: [] });
  function dauVao(a, P) {
    const N = nen(P), H = capHang(N), k = tinh(N), ds = chinh_(), ranh = Math.min(...ds.map(t => { const n = k.nguoi.find(x => x.tx === t); return n ? n.ve : 0; })), chieu = Math.max(ranh, N.bayGio || 0) >= ND;
    return { ...a, don: a.don.filter(d => !N.hoan.includes(String(d.ma))).map(d => { const r = (H.con[d.ma] || {}).r; return { ...d, ...(chieu ? { ca: 'chieu' } : {}), mon: r ? d.mon.map((m, i) => ({ ...m, sl: r[i] })).filter(m => m.sl > 1e-9) : d.mon }; }).filter(d => { const r = (H.con[d.ma] || {}).r; return !r || donVi(d.ma).hang.some(x => r[x.i] > 1e-9); }) }; }
  const chinh_ = () => (V.nguoi || []).filter(n => n.vai !== 'duphong' && n.coMat !== false).map(n => n.ten || n);
  // Giữ nguyên các chuyến máy đã ghép, chia lại cho ds người (gồm dự phòng): dời / đổi từng chuyến tới khi khách không nhận sớm hơn được nữa.
  function chiaLai(P, ds) {
    const diem = Q => { const k = tinh(Q); return [tong(k.chuyen, c => tong(c.dung, d => d.tre)), Math.max(0, k.tong.tangCaMax - LUAT.tangCa), Math.round(k.tong.tbDu * 10), k.tong.tangCa]; }, hon = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] < y[i]; return false; };
    const yen = P.chuyen.filter(c => c.chot), bai = P.chuyen.filter(c => c.xe === 'bantai' && !c.chot), n0 = yen.length; let Q = { ...P, chuyen: yen.concat(P.chuyen.filter(c => c.xe !== 'bantai' && !c.chot)) }, b = diem(Q);
    for (let doi = true; doi;) { doi = false; for (let i = n0; i < Q.chuyen.length; i++) for (const tx of ds) for (let k = n0; k < Q.chuyen.length; k++) { const l = Q.chuyen.slice(), [c] = l.splice(i, 1); l.splice(k, 0, { ...c, tx }); const R = { ...Q, chuyen: l }, d = diem(R); if (hon(d, b)) { Q = R; b = d; doi = true; } } }
    const N = tinh(Q).nguoi, p = ds[ds.length - 1], x = N.find(n => n.tx === p), it = N.slice().sort((u, v) => u.phutChay - v.phutChay)[0];   // người dự phòng (cuối ds) nhận phần ít việc nhất
    if (!n0 && x && it.tx !== p) Q = { ...Q, chuyen: Q.chuyen.map(c => ({ ...c, tx: c.tx === p ? it.tx : c.tx === it.tx ? p : c.tx })) };
    return { ...Q, chuyen: Q.chuyen.concat(bai) }; }
  const DANG_KE = 10;   // phút: thêm người mà khách nhận sớm hơn chưa tới mức này thì không nêu (tham số kỹ thuật, chưa hỏi chủ)
  // Đơn hoãn: chỉ hoãn đơn nhân viên đã đánh dấu coTheHoan, và chỉ phương án Tiết kiệm được dùng.
  // chon([{ten, r, hoan?}], moc?): moc = phương án quản lý đang xếp (nếu có) để giải thích chênh lệch
  // co = phương án có tuyến đã chốt / đơn hoãn tay / bayGio: giữ nguyên các thứ đó, chuyến mới xếp nối vào sau
  function chon(ds, moc, co) {
    const N = nen(co), noi = N.chuyen.length > 0 || N.bayGio > 0;
    const U = [], thay = new Set(), nap = (P, them) => { const k = dau(P); if (thay.has(k)) return; thay.add(k); const kq = tinh(P), loi = kiem(P, kq); if (loi.some(l => l.muc === 'batBuoc' && !(P.chuyen[l.chuyen] || {}).chot)) return; U.push({ P, kq, loi, them, tre: tong(loi.filter(l => l.loai === 'hen'), l => l.phut) }); };
    for (const x of ds) { if (!x.r || !x.r.xe || !x.r.xe.length) continue; let P = tuMay(x.r); P = { ...P, bayGio: N.bayGio, chuyen: N.chuyen.concat(P.chuyen), hoan: N.hoan.concat(x.hoan || []) }; if (noi) P = chiaLai(P, chinh_()); nap(P, (x.hoan || []).length); }
    if (!U.length) return [];
    const phu = (V.nguoi || []).filter(n => n.vai === 'duphong' && n.coMat !== false).map(n => n.ten), g = U.filter(u => !u.them && !u.kq.chuaXep.length).sort((p, q) => p.kq.tong.tbDu - q.kq.tong.tbDu)[0];
    if (phu.length && g) { const Q = chiaLai(g.P, [...new Set(g.P.chuyen.map(c => c.tx).filter(t => t && t !== phu[0])), phu[0]]); if (g.kq.tong.tbDu - tinh(Q).tong.tbDu >= DANG_KE) nap(Q, 0); }
    const it = Math.min(...U.map(u => u.kq.chuaXep.length)), W0 = U.filter(u => u.kq.chuaXep.length === it), treIt = Math.min(...W0.map(u => u.tre)), W1 = W0.filter(u => u.tre === treIt), tc = W1.filter(u => u.kq.tong.tangCaMax <= LUAT.tangCa + 0.5), W = tc.length ? tc : W1;
    const theo = (f, tap = DU) => tap.slice().sort((p, q) => { const x = f(p), y = f(q); for (let i = 0; i < x.length; i++) if (Math.abs(x[i] - y[i]) > 1e-6) return x[i] - y[i]; return 0; })[0];
    const du = W.filter(u => !u.them), DU = du.length ? du : W, T = u => u.kq.tong, R1 = x => Math.round(x * 10) / 10, chuan = f => { const v = DU.map(f), a = Math.min(...v), b = Math.max(...v); return u => (b - a < 1e-6 ? 0 : (f(u) - a) / (b - a)); };
    const n = [u => T(u).km, u => T(u).nguoi, u => T(u).tbDu, u => T(u).tangCa, u => T(u).lechViec].map(chuan);
    const C3 = [['tietKiem', 'Tiết kiệm chi phí', theo(u => [R1(T(u).km), T(u).chuyen, T(u).nguoi, T(u).phutChay], W)], ['khach', 'Ưu tiên khách hàng', theo(u => [T(u).tbDu, T(u).choGiua, R1(T(u).km)])], ['canBang', 'Cân bằng vận hành', theo(u => [tong(n, f => f(u)), R1(T(u).km)])]];
    const ra = []; for (const [ma, chu, u] of C3) { const cu = ra.find(x => x.u === u); if (cu) { cu.ma.push(ma); cu.ten.push(chu); } else ra.push({ ma: [ma], ten: [chu], u }); }
    return ra.map(x => ({ ma: x.ma, ten: x.ten.join(' + '), plan: x.u.P, kq: x.u.kq, kiem: x.u.loi, giaiThich: giaiThich(x.u, moc && moc.chuyen.some(c => c.don.length) ? { P: moc, chu: 'cách bạn đang xếp' } : ra.length > 1 ? { P: ra.find(y => y !== x).u.P, chu: 'phương án ' + ra.find(y => y !== x).ten[0] } : null, ra.length) })); }

  // Một lần gọi cho worker: a = đầu vào Z.xep như màn D3; moc = phương án admin đang xếp (nếu có)
  const deXuat = (a, moc, co) => { const b = dauVao(a, co); return b.don.length ? chon(cachChay(b).map(c => ({ ten: c.ten, hoan: c.hoan, r: Z.xep(c.a) })), moc, co) : []; };

  // 6 câu của chủ (mục 3), mọi con số lấy từ tinh()
  function giaiThich(u, moc, soPA) {
    const { P, kq } = u, t = kq.tong, ghep = [], nguoi = [], dem = {};
    kq.chuyen.forEach((c, i) => { if (c.rong) return; if (c.chot) { dem[c.tx] = c.ve; nguoi.push('Chuyến ' + (i + 1) + ': ' + c.tx + ', đã chốt, giữ nguyên, về kho ' + gio(c.ve) + '.'); return; } const ds = [...new Set(c.dung.map(d => d.ma))]; if (ds.length > 1) { const le = tong(ds, m => { const xy = D.get(m).xy; return kmA(kho, xy) + kmA(xy, kho); }); ghep.push('Chuyến ' + (i + 1) + ': ' + ds.map(ten).join(', ') + ' đi chung ' + so(c.km) + ' km; đi riêng từng đơn hết ' + so(le) + ' km.'); }
      const truoc = dem[c.tx]; dem[c.tx] = c.ve; nguoi.push('Chuyến ' + (i + 1) + ': ' + (c.tx || 'chưa có người') + (truoc == null ? (c.roi > BD + 1 ? ' đi lúc ' + gio(c.chay) + '.' : ' đi từ đầu ca.') : c.roi - truoc <= 1 ? ', về kho ' + gio(truoc) + ' là đi tiếp luôn.' : ', về kho ' + gio(truoc) + (kq.nguoi.some(n => n.tx === c.tx && n.nghi && n.nghi.tu >= truoc - 1 && n.nghi.den <= c.roi + 1) ? ', nghỉ trưa, đi lúc ' : ', đợi tới giờ khách nhận, đi lúc ') + gio(c.chay) + '.')); });
    const phu = kq.nguoi.filter(n => (V.nguoi || []).some(v => v.ten === n.tx && v.vai === 'duphong')); if (phu.length) nguoi.push('Cần gọi người dự phòng: ' + phu.map(n => n.tx).join(', ') + '.'); nguoi.push('Máy chọn theo ai rảnh trước. Máy chưa biết ai quen địa bàn nào, nên đổi người được.');
    const rieng = []; for (const c of kq.chuyen) for (const d of c.dung) if (!c.chot && c.dung.length > 1 && d.kmThem > 2 && !D.get(d.ma).gap && !D.get(d.ma).hen) rieng.push([d.kmThem, d.ma]); rieng.sort((a, b) => b[0] - a[0]);
    const goiY = rieng.length ? 'Nếu hoãn được ' + ten(rieng[0][1]) + ' thì bớt ' + so(rieng[0][0]) + ' km.' : null;
    const o = { ghep: ghep.length ? ghep : ['Không có chuyến nào ghép nhiều đơn.'], nguoi, loi: [], danhDoi: [], khach: [], chenh: null, goiY, soVoi: moc ? moc.chu : null };
    const them = kq.hoan.slice(kq.hoan.length - (u.them || 0)); if (u.them) o.danhDoi.push('Hoãn sang mai: ' + them.map(ten).join(', ') + '.');
    const phut = p => Math.abs(Math.round(p)) + ' phút';
    if (moc) { const s = soSanh(moc.P, P), c = s.chenh; const mot = (v, nho, chuNho, chuLon) => { if (Math.abs(v) < nho) return; (v < 0 ? o.loi : o.danhDoi).push(v < 0 ? chuNho : chuLon); };
      const cungDon = !s.thieu.length && s.b.khach.length === s.a.khach.length; if (!cungDon) o.danhDoi.push('Hai phương án không giao cùng số đơn (' + s.b.khach.length + ' và ' + s.a.khach.length + '), nên so km chỉ để tham khảo.');
      mot(c.km, 0.05, 'Bớt ' + so(-c.km) + ' km.', 'Thêm ' + so(c.km) + ' km.'); mot(c.chuyen, 0.5, 'Bớt ' + -c.chuyen + ' chuyến.', 'Thêm ' + c.chuyen + ' chuyến.'); mot(c.nguoi, 0.5, 'Bớt ' + -c.nguoi + ' người đi.', 'Thêm ' + c.nguoi + ' người đi.');
      if (cungDon) mot(c.tbDu, 0.5, 'Khách nhận đủ hàng sớm hơn trung bình ' + phut(c.tbDu) + '.', 'Khách nhận đủ hàng muộn hơn trung bình ' + phut(c.tbDu) + '.');
      mot(c.veCuoi, 0.5, 'Người cuối về kho sớm hơn ' + phut(c.veCuoi) + '.', 'Người cuối về kho muộn hơn ' + phut(c.veCuoi) + '.'); mot(c.tangCa, 0.5, 'Bớt ' + phut(c.tangCa) + ' tăng ca.', 'Thêm ' + phut(c.tangCa) + ' tăng ca.'); mot(c.lechViec, 0.5, 'Việc chia đều hơn: hai người lệch nhau ít hơn ' + phut(c.lechViec) + '.', 'Việc chia lệch hơn ' + phut(c.lechViec) + '.');
      o.khach = s.khach.slice().sort((x, y) => x.du - y.du || x.dau - y.dau).map(k => ten(k.ma) + (k.du ? ' nhận đủ ' + (k.du < 0 ? 'sớm' : 'muộn') + ' hơn ' + phut(k.du) : ' nhận phần đầu ' + (k.dau < 0 ? 'sớm' : 'muộn') + ' hơn ' + phut(k.dau))); if (!o.khach.length) o.khach = ['Không khách nào đổi giờ nhận.'];
      o.chenh = { km: Math.round(c.km * 10) / 10, chuyen: c.chuyen, nguoi: c.nguoi, veCuoi: Math.round(c.veCuoi), tbDu: Math.round(c.tbDu), tangCa: Math.round(c.tangCa) }; if (!o.loi.length) o.loi.push('Không hơn ' + moc.chu + ' ở số nào.'); if (!o.danhDoi.length) o.danhDoi.push('Không kém ' + moc.chu + ' ở số nào.');
    } else { const le = tong(kq.khach, k => { const xy = D.get(k.ma).xy; return kmA(kho, xy) + kmA(xy, kho); }); o.soVoi = 'giao riêng từng đơn'; o.loi.push('Cả ngày ' + so(t.km) + ' km; giao riêng từng đơn hết ít nhất ' + so(le) + ' km.'); o.danhDoi.push(soPA === 1 ? 'Máy chỉ tìm được một cách tốt cho các đơn này nên không có gì để đổi.' : 'Chưa có phương án khác để so.'); o.khach = kq.khach.slice().sort((x, y) => x.du - y.du).map(k => ten(k.ma) + ' nhận ' + gio(k.dau) + (k.lan > 1 ? ', đủ ' + gio(k.du) : '')); }
    return o; }

  /* Nút "Tối ưu" (chủ 28/12): sắp lại thứ tự giao trong MỘT chuyến, không đổi đơn, người, số hàng. Ngắn nhất theo đường thật, với điều kiện không đơn nào trễ hẹn hơn và không về muộn hơn trước
     (đơn chiều vẫn không giao trước giờ mở, nên thứ tự bắt phải ngồi chờ sẽ bị loại). → { doi, plan, chu, truoc, sau: { km, roi, ve, thuTu: [{ma, luc}] }, bot, dung: true nếu đã xét mọi thứ tự } */
  function sapLai(P, i) {
    const c = P.chuyen[i], k0 = tinh(P), q0 = k0.chuyen[i], nhin = q => ({ km: q.km, roi: q.roi, ve: q.ve, thuTu: q.dung.map(d => ({ ma: d.ma, luc: d.luc })) }), yen = chu => ({ doi: false, plan: P, chu, truoc: q0.rong ? null : nhin(q0), sau: q0.rong ? null : nhin(q0), bot: 0, dung: true });
    if (c.chot) return yen('Chuyến đã chốt, muốn sắp lại thì mở chốt trước.'); if (c.don.length < 2) return yen('Chuyến có một điểm giao, không cần sắp lại.'); if (!(q0.km >= 0)) return yen('Có đơn chưa rõ vị trí nên chưa sắp lại được.');
    const n = c.don.length, xy = c.don.map(p => D.get(p.ma).xy), M = xy.map(a => xy.map(b => kmA(a, b))), di = xy.map(b => kmA(kho, b)), ve = xy.map(a => kmA(a, kho)), dai = o => o.reduce((t, x, j) => t + (j ? M[o[j - 1]][x] : di[x]), 0) + ve[o[n - 1]], goc = c.don.map((_, j) => j), k = dai(goc);
    const doiThu = o => ({ ...P, chuyen: P.chuyen.map((x, j) => (j === i ? { ...x, don: o.map(v => x.don[v]) } : x)) }), treG = Object.fromEntries(q0.dung.map(d => [d.ma, d.tre])), treKhac = R => tong(R.chuyen, (x) => (x.i === i || x.rong ? 0 : tong(x.dung, d => d.tre)));
    const thu = o => { const Q = doiThu(o), R = tinh(Q), q = R.chuyen[i], cham = q.dung.find(d => d.tre > treG[d.ma]); return { Q, q, cham, ok: !cham && q.ve <= q0.ve && treKhac(R) <= treKhac(k0) }; };
    // loại nhanh: rời kho sớm nhất có thể mà vẫn trễ hẹn hơn trước thì khỏi tính kỹ
    const bai = c.xe === 'bantai', somNhat = Math.max(BD, ...k0.chuyen.filter(x => x.tx === c.tx && !x.rong && x.i !== i && x.ve <= q0.roi).map(x => x.ve)), chacTre = o => chay({ ca: c.ca, don: o.map(v => c.don[v]) }, somNhat, bai ? +bt.toc || TOC : TOC, somNhat === BD ? 0 : bai ? +bt.bocPhut || BOC : BOC).dung.some(d => Math.round(d.tre) > treG[d.ma]);
    let tot = null, chan = null; const du = n <= 8;
    if (du) { const ds = [], xep = (o, con, t) => { if (t >= k - 0.05) return; if (!con.length) { if (t + ve[o[n - 1]] < k - 0.05) ds.push([t + ve[o[n - 1]], o]); return; } con.forEach((x, j) => xep(o.concat(x), con.filter((_, z) => z !== j), t + (o.length ? M[o[o.length - 1]][x] : di[x]))); }; xep([], goc, 0);
      for (const [, o] of ds.sort((a, b) => a[0] - b[0])) { if (chan && chacTre(o)) continue; const r = thu(o); if (r.ok) { tot = r; break; } if (!chan) chan = r; } }
    else for (let o = goc, km = k, lam = true; lam;) { lam = false; for (let a = 0; a < n && !lam; a++) for (let b = 0; b < n && !lam; b++) if (a !== b) for (const m of [0, 1]) { const w = o.slice(); if (m) { const l = Math.min(a, b), h = Math.max(a, b); w.splice(l, h - l + 1, ...w.slice(l, h + 1).reverse()); } else w.splice(b, 0, w.splice(a, 1)[0]); const t = dai(w); if (t < km - 0.05) { const r = thu(w); if (r.ok) { tot = r; o = w; km = t; lam = true; break; } } } }   // ponytail: > 8 điểm chỉ cải thiện dần từ thứ tự đang có, chưa chắc ngắn nhất
    if (!tot) return { ...yen(chan ? 'Giữ nguyên. Có thứ tự ngắn hơn ' + so(k - chan.q.km) + ' km nhưng ' + (chan.cham ? 'làm ' + ten(chan.cham.ma) + ' trễ hẹn thêm ' + (chan.cham.tre - treG[chan.cham.ma]) + ' phút.' : chan.q.ve > q0.ve ? 'phải chờ tới giờ khách nhận, về muộn hơn ' + (chan.q.ve - q0.ve) + ' phút.' : 'làm chuyến sau trễ hẹn.') : du ? 'Thứ tự đang có đã ngắn nhất, không đổi.' : 'Chưa tìm được thứ tự ngắn hơn, không đổi.'), dung: du };
    const som = q0.ve - tot.q.ve; return { doi: true, plan: tot.Q, truoc: nhin(q0), sau: nhin(tot.q), bot: k - tot.q.km, dung: du, chu: 'Bớt ' + so(k - tot.q.km) + ' km (' + so(k) + ' còn ' + so(tot.q.km) + ')' + (som > 0 ? ', về sớm hơn ' + som + ' phút' : '') + '. Thứ tự mới: ' + tot.q.dung.map(d => ten(d.ma)).join(', ') + '.' }; }

  /* Nút "Chia chuyến quá tải" (chủ 28/12): chia chuyến i theo thứ tự: đúng luật tải, ÍT chuyến nhất, ít đơn trễ hẹn (rồi ít phút trễ), ít km. Đơn chỉ bị chẻ khi một mình nó đã quá một xe (theo túi / kiện nguyên, quà đi phần đầu).
     Các chuyến mới cùng người, cùng xe, nằm liền nhau tại chỗ cũ; bằng nhau thì khách lẻ nhận sớm. Không đụng chuyến khác, không tự áp.
     → { doi, plan, chu, truoc: {km, kg}, sau: {km}, chuyen: [{ i, tx, don: [{ma, n, dv, luc}], kg, tai, km, roi, chay, ve }], nhac: [nhắc mới phát sinh] } */
  function chiaChuyen(P, i) {
    const c = P.chuyen[i], yen = chu => ({ doi: false, plan: P, chu, chuyen: [], nhac: [] });
    if (!c || !c.don.length) return yen('Chuyến chưa có đơn.'); if (c.chot) return yen('Chuyến đã chốt, muốn chia lại thì mở chốt trước.');
    const H = capHang(P); if (H.lay[i].some(x => !x)) return yen('Có đơn không có trong danh sách.');
    const vua = ds => !taiXe(c.xe, ds.flatMap(p => monPhan(p.ma, p.lay))).loi.length, goc = c.don.map((p, j) => ({ ma: p.ma, lay: H.lay[i][j] }));
    if (vua(goc)) return yen('Chuyến không quá tải, không cần chia.');
    const M = []; for (const p of goc) { if (vua([p])) { M.push(p); continue; } const o = donVi(p.ma), con = p.lay.slice();   // chẻ: mỗi phần lấy đầy xe theo từng túi / kiện
      for (let dau = true; o.hang.some(x => con[x.i] > 1e-9); dau = false) { const lay = con.map((v, k) => (dau && o.dong[k].tang ? v : 0)); let lon = false;
        for (const x of o.hang) { const r = con[x.i], hs = x.hs || 1, thu = v => { const l = lay.slice(); l[x.i] = v; return vua([{ ma: p.ma, lay: l }]); }; if (r <= 1e-9) continue;
          let v = r; if (!thu(r)) { let a = 0, b = Math.ceil(r * hs); while (b - a > 1) { const g = (a + b) >> 1; if (thu(g / hs)) a = g; else b = g; } v = a / hs; } if (v > 0) { lay[x.i] = v; con[x.i] = r - v; lon = true; } }
        if (!lon) return yen(ten(p.ma) + ' có kiện một mình đã quá một xe, không chia được.'); M.push({ ma: p.ma, lay }); } }
    const n = M.length; if (n > 15) return yen('Chuyến có quá nhiều đơn (' + n + ' phần), bớt đơn ra rồi chia.');   // ponytail: xét đủ mọi cách nên chặn ở 15 phần
    const xy = M.map(p => D.get(p.ma).xy), k0 = v => (v >= 0 ? v : 0), KM = xy.map(a => xy.map(b => k0(kmA(a, b)))), di = xy.map(b => k0(kmA(kho, b))), ve = xy.map(a => k0(kmA(a, kho))), F = 1 << n, dung = new Uint8Array(F), g = new Float64Array(F * n).fill(Infinity), tr = new Int8Array(F * n).fill(-1), dai = new Float64Array(F).fill(Infinity), cuoi = new Int8Array(F); dung[0] = 1;
    for (let m = 1; m < F; m++) { let ok = true; for (let a = 0; a < n && ok; a++) if (m >> a & 1 && !dung[m ^ 1 << a]) ok = false; if (!ok || !vua(M.filter((_, a) => m >> a & 1))) continue; dung[m] = 1;
      for (let a = 0; a < n; a++) if (m >> a & 1) { const t = m ^ 1 << a, w = m * n + a; if (!t) g[w] = di[a]; else for (let b = 0; b < n; b++) if (t >> b & 1 && g[t * n + b] + KM[b][a] < g[w]) { g[w] = g[t * n + b] + KM[b][a]; tr[w] = b; } if (g[w] + ve[a] < dai[m]) { dai[m] = g[w] + ve[a]; cuoi[m] = a; } } }
    const so_ = new Int8Array(F).fill(99), km = new Float64Array(F).fill(Infinity), lay = new Int32Array(F); so_[0] = 0; km[0] = 0;
    for (let m = 1; m < F; m++) { const d = m & -m, r = m ^ d; for (let s = r; ; s = (s - 1) & r) { const u = s | d; if (dung[u]) { const q = so_[m ^ u] + 1, t = km[m ^ u] + dai[u]; if (q < so_[m] || q === so_[m] && t < km[m] - 1e-9) { so_[m] = q; km[m] = t; lay[m] = u; } } if (!s) break; } }
    const duong = u => { const o = []; for (let v = u, a = cuoi[u]; a >= 0;) { o.unshift(a); const b = tr[v * n + a]; v ^= 1 << a; a = b; } return o; };
    const dat = ds => ({ ...P, chuyen: P.chuyen.slice(0, i).concat(ds.map(o => ({ ...c, don: o.map(a => M[a]) })), P.chuyen.slice(i + 1)) });
    // điểm: số đơn trễ hẹn, phút trễ (tính cả chuyến sau), km, khách lẻ nhận, mọi khách nhận
    const diem = ds => { const k = tinh(dat(ds), true), T = k.chuyen.flatMap(x => x.dung).filter(d => d.tre > 0), le = k.khach.filter(x => !si(x.ma)); return [T.length, tong(T, d => d.tre), k.tong.km || 0, le.length ? tong(le, x => x.du) / le.length : 0, k.tong.tbDu]; }, hon = (a, b) => { for (let j = 0; j < 5; j++) if (Math.abs(a[j] - b[j]) > 1e-6) return a[j] < b[j]; return false; };
    const hv = a => (a.length < 2 ? [a] : a.flatMap((x, j) => hv(a.filter((_, z) => z !== j)).map(r => [x, ...r]))), doiCho = (ds, den) => { let t = null; for (const o of ds.length <= den ? hv(ds) : [ds]) { const d = diem(o); if (!t || hon(d, t.d)) t = { ds: o, d }; } return t; };
    const nhom = []; for (let m = F - 1; m; m ^= lay[m]) nhom.push(duong(lay[m])); let tot = doiCho(nhom, 6);
    const mat = o => o.reduce((m, a) => m | 1 << a, 0);
    if (tot.d[0] && n <= 6) { const cat = (o, g, k) => { if (k > 1) { for (let z = 1; z < o.length; z++) if (dung[mat(o.slice(0, z))]) cat(o.slice(z), [...g, o.slice(0, z)], k - 1); return; } if (!dung[mat(o)]) return; const ds = [...g, o], d = diem(ds); if (hon(d, tot.d)) tot = { ds, d }; }; for (const o of hv(M.map((_, a) => a))) cat(o, [], nhom.length); }   // tới 6 phần: xét đủ mọi cách
    else if (tot.d[0]) {   // cách ngắn nhất làm trễ hẹn: thử 40 cách chia ngắn nhất cùng số chuyến, mỗi cách xếp theo km và theo giờ hẹn, rồi từ 24 cách tốt nhất dời / đổi từng đơn tới khi hết khá hơn. ponytail: không chắc tuyệt đối tốt nhất, xem thu.js
      const ung = [], di_ = (m, g, t) => { if (!m) { if (ung.length < 40 || t < ung[39][0]) { ung.push([t, g]); ung.sort((a, b) => a[0] - b[0]); ung.length = Math.min(40, ung.length); } return; } if (ung.length === 40 && t + km[m] >= ung[39][0]) return; const d = m & -m, r = m ^ d; for (let v = r; ; v = (v - 1) & r) { const u = v | d; if (dung[u] && g.length + 1 + so_[m ^ u] === nhom.length) di_(m ^ u, [...g, u], t + dai[u]); if (!v) break; } }; di_(F - 1, [], 0);
      const han = a => { const h = henCua(M[a].ma); return h && h.den != null ? h.den : 99; }, goc_ = ung.flatMap(([, g]) => { const ds = g.map(duong); return [ds, ds.map(o => o.slice().sort((a, b) => han(a) - han(b)))].map(x => doiCho(x, 3)); }).concat(tot).sort((a, b) => (hon(a.d, b.d) ? -1 : hon(b.d, a.d) ? 1 : 0)).slice(0, 24);
      for (let t of goc_) { for (let lam = true; lam;) { lam = false; let hay = t; const thu = ds => { if (!ds.every(o => o.length && dung[mat(o)])) return; const d = diem(ds); if (hon(d, hay.d)) hay = { ds, d }; };
          t.ds.forEach((o, x) => { o.forEach((a, j) => t.ds.forEach((q, y) => { for (let z = 0; z <= q.length - (x === y ? 1 : 0); z++) if (x !== y || z !== j) { const w = t.ds.map(v => v.slice()); w[x].splice(j, 1); w[y].splice(z, 0, a); thu(w); }
            if (y > x) q.forEach((b, z) => { const w = t.ds.map(v => v.slice()); w[x][j] = b; w[y][z] = a; thu(w); }); }));
            for (let y = x + 1; y < t.ds.length; y++) { const w = t.ds.slice(); w[x] = t.ds[y]; w[y] = o; thu(w); } });
          if (hay !== t) { t = hay; lam = true; } } if (hon(t.d, tot.d)) tot = t; } }
    tot.Q = dat(tot.ds);
    const A = tinh(P), B = tinh(tot.Q), moi = B.chuyen.slice(i, i + nhom.length), cu = new Set(kiem(P, A).map(l => l.chu)), kmMoi = tong(moi, x => x.km);
    return { doi: true, plan: tot.Q, chu: 'Chia thành ' + nhom.length + ' chuyến, tổng ' + so(kmMoi) + ' km (đang ' + so(A.chuyen[i].km) + ' km, quá tải).', truoc: { km: A.chuyen[i].km, kg: A.chuyen[i].kg }, sau: { km: kmMoi },
      chuyen: moi.map(x => ({ i: x.i, tx: x.tx, don: x.dung.map(d => ({ ma: d.ma, n: d.n, dv: d.dv, luc: d.luc })), kg: x.kg, tai: x.tai.tai, km: x.km, roi: x.roi, chay: x.chay, ve: x.ve })), nhac: kiem(tot.Q, B).filter(l => l.muc !== 'chuaXacMinh' && !cu.has(l.chu)) }; }

  // ===== Lọc đơn gần nhau (chủ 28/12) — km đường thật, trung bình hai chiều =====
  const CUM_KM = 5;   // SỐ TẠM, chưa hỏi chủ: hai đơn bất kỳ trong một cụm cách nhau không quá mức này
  const cach = (a, b) => { const x = (D.get(a) || {}).xy, y = (D.get(b) || {}).xy; return (kmA(x, y) + kmA(y, x)) / 2; };
  const uocVT = m => { const v = (D.get(m) || {}).viTri; return !!v && v !== 'ghim' && v !== 'duong'; };
  // Đơn gần nhất của 1 đơn, gần trước: [{ma, km, uoc}]; uoc = vị trí một trong hai đơn mới biết khu vực. Đơn chưa có vị trí thì không có mặt.
  function ganNhat(ma, ds) { ma = String(ma); return (ds || [...D.keys()]).map(String).filter(m => m !== ma).map(m => ({ ma: m, km: cach(ma, m), uoc: uocVT(ma) || uocVT(m) })).filter(x => x.km >= 0).sort((a, b) => a.km - b.km || (a.ma < b.ma ? -1 : 1)); }
  // Gom cụm: ghép dần hai cụm gần nhất, xét cặp đơn XA NHẤT nên không bị nối đuôi thành một dải dài. → { nguong, cum: [{ma: [...], xaNhat, kmKho, uoc}], chuaRo: [ma] }, cụm gần kho trước
  function gomCum(nguong, ds) {
    nguong = nguong == null ? CUM_KM : nguong; ds = (ds || [...D.keys()]).map(String).sort(); const co = ds.filter(m => cach(m, m) >= 0 && kmA(kho, D.get(m).xy) >= 0), K = {}; for (const a of co) for (const b of co) if (a < b) { const v = cach(a, b); K[a + '|' + b] = v >= 0 ? v : Infinity; }
    const xa = (A, B) => Math.max(...A.flatMap(a => B.map(b => (a === b ? 0 : K[a < b ? a + '|' + b : b + '|' + a])))), C = co.map(m => [m]);
    for (;;) { let t = null; for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) { const v = xa(C[i], C[j]); if (v <= nguong + 1e-9 && (!t || v < t[0] - 1e-9)) t = [v, i, j]; } if (!t) break; C[t[1]] = C[t[1]].concat(C.splice(t[2], 1)[0]); }
    const k = m => kmA(kho, D.get(m).xy);
    return { nguong, cum: C.map(c => ({ ma: c.sort((a, b) => k(a) - k(b)), xaNhat: xa(c, c), kmKho: Math.min(...c.map(k)), uoc: c.some(uocVT) })).sort((a, b) => a.kmKho - b.kmKho), chuaRo: ds.filter(m => !co.includes(m)) }; }

  /* Bản ghi 1 quyết định (LUOC-DO-QUYET-DINH.md). x = { ngay, luc, nguoiQuyet, may: [kết quả chon()], chonMay: chỉ số | null, plan, lyDo: [chuỗi trong LYDO], ghiChu, thaoTac: [{luc, viec, ma, tu, den, lyDo}] } */
  function banGhi(x) {
    const gon = P => { const k = tinh(P), w = kiem(P, k); return { chuyen: k.chuyen.filter(c => !c.rong).map(c => ({ tx: c.tx, xe: c.xe, ...(c.chot ? { chot: true } : {}), roi: c.roi, chay: c.chay, ve: c.ve, km: +c.km.toFixed(2), kg: +c.kg.toFixed(1), kien: c.kien, tai: +c.tai.tai.toFixed(2), sucDung: +c.tai.dung.toFixed(3), don: c.dung.map(d => ({ ma: d.ma, n: d.n, dv: d.dv, ...(d.rot ? { rot: true } : {}), luc: d.luc, kmThem: +d.kmThem.toFixed(2) })) })), hoan: k.hoan, chuaXep: k.chuaXep, tong: Object.fromEntries(Object.entries(k.tong).map(([a, b]) => [a, +b.toFixed(2)])), kiem: w.map(({ muc, loai, chuyen, ma, phut }) => ({ muc, loai, chuyen, ma, phut })) }; };
    const la = (x.lyDo || []).filter(l => !LYDO.includes(l)); if (la.length) throw new Error('Lý do không có trong danh sách: ' + la.join(', '));
    const goc = x.chonMay != null ? x.may[x.chonMay] : (x.may || [])[0], s = goc ? soSanh(goc.plan, x.plan) : null;
    return { phienBan: 1, ngay: x.ngay, luc: x.luc, nguoiQuyet: x.nguoiQuyet || '',
      dauVao: { ca: { batDau: BD, nghi: [NT, ND], tanCa: KT }, nguoi: (V.nguoi || []).map(n => ({ ten: n.ten || n, vai: n.vai || 'chinh' })), doiXe: { xemay: { toc: TOC, bocPhut: BOC, maxKg: KG } }, luat: LUAT,
        don: [...D.values()].map(d => { const o = donVi(String(d.ma)); return { ma: String(d.ma), kenh: d.kenh || '', ca: d.ca || '', hen: d.hen || null, gap: !!d.gap, coTheHoan: !!d.coTheHoan, xy: d.xy ? d.xy.map(v => Math.round(v * 1e5) / 1e5) : null, viTri: d.viTri || '', quan: d.quan || '', kg: +o.kg.toFixed(1), n: o.n, dv: o.dv, canUoc: o.uoc > 0, kmTuKho: +kmA(kho, d.xy).toFixed(2) }; }) },
      may: (x.may || []).map(m => ({ ma: m.ma, ten: m.ten, ...gon(m.plan) })), cachLam: x.chonMay == null ? 'tuXep' : s && !s.doi.length ? 'giuNguyen' : 'suaPhuongAnMay', chonMay: x.chonMay == null ? null : x.chonMay, admin: gon(x.plan),
      soVoiMay: s ? { phuongAn: goc.ma, chenh: Object.fromEntries(Object.entries(s.chenh).map(([a, b]) => [a, +b.toFixed(2)])), khach: s.khach, doi: s.doi } : null,
      lyDo: x.lyDo || [], ghiChu: x.ghiChu || '', thaoTac: x.thaoTac || [], ketQuaThat: { ghiLuc: null, chuyen: null, don: null, nhanXet: '' } }; }

  return { donVi, tinh, kiem, soSanh, tuMay, dau, cachChay, dauVao, chot, chon, deXuat, giaiThich, sapLai, chiaChuyen, ganNhat, gomCum, CUM_KM, banGhi, gio, LUAT, LYDO };
}
DieuPhoi.LUAT = LUAT; DieuPhoi.LYDO = LYDO; return DieuPhoi;
});
