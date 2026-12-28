// ZakaXep bản demo D2 (KS dữ liệu 23/12) = app-c2/xep.js (C2h + M1b + cân tuần theo tên + bản đồ self.ZAKA_DUONG) ghép 3 chiều với doi-chung-abc/xep-D2.js.
// PHƯƠNG ÁN D2 (chủ 23/12, tn-phase2/chu-2312-ban-tai-700kg.md): B + đơn ≥ NGUONG_BT kg đi bán tải riêng; đơn nhỏ hơn chia kiện nguyên kiểu LẤP ĐẦY (phần đầu đầy, phần dư nhỏ để ghép chuyến khác), tối đa 8 phần — bản sao C2/xep-c2.js (tn-phase2/nc-2112), CHỈ ĐỐI CHỨNG theo tn-phase2/chu-2212-doi-chung-ABC.md. Không dùng vận hành.
// ZakaXep bản demo C2 (KS dữ liệu 22/12) = C2 (gom mới savings + chia túi 1 kg + tăng ca ≤ 30 phút + cân tuần) + luật rời kho muộn cho đơn hẹn chiều (C2h, chờ tại chỗ ≤ 30 phút — TẠM) + M1b. Thiếu kgTuan = tuần mới (không đổi A↔B).
// ZakaXep: bộ xếp chuyến giao hàng chạy trong trang (viết lại từ giai.py + luat_xe.py, 16/12/2026).
// Dữ liệu bản đồ © OpenStreetMap contributors (ODbL). Không chứa SĐT, tên khách, giá hay giá vốn.
(function (G) {
'use strict';
// ---------- LUẬT CHỞ (luat_xe.py) ----------
const HE_SO = 0.32, SUC_CHO = 260, CAN_GHEP = 260;   // SUC_CHO = trần kg QUY ĐỔI (thể tích) 1 xe máy
// Trần kg HÀNG THẬT 1 xe máy = Đội xe (doiXe.xemay.maxKg, Sheet), thiếu thì 200 (chủ 19/12 tối mục 3). 200 kg CHƯA PHẢI mức chứng nhận an toàn. Không tự nâng.
const THAT_MAC = 200; let SUC_THAT = THAT_MAC;
// Trần kg QUY ĐỔI mặc định = cùng số Đội xe (như app đang chạy; điều phối 19/12 theo chủ "không tự nâng"); 260 (SUC_CHO) chỉ khi cấu hình nghiên cứu ch.sucQuyDoi = 260.
let SUC_QD = THAT_MAC;
const thatTu = dx => +((dx || {}).xemay || {}).maxKg || THAT_MAC;
const LIT = { mun_nen: 82*50*26/1000, mun_thom: 85*71*22/1000, go30: 75*40*16/1000, go50: 78*56*17/1000, thung_bys: 40*24*24/1000 };
const HS = { go30: 0.24 };
const MEM = ['tai', 'bao20', 'le', 'bys_tui', 'thung_bys'];   // B8 (chủ 19/12 "2.1"): thùng BYS tính như tải — đếm ≤ 10/xe (CONFIRMED) + cân thật, KHÔNG cộng thể tích (khối 10 thùng 50×64×80 cm)
const XH = {   // xep_hang.json: truoc = tối đa đặt phía trước; toi_da = tối đa 1 xe máy
  tai: { truoc: 3, toi_da: 10 }, thung_bys: { truoc: 4, toi_da: 10 }, bys_tui: { truoc: 4, toi_da: 10 },
  mun_nen: { truoc: 0, toi_da: 4 }, mun_thom: { truoc: 0, toi_da: 3 }, go30: { truoc: 0, toi_da: 6 },
  go50: { truoc: 0, toi_da: 3 }, bao20: { truoc: 0, toi_da: 6 }, le: { truoc: 0, toi_da: null } };
const TEN_LOAI = { tai: 'tải cát', thung_bys: 'thùng BYS', bys_tui: 'BYS túi (quy thùng)', mun_nen: 'bao mùn nén', mun_thom: 'bao mùn thơm', go30: 'bao gỗ xá 30kg', go50: 'bao gỗ 50kg', bao20: 'bao cát/hạt lớn' };
const nfc = s => String(s == null ? '' : s).normalize('NFC');
const TUI_TAI = [[/citycat/, 7], [/mikat/, 7], [/bigpaw/, 6], [/neko/, 6], [/cát nhật/, 6], [/cát min/, 7]];   // số túi / 1 tải theo hãng (cùng bảng với bộ kiểm PM)
function kgTen(t) {
  const m = [...nfc(t).toLowerCase().matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|gr|g)(?![a-zà-ỹ0-9])/g)];
  if (!m.length) return 0.5;
  const x = /chiết/.test(nfc(t).toLowerCase()) ? m[0] : m[m.length - 1];
  const v = parseFloat(x[1].replace(',', '.')); return x[2] === 'kg' ? v : v / 1000;
}
function monCu(ten, sl, dv, hs) {
  const t = nfc(ten).toLowerCase(), d = nfc(dv).toLowerCase(); sl = +sl || 0; hs = +hs || 1;
  if (/citycat|bigpaw|neko|cát nhật|mikat|cát min/.test(t) && (d.includes('tải') || hs > 1)) return ['tai', sl, 26 * sl];
  // Phase 2 (sửa 18/12): cát bán theo TÚI của mọi hãng có tải quy về tải theo đúng số túi/tải của hãng (CITYCAT, Mikat 7; Bigpaw, Neko, Cát nhật 6) —
  // trước đây chỉ CITYCAT/Bigpaw (cùng chia 7), Cát nhật/Neko/Mikat bán theo túi hoặc mã "TẢI 6" cũ rơi xuống hàng lẻ nên không bị giới hạn 10 tải/xe.
  { const tt = TUI_TAI.find(([re]) => re.test(t)); if (tt) return ['tai', sl / tt[1], 3.7 * sl]; }
  if (t.includes('cát tắm') && d.includes('kg')) return ['tai', sl / 50, sl];
  const k1 = kgTen(ten);
  // A3 (CAPACITY-002b): bao mùn nén / mùn thơm nhận TRƯỚC luật 'bao, tên ≤ 5 kg → hàng lẻ' ('Mùn cưa nén 1kg' bán theo Bao trước đây bị coi là hàng lẻ, không áp định mức 4 bao)
  if (t.includes('mùn') && t.includes('nén') && d.includes('bao')) return ['mun_nen', sl, 25 * sl];
  if (t.includes('mùn') && t.includes('thơm') && d.includes('bao')) return ['mun_thom', sl, 20 * sl];
  if (d.includes('bao') && k1 <= 5 && !/cát tắm|gỗ|bys/.test(t)) return ['le', k1 * sl * hs / 180, k1 * sl * hs];   // B7: nhân hs (Bao 20 gói 350g = 7 kg/bao)
  if (t.includes('gỗ') && t.includes('50kg')) return ['go50', sl, 50 * sl];
  if (t.includes('gỗ') && t.includes('30kg')) return ['go30', sl, 30 * sl];
  if (/bys|đậu nành|cát sắn/.test(t)) { const tui = sl * (+hs || 1); return ['thung_bys', tui / 8, 2 * tui]; }   // B7: dòng 'Thùng' hs 8 → sl thùng × 8 túi (trước đây bỏ hs: 3 thùng thành 3/8 thùng, hụt thể tích)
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
// chủ 28/12: CHỈ cát đất sét (bentonite) có tải DƯỚI 26 kg đi tối đa 10 tải/xe máy, được vượt 200 kg. Quà tặng đi kèm, không tính. Đủ 10 tải thì không chất thêm hàng khác; xe trộn hàng khác vẫn 200 kg.
// DAT_SET = hàng chủ xác nhận là đất sét (28/12: CITYCAT, Mikat, Bigpaw, Neko, Cát Min) hoặc tên ghi rõ. Cát Nhật, Pani: chưa xác nhận, không đoán.
const TAI_NHE = 26, DAT_SET = /citycat|mikat|cát min|bigpaw|neko|đất sét|bentonite/i, catNhe = x => x[0] === 'tai' && x[11] === 1 && x[2] < TAI_NHE * x[1] - 1e-9;
function choDuocItems(ds, suc = SUC_QD) {   // ds: [[loai, so, kg]]
  const kg = ds.reduce((a, x) => a + x[2], 0), q = ds.reduce((a, x) => a + qd(x), 0), loi = [];
  // ĐỐI CHỨNG B (chủ 22/12): BỎ trần kg quy đổi (không dùng SUC_QD để chặn). Trần 200 kg hàng thật GIỮ.
  const khac = ds.some(x => !catNhe(x) && !x[10] && x[1] > 1e-9), nCat = ds.reduce((a, x) => a + (catNhe(x) && !x[10] ? x[1] : 0), 0);
  if (nCat >= XH.tai.toi_da - 1e-6 && khac) loi.push('đủ 10 tải cát thì không chất thêm hàng khác');
  if (kg > SUC_THAT + 0.01 && (khac || !nCat)) loi.push(`quá ${SUC_THAT}kg hàng thật (${Math.round(kg)}kg)`);
  const sl = {}; ds.forEach(x => sl[x[0]] = (sl[x[0]] || 0) + x[1]);
  for (const k in sl) { const t = XH[k]; if (t.toi_da && sl[k] > t.toi_da + 1e-6) loi.push(`${TEN_LOAI[k]}: ${+sl[k].toFixed(1)} > ${t.toi_da}`); }
  let con = 1, phan = Math.max(0, ds.filter(x => x[0] === 'le').reduce((a, x) => a + x[2], 0) - 60) / 400;
  // chỗ phía trước chia cho loại lợi ÍT nhất trước = trường hợp chật nhất: cùng đống hàng thì luôn cùng một trả lời (trước đây theo thứ tự liệt kê món, PM/ngày 30/09)
  const loi1 = k => (XH[k].truoc || 0) / ((XH[k].toi_da - (XH[k].truoc || 0)) || 1);
  for (const k of Object.keys(sl).sort((p, q) => (p === 'le' ? 0 : loi1(p)) - (q === 'le' ? 0 : loi1(q)) || (p < q ? -1 : 1))) { if (k === 'le') continue; const t = XH[k]; const tr = t.truoc ? Math.min(sl[k], con * t.truoc) : 0; if (t.truoc) con -= tr / t.truoc; phan += (sl[k] - tr) / (t.toi_da - t.truoc); }
  if (phan > 1.0001 && !loi.length) loi.push('không đủ chỗ xếp');
  return { ok: !loi.length, kg, kgQuyDoi: q, loi };
}
// Phase 2 (mục 3): đơn quá sức 1 xe chia theo KIỆN NGUYÊN. Đơn vị nhỏ nhất được chia = 1 đơn vị bán trên dòng (1 bao, 1 tải, 1 thùng, 1 túi, 1 gói):
// không bao giờ ra nửa bao / nửa tải; số lẻ thật trên dòng (0,5 kg) là 1 kiện riêng. Tổng số lượng giữ nguyên. it: [[loai, so, kg, qd, uoc, n]]
// -> [[phần 1 items], [phần 2 items], ...] với items mang thêm x[6] = chỉ số dòng; null nếu không chia nổi trong kmax phần.
// ponytail: xếp kiện nặng trước vào phần nhẹ nhất (LPT), thử k = 1..kmax; chưa tối ưu tuyệt đối, đổi sang tìm vét cạn nếu có đơn LPT trượt mà chia được.
// CHIA (cauHinhThuNghiem.chia = 'c1812', chủ trả lời C1–C5 ngày 18/12, chỉ nghiên cứu): x[8] = số đơn vị cơ sở trong 1 đơn vị bán được mở kiện
// (tải → túi C1; thùng/hộp → sản phẩm bên trong C2, INFERRED: đơn chưa có trường 'giao nguyên thùng'); x[9] = 1 hàng tặng → luôn đi phần đầu (C4).
let CHIA = null;
let CAM = {};   // D2: { mã ngắn: lý do } — bộ chạy chay-D2.js loại thử đơn lớn làm vỡ ràng buộc cứng
// Chủ 28/12: CHỈ tính xe máy; bán tải chỉ khi người dùng bấm thêm (a.banTai = true). Tắt: NGUONG_BT = Infinity, đơn nào cũng chia cho xe máy.
const KG_BT = 700; let NGUONG_BT = Infinity;   // D2: đơn từ 700 kg trở lên mới được điều bán tải riêng (chủ 23/12) — tham số
const KMAX_KT = 8;       // D2: trần kỹ thuật số phần 1 đơn (như bản Python gốc giai.py), KHÔNG phải luật nghiệp vụ
// D2: chia LẤP ĐẦY (first-fit, kiện nặng trước): mỗi kiện vào phần ĐẦU TIÊN còn chở được (200 kg thật, định mức loại, chỗ khoang) → các phần đầu đầy xe,
// phần cuối là phần dư nhỏ để bộ gom chuyến ghép vào chuyến xe máy khác còn chỗ (thay cho chia đều kg kiểu LPT). Hàng tặng luôn ở phần đầu (C4).
// D2 (điều phối 23/12): ƯU TIÊN GIỮ TẢI / THÙNG NGUYÊN. Thử chia lấp đầy với kiện = đơn vị bán (1 tải, 1 thùng); chỉ khi cách đó cần NHIỀU phần hơn
// (hoặc không chia được) mới mở tải/thùng ra túi/sản phẩm. Mọi lần mở ghi vào XE_TAI (bộ chạy đọc qua API.xeTai()).
let XE_TAI = [];
// D2 (23/12): chuẩn hoá 1 dòng hàng (alias, hệ số tải, đánh dấu cân chưa biết) — tách ra để báo cáo cân đơn ĐÚNG như bộ xếp
function chuanMon(m, bang, cb) { const r = chuanDong(m, bang), sl = +m.sl || 0;
        if (r.sku !== nfc(m.sku).replace(/^'/, '').trim()) cb.add('mã cũ đổi sang ' + r.sku);
        if (r.cach === 'moho') cb.add('đơn vị chưa rõ: ' + r.sku + ' (' + r.ly.join('; ') + ')'); if (r.cach === 'suyGia') cb.add('suy theo giá: ' + r.sku);
        // "có cân" (điều phối 18/12, khớp bộ kiểm): mã sau alias có dòng tin=true trong bảng cân VÀ dòng chuẩn hoá được (không 'moho'), không nghi cân
        // (1 đv lớn / hệ số > 1 mà kg/1 đv lệch quá 2 lần số kg lớn nhất ghi trên tên ≥ 2 kg). Không đạt → cân 'chưa biết' (_mo), số ước chỉ dùng để kiểm chở.
        const k = sl > 0 ? r.k : (+m.hs || 1), kts = [...nfc(m.ten).toLowerCase().matchAll(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr)\b/g)].map(x => +x[1].replace(',', '.') * (x[2] === 'kg' ? 1 : 0.001)), kt = kts.length ? Math.max(...kts) : null;
        const c1 = CAN[r.sku], nghi = c1 != null && sl > 0 && kt && kt >= 2 && (LON1.test(tu1(m.dv)) || k > 1) && (c1 * k < kt / 2 || c1 * k > kt * 2);
        // B6 (điều phối 19/12): bang.donViNguyen (cùng file bộ kiểm) CHỈ ĐẶT hệ số khi mục mã gốc + đv có moKien.hs > 1 (vd Neko tải cũ ×6, CITYCAT tải cũ ×7);
        // mã/đv không có moKien trong bảng → giữ nguyên cách cũ (chuẩn hoá + đọc tên).
        const mk = (((bang.donViNguyen || {})[nfc(m.sku).replace(/^'/, '').trim()] || {})[nfc(m.dv)] || {}).moKien;
        const tT = /TẢI (\d+)/.exec(nfc(m.ten).toUpperCase()), kTen = tT && k === 1 && !nfc(m.dv).toLowerCase().includes('tải') ? +tT[1] : k;   // hệ số theo cách cũ (chuẩn hoá + tên)
        if (mk && +mk.hs > 1 && sl > 0 && !(+m.hs > 1) && +mk.hs !== kTen) return { ...m, sku: r.sku, hs: +mk.hs, _dvn: 1, ...(nghi ? { _mo: 1 } : {}) };
        return { ...m, sku: r.sku, hs: k, ...(r.cach === 'moho' || nghi ? { _mo: 1 } : {}) }; }
function chiaLapDay(it, suc, kmax, mo) {
  const pc = []; it.forEach((x, i) => { if (x[7]) { pc.push([i, 1]); return; } const n = +x[5] > 0 ? +x[5] * (mo ? (+x[8] || 1) : 1) : 1, f = Math.floor(n + 1e-9); for (let c = 0; c < f; c++) pc.push([i, 1 / n]); if (n - f > 1e-9) pc.push([i, (n - f) / n]); });
  const w = p => qd(it[p[0]]) * p[1], tg = p => CHIA && it[p[0]][9] ? 1 : 0; pc.sort((a, b) => tg(b) - tg(a) || w(b) - w(a) || a[0] - b[0]);   // hàng tặng vào phần đầu TRƯỚC (C4), rồi kiện nặng trước
  const ra = t => Object.keys(t).map(Number).sort((a, b) => a - b).map(i => { const x = it[i], f = t[i]; return [x[0], x[1] * f, x[2] * f, qd(x) * f, x[4], x[5] * f, i, x[7], x[8], x[9], x[10], x[11]]; });
  const ph = [];
  for (const p of pc) { const thu = t => { const u = { ...t, [p[0]]: (t[p[0]] || 0) + p[1] }; return choDuocItems(ra(u), suc).ok ? u : null; };
    let dat = false; const ds = CHIA && it[p[0]][9] ? [0] : ph.map((_, j) => j);
    for (const j of ds) { if (!ph[j]) break; const u = thu(ph[j]); if (u) { ph[j] = u; dat = true; break; } }
    if (!dat) { if (ph.length && CHIA && it[p[0]][9]) return null; const u = thu({}); if (!u) return null; ph.push(u); if (ph.length > kmax) return null; } }
  return ph.map(ra);
}
function chiaNguyen(it, suc = SUC_QD, kmax = 8) {
  const nguyen = chiaLapDay(it, suc, kmax, false), coMo = CHIA && it.some(x => +x[8] > 1);
  if (!coMo) return nguyen;
  const mo = chiaLapDay(it, suc, kmax, true);
  if (nguyen && (!mo || nguyen.length <= mo.length)) return nguyen;
  if (mo) XE_TAI.push({ kg: Math.round(it.reduce((t, x) => t + x[2], 0)), phanNguyen: nguyen ? nguyen.length : null, phanMo: mo.length });
  return mo;
}
function chiaNguyenLPT(it, suc = SUC_QD, kmax = 8) {
  const pc = []; it.forEach((x, i) => { if (x[7]) { pc.push([i, 1]); return; } const n = +x[5] > 0 ? +x[5] * (+x[8] || 1) : 1, f = Math.floor(n + 1e-9); for (let c = 0; c < f; c++) pc.push([i, 1 / n]); if (n - f > 1e-9) pc.push([i, (n - f) / n]); });
  const w = p => qd(it[p[0]]) * p[1]; pc.sort((a, b) => w(b) - w(a) || a[0] - b[0]);
  for (let k = 1; k <= Math.min(kmax, pc.length); k++) {
    const ph = Array.from({ length: k }, () => ({ f: {}, q: 0 }));
    pc.forEach(p => { const t = CHIA && it[p[0]][9] ? ph[0] : ph.reduce((a, b) => b.q < a.q - 1e-9 ? b : a); t.f[p[0]] = (t.f[p[0]] || 0) + p[1]; t.q += w(p); });
    const ra = ph.map(t => Object.keys(t.f).map(Number).sort((a, b) => a - b).map(i => { const x = it[i], f = t.f[i]; return [x[0], x[1] * f, x[2] * f, qd(x) * f, x[4], x[5] * f, i, x[7], x[8], x[9], x[10], x[11]]; }));
    if (ra.every(r => r.length && choDuocItems(r, suc).ok)) return ra;
  }
  return null;
}
// ---------- CÂN TỪ MÓN (giai.py phần đọc đơn) ----------
const XEP_PHIEN = 'phase2-1912-B8';   // tăng mỗi lần đổi luật xếp (VALIDATION-010 / DEPLOY-005)
const dau_ = str => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); };
let D_DAU = '';
let CAN = {};   // CAI_DAT_QL 'cannang' {sku: kg 1 đơn vị lẻ}, app nạp qua ZakaXep.can()
function monDon(m) {   // m: {sku,ten,sl,dv,hs} -> [loai, so, kg, quyDoi, uoc, n] (n = số đơn vị bán trên dòng = số kiện nguyên không được chia nhỏ)
  // A4 (DATA-016, chủ 17/12): hàng tặng vẫn chở theo nên LUÔN tính vào tải (trước đây bỏ dòng ghi HOA 'TẶNG').
  const T = nfc(m.ten).toUpperCase();
  let hs = +m.hs || 1, sl = +m.sl || 0; const tm = m._dvn ? null : T.match(/TẢI (\d+)/);   // _dvn: hệ số đã lấy từ bảng đơn vị (moKien) → không đọc tên nữa
  if (tm && hs === 1 && !nfc(m.dv).toLowerCase().includes('tải')) hs = +tm[1];   // mã tải cũ = 1 tải
  const x = (hs > 1 && tm) ? monLoai(m.ten, sl * hs, 'Túi', 1) : monLoai(m.ten, sl, m.dv, m.hs);
  const k = nfc(m.sku).replace(/^'/, '').trim(); let uoc = 0;
  if (CAN[k] != null) x[2] = CAN[k] * sl * hs; if (CAN[k] == null || m._mo) uoc = 1;
  const d = nfc(m.dv).toLowerCase(), can = /^(kg|kí|ký|gram|gr|g|lạng)$/i.test(d.trim());
  // C1: tải tách thành số nguyên túi; C2: thùng/hộp/lốc/khay/combo tách thành sản phẩm bên trong; C3: hàng cân chưa có quy cách túi đóng sẵn → nguyên dòng
  const mo = CHIA && hs > 1 && !can && (tm || /^(tải|thùng|hộp|lốc|khay|combo)/.test(d)) ? hs : 1;
  // nc-2112 (PM 954c6f2): C3 chủ 18/12 "theo túi đóng sẵn" — hàng cân có quy cách túi trong tên (vd "Cát tắm … 1kg", bán theo kg) chia theo TÚI đó, không đi nguyên dòng.
  // chủ 22/12: cát tắm 'Túi 1kg đóng sẵn' + 17 món còn lại 'tất cả theo túi 1kg' → mọi hàng cân chia theo túi 1 kg (bán theo gram: 1 túi = 1000 g)
  const tui = CHIA && can ? (/^(gram|gr|g)$/i.test(d.trim()) ? 1000 : /^(kg|kí|ký)$/i.test(d.trim()) ? 1 : 0) : 0;
  if (tui > 0 && sl > tui) return [x[0], x[1], x[2], qd(x), uoc, sl / tui, null, 0, 1, CHIA && /TẶNG/.test(T) ? 1 : 0, /TẶNG/.test(T) ? 1 : 0, DAT_SET.test(T) ? 1 : 0];
  return [x[0], x[1], x[2], qd(x), uoc, sl, null, can ? 1 : 0, mo, CHIA && /TẶNG/.test(T) ? 1 : 0, /TẶNG/.test(T) ? 1 : 0, DAT_SET.test(T) ? 1 : 0];   // x[7] = 1: hàng cân (bán theo kg) đi NGUYÊN dòng, không chia (mặc định khi chưa có câu trả lời C3)
}
// ---------- A1: CHUẨN HOÁ DÒNG HÀNG (nghiên cứu TN-1b, luật chung, không ngoại lệ theo mã) ----------
// bang = { alias:{cũ:mới}, qdthem:{sku:[{dv,sl}]}, cannang:{sku:kg 1 đv lẻ}, bang:{sku:{dvt,qdv,qsl,gb,qgb}} } — KHÔNG có giá vốn.
// Giữ nghĩa dòng lúc bán: sl, đv, hệ số lúc bán; mã mới chỉ để tra cân. Giá dòng chỉ là căn cứ PHỤ: k chỉ có căn cứ giá thì gắn 'suy theo giá'.
const tu1 = s => nfc(s).trim().toLowerCase().split(/[\s\d(]+/)[0], LON1 = /^(bao|thùng|tải|hộp|lốc|combo|xá|khay|kiện)$/;
function chuanDong(d, B) {
  const ly = [], sku0 = nfc(d.sku).replace(/^'/, '').trim(); let sku = sku0; const seen = new Set();
  while (B.alias && B.alias[sku] && !seen.has(sku)) { seen.add(sku); sku = B.alias[sku]; }
  const P = (B.bang || {})[sku], sl = +d.sl || 0, hs0 = +d.hs || 1, gia = +d.gia || 0, dv = tu1(d.dv);
  if (!P) return { sku, k: hs0, cach: 'moho', ly: ['không có trong bảng hàng'] };
  const ung = [];
  if (hs0 > 1) ung.push([hs0, 'hs']);
  if (dv && dv === tu1(P.dvt)) ung.push([1, 'dv']);
  if (dv && +P.qsl > 1 && dv === tu1(P.qdv)) ung.push([+P.qsl, 'qd']);
  for (const q of ((B.qdthem || {})[sku] || [])) if (dv && dv === tu1(q.dv)) ung.push([+q.sl, 'qdthem']);
  const tm = nfc(d.ten).toLowerCase().match(/\b(tải|thùng|bao|hộp|lốc|combo|khay)\s*(\d+)\b/); if (tm && +tm[2] > 1) ung.push([+tm[2], 'ten']);
  if (gia > 0 && +P.gb > 0) {
    const hop = [...new Set(ung.map(u => u[0]))].filter(k => { const r = gia / k / P.gb; return r >= 0.6 && r <= 1.25; });
    if (hop.length === 1) ung.push([hop[0], 'gia']);
    else if (!hop.length) { if (+P.qgb > 0 && +P.qsl > 1 && Math.abs(gia - P.qgb) / P.qgb <= 0.2) ung.push([+P.qsl, 'gia']);
      else { const r = gia / P.gb, k = Math.round(r); if (k >= 2 && Math.abs(r - k) / k <= 0.2) ung.push([k, 'gia']); else if (r >= 0.6 && r <= 1.5) ung.push([1, 'gia']); } }
  }
  let k, cach;
  if (hs0 > 1) { k = hs0; cach = 'ro'; }
  else if (!ung.length) { k = 1; cach = 'moho'; ly.push('không có căn cứ đơn vị'); }
  else { const dem = {}; ung.forEach(([v]) => dem[v] = (dem[v] || 0) + 1); const xs = Object.entries(dem).sort((a, b) => b[1] - a[1]); k = +xs[0][0];
    cach = xs.length === 1 ? 'ro' : xs[0][1] > xs[1][1] ? 'gia' : 'moho'; if (cach === 'moho') ly.push('căn cứ hoà: ' + xs.map(x => x[0]).join('/'));
    if (k === 1 && LON1.test(dv) && !LON1.test(tu1(P.dvt))) { cach = 'moho'; ly.push('bán theo ' + dv + ' mà chỉ có căn cứ 1'); } }
  if (cach !== 'moho' && ung.filter(u => u[0] === k).every(u => u[1] === 'gia')) { cach = 'suyGia'; ly.push('suy theo giá (giá là căn cứ duy nhất)'); }
  return { sku, k, cach, ly };
}
// ---------- XẾP CHUYẾN (giai.py) ----------
const popc = S => { let c = 0; while (S) { S &= S - 1; c++; } return c; };
function giai(o) {
  // o: {L:['KHO',...], KM, XY:{ma:[lon,lat]}, MON:{ma:[[loai,so,kg]]}, nguoi:2, WQ,QT,WB,WK, suc}
  let L = [...o.L], KM = o.KM.map(r => [...r]); const XY = { ...o.XY }, MON = {};
  L.slice(1).forEach(m => MON[m] = (o.MON[m] || []).map(x => x.slice()));
  const suc = o.suc || SUC_QD, cd = d => choDuocItems(d, suc);
  // đơn vượt sức 1 xe: chia đều k phần
  for (let i = 1, n0 = L.length; i < n0; i++) {
    if (cd(MON[L[i]]).ok) continue;
    const ph = chiaNguyen(MON[L[i]], suc); if (!ph) continue; const k = ph.length; MON[L[i]] = ph[0];
    for (let c = 1; c < k; c++) { const nm = L[i] + '#' + (c + 1); L.push(nm); MON[nm] = ph[c]; XY[nm] = XY[L[i]];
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
  const tr = sc[2];
  const xe = []; for (let p = 0; p < best[1]; p++) tr.forEach((S, k) => { if (best[2][k] === p) xe.push({ nguoi: p, don: tourPath(S).map(i => L[i]), km: tourKm[S], kg: kgS[S], quat: quat(S) }); });
  return { xe, km: sc[1], soNguoi: best[1], phut: best[3].map(h => Math.round(h * 60)), MON, duyetHet: true };
}
// Thứ tự đi ngắn nhất (Held-Karp, chuyến ≤ 12 điểm; dài hơn thì giữ nguyên thứ tự). d(a,b) = km, 'KHO' là kho.
const kmBy = (ds, d) => { let s = 0, p = 'KHO'; for (const m of [...ds, 'KHO']) { s += d(p, m); p = m; } return s; };
const HK_F = new Float64Array(4096 * 12), HK_P = new Int8Array(4096 * 12);
function hk(ds, d) {
  const n = ds.length; if (n < 2 || n > 12) return ds.slice();
  const N = (1 << n) * n, F = HK_F.subarray(0, N).fill(1e18), P = HK_P.subarray(0, N).fill(-1), M = new Float64Array(n * n);   // B9 tốc độ: dùng lại bộ đệm (kết quả y hệt)
  for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) M[j * n + k] = d(ds[j], ds[k]);   // B9 tốc độ: tính sẵn n² khoảng cách một lần (cùng giá trị, kết quả y hệt)
  for (let i = 0; i < n; i++) F[(1 << i) * n + i] = d('KHO', ds[i]);
  for (let S = 1; S < 1 << n; S++) for (let j = 0; j < n; j++) { const c = F[S * n + j]; if (c >= 1e18) continue; const jn = j * n;
    for (let k = 0; k < n; k++) if (!(S >> k & 1)) { const id = (S | 1 << k) * n + k, v = c + M[jn + k]; if (v < F[id]) { F[id] = v; P[id] = j; } } }
  const A = (1 << n) - 1; let bj = 0, bv = 1e18; for (let j = 0; j < n; j++) { const v = F[A * n + j] + d(ds[j], 'KHO'); if (v < bv) { bv = v; bj = j; } }
  const p = []; let S = A, j = bj; while (j >= 0) { p.unshift(ds[j]); const pj = P[S * n + j]; S &= ~(1 << j); j = pj; } return p;
}
// ---------- ĐỌC ĐỊA CHỈ (dinh_vi.py, trên lưới ô 500m của xep/duong.json) ----------
let D = null, IX = null;
const kd = s => String(s ?? '').normalize('NFD').toLowerCase().replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tu = (a, t, i) => i >= 0 && !/\w/.test(a[i - 1] || ' ') && !/\w/.test(a[i + t.length] || ' ');   // t đứng riêng (\b..\b)
const coTu = (a, t) => { for (let i = a.indexOf(t); i >= 0; i = a.indexOf(t, i + 1)) if (tu(a, t, i)) return true; return false; };
function setDuong(d) {
  D = d; D_DAU = dau_(JSON.stringify(d)); const by = new Map(), qi = new Map(d.quan.map((n, i) => [n, i]));
  for (let i = 0; i < d.dp.length; i += 3) { const k = d.dp[i]; if (!by.has(k)) by.set(k, []); by.get(k).push([d.dp[i + 1], d.dp[i + 2]]); }
  IX = { by, qi, qn: new Map(d.qn), tv: new Set(d.tenvung), pk: d.phuong.map(p => kd(p[0])) };
}
const oXY = o => { const [W, S, DX, DY, NC] = D.luoi, r = Math.floor(o / NC), c = o % NC; return [W + (c + .5) * DX, S + (r + .5) * DY]; };   // [lon, lat]
const cuoiTu = (a, t) => { let r = -1; for (let i = a.indexOf(t); i >= 0; i = a.indexOf(t, i + 1)) if (tu(a, t, i)) r = i; return r; };
// 28/12 (lệch quận): quận tên chữ (Tân Bình, Bình Thạnh, Gò Vấp, Bình Tân, Phú Nhuận, Tân Phú) trước đây KHÔNG bao giờ được nhận (khoá 'qtan binh' chỉ khớp qua số).
// Nay tên quận đứng SAU CÙNG trong địa chỉ thắng (quận ghi sau phường). Quận nội thành tên chữ không nhận khi địa chỉ có tên tỉnh, trừ khi có chữ q/quận ngay trước.
function timQuan(a) { const m = a.match(/\b(?:q|quan)\.?\s*(\d{1,2})\b/); if (m && IX.qn.has('q' + m[1])) return IX.qn.get('q' + m[1]);
  const tinh = D.tinh.some(t => a.includes(t)); let b, bi = -1;
  for (const [k, n] of D.qn) { if (/\d/.test(k)) continue; const noi = k.startsWith('q'), t = noi ? k.slice(1) : k, i = cuoiTu(a, t);
    if (i > bi && (!noi || !tinh || /\b(?:q|quan)\.?\s*$/.test(a.slice(0, i)))) { bi = i; b = n; } }
  return b; }
function timPhuongCu(a, quan) {
  const m = a.match(/\b(?:p|f|phuong)\.?\s*(\d{1,2})\b/);
  if (m && quan) { const i = D.phuong.findIndex((p, i) => i < D.ncu && p[1] === quan && IX.pk[i] === 'phuong ' + m[1]); if (i >= 0) return [i, 'phường ' + m[1] + ' ' + quan]; }
  for (let i = 0; i < D.ncu; i++) { const k = IX.pk[i]; if (!/\d/.test(k) && k.length > 10 && coTu(a, k) && (!quan || D.phuong[i][1] === quan)) return [i, D.phuong[i][0] + (D.phuong[i][1] ? ' ' + D.phuong[i][1] : '')]; }
}
function timPhuongMoi(a) { for (let i = D.ncu; i < D.phuong.length; i++) { const k = IX.pk[i].replaceAll('phuong ', '').replaceAll('xa ', ''); if (k.length > 3 && coTu(a, k)) return [i, D.phuong[i][0]]; } }
function phanHcm(a) { const p = a.split(/\s+-\s+|:/).filter(x => x.trim()), h = p.filter(x => /\b(q|quan)\.?\s*\d{1,2}\b|tan binh|binh tan|phu nhuan/.test(x)); return p.length > 1 && h.length ? h[h.length - 1] : a; }
// Đơn gửi chành: app ghi dòng cuối "Chành: <tên> — <địa chỉ nhà xe ở HCM>" -> giao tới nhà xe.
const dcGiao = dc => { const m = String(dc ?? '').match(/^\s*chành\s*:\s*(.*)$/im); if (!m) return dc; const p = m[1].split(/\s+[—–-]\s+/); return p.length > 1 ? p.slice(1).join(' - ') : m[1]; };
// Demo C2 (điều phối 22/12): chữ tắt quận KHÔNG nhập nhằng, chỉ khi đứng ngay sau phường (F/P + số) hoặc ở cuối địa chỉ. "BT" (Bình Thạnh / Bình Tân) cố ý KHÔNG thêm.
const TAT_QUAN = { gv: 'quan go vap', pn: 'quan phu nhuan', tb: 'quan tan binh', tp: 'quan tan phu', td: 'thanh pho thu duc' }, TAT_RE = /(\b(?:p|f|phuong)\.?\s*\d{1,2}\s*[,.]?\s*|^|[,;]\s*|\s-\s*|\s+)\b(gv|pn|tb|tp|td)\b(?=\s*(?:[,;]|\s-\s|\.?\s*$))/g;
const tatQuan_ = k => k.replace(TAT_RE, (m, truoc, t, i, s) => /\b(?:p|f|phuong)\.?\s*\d/.test(truoc) || /^\s*\.?\s*$/.test(s.slice(i + m.length)) ? truoc + TAT_QUAN[t] : m);
function dinhVi(diachi) {   // -> {muc, nhan, o?, xy?:[lon,lat], km?, quan?}
  diachi = dcGiao(diachi);
  const k0 = tatQuan_(kd(diachi).replace(/\bba thang hai\b/g, '3 thang 2')), a = phanHcm(k0), quan = timQuan(a), x = timPhuongCu(a, quan) || timPhuongMoi(a);
  let p = null, nhan = ''; if (x) [p, nhan] = x; else if (quan) nhan = quan;
  const coVung = x || quan;
  if (D.tinh.some(t => a.includes(t)) && a === k0 && !quan) return { muc: 'không định vị', nhan: 'tỉnh (gửi chành, không có điểm TP.HCM)' };
  let ti = -1; const m = a.match(/\d[\w\/.,-]*\s+(?:d\.|duong)?\s*([a-z0-9 ]+)/);
  if (m) { const g = m[1].trim(); ti = D.duong.findIndex(t => t.length >= 4 && g.startsWith(t) && tu(g, t, 0)); }
  if (ti < 0) ti = D.duong.findIndex(t => t.length >= 5 && !IX.tv.has(t) && coTu(a, t));
  const ra = (o, muc, nh) => ({ muc, nhan: nh, o, xy: oXY(o), km: D.o[o][0], quan: D.quan[D.o[o][1]] || '' });
  // 28/12 (lệch quận): đường không có ở phường/quận đã ghi thì KHÔNG lấy trung vị cả thành phố rồi ghi "tốt" nữa.
  // qv = quận của vùng (đã ghi, hoặc quận của phường; phường mới: quận của ô giữa phường). okQ: tâm quận nằm đúng trong quận
  // (Củ Chi, Cần Giờ, Bình Chánh, Nhơn Trạch, Long Thành, Biên Hoà có tâm ngoài lưới -> ô ghi trong qo/po là rác). F = ô tâm vùng dùng được.
  const oQ = o => D.quan[D.o[o][1]] || '', qv = quan || (p != null ? D.phuong[p][1] || oQ(D.po[p]) : ''), qi = IX.qi.get(qv), okQ = qi != null && oQ(D.qo[qi]) === qv;
  const F = p != null && (okQ || oQ(D.po[p]) === qv) ? D.po[p] : okQ ? D.qo[qi] : null;
  if (ti >= 0) {
    let e = IX.by.get(ti) || [], trong = true;
    if (coVung) { const e2 = p != null ? e.filter(([pp]) => pp === p) : [], ez = e2.length ? e2 : e.filter(([pp, o]) => D.phuong[pp][1] === qv || D.o[o][1] === qi);
      if (ez.length) e = ez; else if (F != null) e = []; else trong = false; }   // có tâm vùng: rơi xuống tâm phường/quận ("chỉ vùng"); vùng ngoài lưới: giữ điểm cũ nhưng chỉ ghi "chỉ tên đường"
    if (e.length) { const xy = e.map(([, o]) => oXY(o)), med = v => v.sort((u, w) => u - w)[v.length >> 1], mx = med(xy.map(v => v[0])), my = med(xy.map(v => v[1]));
      const o = e.map(([, o]) => o).reduce((b, o) => { const [u, v] = oXY(o), [U, V] = oXY(b); return (u - mx) ** 2 + (v - my) ** 2 < (U - mx) ** 2 + (V - my) ** 2 ? o : b; });
      const r = ra(o, coVung && trong ? 'tốt' : 'chỉ tên đường', 'đường ' + D.duong[ti] + (nhan ? ' · ' + nhan : '')); if (coVung && trong && qv) r.quan = qv; return r; }
  }
  if (F != null) return { ...ra(F, 'chỉ vùng', nhan), quan: p != null && p >= D.ncu && quan && oQ(F) !== quan ? oQ(F) : qv };   // điểm lấy từ vùng đã ghi: quận là quận của vùng đó, không phải quận của ô lưới 500 m (ô sát ranh hay mang tên quận bên cạnh)
  return { muc: 'không định vị', nhan: coVung ? (qv || nhan) + ' (ngoài vùng bản đồ)' : '' };
}
// ---------- CHIA CHUYẾN THEO GIỜ CHẠY THẬT (17/12, thay cách chấm điểm theo góc của giai.py) ----------
// Gốc lỗi cũ: điểm chuyến = độ lệch góc nhìn từ kho + phạt cân, km hệ số 0 -> chuyến 1 đơn "miễn phí", Q6 (sát kho) bị ghép với Gò Vấp vì cùng góc.
// Nay: giá một chuyến = giờ chạy thật (km đường ngắn nhất ÷ tốc độ + phút lên hàng + 5 phút mỗi điểm); chọn cách chia có tổng giờ ít nhất,
// mỗi chuyến chở nổi, không dài quá `cap` phút. Chuyến lẻ tự đắt vì gánh trọn phút lên hàng.
// QUAT_MAX = 90°: chặn chuyến mà các điểm toả quá 1/4 vòng quanh kho (đi chéo hai phía thành phố). Thước giờ đã phạt đường vòng;
// ngưỡng này chỉ là lưới an toàn khi km ước (chim bay × 1,25) lệch nhiều. 90° vẫn để Q6 – Tân Phú – Tân Bình (cùng phía bắc kho, ~40°) chung chuyến.
const QUAT_MAX = 90;
const lan2 = t => {   // chuyến nhiều điểm: gần nhất trước rồi sửa 2-opt (Held-Karp 10-12 điểm quá chậm khi dò)
  const p = [], con = [...t]; let c = 'KHO';
  while (con.length) { let bi = 0; con.forEach((m, i) => { if (kmAB(c, m) < kmAB(c, con[bi])) bi = i; }); c = con.splice(bi, 1)[0]; p.push(c); }
  for (let doi = true; doi;) { doi = false; for (let i = 0; i < p.length - 1; i++) for (let j = i + 1; j < p.length; j++) {
    const q = [...p.slice(0, i), ...p.slice(i, j + 1).reverse(), ...p.slice(j + 1)]; if (kmBy(q, kmAB) < kmBy(p, kmAB) - 1e-9) { p.splice(0, p.length, ...q); doi = true; } } }
  return p; };
function chiaTG(o) { const key = CHIA_NHO && o.cap + '|' + o.suc + '|' + o.ids.join(','); if (key && CHIA_NHO.has(key)) return CHIA_NHO.get(key); const r = chiaTG0(o); if (key) CHIA_NHO.set(key, r); return r; }
function chiaTG0({ ids, MON, suc = SUC_QD, cap = 1e9 }) {   // ids: mã đơn (đã định vị, CT đã có toạ độ) -> { xe:[{don}], MON } ; đơn nặng tự chia phần 'ma#2'
  const M = {}, ID = [];
  for (const ma of [...ids].sort()) {   // sắp theo mã: cùng bộ đơn luôn ra cùng kết quả, không phụ thuộc thứ tự nhân viên tích
    const ph = chiaNguyen(MON[ma], suc) || [MON[ma]];
    ph.forEach((p, c) => { const nm = c ? ma + '#' + (c + 1) : ma; ID.push(nm); M[nm] = p; }); }
  const [kx, ky] = CT.xy.KHO, cl = Math.cos(ky * Math.PI / 180), ang = m => { const [x, y] = CT.xy[g0(m)]; return ((Math.atan2(y - ky, (x - kx) * cl) * 180 / Math.PI) % 360 + 360) % 360; };
  const quat = t => { const a = [...new Set(t.map(ang))].sort((x, y) => x - y);   /* sửa 18/12: điểm trùng góc trước đây ra toả 360° */ if (a.length < 2) return 0; let mx = 0; for (let k = 0; k < a.length; k++) mx = Math.max(mx, ((a[(k + 1) % a.length] - a[k]) % 360 + 360) % 360); return 360 - mx; };
  // giá chuyến cộng thêm 1 phút cho mỗi 20° toả (giờ gần bằng nhau thì chọn chuyến gọn hướng), và 60 phút cho chuyến chỉ 1 đơn dưới 30 kg
  // (luật điều phối 17/12: không chạy riêng 1 đơn nhẹ khi ghép được; không ghép được thì vẫn đi)
  const NHO = new Map(), phut = t => {   // giờ chạy 1 chuyến (phút) hoặc Infinity nếu không chở nổi / chéo / dài quá cap
    const key = t.join('|'); if (NHO.has(key)) return NHO.get(key);
    const c = choDuocItems(t.flatMap(m => M[m]), suc), ok = c.ok && (t.length === 1 || c.kg <= CAN_GHEP) && quat(t) <= QUAT_MAX;
    const v = ok ? kmBy(t.length <= (ID.length <= 12 ? 9 : 6) ? hk(t, kmAB) : lan2(t), kmAB) / TOC * 60 + BOC + t.length * 5 + quat(t) / 20 + (t.length === 1 && c.kg < 30 ? 60 : 0) : Infinity; NHO.set(key, v <= cap || t.length === 1 ? v : Infinity); return NHO.get(key); };
  const ph = t => phut([...t].sort());
  let tr;
  if (ID.length <= 12) {   // chính xác: mọi cách chia tập đơn (3^n), tổng giờ ít nhất
    const n = ID.length, full = (1 << n) - 1, best = new Float64Array(full + 1).fill(Infinity), cho = new Int32Array(full + 1), g = new Float64Array(full + 1);
    for (let S = 1; S <= full; S++) { const t = []; for (let i = 0; i < n; i++) if (S >> i & 1) t.push(ID[i]); g[S] = phut(t); }
    best[0] = 0;
    for (let S = 1; S <= full; S++) { const low = S & -S;
      for (let sub = S; sub; sub = (sub - 1) & S) { if (!(sub & low) || g[sub] === Infinity) continue; const v = g[sub] + best[S ^ sub]; if (v < best[S] - 1e-9) { best[S] = v; cho[S] = sub; } } }
    if (best[full] === Infinity) return null;
    tr = []; for (let S = full; S; S ^= cho[S]) { const t = []; for (let i = 0; i < n; i++) if (cho[S] >> i & 1) t.push(ID[i]); tr.push(t); }
  } else {   // đông đơn: gộp theo tiết kiệm Clarke-Wright (km), rồi sửa cục bộ chuyển / đổi đơn giữa các chuyến theo tổng giờ
    tr = ID.map(m => [m]); if (tr.some(t => ph(t) === Infinity)) return null;
    const sv = []; for (let i = 0; i < ID.length; i++) for (let j = i + 1; j < ID.length; j++) sv.push([kmAB('KHO', ID[i]) + kmAB('KHO', ID[j]) - kmAB(ID[i], ID[j]), i, j]);
    sv.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]);
    const o = {}; ID.forEach((m, i) => o[m] = i);
    for (const [, i, j] of sv) { const a = tr.findIndex(t => t.includes(ID[i])), b = tr.findIndex(t => t.includes(ID[j])); if (a === b) continue;
      const u = [...tr[a], ...tr[b]]; if (ph(u) <= ph(tr[a]) + ph(tr[b])) { tr[a] = u; tr.splice(b, 1); } }
    for (let lan = 0, doi = true; doi && lan < 30; lan++) { doi = false;   // mỗi lượt quét hết các cặp chuyến, đổi ngay khi bớt giờ
      for (let a = 0; a < tr.length; a++) for (let b = 0; b < tr.length; b++) { if (a === b || !tr[a] || !tr[b]) continue;
        for (const m of [...tr[a]]) { const cu = ph(tr[a]) + ph(tr[b]), A = tr[a].filter(x => x !== m);
          if ((A.length ? ph(A) : 0) + ph([...tr[b], m]) < cu - 0.5) { tr[a] = A; tr[b] = [...tr[b], m]; doi = true; if (!A.length) break; continue; }
          for (const q of tr[b]) { const A2 = [...A, q], B2 = tr[b].map(x => x === q ? m : x); if (ph(A2) + ph(B2) < cu - 0.5) { tr[a] = A2; tr[b] = B2; doi = true; break; } } } }
      tr = tr.filter(t => t.length); }
  }
  tr = tr.map(t => hk([...t].sort(), kmAB)).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  return { xe: tr.map(don => ({ don })), MON: M, duyetHet: ID.length <= 12 };
}
// ---------- HÀM CÔNG KHAI (thống nhất với kỹ sư PM 16/12) ----------
const HS_KM = 1.25;   // km đường / km chim bay giữa 2 khách (trung vị đo 872 cặp; 9 bài: dư ~0,6 km/buổi so với km thật)
const hv = (a, b) => { const r = Math.PI / 180, dl = (b[1] - a[1]) * r, dn = (b[0] - a[0]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
let CT = { xy: {}, km0: {}, mon: {} };
let TOC = 25, BOC = 30;   // km/giờ xe máy, phút gọi khách + lên hàng mỗi chuyến; lấy từ doiXe.xemay.toc / bocPhut nếu có (Đội xe)   // ngữ cảnh lần xếp gần nhất, cho kéo thả
const g0 = m => String(m).replace(/#\d+$/, '');
// Đường thật có hướng (chủ duyệt 23/12): a = bộ tính duong-that/duong-that.js. Không nạp thì y như cũ: kho theo cột km của ô, khách–khách chim bay × HS_KM.
let DT = null;
const setDuongThat = r => { DT = r || null; };
const duongThat = (XY, km0, L) => { if (!DT) return; DT.chuanBi([XY.KHO, ...L.map(m => XY[m])]); for (const m of L) { const v = DT.km(XY.KHO, XY[m]); if (v >= 0) km0[m] = v; } };
const kmTinh = (a, b) => { if (a === b) return 0; const p = CT.xy[a === 'KHO' ? a : g0(a)], q = CT.xy[b === 'KHO' ? b : g0(b)];
  if (DT) { const v = DT.km(p, q); if (v >= 0) return v; }   // không có đường nối: rơi về cách cũ
  return a === 'KHO' ? CT.km0[g0(b)] : b === 'KHO' ? CT.km0[g0(a)] : hv(p, q) * HS_KM; };
const ixOf = m => { const i = CT.ix.get(m); return i !== undefined ? i : (CT.ix.set(m, CT.ix.get(g0(m))), CT.ix.get(m)); };
const kmAB = (a, b) => CT.M ? (a === b ? 0 : CT.M[ixOf(a) * CT.n + ixOf(b)]) : kmTinh(a, b);   // bảng km tính sẵn mỗi lần xep (nhanh gấp nhiều lần)
const kmDs = ds => kmBy(ds, kmAB);
const gioDs = ds => Math.round((kmDs(ds) / TOC + BOC / 60 + ds.length * 5 / 60) * 60);
const nganNhat = ds => hk(ds, kmAB);
const items = mon => (mon || []).map(monDon).filter(Boolean);
function choDuoc(x, suc = SUC_QD) {   // x: danh sách món, hoặc danh sách mã đơn của lần xếp gần nhất
  const it = (x || []).flatMap(v => typeof v === 'object' ? items([v]) : (CT.mon[v] || []));
  const c = choDuocItems(it, suc); return { ok: c.ok, kg: Math.round(c.kg * 10) / 10, kgQuyDoi: Math.round(c.kgQuyDoi * 10) / 10, loi: c.loi };
}
function loaiXe(mon, doiXe = {}, bang = null, banTai = false) {   // xe nhỏ nhất chở được 1 đơn; bán tải/xe tải tạm so theo kg (thể tích thùng: thêm khi có số)
  const t0 = SUC_THAT, q0 = SUC_QD; SUC_THAT = SUC_QD = thatTu(doiXe); const xm = choDuoc(mon).ok; SUC_THAT = t0; SUC_QD = q0; if (xm) return 'Xe máy';
  // D2 (PM 23/12): dưới NGUONG_BT kg vẫn là xe máy (chia nguyên kiện, ghép chuyến); chỉ từ NGUONG_BT mới bán tải. Có bang thì cân như bộ xếp (đổi mã cũ, hệ số tải).
  const kg = bang ? API.kgDon(mon, bang).kg : choDuoc(mon).kg;
  if (!banTai || kg < KG_BT - 1e-6) return 'Xe máy';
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
let MO8 = false;   // B9 (điều phối 21/12): đang chạy lại B8 nguyên luật giờ cũ chỉ để lấy phương án B8 làm mốc ứng viên
function chay8(ds, t) {   // = chay của B8 4890b5f, nguyên văn
  const n = CT.nghi, A = n && n.tu * 60, B = n && n.den * 60;
  if (n && t >= A && t < B) t = B;
  let p = 'KHO', tre = 0, nghiRoi = !n || t >= B, sau = false; t += BOC; const dg = [];
  const qua = () => { if (!nghiRoi && t > A) { t += B - A; nghiRoi = sau = true; } };
  for (const m of ds) { t += kmAB(p, m) / TOC * 60; qua(); const h = henCua(m); if (h?.tu != null && t < h.tu * 60) t = h.tu * 60;
    const tr = h?.den != null ? Math.max(0, Math.round(t - h.den * 60)) : 0; tre += tr; dg.push(sau ? { ma: m, luc: hhmm(t), tre: tr, sauNghi: true } : { ma: m, luc: hhmm(t), tre: tr }); t += 5; p = m; }
  t += kmAB(p, 'KHO') / TOC * 60; return [t, tre, dg];
}
function chay(ds, t) {   // B9 (đặc tả bản 4, R8): một chuyến chạy liền, không chèn nghỉ giữa chuyến; nghỉ do chuoi() đặt ở kho giữa hai chuyến
  if (MO8) return chay8(ds, t);
  let p = 'KHO', tre = 0; t += BOC; const dg = [];
  for (const m of ds) { t += kmAB(p, m) / TOC * 60; const h = henCua(m); if (h?.tu != null && t < h.tu * 60) t = h.tu * 60;
    const tr = h?.den != null ? Math.max(0, Math.round(t - h.den * 60)) : 0; tre += tr; dg.push({ ma: m, luc: hhmm(t), tre: tr }); t += 5; p = m; }
  t += kmAB(p, 'KHO') / TOC * 60; return [t, tre, dg];
}
// B9 (chủ f7bf377): "chuyến sáng" = rời kho trước nghi.den (13:00) và trước khi người đó nghỉ; phút về kho sau 13:00 của các chuyến đó.
const sau13ds = c => { const N = CT.nghi ? CT.nghi.den * 60 : Infinity, k = c.nghi ? c.nghi.truoc : c.ra.length; return c.ra.slice(0, k).map((r, j) => [j, r.roi < N && r.ve > N ? r.ve - N : 0]).filter(x => x[1] > 0); };
const sau13 = c => sau13ds(c).reduce((s, x) => s + x[1], 0);
// B9 (chủ 21/12 + H1–H5, đặc tả tn-phase2/B9-dac-ta-nghi.md bản 4): lịch 1 người qua các chuyến. Người còn chuyến, đang ở kho lúc t ≥ mốc (12:00, hoặc giờ dự kiến
// quản lý đặt) và chưa nghỉ thì nghỉ L phút liền ở kho rồi mới chạy tiếp; chuyến đang chạy không bị ngắt; hết chuyến thì không nghỉ. ep = chỉ số chuyến buộc nghỉ ngay trước (dùng thử dời nghỉ, R6).
const hmP = s => String(s).split(':').reduce((h, m) => h * 60 + +m, 0);
// C2h (sửa 25/10, điều phối 22/12): shipper không chờ tại nhà khách quá CHO_TAI_CHO phút; tới quá sớm so với giờ hẹn "từ" thì cả chuyến rời kho muộn hơn.
const CHO_TAI_CHO = 30;   // phút — giá trị TẠM, chưa có lời chủ
function canDoi_(ds, t) { let p = 'KHO', x = t + BOC, s = -Infinity; for (const m of ds) { x += kmAB(p, m) / TOC * 60; const h = henCua(m); if (h?.tu != null) s = Math.max(s, h.tu * 60 - x); x += 5; p = m; } return s; }   // phút phải chờ lớn nhất nếu rời kho lúc t (bỏ qua chờ cộng dồn)
function chuoi(trips, tx, b0, ep = null) {
  const n = CT.nghi, q = (CT.nghiTx || {})[tx] || {}, L = n ? (n.den - n.tu) * 60 : 0, moc = q.duKien ? hmP(q.duKien) : n ? n.tu * 60 : Infinity;
  let t = CT.coMat && CT.coMat[tx] != null ? Math.max(b0, CT.coMat[tx]) : b0, tre = 0, nghi = null;
  let da = MO8 || !n || !!q.khongNghi || !!q.thucTe || (!CT.xepLai && t >= n.tu * 60);   // R5: chỉ làm chiều / đã nghỉ thực tế / quản lý cho không nghỉ
  const ra = [];
  trips.forEach((tr, j) => {
    if (!da && (ep != null ? j === ep : t >= moc)) { nghi = { tu: t, den: t + L, loai: q.duKien ? 'duKien' : 'macDinh', truoc: j }; t += L; da = true; }
    let ds = chenHen(tr, t);
    if (!MO8) { const s = canDoi_(ds, t); if (s > CHO_TAI_CHO + 0.5) { let t2 = t + s - CHO_TAI_CHO;   // đơn hẹn muộn (vd 16h): rời kho muộn thay vì chờ tại nhà khách
        if (!da && n && t2 >= moc) { const tu = Math.max(t, moc); if (t2 - tu < L) t2 = tu + L; nghi = { tu, den: tu + L, loai: q.duKien ? 'duKien' : 'macDinh', truoc: j }; da = true; }   // chờ ở kho trùng giờ nghỉ: nghỉ đủ 60 phút ở kho
        t = t2; ds = chenHen(tr, t); } }
    const v = chay(ds, t); ra.push({ ds, roi: t, ve: v[0], dg: v[2], tre: v[1] }); tre += v[1]; t = v[0]; });
  return { ve: t, tre, ra, nghi };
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
// Luật chủ 16-17/12 ("nhắm không kham được thì mới cho người thứ 3 ra"; "tối ưu để tuyến giao có thể về trước 5h30 để tan ca ... làm tôi trả thêm tiền tăng ca"):
// 1) cứng: mọi người về kho trước (hết ca − đệm) và không trễ hẹn; đệm = a.dem hoặc giaoca.dem (phút), mặc định 30;
// 2) số người nhỏ nhất thoả 1); 3) với số người đó: giờ về trễ nhất sớm nhất (cân giờ về, shipper ăn lương theo ca); 4) bằng nhau thì ít km.
// Không ai kịp thì chọn cách lố ít nhất, goiY (thêm người / dời ca) vẫn tính theo hết ca thật.
// Thử k = 1.. số người (người lấy theo tên, để kết quả không đổi theo thứ tự nhập), mỗi k thử vài mức trần giờ mỗi chuyến; dừng ở k nhỏ nhất kịp.
function xepChonGoc(a = {}) {   // f1ff5fd, giữ nguyên để đối chiếu (cauHinhThuNghiem.chonNguoi = 'goc')
  const b0 = (a.batDau ?? 8.25) * 60, kt = a.ketThuc != null ? a.ketThuc * 60 : Infinity, hm = s => s.split(':').reduce((h, m) => h * 60 + +m);
  const dem = +(a.dem ?? a.giaoca?.dem ?? 30) || 0, moc = kt - dem;
  const ng = [...(a.nguoi || [])].sort((x, y) => { const p = typeof x === 'object' ? x.ten : x, q = typeof y === 'object' ? y.ten : y; return p < q ? -1 : p > q ? 1 : 0; });
  const d = x => { const ve = {}; x.xe.forEach(c => ve[c.tx] = Math.max(ve[c.tx] ?? b0, hm(c.veLuc))); const muon = Math.max(b0, ...Object.values(ve));
    return [Math.max(0, muon - moc) + (x.tre || []).reduce((s, t) => s + t.phut, 0), Object.keys(ve).length, muon, x.xe.reduce((s, c) => s + c.km, 0)]; };
  const tot = (q, p) => { for (let i = 0; i < 4; i++) { const e = i > 1 ? 0.5 : 0; if (q[i] < p[i] - e) return true; if (q[i] > p[i] + e) return false; } return false; };
  const ca = kt - b0, caps = kt < Infinity ? [Infinity, ...((a.don || []).length <= 12 ? [0, 15, 30, 45, 60, 75, 90, 105, 120] : [0, 30, 60, 90]).map(p => ca - p).filter(c => c > 45)] : [Infinity];
  let best = null; CHIA_NHO = new Map();
  try {
    for (let k = Math.min(1, ng.length); k <= ng.length; k++) {
      const o = { ...a, dem, nguoi: ng.slice(0, k), themNguoi: k < ng.length ? false : a.themNguoi };
      for (const c of caps) { const x = xep1({ ...o, _cap: c, _thu: 1 }); if (!x.goiY) return x; const dx = d(x); if (!best || tot(dx, best[1])) best = [o, dx, c]; }
      if (best[1][0] === 0) break;   // k người đã kịp ca: không cần thêm người
    }
    return xep1({ ...best[0], _cap: best[2] });   // chạy lại đủ (gợi ý thêm người) và để ngữ cảnh kéo thả (CT) khớp kết quả trả về
  } finally { CHIA_NHO = null; }
}
// D1 (phase 1, duyệt 18/12): chọn số người theo cả phương án; STAFF-005 ("ít người nhất") đã bị bác.
// STAFF-004 (luật cứng): người dự phòng chỉ được thử khi MỌI cách với người chính thức đều lố mốc ca.
// Cờ người: nguoi = ['A', ...] hoặc [{ ten, chinhThuc: true } | { ten, duPhong: true }]. Không có cờ thì KHÔNG đoán theo tên: coi mọi người là chính thức + cảnh báo.
// cauHinhThuNghiem (chưa xác nhận, chỉ để thử nghiệm): chonNguoi 'thuTu6' (mặc định, điều phối chốt 18/12) | 'tongPhut' | 'thuTu' | 'goc' (đối chiếu); dungSai (phút, mặc định 0,5); dungSaiKg (mặc định 0).
//   tongPhut: [phút lố + trễ hẹn, (giờ về muộn nhất − đầu ca) + phút chạy xe, chênh kg, km]   (cộng giờ về với phút chạy xe: cách đo "đủ việc" do kỹ sư đặt, NC-3)
//   thuTu:    [phút lố + trễ hẹn, giờ về muộn nhất, chênh kg, km]                             (so từ điển, không cộng trọng số, G.3)
//   thuTu6:   như thuTu, cộng LUẬT STAFF-006 (lọc, không chấm điểm): loại phương án có chuyến T của người p mà gộp được vào chuyến U của người q khác
//             với đường đi thêm (Detour, thước TN-3) ≤ dsTuyen km, vẫn trong sức chở, và q vẫn về trước mốc ca. Xét SAU phút lố ca: chỉ so giữa các phương án cùng mức lố; mọi phương án đều vi phạm thì giữ phương án tốt nhất + cảnh báo.
//             dsTuyen: tham số thử nghiệm, mặc định 0,5 km (INFERRED, chưa xác nhận); 0 = chỉ chặn đơn cùng điểm.
//   chênh kg = kg người nặng nhất − người nhẹ nhất trong số người chính thức có mặt (người không có việc tính 0 kg, STAFF-018).
function xepChon(a = {}) {
  const ch = a.cauHinhThuNghiem || {}, kieu = ch.chonNguoi || 'thuTu6', luat6 = kieu === 'thuTu6', dsT = ch.dsTuyen ?? 0.5, QD1 = ch.staff006 === 'qd1';   // mặc định chu1912 (chủ 19/12 mục 1, điều phối chuyển 19/12): 1 người làm hết không bị loại vì QĐ-1; 'qd1' để đối chiếu; vi phạm bắt buộc (lo) vẫn xếp trước như cũ
  if (kieu === 'goc') return xepChonGoc(a);
  const b0 = (a.batDau ?? 8.25) * 60, kt = a.ketThuc != null ? a.ketThuc * 60 : Infinity, hm = s => s.split(':').reduce((h, m) => h * 60 + +m);
  const dem = +(a.dem ?? a.giaoca?.dem ?? 30) || 0, moc = kt - dem, eT = ch.dungSai ?? 0.5, eK = ch.dungSaiKg ?? 0;
  const ten = n => typeof n === 'object' ? n.ten : n, theoTen = (x, y) => ten(x) < ten(y) ? -1 : ten(x) > ten(y) ? 1 : 0;
  const ds = [...(a.nguoi || [])], coCo = ds.some(n => typeof n === 'object' && (n.chinhThuc || n.duPhong));
  const chinh = ds.filter(n => !(typeof n === 'object' && n.duPhong)).sort(theoTen), du = coCo ? ds.filter(n => typeof n === 'object' && n.duPhong).sort(theoTen) : [];
  const TOCx = +(a.doiXe?.xemay?.toc) || 25;
  const d = x => { const ve = {}, kg = {}; chinh.forEach(n => kg[ten(n)] = 0); x.xe.forEach(c => { ve[c.tx] = Math.max(ve[c.tx] ?? b0, hm(c.veLuc)); kg[c.tx] = (kg[c.tx] || 0) + (+c.kg || 0); });
    const muon = Math.max(b0, ...Object.values(ve)), kmS = x.xe.reduce((s, c) => s + c.km, 0), kgs = Object.values(kg), chenh = kgs.length ? Math.max(...kgs) - Math.min(...kgs) : 0;
    const lo = Math.max(0, muon - moc) + (x.tre || []).reduce((s, t) => s + t.phut, 0);
    return [lo, kieu === 'tongPhut' ? muon - b0 + kmS / TOCx * 60 : muon, chenh, kmS]; };
  const suc = SUC_QD;   // trần quy đổi; trần hàng thật = SUC_THAT (cả hai đặt ở xep())
  const tach = (x, soNg = 1) => { if (QD1 && soNg >= 2 && /* QĐ-1 như s6 (lỗi PM 19/12: nhóm thử 1 người trước nên lọt) */ new Set(x.xe.map(c => c.tx)).size === 1 && new Set(x.xe.flatMap(c => c.don).map(g0)).size >= 2) return true; const ve = {}; x.xe.forEach(c => ve[c.tx] = Math.max(ve[c.tx] ?? b0, hm(c.veLuc)));   // STAFF-006: có chuyến tách ra mà gộp được không (đọc CT của lần xep1 vừa chạy)
    for (const T of x.xe) for (const U of x.xe) { if (T.tx === U.tx || U.kg + T.kg > suc) continue;
      const ds = nganNhat([...U.don, ...T.don]), them = kmDs(ds) - U.km;
      if (them <= dsT && ve[U.tx] + them / TOCx * 60 + 5 * T.don.length <= moc) return true; }
    return false; };
  const tot = (q, p) => { const e = luat6 ? [0, 0, eT, eK, 0] : [0, eT, eK, 0]; for (let i = 0; i < e.length; i++) { if (q[i] < p[i] - e[i]) return true; if (q[i] > p[i] + e[i]) return false; } return false; };
  const ca = kt - b0, caps = kt < Infinity ? [Infinity, ...((a.don || []).length <= 12 ? [0, 15, 30, 45, 60, 75, 90, 105, 120] : [0, 30, 60, 90]).map(p => ca - p).filter(c => c > 45)] : [Infinity];
  let best = null; CHIA_NHO = new Map();
  const thu = nhom => { for (let k = Math.min(1, nhom.length); k <= nhom.length; k++) { const o = { ...a, dem, nguoi: nhom.slice(0, k), themNguoi: false };
      for (const c of caps) { const x = xep1({ ...o, _cap: c, _thu: 1 }), dx = d(x); if (a._nghe) a._nghe(x, c, k); /* _nghe: chỉ bài nghiên cứu dùng, xem bộ sinh đã tạo những phương án nào */ if (luat6) dx.splice(1, 0, tach(x, nhom.length) ? 1 : 0); if (!best || tot(dx, best[1])) best = [o, dx, c]; } } };
  try {
    thu(chinh);
    let goiDuPhong = false;
    // thử nghiệm chủ 22/12 'tăng ca tối đa 30 phút trước khi cân nhắc gọi người thứ ba': người chính được về tới hết ca + T phút (mặc định 30) mà không gọi dự phòng; trễ hẹn vẫn gọi như cũ.
    const T30 = ch.tangCaGoi ?? 30, mu = best[1][luat6 ? 2 : 1], tre0 = best[1][0] - Math.max(0, mu - moc), lo30 = tre0 + Math.max(0, mu - (kt + T30));
    // sửa 22/12 (PM: 10/11, 16/11 chỉ A,B vẫn ≤ 30 phút): quá 18:00 ở lịch NHÁP không còn gọi C ngay — để bước kiểm lịch cuối quyết; chỉ trễ hẹn mới gọi C ngay.
    if (tre0 > 0 && du.length) { const b = best; thu([...chinh, ...du]); goiDuPhong = best !== b; }   // STAFF-004: chỉ khi người chính thức không kịp
    const chT = { ...ch, tranTC: T30 };   // (a) điều phối 22/12: mốc 18:00 kiểm trên LỊCH CUỐI — bộ chọn chỉ lấy cách gom có tăng ca ≤ T30 nếu có
    const dung = (chX) => { let r = xep1({ ...best[0], _cap: best[2], themNguoi: a.themNguoi });
    const soPhan = new Set(r.xe.flatMap(x => x.don)).size, TRAN_PHAN = ch.tranPhan ?? 30;   // chủ 19/12 tối mục 2: quá 30 phần đơn thì dùng S0 (tốc độ máy NV)
    if (ch.sinh && ch.sinh !== 'S0' && soPhan > TRAN_PHAN) r.canhBao.push({ loai: 'quá ' + TRAN_PHAN + ' phần đơn (' + soPhan + '): dùng cách xếp S0, không chạy phương án B' });
    else if (ch.sinh && ch.sinh !== 'S0') { const r0 = r, rb = sinhMo(a, best, r, chX, { b0, moc, suc, TOCx, dsT }) || r, tr = x => (x.tre || []).reduce((s, t) => s + t.phut, 0);
      if (rb !== r0 && tr(rb) > tr(r0)) { r = r0; r.canhBao.push({ loai: 'phương án B trễ hẹn hơn S0 (' + tr(rb) + ' > ' + tr(r0) + ' phút): dùng S0' }); } else r = rb; }
      return r; };
    let r = dung(ch);
    const tcMax = x => { const ve = {}; x.xe.forEach(c => ve[c.tx] = Math.max(ve[c.tx] ?? b0, +c.veP || hm(c.veLuc))); return Math.max(0, ...Object.values(ve).map(v => v - kt)); };
    if (tcMax(r) > T30 + 1e-6) { const r2 = dung(chT); if (tcMax(r2) <= T30 + 1e-6) { r = r2; r.canhBao.push({ loai: 'tăng ca: chọn cách gom khác để không ai về sau hết ca + ' + T30 + ' phút' }); }   // chỉ khi lịch cuối quá mốc mới lọc ứng viên theo tăng ca
      else if (!goiDuPhong && du.length) { const b = best; thu([...chinh, ...du]); if (best !== b) { goiDuPhong = true; r = dung(ch); } } }   // lịch cuối vẫn quá T30 → xét gọi người dự phòng
    if ((r.tre || []).length) { r.hopLe = false; r.canhBao.push({ loai: 'KHÔNG tìm được phương án giữ đủ giờ hẹn: ' + r.tre.map(t => t.ma + ' trễ ' + t.phut + ' phút').join(', ') + ' — cần xếp tay hoặc thêm người/dời đơn' }); }
    if (!coCo && ds.length > 1) r.canhBao.push({ loai: 'không biết ai là người chính thức (đầu vào thiếu cờ chinhThuc/duPhong): coi mọi người là chính thức' });
    if (goiDuPhong) r.canhBao.push({ loai: 'gọi người dự phòng vì người chính thức không kịp ca (STAFF-004)' });
    r.cauHinh = { chonNguoi: kieu, dungSai: eT, dungSaiKg: eK, coCoNguoi: coCo, nguoiXep: { chinhThuc: chinh.map(ten), duPhong: du.map(ten) }, ...(luat6 ? { dsTuyen: dsT } : {}) };
    if (luat6 && best[1][1]) r.canhBao.push({ loai: 'STAFF-006: mọi cách chia đều có chuyến gộp được vào người khác; giữ cách tốt nhất' });
    return r;
  } finally { CHIA_NHO = null; }
}
// ---------- PHASE 2 mục 4+5: mở rộng không gian phương án (cấu hình nghiên cứu, ĐÃ DUYỆT kế hoạch 0f7633f) ----------
// cauHinhThuNghiem: sinh 'S0' (như cũ) | 'S1' (vét cạn gán đơn cho người, ≤ 10 phần, ≤ 3 người) | 'S3' (tìm cục bộ) | 'S13' (S1 rồi S3);
//   thuanTuyen 'quat' (quạt lớn nhất, dung sai 10°) | 'diVong' (Σ km chuyến − 2·km kho→điểm xa nhất, cùng thước đường chim bay × HS_KM, dung sai 0,5 km);
//   N (phút, mặc định vô hạn, QĐ-3 chủ): không nhận phương án về muộn hơn phương án nhanh nhất quá N phút.
// Hàm chọn: điều kiện bắt buộc trước (chở được, phút lố + trễ hẹn ít nhất, STAFF-006), rồi theo thứ tự chủ: thuận tuyến -> chênh kg quy đổi (10 kg) -> km (0,5) -> số người.
// Người: đúng tập người mà bước S0 đã chọn (STAFF-004 giữ nguyên ở S0). Mọi dung sai là INFERRED.
const kmH = (a, b) => a === b ? 0 : hv(CT.xy[g0(a)], CT.xy[g0(b)]) * HS_KM;
// ---------- PHASE 2 mục IV–V (kế hoạch tn-phase2/ke-hoach-pareto.md, điều phối duyệt 18/12): lọc Pareto + 3 luật chọn, KHÔNG trọng số ----------
// v = [1a đi vòng km, 1b Σ toả °, 2 chênh kg THẬT giữa người có chuyến (null = có món thiếu cân → chưa biết), 3 km, 4 số chuyến, 5 giờ về (phút), 6 số người, 7 khách chờ giữa các phần (phút), 8 lần quay về kho]
// Độ phân giải đo (sai số đo, KHÔNG phải ngưỡng nghiệp vụ); f = hệ số thử độ nhạy (0 / 1 / 2).
const PG = [0.1, 1, 1, 0.1, 0, 1, 0, 1, 0];
function chonPareto(V, luat = 'L1', f = 1, ref = null, pg = PG, dangKe = null) {   // dangKe 'hep'|'rong': dải "đáng kể" khi CHỌN (không đổi tập Pareto)
   // pg: độ phân giải từng tiêu chí (ch.pg, thiếu = PG)
   // V: [vector]; ref: vector mốc S0 (cho L4); trả { P, chon (−1 = giữ mốc S0), vong2? }
  const e = (pg || PG).map(x => x * f), co = (a, b, i) => a[i] != null && b[i] != null;
  // Dải "gần tương đương" của Decision Trace (INFERRED — bội số độ phân giải, chưa có căn cứ nghiệp vụ): hẹp 1a′ 1 km, 1b′ 5°, chênh 10 kg, giờ về 10′, chờ 10′; rộng ×2. Tiêu chí khác giữ PG.
  const DK = dangKe === 'hep' || dangKe === 'rong' ? { 0: 1, 1: 5, 2: 10, 5: 10, 7: 10 } : null, eC = DK ? e.map((x, i) => DK[i] != null ? Math.max(x, DK[i] * (dangKe === 'rong' ? 2 : 1)) : x) : e;
  const troi = (a, b) => { let hon = false; for (let i = 0; i < 9; i++) { if (!co(a, b, i) || a[i] > b[i] + e[i] + 1e-9) return false; if (a[i] < b[i] - e[i] - 1e-9) hon = true; } return hon; };
  const P = V.map((_, i) => i).filter(i => !V.some((w, j) => j !== i && troi(w, V[i])));
  const L1 = ds => { let c = ds.slice(); for (let i = 0; i < 9 && c.length > 1; i++) { const biet = c.filter(k => V[k][i] != null); if (!biet.length) continue;
      const mn = Math.min(...biet.map(k => V[k][i])); c = biet.filter(k => V[k][i] <= mn + eC[i] + 1e-9); } return c[0]; };
  const gay = (ds, x, y) => {   // điểm gãy trên (x, y), chuẩn hoá min–max trong ds; đầu 1 = tốt nhất y, đầu 2 = tốt nhất x
    const X = ds.map(k => V[k][x]), Y = ds.map(k => V[k][y]); if (Y.some(v => v == null)) return null;
    const nx = v => (v - Math.min(...X)) / ((Math.max(...X) - Math.min(...X)) || 1), ny = v => (v - Math.min(...Y)) / ((Math.max(...Y) - Math.min(...Y)) || 1);
    const by = (a, b) => (a[0] - b[0]) || (a[1] - b[1]);
    const A = ds.map(k => [ny(V[k][y]), nx(V[k][x]), k]).sort(by)[0], B = ds.map(k => [nx(V[k][x]), ny(V[k][y]), k]).sort(by)[0];
    const ax = A[1], ay = A[0], bx = B[0], by2 = B[1]; if (A[2] === B[2]) return A[2];
    let best = A[2], bd = 1e-9; for (const k of ds) { const px = nx(V[k][x]), py = ny(V[k][y]);   // khoảng cách có dấu về phía gốc (tốt)
      const d = ((bx - ax) * (py - ay) - (by2 - ay) * (px - ax)) / Math.hypot(bx - ax, by2 - ay); if (d > bd) { bd = d; best = k; } }
    return best; };
  let chon, vong2 = null;
  if (luat === 'L2') { const k1 = gay(P, 3, 0); const S = P.filter(k => V[k][0] <= V[k1][0] + eC[0] + 1e-9);   // vòng 1: km vs đi vòng (cùng đơn vị km); vòng 2: km vs chênh kg trong nhóm thuận tuyến ≥ K1
    const k2 = S.length > 1 ? gay(S, 3, 2) : k1; vong2 = { k1, k2: k2 ?? k1, coVong2: S.length > 1 && k2 != null }; chon = k2 ?? k1; }
  else if (luat === 'L3') { const R = P.map(() => 0);
    for (let i = 0; i < 9; i++) { if (P.some(k => V[k][i] == null)) continue; const vs = [...new Set(P.map(k => V[k][i]))].sort((a, b) => a - b), mc = [];
      for (const v of vs) if (!mc.length || v > mc[mc.length - 1] + e[i] + 1e-9) mc.push(v); if (mc.length < 2) continue;
      P.forEach((k, j) => { const r = mc.filter(m => m <= V[k][i] + 1e-9).length - 1; R[j] = Math.max(R[j], r / (mc.length - 1)); }); }
    const mn = Math.min(...R); chon = L1(P.filter((_, j) => R[j] <= mn + 1e-9)); }
  else if (luat === 'L4') {   // cải thiện so với mốc, không tham số (điều phối duyệt 18/12): chỉ giữ phương án KHÔNG tệ hơn S0 ở tiêu chí nào (dung sai = độ phân giải đo;
    // tiêu chí không so được với S0 — vd chênh kg khi món thiếu cân nằm ở người khác — coi là chưa chứng minh, bỏ). Còn thì chọn theo thứ tự chủ (L1); hết thì giữ S0.
    const ok = ref ? P.filter(k => V[k].every((x, i) => co(V[k], ref, i) && x <= ref[i] + e[i] + 1e-9)) : [];
    chon = ok.length ? L1(ok) : -1; }
  else chon = L1(P);
  return { P, chon, vong2 };
}
function sinhMo(a, best, r0, ch, { b0, moc, suc, TOCx, dsT }) {
  const KT0 = a.ketThuc != null ? a.ketThuc * 60 : Infinity;   // B9: tăng ca tính từ hết ca thật (H3), không trừ đệm
  const t0 = Date.now(), QD1 = ch.staff006 === 'qd1', sinh = ch.sinh, ttK = ch.thuanTuyen === 'diVong' ? 'diVong' : 'quat', eTT = ttK === 'quat' ? 10 : 0.5, N = ch.N ?? Infinity;
  const ng = best[0].nguoi.map(n => typeof n === 'object' ? n.ten : n), ids = [...new Set(r0.xe.flatMap(x => x.don))].sort();
  if (!ids.length || !ng.length) return null;
  const [kx, ky] = CT.xy.KHO, cl = Math.cos(ky * Math.PI / 180), ang = m => { const [x, y] = CT.xy[g0(m)]; return ((Math.atan2(y - ky, (x - kx) * cl) * 180 / Math.PI) % 360 + 360) % 360; };
  const quatT = t => { const v = [...new Set(t.map(ang))].sort((p, q) => p - q);   /* sửa 18/12: nhiều điểm cùng góc (cùng địa chỉ, phần #2 của 1 đơn) trước đây ra toả 360° */ if (v.length < 2) return 0; let mx = 0; for (let k = 0; k < v.length; k++) mx = Math.max(mx, ((v[(k + 1) % v.length] - v[k]) % 360 + 360) % 360); return 360 - mx; };
  const vongT = t => kmBy(t, kmH) - 2 * Math.max(...t.map(m => kmH('KHO', m)));
  const okT = new Map(), chuyenOk = t => { const k = t.join('|'); if (!okT.has(k)) { const c = choDuocItems(t.flatMap(m => CT.mon[m] || []), suc); okT.set(k, c.ok && (t.length === 1 || c.kg <= CAN_GHEP) ? c.kgQuyDoi : -1); } return okT.get(k); };
  const NGT = new Map(), ngT = t => { const k = t.join('|'); if (!NGT.has(k)) NGT.set(k, nganNhat(t)); return NGT.get(k); };   // thứ tự đi ngắn nhất trong chuyến
  const NG = new Map(), nguoiE = (trips, i) => {   // lịch 1 người: thử mọi thứ tự chuyến (≤ 4), lấy về sớm nhất ít trễ nhất
    const key = (CT.nghiTx || CT.coMat ? ng[i] + '@' : '') + trips.map(t => t.join(',')).sort().join('|'); if (NG.has(key)) return NG.get(key);
    let kg = 0, kgT = 0, uoc = 0; for (const t of trips) { const q = chuyenOk(t); if (q < 0) { NG.set(key, null); return null; } kg += q;
      for (const x of t.flatMap(m => CT.mon[m] || [])) { kgT += x[2]; if (x[4]) uoc = 1; } }
    const per = x => x.length < 2 ? [x] : x.flatMap((y, i) => per([...x.slice(0, i), ...x.slice(i + 1)]).map(q => [y, ...q]));
    let b = null; for (const o of trips.length <= 4 ? per(trips) : [trips]) { const c = chuoi(o.map(ngT), ng[i], b0), toi = {};
      c.ra.forEach(r => r.dg.forEach(g => { const [h, mm] = g.luc.split(':'); toi[g.ma] = +h * 60 + +mm; }));
      const s13 = MO8 ? 0 : sau13(c);   // B9 (PM 21/12): cùng bộ chuyến, đổi thứ tự không đổi km → chọn thứ tự ít phút chuyến sáng về sau 13:00 trước, rồi về sớm
      if (!b || c.tre < b.tre || (c.tre === b.tre && (s13 < b.sau13 - 1e-9 || (Math.abs(s13 - b.sau13) <= 1e-9 && c.ve < b.ve)))) b = { ve: c.ve, tre: c.tre, trips: c.ra.map(r => r.ds), toi, sau13: s13 }; }
    b.kg = kg; b.kgT = kgT; b.uoc = uoc; NG.set(key, b); return b; };
  // Sửa 19/12 tối (TIME-011, chủ mục 1–2): dựng kết quả cuối theo ĐÚNG thứ tự chuyến + thứ tự điểm mà nguoiE đã chấm (trước đây xep1 chạy chuyến theo thứ tự gốc của plan
  // → ca sáng 70 đơn: đơn hẹn 9:30 rơi vào chuyến cuối, trễ 333 phút dù ứng viên được chấm 0 trễ).
  const theoCham = plan => ng.map((tx, i) => ({ tx, trips: plan[i] && plan[i].length ? ((nguoiE(plan[i], i) || {}).trips || plan[i]).map(t => t.slice()) : [] })).filter(p => p.trips.length);
  const E = plan => {   // plan: [[chuyến...] theo từng người ng[i]] -> chỉ số hoặc null nếu có chuyến không chở được
    const ps = plan.map(nguoiE); if (ps.some((p, i) => !p && plan[i].length)) return null;
    const lam = ps.map((p, i) => plan[i].length ? p : null), co = lam.filter(Boolean); if (!co.length) return null;
    const muon = Math.max(b0, ...co.map(p => p.ve)), tre = co.reduce((s, p) => s + p.tre, 0), kg = co.map(p => p.kg);
    const trips = co.flatMap(p => p.trips), tq = Math.max(...trips.map(quatT)), tv = trips.reduce((s, t) => s + vongT(t), 0);
    return { plan, lam, lo: MO8 ? Math.max(0, muon - moc) + tre : tre, sau13: co.reduce((s, p) => s + p.sau13, 0), tc1: Math.max(0, muon - KT0), tc2: co.reduce((s, p) => s + Math.max(0, p.ve - KT0), 0), muon, tq, tv, tt: ttK === 'quat' ? tq : tv,
      chenh: kg.length > 1 ? Math.max(...kg) - Math.min(...kg) : 0, km: trips.reduce((s, t) => s + kmDs(t), 0), soNguoi: co.length };
  };
  const NGAN = new Map();   // nhớ độ dài đường ngắn nhất theo TẬP điểm (Held–Karp tối ưu, không phụ thuộc thứ tự) — chỉ tăng tốc, kết quả y hệt
  const S6 = new Map(), s6 = e => { const key = e.plan.map(p => p.map(t => t.join(',')).join('/')).join('|'); if (!S6.has(key)) S6.set(key, s60(e)); return S6.get(key); };   // B9 tốc độ: nhớ theo phương án (cùng phương án → cùng lịch → cùng kết quả)
  const s60 = e => {   // STAFF-006: (QĐ-1) ≥ 2 người có mặt, ≥ 2 đơn khác nhau mà chỉ 1 người có việc; hoặc có chuyến của người này gộp được vào chuyến người khác (detour ≤ dsTuyen, chở được, vẫn kịp mốc)
    if (QD1 && ng.length >= 2 && e.soNguoi === 1 && new Set(ids.map(g0)).size >= 2) return 1;
    for (let p = 0; p < e.lam.length; p++) for (let q = 0; q < e.lam.length; q++) { if (p === q || !e.lam[p] || !e.lam[q]) continue;
      for (const T of e.lam[p].trips) for (const U of e.lam[q].trips) { const mg = [...U, ...T].sort(); if (chuyenOk(mg) < 0) continue;
        const kk = mg.join(','); let L = NGAN.get(kk); if (L === undefined) { L = kmDs(nganNhat([...U, ...T])); NGAN.set(kk, L); } const them = L - kmDs(U); if (them <= dsT && e.lam[q].ve + them / TOCx * 60 + 5 * T.length <= moc) return 1; } }
    return 0; };
  const E3 = ch.eS3 || {}, hon = (x, y, k = ttK, h = 1) => { const e = [0, 0, (k === 'quat' ? E3.quat ?? 10 : E3.diVong ?? 0.5) * h, (E3.kg ?? 10) * h, (E3.km ?? 0.5) * h, 0],   // h: hệ số quỹ đạo (ch.quyDao)
        // ch.eS3 (PM 19/12): đổi dung sai bước S3 từng khoá
      tk = z => k === 'quat' ? z.tq : z.tv, A = [x.lo, x.s6, tk(x), x.chenh, x.km, x.soNguoi], B = [y.lo, y.s6, tk(y), y.chenh, y.km, y.soNguoi];
    for (let i = 0; i < 6; i++) { if (A[i] < B[i] - e[i] - 1e-9) return true; if (A[i] > B[i] + e[i] + 1e-9) return false; } return false; };
  const UV = [];   // ứng viên
  const nhan = e => { if (e) { e.s6 = s6(e); UV.push(e); } };
  { const p0 = ng.map(t => r0.xe.filter(x => x.tx === t).map(x => x.don.slice())); nhan(E(p0)); }   // S0
  if ((sinh === 'S1' || sinh === 'S13') && ids.length <= 10 && ng.length <= 3) {   // S1: vét cạn gán từng phần đơn cho từng người; nhóm của 1 người chia chuyến bằng chiaTG (cache theo nhóm)
    const nhom = new Map(), tripsNhom = g => { const k = g.join(','); if (!nhom.has(k)) { const c = g.length ? chiaTG({ ids: g, MON: CT.mon, suc, cap: moc - b0 }) : { xe: [] }; nhom.set(k, c ? c.xe.map(x => x.don.slice()) : null); } return nhom.get(k); };
    const m = ng.length, tong = m ** ids.length, ds = [];
    for (let c = 0; c < tong; c++) { let x = c; const g = ng.map(() => []); for (const id of ids) { g[x % m].push(id); x = Math.floor(x / m); }
      const plan = g.map(tripsNhom); if (plan.some(p => p === null)) continue; const e = E(plan); if (e) ds.push(e); }
    // ponytail: STAFF-006 chỉ tính cho 300 ứng viên đứng đầu theo thứ tự chính xác (tính hết 59 nghìn cách quá chậm)
    ds.sort((x, y) => x.lo - y.lo || x.tt - y.tt || x.chenh - y.chenh || x.km - y.km || x.soNguoi - y.soNguoi);
    ds.slice(0, 300).forEach(nhan);
  }
  const SV = [];   // nc-2112 mục 2b: điểm xuất phát dựng kiểu savings (Clarke–Wright) có tính sức chở — gộp chuyến theo tiết kiệm km giảm dần, chỉ gộp khi chuyenOk (200 kg thật + quy đổi, tải ≤ 10, tính nguyên, CAN_GHEP); rồi chia chuyến cho 1..n người theo LPT (dài nhất trước, người đang ít km nhất). Tất định.
  if (ch.savings) for (const lam of (ch.savingsLam || [1])) { const tr = ids.map(m => [m]), o = new Map(ids.map((m, i) => [m, i])), sv = [];   // lam: hệ số dạng (Gaster) s = d0i + d0j − lam·dij
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (g0(ids[i]) !== g0(ids[j])) sv.push([kmH('KHO', ids[i]) + kmH('KHO', ids[j]) - lam * kmH(ids[i], ids[j]), ids[i], ids[j]]);
    sv.sort((x, y) => y[0] - x[0] || (x[1] < y[1] ? -1 : x[1] > y[1] ? 1 : x[2] < y[2] ? -1 : 1));
    for (const [, a1, b1] of sv) { const p = o.get(a1), q = o.get(b1); if (p === q) continue; const t = [...tr[p], ...tr[q]].sort(); if (chuyenOk(t) < 0) continue; tr[p] = t; tr[q] = null; for (const m of t) o.set(m, p); }
    const ds = tr.filter(Boolean), dai = t => kmDs(ngT(t)); ds.sort((x, y) => dai(y) - dai(x) || (x.join() < y.join() ? -1 : 1));
    for (let n = 1; n <= ng.length; n++) { const pl = ng.map(() => []), tong = ng.map(() => 0); for (const t of ds) { let k = 0; for (let i = 1; i < n; i++) if (tong[i] < tong[k]) k = i; pl[k].push(t); tong[k] += dai(t); }
      const e = E(pl); if (e) { nhan(e); SV.push(e); } } }
  const chon = () => { const loMin = Math.min(...UV.map(e => e.lo)), nhanh = Math.min(...UV.filter(e => e.lo === loMin).map(e => e.muon));
    let b = null; for (const e of UV) { if (e.muon > nhanh + N) continue; if (!b || hon(e, b)) b = e; } return b; };
  let tot = UV.length ? chon() : null;
  if (!tot) { r0.sinh = { sinh, thuanTuyen: ttK, N, khongDanhGia: 'phương án S0 có chuyến không qua được kiểm chở (choDuocItems): giữ S0' }; return r0; }
  const sao = pl => pl.map(p => p.map(t => t.slice())), sach = pl => pl.map(p => p.filter(t => t.length).map(t => t.slice().sort()));
  // lân cận 1 bước của phương án pl; cb(q) trả true thì dừng. them = các phép Pareto thêm (dồn phần đơn, đổi người) — S3 cũ KHÔNG dùng để giữ nguyên kết quả S13.
  const lanCan = (pl, cb, them) => { const vt = []; pl.forEach((p, i) => p.forEach((t, j) => vt.push([i, j])));
    for (const [i, j] of vt) for (const id of pl[i][j]) for (let i2 = 0; i2 < pl.length; i2++) for (let j2 = 0; j2 <= pl[i2].length; j2++) { if (i2 === i && j2 === j) continue;
      const q = sao(pl); q[i][j] = q[i][j].filter(x => x !== id); if (j2 === pl[i2].length) q[i2].push([id]); else q[i2][j2].push(id); if (cb(q, 'chuyen')) return; }
    for (let u = 0; u < vt.length; u++) for (let v = u + 1; v < vt.length; v++) { const [i, j] = vt[u], [i2, j2] = vt[v];
      for (const x of pl[i][j]) for (const y of pl[i2][j2]) { const q = sao(pl); q[i][j] = q[i][j].map(z => z === x ? y : z); q[i2][j2] = q[i2][j2].map(z => z === y ? x : z); if (cb(q, 'doi')) return; } }
    for (let u = 0; u < vt.length; u++) for (let v = 0; v < vt.length; v++) { if (u === v) continue; const [i, j] = vt[u], [i2, j2] = vt[v];
      const q = sao(pl); q[i2][j2] = [...q[i2][j2], ...q[i][j]]; q[i][j] = []; if (cb(q, 'gop')) return; }
    for (const [i, j] of vt) { const t = pl[i][j]; if (t.length < 2) continue; const s2 = t.slice().sort((x, y) => ang(x) - ang(y)), h = s2.length >> 1;
      for (let i2 = 0; i2 < pl.length; i2++) { const q = sao(pl); q[i][j] = s2.slice(0, h); q[i2].push(s2.slice(h)); if (cb(q, 'tach')) return; } }
    if (!them) return;
    const goc = [...new Set(pl.flat(2).filter(m => /#\d+$/.test(m)).map(g0))];   // dồn mọi phần của 1 đơn bị chia về 1 người (mỗi phần 1 chuyến của người đó)
    for (const o of goc) for (let i = 0; i < pl.length; i++) { const q = sao(pl), ph = []; q.forEach(p => p.forEach((t, j) => { p[j] = t.filter(m => { if (g0(m) === o) { ph.push(m); return false; } return true; }); }));
      ph.sort().forEach(m => q[i].push([m])); if (cb(q, 'donPhan')) return; }
    for (let i = 0; i < pl.length; i++) for (let i2 = i + 1; i2 < pl.length; i2++) { const q = sao(pl); [q[i], q[i2]] = [q[i2], q[i]]; if (cb(q, 'doiNguoi')) return; }
  };
  const chayS3 = (st, k, h = 1) => { let cur = st, vong = 0;   /* chỉ trần 200 vòng để tất định (điều phối duyệt 18/12, bỏ trần 1,5 giây) */
    for (; vong < 200; vong++) { let moi = null;
      lanCan(cur.plan, q => { const e = E(sach(q)); if (e) { e.s6 = s6(e); if (hon(e, cur, k, h)) { moi = e; return true; } } return false; });
      if (!moi) break; cur = moi; UV.push(moi); }
    cur.vongS3 = vong; return cur; };
  if (ch.pareto) {   // tập ứng viên: S0 + S1 + quỹ đạo S3 theo quat VÀ theo diVong + lân cận 1 bước (có dồn phần, đổi người) của S0 và 2 điểm cuối S3
    const s0 = UV[0], kq0 = (_, k) => UV.reduce((b, y) => !b || hon(y, b, k) ? y : b, null);
    const eQ = chayS3(kq0(0, 'quat'), 'quat'), eV = chayS3(kq0(0, 'diVong'), 'diVong');
    const svT = SV.length ? SV.reduce((m, e) => !m || e.km < m.km - 1e-9 ? e : m, null) : null;   // savings km nhỏ nhất → thêm 2 quỹ đạo tìm cục bộ từ đó
    const cuoi = [s0, eQ, eV, ...(ch.savingsLanCan ? SV : []), ...(svT && ch.savingsS3 ? [chayS3(svT, 'quat'), chayS3(svT, 'diVong')] : [])];
    if (ch.quyDao) {   // ke-hoach-nhieu-quy-dao.md (điều phối duyệt 19/12): lưới CỐ ĐỊNH hệ số dung sai bước × điểm xuất phát (S0, ứng viên chênh nhỏ nhất) × hướng; 2 quỹ đạo gốc ở trên luôn giữ
      const dau = [s0, UV.filter(e => e.chenh != null).reduce((b, y) => !b || y.chenh < b.chenh ? y : b, null)].filter((e, i, a) => e && a.indexOf(e) === i);
      for (const h of [0.75, 1, 1.5]) for (const st of dau) for (const k of ['quat', 'diVong']) cuoi.push(chayS3(st, k, h));
    }
    for (const g of [...new Set(cuoi)]) if (g) lanCan(g.plan, q => { const e = E(sach(q)); if (e) UV.push(e); return false; }, true);   // lân cận không cần STAFF-006 (chỉ xét QĐ-1 như điều kiện bắt buộc)
    let e8 = null; if (!MO8 && a._moc8) { const pl = ng.map(tx => a._moc8[tx] || []), du = pl.flat(2).map(String).sort().join(), co = ids.map(String).sort().join(); if (du === co) { e8 = E(sach(pl)); if (e8) UV.push(e8); } }   // mốc B8 tính lại theo giờ B9 (điều phối 21/12)
    const khoa = e => e.plan.map(p => p.map(t => t.join(',')).sort().join('/')).join('|'), seen = new Map(); for (const e of UV) if (!seen.has(khoa(e))) seen.set(khoa(e), e);
    const vec = e => { const tr = e.lam.filter(Boolean).flatMap(p => p.trips), toi = Object.assign({}, ...e.lam.filter(Boolean).map(p => p.toi));
      const kg = e.lam.filter(Boolean).map(p => p.kgT);   // cân bằng tải 'coChuyen': chỉ người CÓ chuyến (điều phối 18/12, tạm, chờ chủ chốt)
      const cho = {}; for (const m in toi) if (/#\d+$/.test(m) || tr.flat().some(x => x === m + '#2')) (cho[g0(m)] = cho[g0(m)] || []).push(toi[m]);
      // thuocDo 'nguoiNgay' (ke-hoach-thuoc-do.md, điều phối duyệt 18/12; bài thử thu_thuoc_do.js): 1a′ = Σ_người [Σ km chuyến − max_điểm km(kho→điểm→kho)], 1b′ = max_người toả(mọi điểm của người)
      //   → tách chuyến của cùng người mà km không giảm thì thuận tuyến không tốt lên. Mặc định giữ thước đo cũ theo chuyến để so.
      const nn = ch.thuocDo === 'nguoiNgay', co2 = e.lam.filter(Boolean);
      const thieu = e.lam.some(p => p && p.uoc);   // có món thiếu cân → chênh kg CHƯA BIẾT (điều phối chọn (a) 18/12, đúng kế hoạch đã duyệt); số ước chỉ dùng cho kiểm chở
      const v = [nn ? co2.reduce((s2, p) => s2 + p.trips.reduce((a2, t) => a2 + kmDs(t), 0) - Math.max(...p.trips.flat().map(m => kmDs([m]))), 0) : e.tv,
        nn ? Math.max(0, ...co2.map(p => quatT(p.trips.flat()))) : tr.reduce((s2, t) => s2 + quatT(t), 0), thieu ? null : (kg.length > 1 ? Math.max(...kg) - Math.min(...kg) : 0), e.km, tr.length, e.muon, e.soNguoi,
        Math.max(0, ...Object.values(cho).filter(v2 => v2.length > 1).map(v2 => Math.max(...v2) - Math.min(...v2))), tr.length - e.soNguoi];
      return v; };
    let ds = [...seen.values()].map(e => ({ e, v: vec(e), k: khoa(e), qd1: QD1 && ng.length >= 2 && e.soNguoi === 1 && new Set(ids.map(g0)).size >= 2 }));
    const tran = ch.tran ?? 300; ds.sort((x, y) => { for (let i = 0; i < 9; i++) { const a2 = x.v[i] ?? 1e9, b2 = y.v[i] ?? 1e9; if (a2 !== b2) return a2 - b2; } return x.k < y.k ? -1 : x.k > y.k ? 1 : 0; });
    const soUV = ds.length, d8 = e8 && ds.find(d => d.k === khoa(e8)); ds = ds.slice(0, tran); if (d8 && !ds.includes(d8)) ds.push(d8);
    const loMin = Math.min(...ds.map(d => d.e.lo)), xet0 = ds.filter(d => d.e.lo === loMin && !d.qd1), xetT = ch.tranTC != null ? xet0.filter(d => d.e.tc1 <= ch.tranTC + 1e-6) : xet0, xet = xetT.length ? xetT : xet0, chuaCN = xet.filter(d => d.v[2] == null);   // thiếu cân: sức chở CHƯA chứng nhận (ghi rõ), vẫn xét
    const V = xet.map(d => d.v), luat = ch.chon || 'L1', R = chonPareto(V, luat, ch.doPhanGiai ?? 1, s0 ? vec(s0) : null, ch.pg, ch.dangKe), DL = R.chon < 0 ? { e: s0, v: vec(s0), k: khoa(s0) } : xet[R.chon];
    // B9 (chủ f7bf377 + H3): "thuận tuyến hợp lý" = không kém phương án L2 vừa chọn quá dải rộng chủ duyệt 19/12 (đi vòng 2 km, toả 10°), km không quá +2 km, không thêm chuyến.
    // Trong nhóm đó: (1) ưu tiên không có chuyến sáng về sau 13:00; (2) rồi tăng ca người về muộn nhất, tổng tăng ca ít hơn. Không nhóm nào thì giữ L2 và cảnh báo.
    const hop = d => d.v[0] <= DL.v[0] + 2 + 1e-9 && d.v[1] <= DL.v[1] + 10 + 1e-9 && d.v[3] <= DL.v[3] + 2 + 1e-9 && d.v[4] <= DL.v[4], uuTien = [];
    let D0 = DL;
    if (!MO8 && DL.e.sau13 > 0) { const c = xet.filter(d => hop(d) && !d.e.sau13); if (c.length) { const r2 = chonPareto(c.map(d => d.v), luat === 'L4' ? 'L2' : luat, ch.doPhanGiai ?? 1, null, ch.pg, ch.dangKe); D0 = c[r2.chon < 0 ? 0 : r2.chon]; uuTien.push('13h'); } }
    if (!MO8 && D0.e.tc1 > 0.5) { const c = xet.filter(d => hop(d) && d.e.sau13 <= D0.e.sau13 && (d.e.tc1 < D0.e.tc1 - 0.5 || (d.e.tc1 <= D0.e.tc1 + 0.5 && d.e.tc2 < D0.e.tc2 - 0.5)));
      if (c.length) { D0 = c.sort((x, y) => x.e.tc1 - y.e.tc1 || x.e.tc2 - y.e.tc2 || x.v[3] - y.v[3])[0]; uuTien.push('tangCa'); } }
    const ref = s0 ? vec(s0) : null, fpg = ch.doPhanGiai ?? 1;
    const r3 = Object.fromEntries(['L1', 'L2', 'L3', 'L4'].map(L => [L, chonPareto(V, L, fpg, ref, ch.pg, ch.dangKe).chon]));
    const kq = xep1({ ...best[0], _cap: best[2], themNguoi: a.themNguoi, _giu: true, _tr: theoCham(D0.e.plan) });
    kq.sinh = { sinh, pareto: true, ...(SV.length ? { sv: SV.map(e => [Math.round(e.km * 10) / 10, e.plan.flat().length, e.soNguoi]) } : {}), thuocDo: ch.thuocDo === 'nguoiNgay' ? 'nguoiNgay' : 'theoChuyen', luat, tran, doPhanGiai: ch.doPhanGiai ?? 1, staff006: QD1 ? 'qd1' : 'chu1912', ...(ch.dangKe ? { dangKe: ch.dangKe } : {}), ...(ch.pg ? { pg: ch.pg } : {}), ...(ch.eS3 ? { eS3: ch.eS3 } : {}), ms: Date.now() - t0, soUngVien: soUV, soXet: xet.length, soLoaiLo: ds.length - xet.length, soChuaChungNhan: chuaCN.length,
      thieuCan: chuaCN.length > 0, soPareto: R.P.length, vong2: R.vong2, chon: D0.v, chonKhoa: D0.k, chonL2: DL.k, uuTien, khoaB8: e8 ? khoa(e8) : null, ba: Object.fromEntries(Object.entries(r3).map(([k, i]) => [k, i < 0 ? khoa(s0) : xet[i].k])), vBa: Object.fromEntries(Object.entries(r3).map(([k, i]) => [k, [...(i < 0 ? vec(s0) : xet[i].v)]])), giuMoc: Object.fromEntries(Object.entries(r3).map(([k, i]) => [k, i < 0])),
      moc: { S0: s0 && [...vec(s0)], S3quat: eQ && [...vec(eQ)], S3diVong: eV && [...vec(eV)] },
      khoaMoc: { S0: s0 && khoa(s0), S3quat: eQ && khoa(eQ), S3diVong: eV && khoa(eV) }, nguoiKhoa: ng.map(n => typeof n === 'object' ? n.ten : n),   // chỉ để báo cáo (Decision Trace 19/12): khoá có '|' theo đúng thứ tự này
      khoaXet: xet.map(d => d.k),
      ...(ch.xuatVxet ? { Vxet: Object.fromEntries(xet.map(d => [d.k, [...d.v]])) } : {}),   // chỉ để tra lệch với bộ kiểm   // mọi phương án đã xét (cho bộ kiểm PM tự kiểm vượt trội theo thước của nó)
      phanMon: (() => { const TH = {}, o = {}; (a.don || []).forEach(d => { TH[d.ma] = d.mon || []; });   // phần của đơn bị chia (giống mọi ứng viên trong ngày): số lượng theo dòng gốc
        for (const m in CT.mon) { if (!/#\d+$/.test(m) && !CT.mon[m + '#2']) continue; o[m] = CT.mon[m].map(x => { const l = (TH[g0(m)] || [])[x[6]] || {};
          return { sku: l.sku, ten: l.ten, dv: l.dv, hs: l.hs, ...(l.gia != null ? { gia: l.gia } : {}), sl: Math.round(x[5] * 1e9) / 1e9, ...(x[8] > 1 ? { slCoSo: Math.round(x[5] * x[8] * 1e6) / 1e6, moKien: x[8] } : {}), ...(x[9] ? { tang: 1 } : {}) }; }); }
        return o; })(),
      V: R.P.map(i => ({ v: [...xet[i].v] })), khoaP: R.P.map(i => xet[i].k) };
    return kq;
  }
  if (sinh === 'S3' || sinh === 'S13') tot = chayS3(tot, ttK);
  const kq = xep1({ ...best[0], _cap: best[2], themNguoi: a.themNguoi, _tr: theoCham(tot.plan) });
  kq.sinh = { sinh, thuanTuyen: ttK, N, soUngVien: UV.length, ms: Date.now() - t0, vongS3: tot.vongS3 ?? null,
    chon: { lo: tot.lo, s6: tot.s6, tt: Math.round(tot.tt * 10) / 10, chenhKg: Math.round(tot.chenh), km: Math.round(tot.km * 10) / 10, soNguoi: tot.soNguoi, ve: hhmm(tot.muon) } };
  return kq;
}
// Còn người về sau mốc thì phải có cách gỡ: dời đơn sang ca sau cho tới khi phần còn lại kịp mốc (xếp lại sau mỗi lần dời,
// vì dời đơn làm lịch đổi). Dời hết đơn không hẹn mà vẫn không kịp (đơn hẹn ép) thì goiY.lyDo nói rõ.
// Vai và có mặt (người đánh giá 18/12): nguoi = [{ ten, vai: 'chinh' | 'duphong', coMat: true | false }]; cờ cũ chinhThuc/duPhong vẫn đọc thành vai.
// Người vắng không được giao. Người có mặt mà thiếu vai: KHÔNG tự phân người (trangThai 'thieuVai', vẫn trả cách ghép chuyến nhưng tx = null).
// Sai vai (vai lạ, > 2 'chinh', không có 'chinh' nào): trangThai 'loiVai', không xếp. Chính thức vắng: dự phòng có mặt thay ngay
// (cauHinhThuNghiem.duPhongThayVang, mặc định true — INFERRED, chưa xác nhận) + cảnh báo.
function vaiNguoi(ds, ch = {}) {
  const N = (ds || []).map(n => typeof n === 'object' && n ? { ten: n.ten, vai: n.vai ?? (n.chinhThuc ? 'chinh' : n.duPhong ? 'duphong' : undefined), coMat: n.coMat !== false } : { ten: n, vai: undefined, coMat: true });
  const loi = [], cb = [], G = { chinhCoMat: [], chinhVang: [], duPhongCoMat: [], duPhongVang: [], thieuVai: [], dungThay: [] };
  N.forEach(n => { if (n.vai !== undefined && n.vai !== 'chinh' && n.vai !== 'duphong') loi.push(n.ten + ': vai "' + n.vai + '" không hợp lệ');
    const k = n.vai === 'chinh' ? 'chinh' : n.vai === 'duphong' ? 'duPhong' : null; if (k) G[k + (n.coMat ? 'CoMat' : 'Vang')].push(n.ten); else if (n.coMat) G.thieuVai.push(n.ten); });
  const soChinh = G.chinhCoMat.length + G.chinhVang.length;
  if (!G.thieuVai.length) { if (soChinh > 2) loi.push('có ' + soChinh + ' người vai chính thức (tối đa 2, STAFF-001)'); if (!soChinh && N.length) loi.push('không có người vai chính thức nào'); }
  if (loi.length) return { trangThai: 'loiVai', loi, G, cb };
  if (G.thieuVai.length) { cb.push({ loai: 'thiếu vai chính thức/dự phòng của: ' + G.thieuVai.join(', ') + ' — chưa phân người, chỉ ghép chuyến tham khảo' });
    return { trangThai: 'thieuVai', G, cb, nguoi: [...G.chinhCoMat, ...G.thieuVai].map(ten => ({ ten, chinhThuc: true })) }; }
  const chinh = G.chinhCoMat.slice(), du = G.duPhongCoMat.slice();
  if ((ch.duPhongThayVang ?? true)) for (const v of G.chinhVang) { const t = du.shift(); if (!t) break; chinh.push(t); G.dungThay.push(t); (G.thayCho = G.thayCho || []).push({ ten: t, thay: v }); cb.push({ loai: 'dùng dự phòng ' + t + ' vì ' + v + ' (chính thức) vắng' }); }
  if (!chinh.length) return { trangThai: 'loiVai', loi: ['không còn người chính thức nào có mặt' + (du.length ? '' : ' và không có dự phòng')], G, cb };
  return { trangThai: 'ok', G, cb, nguoi: [...chinh.map(ten => ({ ten, chinhThuc: true })), ...du.map(ten => ({ ten, duPhong: true }))] };
}
function phienBan_(a, ch) {
  const c = Object.keys(CAN).sort(), ch0 = a.cauHinhThuNghiem || {};
  return { xep: XEP_PHIEN, banDo: D_DAU, bangCan: dau_(c.map(k => k + '=' + CAN[k]).join(';')) + ':' + c.length + ' món',
    cauHinh: { chonNguoi: ch.chonNguoi ?? ch0.chonNguoi ?? 'thuTu6', dsTuyen: ch.dsTuyen ?? ch0.dsTuyen ?? 0.5, dungSai: ch.dungSai ?? ch0.dungSai ?? 0.5, dungSaiKg: ch.dungSaiKg ?? ch0.dungSaiKg ?? 0,
      duPhongThayVang: ch0.duPhongThayVang ?? true, chia: ch0.chia === 'c1812' ? 'c1812' : 'nguyenDonViBan', coBangChuanHoa: !!a.bang } };
}
// MẶC ĐỊNH = CẤU HÌNH B (chủ chọn 19/12, tn-phase2/chu-1912-chon-B.md): NGƯỠNG THỬ NGHIỆM CHỦ CHỌN 19/12, CHƯA PHẢI QUY TẮC NGHIỆP VỤ.
// L2 + dải "đáng kể" mức rộng (đi vòng 2 km, toả 10°, chênh 20 kg, giờ về 20′, khách chờ 20′) + STAFF-006 chu1912 + chia c1812, KHÔNG quyDao (C chỉ để nghiên cứu).
// Chỉ áp khi đầu vào KHÔNG có cauHinhThuNghiem. Đối chứng: { chon: 'L4', ... } (L4), cauHinhThuNghiem: {} = S0 như trước 19/12 (mốc A).
// C1 (bản nền mới, chủ 22/12 chọn (a)): = B9 e3e734a + savings 6 hệ số (nc-2112 mục 2b) + hàng cân chia theo túi 1 kg (chủ 22/12); M1b chạy SAU bộ xếp (nghien-cuu kiem/pm/thu/m1b.js).
const MAC_DINH_B = Object.freeze({ chonNguoi: 'thuTu6', sinh: 'S13', pareto: 1, chon: 'L2', dangKe: 'rong', thuocDo: 'nguoiNgay', staff006: 'chu1912', chia: 'c1812', savings: 1, savingsLam: [0.6, 0.8, 1, 1.2, 1.4, 1.6] });
function xep(a = {}) {
  if (a.cauHinhThuNghiem == null) a = { ...a, cauHinhThuNghiem: { ...MAC_DINH_B } };
  if (a.bang && a.bang.cannang) CAN = a.bang.cannang;
  SUC_THAT = thatTu(a.doiXe); SUC_QD = +(a.cauHinhThuNghiem || {}).sucQuyDoi || SUC_THAT;
  CHIA = (a.cauHinhThuNghiem || {}).chia === 'c1812' ? 'c1812' : null;
  const V = vaiNguoi(a.nguoi, a.cauHinhThuNghiem || {});
  if (V.trangThai === 'loiVai') return { phienBan: phienBan_(a, {}), trangThai: 'loiVai', loi: V.loi, xe: [], tre: [], khongXep: (a.don || []).map(d => ({ ma: d.ma, lydo: 'sai vai người giao' })), canhBao: [...V.cb, ...V.loi.map(l => ({ loai: 'sai vai: ' + l }))], goiY: { doiCa: [], canThem: 0 }, cauHinh: { nguoiNhan: V.G } };
  // B9 R4: xếp lại sau giờ nghỉ thực tế — bỏ đơn đã giao + đơn trên chuyến đang chạy; giờ có mặt ở kho từng người
  let dauVaoXepLai = null;
  if (a.xepLai) { const x = a.xepLai, bo = new Set([...(x.daGiao || []), ...(x.dangChay || []).flatMap(c => c.don || [])].map(String)), cm = {}, tu = x.tuLuc ? hmP(x.tuLuc) : 0;
    for (const n of V.nguoi) { const tx = typeof n === 'object' ? n.ten : n, q = (a.nghiTx || {})[tx] || {}, ch = (x.dangChay || []).filter(c => c.tx === tx).map(c => hmP(c.veDuKien));
      const het = q.thucTe ? (q.thucTe.quayLai ? hmP(q.thucTe.quayLai) : hmP(q.thucTe.tu) + (a.nghi ? (a.nghi.den - a.nghi.tu) * 60 : 60)) : 0; cm[tx] = Math.max(tu, het, ...ch); }
    dauVaoXepLai = { tuLuc: x.tuLuc, daGiao: x.daGiao || [], dangChay: x.dangChay || [], nghiThucTe: Object.fromEntries(Object.entries(a.nghiTx || {}).filter(([, q]) => q && q.thucTe).map(([t, q]) => [t, q.thucTe])),
      coMat: Object.fromEntries(Object.entries(cm).map(([t, v]) => [t, hhmm(v)])), coMatP: cm };
    a = { ...a, don: (a.don || []).filter(d => !bo.has(String(d.ma))), coMat: cm }; }
  if (a.nghi && (a.cauHinhThuNghiem || {}).sinh) { MO8 = true; try { const r8 = xepNguoi({ ...a, nguoi: V.nguoi }), m8 = {}; (r8.xe || []).forEach(x => (m8[x.tx] = m8[x.tx] || []).push(x.don.slice())); a = { ...a, _moc8: m8 }; } finally { MO8 = false; } }
  const r = xepNguoi({ ...a, nguoi: V.nguoi });
  if (dauVaoXepLai) r.dauVaoXepLai = dauVaoXepLai;
  { const kt = a.ketThuc != null ? a.ketThuc * 60 : null, ve = {}; (r.xe || []).forEach(x => { const t = x.veP ?? hmP(x.veLuc); ve[x.tx] = Math.max(ve[x.tx] ?? 0, t); });   // B9 R7: tăng ca chỉ báo, hết ca thật, không trừ đệm
    if (kt != null) { const ng = Object.entries(ve).map(([tx, v]) => ({ tx, phut: Math.max(0, Math.round((v - kt) * 10) / 10) })), T = ng.map(x => x.phut);
      r.tangCa = { T1: T.length ? Math.max(...T) : 0, T2: Math.round(T.reduce((s, v) => s + v, 0) * 10) / 10, nguoi: ng };
      ng.filter(x => x.phut > 0).forEach(x => r.canhBao.push({ loai: 'tăng ca', tx: x.tx, phut: x.phut })); }
    const md = (r.nghi || []).filter(g => g.loai === 'macDinh').map(g => g.tx); if (md.length) r.canhBao.push({ loai: 'nghỉ mặc định', tx: md }); }
  r.trangThai = V.trangThai; r.canhBao = [...V.cb, ...(r.canhBao || []).filter(c => !/không biết ai là người chính thức/.test(c.loai || ''))];
  r.cauHinh = { ...(r.cauHinh || {}), nguoiNhan: V.G };
  if (V.trangThai === 'thieuVai') r.xe.forEach(x => { x.txThamKhao = x.tx; x.tx = null; });
  const G = V.G, coMat = [...G.chinhCoMat, ...G.duPhongCoMat, ...G.thieuVai], dung = new Set(r.xe.map(x => x.tx ?? x.txThamKhao));   // hết người có mặt thì không gợi ý thêm người, chỉ dời đơn
  if (r.goiY && r.goiY.canThem > 0) { r.goiY.conNguoiCoMat = coMat.filter(n => !dung.has(n)).length; if (!r.goiY.conNguoiCoMat) { r.goiY.canThemNgoai = r.goiY.canThem; r.goiY.canThem = 0; r.goiY.duKhiThem = false; } }
  // người dự phòng được dùng: 'thayVang' (thay chính thức vắng) hay 'themNguoi' (STAFF-004: 2 chính thức không kịp ca)
  r.duPhong = [...(G.thayCho || []).filter(x => dung.has(x.ten)).map(x => ({ ten: x.ten, lyDo: 'thayVang', thay: x.thay })),
    ...G.duPhongCoMat.filter(n => !G.dungThay.includes(n) && dung.has(n)).map(ten => ({ ten, lyDo: 'themNguoi' }))];
  r.xe.forEach(x => { x.kgThat = x.kg; });
  // mọi chuyến kịp mốc (hết ca − đệm), không trễ hẹn → không gợi ý gì (gợi ý cũ có thể sinh từ lần thử với trần giờ hẹp)
  { const moc = a.ketThuc != null ? a.ketThuc * 60 - (+(a.dem ?? a.giaoca?.dem ?? 30) || 0) : Infinity, hm = t => t.split(':').reduce((h, m) => h * 60 + +m);
    if (r.goiY && !r.xe.some(x => hm(x.veLuc) > moc) && !(r.tre || []).length) r.goiY = { canThem: 0, duKhiThem: false, doiCa: [] }; }
  // VALIDATION-008: tham số lấy từ đâu; dùng mặc định thì cảnh báo
  { const xm = (a.doiXe || {}).xemay || {}, T = (k, v, md) => ({ giaTri: v != null && v !== '' ? +v : md, nguon: v != null && v !== '' ? 'dauVao' : 'macDinh' });
    r.thamSo = { sucCho: T('maxKg', xm.maxKg, THAT_MAC), sucQuyDoi: { giaTri: SUC_QD, nguon: (a.cauHinhThuNghiem || {}).sucQuyDoi ? 'cauHinhNghienCuu' : 'theoMaxKg' }, tocDo: T('toc', xm.toc, 25), phutLenHang: T('bocPhut', xm.bocPhut, 30),
      batDau: T('batDau', a.batDau, 8.25), ketThuc: T('ketThuc', a.ketThuc, null), nghi: { giaTri: a.nghi || null, nguon: a.nghi ? 'dauVao' : 'macDinh' }, dem: T('dem', a.dem ?? a.giaoca?.dem, 30) };
    const md = Object.entries(r.thamSo).filter(([, v]) => v.nguon === 'macDinh').map(([k, v]) => k + '=' + (v.giaTri == null ? 'không có' : v.giaTri));
    r.macDinh = md; if (md.length) r.canhBao.push({ loai: 'dùng số mặc định (máy chưa nhận Đội xe / giờ ca): ' + md.join(', ') }); }   // kgThat = cân thật; kgQuyDoi = cân thật + phần thể tích hàng cồng kềnh (chỉ cộng 1 lần, ở qd()), dùng so sức chở
  r.phienBan = phienBan_(a, r.cauHinh);
  return r;
}
function xepNguoi(a = {}) {
  const r = xepChon(a), hm = s => s.split(':').reduce((h, m) => h * 60 + +m), moc = a.ketThuc != null ? a.ketThuc * 60 - (+(a.dem ?? a.giaoca?.dem ?? 30) || 0) : Infinity;
  const tre = x => x.xe.filter(c => hm(c.veLuc) > moc);
  if (!tre(r).length) return r;
  const ct = CT; const dc = new Set(r.goiY.doiCa); let x = r;
  for (let lan = 0; lan < 8; lan++) { x = xepChon({ ...a, don: (a.don || []).filter(d => !dc.has(d.ma)) }); if (!tre(x).length) break;
    const n = dc.size; x.goiY.doiCa.forEach(m => dc.add(m));
    if (dc.size === n) { tre(x).flatMap(c => c.don).map(m => m.replace(/#\d+$/, '')).filter(m => !(a.don.find(d => d.ma === m) || {}).hen).forEach(m => dc.add(m)); if (dc.size === n) break; } }
  CT = ct; const kq = r;   // trả ngữ cảnh kéo thả (CT) về đúng lần xếp đầu
  kq.goiY.doiCa = (a.don || []).map(d => d.ma).filter(m => dc.has(m));
  if (tre(x).length) kq.goiY.lyDo = 'Dời hết đơn không hẹn vẫn không kịp mốc ' + Math.floor(moc / 60) + ':' + String(moc % 60).padStart(2, '0') + ': ' + tre(x).map(c => c.tx + ' về ' + c.veLuc + ' vì đơn hẹn ' + c.don.map(m => m.replace(/#\d+$/, '')).filter(m => (a.don.find(d => d.ma === m) || {}).hen).join(', ')).join('; ');
  return kq;
}
let CHIA_NHO = null;   // chia chuyến không phụ thuộc số người: nhớ theo (trần giờ, danh sách đơn) trong một lần xep
function xep1({ don = [], nguoi = [], ky = [], batDau = 8.25, ketThuc = null, nghi = null, nghiTx = null, coMat = null, xepLai = null, doiXe = {}, themNguoi = true, dem = 0, _cap = Infinity, _thu = 0, bang = null, _tr = null, _giu = false } = {}) {
  if (!D) throw new Error('chưa tải duong.json (setDuong)');
  const ten = _tr ? _tr.map(p => p.tx) : nguoi.map(x => typeof x === 'object' ? x.ten : x), suc = SUC_QD;   // _tr: [{tx, trips:[[mã...]]}] phương án do bộ sinh Phase 2 chọn sẵn
  TOC = +doiXe.xemay?.toc > 0 ? +doiXe.xemay.toc : 25; const bp = doiXe.xemay?.bocPhut; BOC = bp !== '' && bp != null && +bp >= 0 ? +bp : 30;
  const HEN = {}, khongXep = [], canhBao = [], XY = { KHO: [D.kho[1], D.kho[0]] }, km0 = {}, MON = {}, DONG = {}, THO = {}, L = ['KHO'];
  if (!bang) canhBao.push({ loai: 'thiếu bảng chuẩn hoá (alias, qdthem, bảng hàng): dùng mã và đơn vị thô, mặc định như bản cũ' });
  else { const thieu = ['alias', 'qdthem', 'bang', 'cannang'].filter(k => !bang[k]); if (thieu.length) canhBao.push({ loai: 'bảng chuẩn hoá thiếu ' + thieu.join(', ') + ': phần đó dùng mặc định' }); if (bang.cannang) CAN = bang.cannang; }
  for (const d of don) {
    const ma = String(d.ma), v = d.xy ? { muc: 'tay', xy: d.xy } : dinhVi(d.diachi);
    if (!v.xy) { khongXep.push({ ma, lydo: 'chưa định vị' }); continue; }
    let mon = d.mon || [];
    if (bang) { const cb = new Set(); mon = mon.map(m => chuanMon(m, bang, cb));
      cb.forEach(l => canhBao.push({ ma, loai: l })); }
    const it = ky.includes(ma) ? [] : items(mon);
    if (it.some(x => x[4])) canhBao.push({ ma, loai: 'cân đang ước' });
    if (!ky.includes(ma) && (d.mon || []).some(m => /tặng/i.test(nfc(m.ten)))) canhBao.push({ ma, loai: 'có hàng tặng: đã tính vào tải' });
    if (v.muc === 'chỉ vùng' || v.muc === 'chỉ tên đường') canhBao.push({ ma, loai: 'địa chỉ ' + v.muc });
    if (CAM[ma]) { khongXep.push({ ma, lydo: /^bán tải ghép/.test(CAM[ma]) ? CAM[ma] : 'không thể ghép hợp lý (' + CAM[ma] + ')' }); continue; }   // D2: xepD2 loại thử đơn này
    const kgD = it.reduce((t, x) => t + x[2], 0);   // D2: ≥ NGUONG_BT kg → bán tải riêng; nhỏ hơn: chia lấp đầy tối đa KMAX_KT phần
    if (kgD >= NGUONG_BT - 1e-6) { khongXep.push({ ma, lydo: 'bán tải riêng (≥ ' + NGUONG_BT + ' kg: ' + Math.round(kgD) + ' kg)' }); continue; }
    const ok = !!chiaNguyen(it, suc, KMAX_KT);
    if (!ok) { khongXep.push({ ma, lydo: 'quá sức xe máy (' + Math.round(it.reduce((t, x) => t + x[2], 0)) + ' kg)' }); continue; }
    const h = d.hen == null ? null : typeof d.hen === 'object' ? d.hen : { den: d.hen };
    if (h && ketThuc != null && (h.tu ?? 0) >= ketThuc) { khongXep.push({ ma, lydo: 'hẹn ' + hhmm(h.tu * 60) + (h.den != null ? '–' + hhmm(h.den * 60) : '') + ', sau giờ hết ca' }); continue; }
    if (h) HEN[ma] = h;
    L.push(ma); XY[ma] = v.xy; km0[ma] = v.km ?? hv(XY.KHO, v.xy) * HS_KM; MON[ma] = it; DONG[ma] = mon; THO[ma] = d.mon || [];
  }
  CT = { xy: XY, km0, mon: {}, hen: HEN, nghi, nghiTx, coMat, xepLai };
  duongThat(XY, km0, L);
  { const n = L.length, M = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M[i * n + j] = kmTinh(L[i], L[j]); CT.ix = new Map(L.map((m, i) => [m, i])); CT.n = n; CT.M = M; }
  if (L.length === 1) return { xe: [], khongXep, canhBao, duyetHet: true, xy: XY };
  const r = chiaTG({ ids: L.slice(1), MON, suc, cap: Math.min(_cap, ketThuc ? (ketThuc - batDau) * 60 : Infinity) });
  if (!r) { L.slice(1).forEach(ma => khongXep.push({ ma, lydo: 'không xếp được' })); return { xe: [], khongXep, canhBao, duyetHet: true, xy: XY }; }
  Object.assign(CT.mon, r.MON);
  // Lịch từng người: thử mọi cách giao chuyến cho người + thứ tự chuyến; ưu tiên không trễ hẹn, không quá ca, rồi ít người, rồi về sớm.
  const hm = t => t.split(':').reduce((h, m) => h * 60 + +m), KT = ketThuc ? ketThuc * 60 - (+dem || 0) : Infinity, CAP = KT - batDau * 60;   // KT = mốc phải về kho (hết ca − đệm): lịch, gợi ý thêm người, dời ca đều theo mốc này
  // Chuyến dài hơn cả ca (vd 10 đơn ~3,5 giờ cho ca sáng 3,25 giờ) thì không người nào chạy kịp: cắt đôi theo hướng tới khi vừa ca.
  const goc = m => { const [x, y] = XY[g0(m)], [kx, ky] = XY.KHO; return Math.atan2(y - ky, x - kx); };
  const cat = ds => { if (ds.length < 2 || gioDs(ds) <= CAP) return [ds]; const t = ds.slice().sort((a, b) => goc(a) - goc(b)), h = t.length >> 1;
    return [...cat(nganNhat(t.slice(0, h))), ...cat(nganNhat(t.slice(h)))]; };
  const TR = r.xe.flatMap(x => cat(x.don));
  const lich = ng => {   // gán chuyến cho ng người, mỗi người thử mọi thứ tự chuyến (≤ 4 chuyến); đơn hẹn được chèn vào đúng chỗ trên tuyến
    let best = null; const g = new Array(TR.length).fill(0);
    const motNguoi = (ks, p) => { const per = a => a.length < 2 ? [a] : a.flatMap((x, i) => per([...a.slice(0, i), ...a.slice(i + 1)]).map(q => [x, ...q]));
      let b = null; for (const o of ks.length <= 4 ? per(ks) : [ks]) { const c = chuoi(o.map(k => TR[k]), ten[p], batDau * 60), t = c.ve, tre = c.tre, ra = c.ra.map((r, j) => ({ k: o[j], ...r }));
        const d = [tre + Math.max(0, t - KT), t]; if (!b || d[0] < b.d[0] || (d[0] === b.d[0] && d[1] < b.d[1])) b = { d, ra, tre, quaCa: Math.max(0, Math.round(t - KT)) }; }
      return b; };
    const rec = i => { if (i === TR.length) { const ps = []; for (let p = 0; p < ng; p++) ps.push(motNguoi(TR.map((_, k) => k).filter(k => g[k] === p), p));
        const loi = ps.reduce((a, x) => a + x.tre, 0) + Math.max(...ps.map(x => x.quaCa)), qc = ps.reduce((a, x) => a + x.quaCa, 0), ve = Math.max(...ps.map(x => x.d[1]));   // trễ cộng dồn; quá ca lấy người quá nhiều nhất (chia đều)
        if (!best || loi < best.loi || (loi === best.loi && (qc < best.qc || (qc === best.qc && ve < best.ve)))) best = { loi, qc, ve, ps }; return; }
      for (let p = 0; p < ng; p++) { g[i] = p; rec(i + 1); if (i === 0) break; } };   // chuyến đầu luôn của người 1 (bỏ cách hoán đổi người)
    if (ng ** (TR.length - 1) <= 4000) { rec(0); return best; }
    // nhiều chuyến: chia tham lam — chuyến có hẹn trước, rồi chuyến dài trước; ai rảnh sớm nhất nhận (ponytail: không tối ưu tuyệt đối, đủ nhanh cho ~70 đơn)
    const rong = new Array(ng).fill(batDau * 60), thu = TR.map((_, k) => k).sort((a, b) => (TR[b].some(henCua) - TR[a].some(henCua)) || gioDs(TR[b]) - gioDs(TR[a]));
    for (const k of thu) { let p = 0; for (let q = 1; q < ng; q++) if (rong[q] < rong[p]) p = q; g[k] = p; rong[p] += gioDs(TR[k]); }
    const ps = []; for (let p = 0; p < ng; p++) ps.push(motNguoi(TR.map((_, k) => k).filter(k => g[k] === p), p));
    return { loi: ps.reduce((a, x) => a + x.tre, 0) + Math.max(...ps.map(x => x.quaCa)), ve: Math.max(...ps.map(x => x.d[1])), ps }; };
  const n0 = Math.max(1, Math.min(ten.length, TR.length)); let L0 = _tr ? { ps: [], loi: 0 } : null, Lt = L0;
  for (let ng = n0; !_tr && ng <= (_thu && !themNguoi ? n0 : Math.min(n0 + 2, TR.length)); ng++) { const l = lich(ng); if (ng === n0) L0 = l; if (!Lt || l.loi < Lt.loi) Lt = l; if (Lt.loi === 0) break; }   // thêm người chỉ khi trễ hẹn / quá ca
  // themNguoi:false vẫn tính thử để gợi ý "cần thêm N người" (Lt), nhưng lịch trả về giữ đúng số người có
  const canThem = Lt.loi < L0.loi ? Lt.ps.length - n0 : 0, duKhiThem = Lt.loi === 0; if (themNguoi) L0 = Lt;
  const danh = (trips, i) => { const c = chuoi(trips, ten[i], batDau * 60);
    return { ra: c.ra, tre: c.tre, nghi: c.nghi, quaCa: Math.max(0, Math.round(c.ve - KT)), d: [0, c.ve] }; };
  const P = _tr ? _tr.map(p => p.trips.map(t => t.slice())) : L0.ps.map(p => p.ra.map(r => r.ds)), Q = P.map(danh);
  const chen = (ds, m) => { let b = null; for (let j = 0; j <= ds.length; j++) { const c = [...ds.slice(0, j), m, ...ds.slice(j)], k = kmDs(c); if (!b || k < b[1]) b = [c, k]; } return b[0]; };
  for (let lan = 0; !_giu && lan < 80; lan++) { let doi = false;   // _giu (Pareto): giữ đúng phương án đã chấm, không tự gộp chuyến 1 đơn (gộp đã là 1 phương án trong tập)
    // chuyến 1 đơn: gộp vào chuyến khác của cùng người nếu chở nổi và không về muộn hơn / không trễ thêm
    outer: for (let i = 0; i < P.length; i++) for (let k = 0; k < P[i].length; k++) { if (P[i][k].length !== 1) continue;
      for (let j = 0; j < P[i].length; j++) { if (j === k || !choDuoc([...P[i][j], P[i][k][0]], suc).ok) continue;
        const Pi = P[i].map((t, q) => q === j ? chen(t, P[i][k][0]) : t).filter((_, q) => q !== k), qi = danh(Pi, i);
        if (qi.d[1] <= Q[i].d[1] && qi.tre <= Q[i].tre) { P[i] = Pi; Q[i] = qi; doi = true; break outer; } } }
    if (!doi) break; }
  // thứ tự đi trong từng chuyến: tính lại ngắn nhất sau khi gộp (đơn hẹn vẫn được chenHen dời đúng chỗ)
  for (let i = 0; i < P.length; i++) { const Pi = P[i].map(t => nganNhat(t)), qi = danh(Pi, i); if (qi.tre <= Q[i].tre && qi.d[1] <= Q[i].d[1] + 0.5) { P[i] = Pi; Q[i] = qi; } }
  L0.ps = Q;
  const xe = [];
  L0.ps.forEach((p, i) => p.ra.forEach(({ ds, ve, dg, roi }) => { const c = choDuoc(ds, suc);
    xe.push({ tx: ten[i] ?? 'Xe thêm ' + (i - ten.length + 1), xe: 'xemay', don: ds, km: Math.round(kmDs(ds) * 10) / 10, phut: gioDs(ds), roiLuc: hhmm(roi), roiP: roi, veLuc: hhmm(ve), veP: ve, quaCa: ve > KT + (+dem || 0) ? Math.round(ve - KT - (+dem || 0)) : 0,   /* quá ca: theo hết ca thật */ vuotMoc: ve > KT && ve <= KT + (+dem || 0) ? Math.round(ve - KT) : 0,   /* vào phần đệm, chưa quá ca */ dung: dg, kg: c.kg, kgQuyDoi: c.kgQuyDoi, loi: c.loi }); }));
  const tre = xe.flatMap(x => x.dung.filter(d => d.tre > 0).map(d => ({ ma: d.ma, phut: d.tre })));
  // B9 R9: lịch nghỉ đã xếp + nghỉ thực tế quản lý nhập; chỉ số chuyến về kho sau giờ hết khung nghỉ trước khi nghỉ (H1 "gần 13h": chỉ đo, không là luật)
  const txI = i => ten[i] ?? 'Xe thêm ' + (i - ten.length + 1), nghiKq = [], doiNghi = []; let veSau = 0;
  for (const [tx, q] of Object.entries(nghiTx || {})) if (q && q.thucTe) { const tu = hmP(q.thucTe.tu), den = q.thucTe.quayLai ? hmP(q.thucTe.quayLai) : tu + (nghi ? (nghi.den - nghi.tu) * 60 : 60);
    nghiKq.push({ tx, loai: 'thucTe', tu: hhmm(tu), tuP: tu, den: hhmm(den), denP: den, tai: q.thucTe.tai || 'kho' }); }
  L0.ps.forEach((p, i) => sau13ds({ ra: p.ra, nghi: p.nghi }).forEach(([j, ph]) => canhBao.push({ loai: 'về sau 13h', tx: txI(i), chuyen: j + 1, phut: Math.round(ph * 10) / 10 })));   // chuyen = số thứ tự chuyến của người đó, từ 1 (điều phối + PM chốt 21/12)
  L0.ps.forEach((p, i) => { const g = p.nghi; if (!g) return; nghiKq.push({ tx: txI(i), loai: g.loai, tu: hhmm(g.tu), tuP: g.tu, den: hhmm(g.den), denP: g.den, tai: 'kho' });
    if (nghi && g.truoc > 0 && p.ra[g.truoc - 1].ve > nghi.den * 60) veSau++;
    // R6: còn trễ hẹn sau giờ nghỉ → thử dời nghỉ tới sau từng chuyến kế, chuyến nào làm hết trễ thì đề xuất (không tự áp)
    const tr0 = p.ra.slice(g.truoc).reduce((s, r) => s + r.tre, 0); if (!tr0) return;
    const vi = p.ra.slice(g.truoc).flatMap(r => r.dg.filter(d => d.tre > 0).map(d => d.ma));
    for (let j = g.truoc + 1; j <= p.ra.length; j++) { const c = chuoi(p.ra.map(r => r.ds), txI(i), batDau * 60, j), het = c.ra.every(r => r.dg.every(d => !vi.includes(d.ma) || !d.tre));
      if (het) { doiNghi.push({ tx: txI(i), tu: hhmm(g.tu), tuMoi: c.nghi ? hhmm(c.nghi.tu) : 'sau chuyến cuối', vi, tre: tr0 }); break; } } });   // chỉ đề xuất khi dời thì các đơn hẹn đó hết trễ
  // Gợi ý khi ca không kham nổi: thêm người (số người thêm cần, đủ hết hay chưa) hoặc dời các đơn không hẹn giờ tới sau giờ hết ca sang ca sau
  // đơn nên dời ca: trên chuyến về quá giờ hết ca, từ đơn đầu tiên mà giao xong rồi chạy về kho đã quá giờ, cùng các đơn sau nó (đơn có hẹn giữ lại)
  const doiCa = KT < Infinity ? xe.filter(x => x.quaCa > 0 || x.vuotMoc > 0).flatMap(x => { const i = x.dung.findIndex(d => hm(d.luc) + kmAB(d.ma, 'KHO') / TOC * 60 > KT); return i < 0 ? [] : x.dung.slice(i).filter(d => !henCua(d.ma)).map(d => g0(d.ma)); }) : [];
  const goiY = { canThem, duKhiThem, doiCa: [...new Set(doiCa)], ...(doiNghi.length ? { doiNghi } : {}) };
  const chiaDon = {};   // sửa 22/12 (PM báo VALIDATION-002): bỏ làm tròn 3 chữ số (phần lẻ theo tải cộng lệch 0,01); đơn bị chia: phần -> [{sku, ten, dv, sl}] (sl là số nguyên đơn vị bán, trừ khi dòng gốc đã lẻ)
  for (const nm in r.MON) { const ma = g0(nm); if (!r.MON[ma + '#2']) continue; (chiaDon[ma] = chiaDon[ma] || {})[nm] = r.MON[nm].map(x => { const m = DONG[ma][x[6]] || {}; return { sku: m.sku, ten: m.ten, dv: m.dv, sl: Math.round(x[5] * 1e9) / 1e9 }; }); }
  const phan = {};   // khuôn bộ kiểm (VALIDATION-002/012): phần -> dòng hàng ĐÚNG như đầu vào (sku, dv, hs gốc), sl là phần của dòng
  for (const ma in chiaDon) for (const nm in r.MON) if (g0(nm) === ma) phan[nm] = r.MON[nm].map(x => { const m = THO[ma][x[6]] || {}; return { sku: m.sku, ten: m.ten, ...(x[8] > 1 ? { slCoSo: Math.round(x[5] * x[8] * 1e6) / 1e6, moKien: x[8] } : {}), ...(x[9] ? { tang: 1 } : {}), sl: Math.round(x[5] * 1e9) / 1e9, dv: m.dv, hs: m.hs, ...(m.gia != null ? { gia: m.gia } : {}) }; });
  return { xe, khongXep, canhBao, tre, themNguoi: Math.max(0, L0.ps.length - ten.length), goiY, duyetHet: r.duyetHet, xy: XY, chiaDon, phan, nghi: nghiKq, chiSoNghi: { veSau13: veSau } };
}
// Tải lười khi bấm Xếp chuyến. Lỗi (mất mạng) thì ném ra để app báo "chưa tải được bộ xếp chuyến" và cho kéo tay.
async function nap(goc = 'xep/') {
  if (D) return;
  const G0 = typeof self !== 'undefined' ? self : globalThis; if (G0.ZAKA_DUONG) { setDuong(G0.ZAKA_DUONG); return; }   // demo trong khung Artifact: duong.js đặt sẵn self.ZAKA_DUONG (khung chặn fetch)
  const r = await fetch(goc + 'duong.json'); if (!r.ok) throw new Error('duong.json ' + r.status); setDuong(await r.json());
}
// C2 (chủ 22/12 "đưa cân bằng công việc theo tuần vào bản thử C1"): sau khi xếp xong, nếu đầu vào có kgTuan = { A: kg đã chở từ thứ Hai tới hôm qua, B: … }
// và CẢ A lẫn B là người chính có mặt, thì ai đang chở nhiều kg hơn trong tuần nhận bộ chuyến nhẹ hơn hôm nay (đổi tên A↔B trên toàn bộ kết quả: chuyến, nghỉ, tăng ca, cảnh báo).
// Tuyến, giờ, km, khách chờ, tăng ca KHÔNG đổi — chỉ đổi ai chạy. Khi chạy thật: kgTuan = tổng cột kg các chuyến ĐÃ GIAO của từng người trong trang CHUYEN_GIAO từ thứ Hai của tuần (app cộng rồi gửi kèm).
function xepC2(a = {}, ...x) { const r = xep(a, ...x), kt = a.kgTuan; if (!kt || !r || !r.xe) return r;   // app: kgTuan = { <tên shipper chính>: kg đã chở trong tuần }; thiếu = tuần mới, không đổi người
  const co = (a.nguoi || []).filter(n => typeof n === 'object' && n.vai === 'chinh' && n.coMat !== false).map(n => n.ten); if (co.length !== 2) return r;   // chỉ cân khi đúng 2 người chính có mặt
  const [P, Q] = co, kg = t => r.xe.filter(c => c.tx === t).reduce((s, c) => s + (+(c.kgThat ?? c.kg) || 0), 0), dP = +kt[P] || 0, dQ = +kt[Q] || 0, hP = kg(P), hQ = kg(Q);
  const doi = dP > dQ ? hP > hQ : dP < dQ ? hP < hQ : false; if (!doi) { r.canTuan = { doi: false, kgTuan: { [P]: dP, [Q]: dQ } }; return r; }
  const tP = '"tx":' + JSON.stringify(P), tQ = '"tx":' + JSON.stringify(Q), s = JSON.stringify(r).split(tP).map(x => x.split(tQ).join(tP)).join(tQ), q = JSON.parse(s);
  q.canTuan = { doi: true, kgTuan: { [P]: dP, [Q]: dQ }, homNay: { [P]: hQ, [Q]: hP } }; return q; }
// D2 (điều phối 23/12): bước "thử ghép, vỡ ràng buộc thì loại" NẰM TRONG bộ xếp (trước đây ở chay-D2.js) — app gọi xep() là có.
// Ràng buộc cứng mỗi ngày, đo SAU hậu xử lý a.hau (app/bộ chạy truyền M1b; không truyền = đo trên kết quả thô):
//   (1) không ai về kho quá hết ca (a.ketThuc, mặc định 17:30) hơn 30 phút; (2) không phải gọi người dự phòng tăng cường
//   (có ≥ 2 người chính có mặt mà người dự phòng có chuyến) KHI bản không có đơn lớn không cần gọi.
// "Đơn lớn" = đơn < NGUONG_BT kg mà phải chia ≥ 2 phần. Vỡ → bỏ đơn lớn nặng nhất ra (khongXep 'không thể ghép hợp lý (lý do)'), chạy lại.
// Đơn lớn hết mà vẫn vỡ → ngày mâu thuẫn quy tắc (r.mauThuan), để chủ quyết, không bỏ thêm.
const TC_TOI_DA = 30;
function xepD2(a = {}) {
  const hau = a.hau || (r => { if (!r || !r.xe || !r.xe.length) return r; try { return m1b_(r, API, a) || r; } catch (e) { (r.canhBao = r.canhBao || []).push({ loai: 'M1b lỗi: ' + e.message }); return r; } }) /* app: M1b chạy ngay trong xep (như app-c2) */, KT = a.ketThuc != null ? a.ketThuc * 60 : 1050, nguoi = a.nguoi || [];
  const chinh = nguoi.filter(p => p.vai === 'chinh' && p.coMat !== false).length, phu = new Set(nguoi.filter(p => p.vai !== 'chinh').map(p => p.ten));
  const chiSo = r => { const ve = {}; r.xe.forEach(x => ve[x.tx] = Math.max(ve[x.tx] || 0, x.veP ?? hmP(x.veLuc)));
    return { tcMax: Math.max(0, ...Object.values(ve).map(v => v - KT)), tcDoi: Object.values(ve).reduce((t, v) => t + Math.max(0, v - KT), 0),
      tang: chinh >= 2 && r.xe.some(x => phu.has(x.tx)), chuyen: r.xe.length, km: r.xe.reduce((t, x) => t + x.km, 0) }; };
  const chay1 = cam => { CAM = cam; XE_TAI = []; try { return hau(xepC2(a)); } finally { CAM = {}; } };
  const cam = { ...(a.banTaiGhep || []).reduce((o, g) => (g.don.forEach(m => o[m] = 'bán tải ghép (D2b, ' + Math.round(g.kg) + ' kg)'), o), {}) }, thu = []; let r = chay1(cam), cs = chiSo(r);   // D2b: nhóm đơn đi chung 1 chuyến bán tải, không xếp xe máy
  const lon = Object.keys(r.phan || {}).filter(k => /#\d+$/.test(k)).map(k => k.replace(/#\d+$/, ''));
  const kgCua = m => { const d = (a.don || []).find(o => String(o.ma) === m); return d ? API.kgDon(d.mon, a.bang).kg : 0; };
  const dsLon = [...new Set(lon)].map(m => [m, kgCua(m)]).sort((p, q) => q[1] - p[1]);
  let tangGoc = null;   // bản không có đơn lớn có phải gọi người dự phòng không (chỉ tính khi cần)
  const voTang = c => { if (!c.tang) return false; if (tangGoc == null) tangGoc = dsLon.length ? chiSo(chay1(Object.fromEntries(dsLon.map(([m]) => [m, 'thử']))) ).tang : true; return !tangGoc; };
  while (!a.khongLoai && (cs.tcMax > TC_TOI_DA + 0.5 || voTang(cs))) {   // a.khongLoai: tắt vòng loại (chỉ để đối chiếu cách PM chạy 0e234bb)
    const con = dsLon.find(([m]) => !cam[m]);
    if (!con) { r.mauThuan = { tcMax: Math.round(cs.tcMax), goiNguoiThu3: cs.tang }; break; }
    const ly = cs.tcMax > TC_TOI_DA + 0.5 ? `vượt tăng ca (${Math.round(cs.tcMax)} phút > ${TC_TOI_DA})` : 'phải gọi người thứ 3 tăng cường';
    cam[con[0]] = ly; const r2 = chay1(cam), c2 = chiSo(r2);
    thu.push({ ma: con[0], kg: Math.round(con[1]), lyDo: ly, epGhep: { chuyenThem: cs.chuyen - c2.chuyen, kmThem: +(cs.km - c2.km).toFixed(1), tangCaDoiThem: Math.round(cs.tcDoi - c2.tcDoi), tangCaMax: Math.round(cs.tcMax) } });
    r = r2; cs = c2; }
  // dạng bộ kiểm PM (VALIDATION-013)
  r.khongGhep = r.khongXep.filter(k => /^không thể ghép hợp lý/.test(k.lydo)).map(({ ma, lydo }) => ({ ma, lydo }));
  r.banTaiRieng = r.khongXep.filter(k => /^bán tải riêng/.test(k.lydo)).map(k => ({ ma: k.ma, kg: +k.lydo.match(/(\d+) kg\)/)[1] }));
  r.banTaiGhep = (a.banTaiGhep || []).map(g => ({ don: g.don, kg: Math.round(g.kg) })); r.thuLoai = thu; giaiThich_(r, a); return r;
}
// Demo D2 (chủ 23/12 "bấm vào một chuyến, giải thích ngắn gọn vì sao máy chọn cách ghép đó"): DỮ KIỆN để app viết câu đời thường, không viết sẵn câu.
// x.lyDo (mỗi chuyến): soDon, kg (hàng thật), sucCho (Đội xe), phanTram, lechGoc (độ toả hướng nhìn từ kho giữa các điểm),
//   diVongKm (km chuyến − km đi riêng tới điểm xa nhất rồi về), thuanTuyen (lechGoc ≤ 10° VÀ diVongKm ≤ 2 — dải B), don[{ma, phan 'k/n', tai, tui, kmKho}].
// r.donChia[ma] (đơn bị chia): tongTai, tongTui, phan[{ten, tx, roiLuc, toiLuc, tai, tui, quaTang, ghepCung[]}], choGiuaPhan (phút, lần giao đầu → cuối).
// Km/hướng theo định vị trong bộ xếp (dinhVi / toạ độ tay), km chim bay × 1,25 giữa các điểm — chỉ để giải thích, không dùng để xếp.
const LECH_TT = 10, VONG_TT = 2;
function giaiThich_(r, a) {
  if (!r || !r.xe || !D) return;
  const kho = [D.kho[1], D.kho[0]], cl = Math.cos(kho[1] * Math.PI / 180), hv = (p, q) => Math.hypot((q[0] - p[0]) * cl, q[1] - p[1]) * 111.32;
  const goc = xy => ((Math.atan2(xy[1] - kho[1], (xy[0] - kho[0]) * cl) * 180 / Math.PI) % 360 + 360) % 360, g0 = m => String(m).replace(/#\d+$/, '');
  const V = {}; for (const d of a.don || []) { const v = d.xy ? { xy: d.xy } : dinhVi(d.diachi); if (v && v.xy) V[String(d.ma)] = v; }
  const kmKho = m => V[m] ? +(V[m].km ?? hv(kho, V[m].xy) * 1.25).toFixed(1) : null;
  const soPhan = {}; r.xe.forEach(x => x.don.forEach(d => { const b = g0(d); soPhan[b] = (soPhan[b] || 0) + 1; }));
  const taiTui = nm => { let tai = 0, tui = 0, qua = 0; for (const l of (r.phan || {})[nm] || []) { if (+l.moKien > 1) { tai += l.slCoSo / l.moKien; tui += l.slCoSo; } if (/tặng/i.test(l.ten || '') || +l.gia === 0) qua += +l.sl || 0; } return { tai: +tai.toFixed(2), tui, quaTang: qua }; };
  const suc = SUC_THAT;
  r.xe.forEach(x => {
    const ds = x.don.map(String), pts = [...new Set(ds.map(g0))].filter(m => V[m]), gs = pts.map(m => goc(V[m].xy)).sort((p, q) => p - q);
    let lech = 0; if (gs.length > 1) { let hoMax = 0; gs.forEach((g, i) => { const k = i ? g - gs[i - 1] : g + 360 - gs[gs.length - 1]; if (k > hoMax) hoMax = k; }); lech = 360 - hoMax; }
    const xa = Math.max(0, ...pts.map(m => kmKho(m) || 0)), diVong = +(x.km - 2 * xa).toFixed(1), kg = +(x.kgThat ?? x.kg) || 0;
    x.lyDo = { soDon: new Set(ds.map(g0)).size, kg: Math.round(kg), sucCho: suc, phanTram: Math.round(100 * kg / suc), lechGoc: Math.round(lech), diVongKm: diVong,
      thuanTuyen: lech <= LECH_TT && diVong <= VONG_TT, nguong: { lechGoc: LECH_TT, diVongKm: VONG_TT },
      don: ds.map(d => { const b = g0(d), k = soPhan[b] > 1 ? (/#(\d+)$/.exec(d) || [0, 1])[1] + '/' + soPhan[b] : null, t = soPhan[b] > 1 ? taiTui(d) : null;
        return { ma: b, ...(k ? { phan: k, tai: t.tai, tui: t.tui } : {}), kmKho: kmKho(b) }; }) }; });
  const chia = {}; r.xe.forEach((x, i) => (x.dung || []).forEach(dg => { const b = g0(dg.ma); if (soPhan[b] > 1) (chia[b] = chia[b] || []).push({ ten: dg.ma, tx: x.tx, chuyen: i, roiLuc: x.roiLuc, toiLuc: dg.luc, ...taiTui(dg.ma), ghepCung: [...new Set(x.don.map(g0))].filter(m => m !== b) }); }));
  const ph = s => { const [h, m] = String(s).split(':'); return +h * 60 + +m; };
  r.donChia = Object.fromEntries(Object.entries(chia).map(([b, P]) => { P.sort((p, q) => ph(p.toiLuc) - ph(q.toiLuc)); const t = P.map(p => ph(p.toiLuc));
    return [b, { tongTai: +P.reduce((s, p) => s + p.tai, 0).toFixed(2), tongTui: P.reduce((s, p) => s + p.tui, 0), phan: P, choGiuaPhan: Math.max(...t) - Math.min(...t) }]; }));
}
// ===== Biến thể D2-LS "khách lẻ trước, khách sỉ sau" (chủ 23/12, chu-2312-demo-D2.md) — bật bằng a.leTruoc = true; tắt = D2 như cũ. =====
// 1) Xếp mọi đơn TRỪ "sỉ lớn" bằng D2 (tuyến khách lẻ). 2) Đơn sỉ lớn chia theo KIỆN NGUYÊN (tải/thùng/bao), nhét vào chỗ còn dư của chuyến đã có,
//    điểm sớm nhất trước, CHỈ khi: chuyến không chở phần đơn chia khác, sức chở + định mức còn đủ, chuyến dài thêm ≤ LS_VONG km, MỌI khách trên chuyến đó
//    và các chuyến sau của cùng người tới muộn thêm ≤ LS_CHO phút, người đó vẫn về kho trong hết ca + 30. 3) Kiện còn lại gói thành chuyến riêng đầy xe,
//    mỗi chuyến giao cho người RẢNH SỚM NHẤT lúc đó (2 người chạy song song → khách sỉ nhận đủ sớm), xếp SAU các chuyến lẻ của người đó.
//    Vỡ tăng ca > 30 phút → đơn sỉ đó vào khongGhep (lý do, lịch đã thử ở leTruoc.thuBo), xếp lại. Không chạy M1b lần 2 (M1b dời chuyến lẻ ra sau).
// NGƯỠNG TẠM (chờ chủ chốt): sỉ = trường kênh khách của đơn ("Sỉ"); sỉ LỚN = sỉ mà không chở trọn 1 chuyến xe máy và < NGUONG_BT kg;
//   "chờ lâu" = khách lẻ tới muộn thêm > LS_CHO = 60 phút (chủ chốt; a.lsCho); "vòng bất hợp lý" = chuyến dài thêm > LS_VONG = 3 km (chủ chốt 28/12; a.lsVong). a.coiLaSi = [mã] ép coi là sỉ (CHỈ minh hoạ).
const TACH_PHUT_KM = 10;   // tách/dời 1 đơn: mỗi km chạy thêm phải giúp khách nhận sớm ≥ 10 phút (cộng mọi khách). Ngưỡng TẠM, chủ chưa duyệt (a.phutKm)
const LS_CHO = 60, LS_VONG = 3;   // LS_CHO: chủ chốt 23/12 "Tối đa 60 phút" (trước 30, ngưỡng tạm)
function datCT_(ds) {   // dựng lại bảng km cho tập điểm (đơn ở tuyến lẻ + đơn sỉ) để Z.chenHen/kmDs tính được chuyến có điểm sỉ
  const L = ['KHO'], XY = { KHO: [D.kho[1], D.kho[0]] }, km0 = {};
  for (const d of ds) { const v = d.xy ? { xy: d.xy } : dinhVi(d.diachi); if (!v || !v.xy) continue; const m = String(d.ma); L.push(m); XY[m] = v.xy; km0[m] = v.km ?? hv(XY.KHO, v.xy) * HS_KM; }
  duongThat(XY, km0, L);
  CT = { ...CT, xy: XY, km0 }; const n = L.length, M = new Float64Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) M[i * n + j] = kmTinh(L[i], L[j]);
  CT.ix = new Map(L.map((m, i) => [m, i])); CT.n = n; CT.M = M;
}
// ===== Biến thể D3 "xếp cả ngày một lượt" (chủ 23/12, chu-2312-demo-D2.md) — bật bằng a.toanNgay = true; D2 và D2-LS không đổi. =====
// Một lượt cho cả ngày: tan ca a.tanCa (17:30), mỗi người nghỉ 60 phút ở kho, bắt đầu khi về kho lần đầu từ 12:00 trở đi (giờ về thật của người đó).
// Tăng ca chỉ tính sau giờ tan ca cả ngày. Cách xếp = D2-LS (khách lẻ trước, sỉ lớn chia kiện ghép chuyến thuận tuyến, phần dư đi sau, được sang chiều).
// Cam kết buổi sáng = d.hen có den ≤ giờ nghỉ (từ giờ hẹn / ghi chú); máy không tự dời: tới trễ thì liệt kê r.camKetTre để quản lý quyết.
// Xếp lại khi có đơn mới: a.xepLai = { tuLuc: 'hh:mm', truoc: <kết quả lần trước> }, a.don = TOÀN BỘ đơn trong ngày. Chuyến đã rời kho trước tuLuc giữ nguyên
// (đã giao + đang chạy); phần hàng đã lên các chuyến đó trừ khỏi đơn; phần còn lại xếp từ giờ từng người về kho.
function chuanBiD3_(a) {
  const nghi = a.nghi || { tu: 12, den: 13 }, hmv = s => String(s).split(':').reduce((h, m) => h * 60 + +m, 0);
  a = { ...a, batDau: a.batDau ?? 8.25, ketThuc: a.tanCa ?? 17.5, nghi };
  // d.ca = 'chieu' (đã hẹn chiều) → không giao trước giờ hết nghỉ; d.camKetSang → phải tới trước giờ nghỉ. d.hen sẵn có thì giữ, camKetSang thêm hạn.
  a.don = (a.don || []).map(d => { const h = d.hen == null ? null : typeof d.hen === 'object' ? { ...d.hen } : { den: d.hen };
    if (d.camKetSang) return { ...d, hen: { ...h, den: Math.min(h && h.den != null ? h.den : nghi.tu, nghi.tu) } };
    return !h && d.ca === 'chieu' ? { ...d, hen: { tu: nghi.den } } : d; });
  // Phần đã khoá: (a) a.xepLai = {tuLuc, truoc} — khoá mọi chuyến đã rời kho; (b) a.truoc + a.bayGio + a.daGiao (mã / tên phần) + a.dangChay [{tx, don, roiLuc, veLuc}] — khoá đúng các chuyến đó.
  const kieuB = a.bayGio != null, x = kieuB ? { tuLuc: a.bayGio, truoc: a.truoc || { xe: [] } } : a.xepLai;
  if (!x || !x.truoc) return { a, giu: null };
  const tu = hmv(x.tuLuc), g0 = m => String(m).replace(/#\d+$/, ''), truoc = x.truoc, gh = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(Math.round(p % 60)).padStart(2, '0');
  let xe;
  if (!kieuB) xe = truoc.xe.filter(c => c.roiP < tu - 1e-6);
  else { const giao = new Set((a.daGiao || []).map(String)), chay = a.dangChay || [], khop = (c, y) => c.tx === y.tx && Math.abs(c.roiP - hmv(y.roiLuc)) < 1.5;
    xe = truoc.xe.filter(c => c.don.some(m => giao.has(m)) || chay.some(y => khop(c, y)));
    for (const y of chay) if (!xe.some(c => khop(c, y))) xe.push({ tx: y.tx, xe: 'Xe máy', don: y.don.map(String), roiLuc: y.roiLuc, veLuc: y.veLuc, roiP: hmv(y.roiLuc), veP: hmv(y.veLuc), km: 0, kg: 0, dung: [] });
    const co = new Set(xe.flatMap(c => c.don)); for (const m of giao) if (!co.has(m)) { if (/#\d+$/.test(m)) throw new Error('daGiao có tên phần ' + m + ' nhưng thiếu a.truoc (kết quả lần trước) nên không biết phần đó gồm gì'); xe.push({ tx: null, don: [m], roiP: 0, veP: 0, roiLuc: gh(0), veLuc: gh(0), km: 0, kg: 0, dung: [], anTam: 1 }); }
    xe.sort((p, q) => p.roiP - q.roiP); }
  const phan = {}, daLay = {}, soPhan = {}, tronDon = new Set();
  xe.forEach(c => c.don.forEach(m => { const b = g0(m), p = (truoc.phan || {})[m]; if (!p) { tronDon.add(b); return; }
    phan[m] = p; soPhan[b] = (soPhan[b] || 0) + 1; for (const l of p) { const k = b + '|' + l.sku + '|' + l.ten; daLay[k] = (daLay[k] || 0) + (+l.sl || 0); } }));
  const don = [];
  for (const d of a.don || []) { const b = String(d.ma); if (tronDon.has(b)) continue; if (!soPhan[b]) { don.push(d); continue; }
    const tru = { ...daLay }, mon = (d.mon || []).map(m => { const sku = a.bang ? chuanMon(m, a.bang, new Set()).sku : m.sku;
        const k = [b + '|' + m.sku + '|' + m.ten, b + '|' + sku + '|' + m.ten].find(k => tru[k] > 1e-9); if (!k) return m;
        const lay = Math.min(tru[k], +m.sl || 0); tru[k] -= lay; return { ...m, sl: Math.round((m.sl - lay) * 1e6) / 1e6 }; }).filter(m => +m.sl > 1e-6);
    if (mon.length) don.push({ ...d, mon }); }
  const nguoi = {}; for (const n of a.nguoi || []) { const t = n.ten || n, cu = xe.filter(c => c.tx === t), ng = (truoc.nghi || []).find(g => g.tx === t && g.tuP < tu);
    // Nghỉ trưa khi xếp lại (chủ 23/12, 9c20ab2): quản lý báo giờ nghỉ thực tế (a.nghiTx[tx].thucTe = {tu, quayLai?}) thì theo đó;
    // chưa nghỉ mà đã đứng ở kho từ lúc về → tính phần đã nghỉ, chỉ bắt nghỉ nốt phần còn lại trước khi nhận việc.
    const ve = Math.max(0, ...cu.map(c => c.veP)), tt = (a.nghiTx || {})[t]?.thucTe, dai = (nghi.den - nghi.tu) * 60;
    let an = tt ? { tuP: hmv(tt.tu), denP: tt.quayLai ? hmv(tt.quayLai) : hmv(tt.tu) + dai, thucTe: 1 } : ng || null;
    if (!an && tu >= nghi.tu * 60) { const bd = Math.max(ve || a.batDau * 60, nghi.tu * 60 - 60); an = { tuP: bd, denP: bd + dai, cho: 1 }; }   // cho = chỉ ghi ra nếu người đó còn việc
    nguoi[t] = { t0: Math.max(tu, ve, an && !an.thucTe ? an.denP : 0), nghi: an, ve }; }
  return { a: { ...a, don, xepLai: null, daGiao: null, dangChay: null, truoc: null }, giu: { xe: xe.filter(c => !c.anTam), phan, soPhan, nguoi, tuLuc: x.tuLuc } };
}
function xepLeSi(a = {}) {
  let G3 = null; if (a.toanNgay) { const c = chuanBiD3_(a); a = c.a; G3 = c.giu; }
  const giu = CAN; if (a.bang && a.bang.cannang) CAN = a.bang.cannang;
  const itCua = d => (d.mon || []).map(m => { const x = a.bang ? chuanMon(m, a.bang, new Set()) : m; return { m: x, x: monDon({ ...x, sku: String(x.sku) }) }; });
  const laSi = d => (a.coiLaSi || []).map(String).includes(String(d.ma)) || nfc(d.kenh || '').trim().toLowerCase() === 'sỉ';
  const lon = [];
  for (const d of a.don || []) { if (!laSi(d)) continue; const it = itCua(d), kg = it.reduce((t, v) => t + v.x[2], 0);
    if (kg < NGUONG_BT - 1e-6 && (kg > SUC_THAT + 0.01 || !choDuocItems(it.map(v => v.x), SUC_THAT).ok)) lon.push({ d, it, kg }); }   // đơn sỉ 200–260 kg vừa 1 chuyến 10 tải vẫn là sỉ lớn: phải nhường khách lẻ
  CAN = giu;
  const nhanLS = r => { r.leTruoc = { thuBo: {}, siLon: lon.map(o => ({ ma: String(o.d.ma), kg: Math.round(o.kg) })), nguong: { choPhut: a.lsCho ?? LS_CHO, vongKm: a.lsVong ?? LS_VONG } }; return r; };
  if (!lon.length && !a.toanNgay) return nhanLS(xepD2(a));
  lon.sort((p, q) => q.kg - p.kg);
  const B0 = (a.batDau ?? 8.25) * 60, A0 = a.nghi ? a.nghi.tu * 60 : 720, LN = a.nghi ? (a.nghi.den - a.nghi.tu) * 60 : 60, KT = a.ketThuc != null ? a.ketThuc * 60 : 1050;
  const hm = s => String(s).split(':').reduce((h, m) => h * 60 + +m, 0), hh = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(Math.round(p % 60)).padStart(2, '0');
  const g0 = m => String(m).replace(/#\d+$/, '');
  let boRa = {}; const thuBo = {};
  for (;;) {
    const dung = lon.filter(o => !boRa[String(o.d.ma)]), maLon = new Set(lon.map(o => String(o.d.ma)));
    const r0 = xepD2({ ...a, don: (a.don || []).filter(d => !maLon.has(String(d.ma))) });
    if (!r0 || !r0.xe) return nhanLS(r0);
    datCT_([...(a.don || []).filter(d => !maLon.has(String(d.ma))), ...dung.map(o => o.d)]);
    { const g = CAN; if (a.bang && a.bang.cannang) CAN = a.bang.cannang; dung.forEach(o => { o.it = itCua(o.d); }); CAN = g; }   // cân lại SAU khi bộ xếp đã chạy (cờ chia theo túi CHIA mới đặt đúng) — trước đó lần chạy đầu ra 0 tải
    // lịch từng người: danh sách chuyến (đơn + món phần sỉ), tính lại giờ như M1b (nghỉ trưa ở kho trước chuyến bắt đầu sau giờ nghỉ)
    const T = {}; if (a.toanNgay) for (const n of a.nguoi || []) if (n.vai === 'chinh' && n.coMat !== false) T[n.ten] = [];
    r0.xe.forEach(x => (T[x.tx] = T[x.tx] || []).push({ don: x.don.slice(), kg: +(x.kgThat ?? x.kg) || 0, items: null, si: {} }));
    if (!Object.keys(T).length) return nhanLS({ ...r0, khongXep: [...(r0.khongXep || []), ...dung.map(o => ({ ma: String(o.d.ma), lydo: 'không có người giao' }))] });   // sai vai / không ai có mặt: trả lỗi của bộ xếp, không văng (PM 23/12)
    const TXcua = new Map();   // D3 xếp lại: giờ có mặt + đã nghỉ chưa, theo từng người
    const lich = (tr, tx) => { const s0 = G3 && G3.nguoi[tx]; let t = s0 ? s0.t0 : B0, nghi = s0 && s0.nghi ? { tu: s0.nghi.tuP, den: s0.nghi.denP, cu: 1, cho: s0.nghi.cho } : null;
      // giờ nghỉ quản lý nhập (a.nghiTx[tx].thucTe): không chuyến nào chạm vào khoảng đó, và không cho nghỉ lần 2
      const tt = a.toanNgay && (a.nghiTx || {})[tx]?.thucTe, qd = tt ? { tu: hm(tt.tu), den: tt.quayLai ? hm(tt.quayLai) : hm(tt.tu) + LN } : null; if (qd) nghi = { ...qd, cu: 1 }; const out = []; for (const c of tr) { if (!nghi && t >= A0) { nghi = { tu: t, den: t + LN }; t += LN; }
        if (a.toanNgay) { const dl = API.canDoi(c.don, t / 60); if (dl > 0) { let t2 = t + dl; if (!nghi && t2 >= A0) { const tu = Math.max(t, A0); if (t2 - tu < LN) t2 = tu + LN; nghi = { tu, den: tu + LN }; } t = t2; } }
        if (a.toanNgay && !nghi && t >= A0 - 60 && hm(API.chenHen(c.don, t / 60).ve) > A0 + LN + 30) { nghi = { tu: t, den: t + LN }; t += LN; }   // D3: chưa ăn thì không nhận chuyến kéo quá 13:00
        if (qd && t < qd.den && hm(API.chenHen(c.don, t / 60).ve) > qd.tu) t = qd.den;
        const v = API.chenHen(c.don, t / 60); out.push({ roi: t, ve: hm(v.ve), don: v.don, dung: v.dung, km: kmDs(v.don) }); t = hm(v.ve); } return { ve: t, ch: out, nghi }; };
    const toiCua = L => { const o = {}; L.ch.forEach(c => c.dung.forEach(d => o[d.ma] = hm(d.luc))); return o; };
    // đơn lẻ lớn đã tách sẵn: phần đầu mang MÃ GỐC, món của nó là r0.phan[mã] chứ không phải cả đơn (đơn 593: 420 kg bị tính vào 1 chuyến)
    const itemsDon = m => itCua(r0.phan && r0.phan[m] ? { mon: r0.phan[m] } : (a.don || []).find(o => String(o.ma) === m));
    const itemsChuyen = c => { if (!c.items) { const it = []; for (const m of c.don) { if (/#\d+$/.test(m)) return null; const d = (a.don || []).find(o => String(o.ma) === m); if (!d) return null; it.push(...itemsDon(m).map(v => v.x)); } c.items = it; } return c.items; };   // chỉ lưu khi ĐỦ món (PM 23/12: lưu dở làm chuyến có phần tách bị coi là trống → 378 kg)
    // D3: sắp lại chuyến giữa các người (thử dời từng chuyến sang mọi chỗ + đổi chỗ 2 chuyến tới khi hết cải thiện; có giới hạn thời gian).
    // Mục tiêu theo thứ tự: đơn trễ hẹn · phút quá hết ca + 30 · tổng giờ mỗi khách có PHẦN ĐẦU (đơn tách: chủ 28/12, phần sau không gấp, nhưng không tăng ca) · tổng km · tổng giờ nhận đủ · giờ về muộn nhất. a.giaoPhanSauGap=true: cách cũ. han = {mã: giờ tới muộn nhất cho khách lẻ}.
    const HET = Date.now() + (a.gioiHanMs ?? 5000); let dungGio = false;
    const VE_TRUA = A0 + LN;   // 13:00
    // chủ chốt 28/12: chuyến rời kho buổi sáng (chưa nghỉ trưa) về kho trễ nhất 13:30
    const quaTrua = L => L.ch.reduce((s, c) => s + (a.toanNgay && !a.giaoPhanSauGap && c.roi < A0 && !(L.nghi && L.nghi.den <= c.roi + 0.5) ? Math.max(0, c.ve - VE_TRUA - 30) : 0), 0);
    const veCho = L => L.ch.filter((c, i) => !L.ch[i + 1] || L.ch[i + 1].roi > c.ve + 1).map(c => c.ve);   // giờ về kho mà phải ngồi chờ (chuyến kế chưa đi ngay)
    const diem = han => { let tre = 0, qua = 0, ve = 0, vuot = 0, km = 0; const xong = {}, dau = {}, den = [], veSang = []; for (const t in T) { const L = lich(T[t], t); if (!L.ch.length) continue; qua += Math.max(0, L.ve - KT - 30) + quaTrua(L); ve = Math.max(ve, L.ve);
        veSang.push(...veCho(L));
        for (const c of L.ch) { km += c.km; for (const d of c.dung) { const v = hm(d.luc), b = g0(d.ma); if (d.tre) tre++; if (han && han[d.ma] != null && v > han[d.ma] + 0.5) vuot++; xong[b] = Math.max(xong[b] || 0, v); dau[b] = Math.min(dau[b] ?? v, v); den.push([b, v, c]); } } }
      const gap = a.giaoPhanSauGap, cong = o => Math.round(Object.values(o).reduce((s, v) => s + v, 0));
      let boLo = 0;
      if (!gap) for (const c of new Set(den.filter(([b, v]) => v > dau[b]).map(x => x[2]))) { qua += Math.max(0, c.ve - KT);   // chuyến chở phần sau không được quá giờ hết ca
        if (c.roi >= A0 && veSang.some(v => v + c.ve - c.roi <= VE_TRUA)) boLo++; }   // chủ 28/12: về kịp thì đi luôn chuyến 2 buổi sáng, khoảng 13h về kho là được
      return [vuot, tre, Math.round(qua), boLo, cong(gap ? xong : dau), gap ? 0 : Math.round(km * 10), gap ? 0 : cong(xong), Math.round(ve)]; };
    const hon = (p, q) => { for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] < q[i]; return false; };
    const toiUu = han => { const ten = Object.keys(T); let best = diem(han), doi = true;
      const thu = () => { const d = diem(han); if (hon(d, best)) { best = d; return true; } return false; };
      while (doi) { doi = false;
        for (const p of ten) for (let i = 0; i < T[p].length; i++) for (const q of ten) for (let k = 0; k <= T[q].length; k++) { if (Date.now() > HET) { dungGio = true; return; }
          const giuP = T[p].slice(), giuQ = T[q].slice(), [c] = T[p].splice(i, 1); if (!c) continue; T[q].splice(k, 0, c); if (thu()) doi = true; else { T[p] = giuP; T[q] = giuQ; } }
        for (const p of ten) for (const q of ten) for (let i = 0; i < T[p].length; i++) for (let k = 0; k < T[q].length; k++) { if (Date.now() > HET) { dungGio = true; return; }
          const x = T[p][i], y = T[q][k]; if (x === y) continue; T[p][i] = y; T[q][k] = x; if (thu()) doi = true; else { T[p][i] = x; T[q][k] = y; } } } };
    if (a.toanNgay) toiUu(null);
    // toiUu chỉ dời CẢ chuyến nên người rảnh buổi sáng vẫn để đơn nằm chung chuyến với đơn chiều (3960 đi cùng 2790). Tách/dời từng đơn khi đáng km.
    if (a.toanNgay) { const tongKm = () => Object.keys(T).reduce((s, t) => s + lich(T[t], t).ch.reduce((u, c) => u + c.km, 0), 0);
      const chuyen = ds => { const o = { don: ds, kg: 0, items: null, si: {} }; if (!itemsChuyen(o)) return null; const c = choDuocItems(o.items, SUC_THAT); o.kg = c.kg; return c.ok ? o : null; };
      for (;;) { const d0 = diem(null), k0 = tongKm(); let best = null;
        const goc = Object.fromEntries(Object.keys(T).map(t => [t, T[t].slice()]));
        for (const p in goc) for (const c of goc[p]) { if (!itemsChuyen(c)) continue;
          for (const m of c.don) { const con = c.don.length > 1 ? chuyen(c.don.filter(x => x !== m)) : null; if (c.don.length > 1 && !con) continue;
            const thu = (q, sua) => { if (Date.now() > HET) { dungGio = true; return; } for (const t in goc) T[t] = goc[t].slice(); T[p].splice(T[p].indexOf(c), 1, ...(con ? [con] : [])); sua(T[q]);
              const d = diem(null), dk = tongKm() - k0; if (hon(d, d0) && (d[1] < d0[1] || d[2] < d0[2] || dk * (a.phutKm ?? TACH_PHUT_KM) <= d0[4] - d[4] || d[3] < d0[3]) && (!best || hon(d, best.d))) best = { d, T: Object.fromEntries(Object.keys(T).map(t => [t, T[t].slice()])) }; };
            const mot = con && chuyen([m]);
            for (const q in goc) { if (mot) for (let k = 0; k <= goc[q].length; k++) thu(q, l => l.splice(k, 0, mot));
              for (const c2 of goc[q]) { if (c2 === c || !itemsChuyen(c2)) continue; for (let k = 0; k <= c2.don.length; k++) { const x = chuyen([...c2.don.slice(0, k), m, ...c2.don.slice(k)]); if (x) thu(q, l => l.splice(l.indexOf(c2), 1, x)); } } } } }
        for (const t in goc) T[t] = goc[t]; if (!best) break; for (const t in best.T) T[t] = best.T[t]; toiUu(null); } }
    const hanLe = () => { const o = {}; for (const t in T) lich(T[t], t).ch.forEach(c => c.dung.forEach(d => o[d.ma] = hm(d.luc) + (a.lsCho ?? LS_CHO))); return o; };
    let timThongKe = null;
    function timSi() {
      const t0 = Date.now(), HAN = t0 + (a.timMs ?? 8000), KHONG = a.timLap ?? 1500;
      let hat = 12345; const rnd = n => { hat = (hat + 0x6D2B79F5) | 0; let x = Math.imul(hat ^ (hat >>> 15), 1 | hat); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return (((x ^ (x >>> 14)) >>> 0) / 4294967296 * n) | 0; };
      const nguoi = Object.keys(T), si = dung.map(o => ({ o, ma: String(o.d.ma) })), cuaSi = m => si.findIndex(x => x.ma === g0(m));
      // đơn vị tháo lắp: khách lẻ = mã đơn; sỉ = 1 kiện hàng chính (quà chia đều đi kèm)
      const sua = [], chuyen = {}; let coDinhSi = false;
      for (const tx of nguoi) chuyen[tx] = T[tx].map(c => {
        if (c.don.some(m => cuaSi(m) < 0 && !itemsChuyen({ don: [m], items: null }))) { if (c.don.some(m => cuaSi(m) >= 0)) coDinhSi = true; return { re: [], u: [], froz: c, rev: 0 }; }   // chuyến có phần tách sẵn: giữ nguyên món
        const u = []; for (const m of c.don) if (cuaSi(m) >= 0) { const k = cuaSi(m); for (const p of phan[m].pcs.filter(p => !p.tang)) u.push({ k, i: p.i, f: p.f, kg: p.kg, qua: [] }); sua.push({ k, q: phan[m].pcs.filter(p => p.tang), u }); }
        return { re: c.don.filter(m => cuaSi(m) < 0), u, froz: null, rev: 0 }; });
      for (let k = 0; k < si.length; k++) { const q = sua.filter(x => x.k === k).flatMap(x => x.q), us = nguoi.flatMap(t => chuyen[t].flatMap(c => c.u)).filter(u => u.k === k);
        if (!us.length) { if (q.length) return; continue; } q.forEach((p, n) => us[n % us.length].qua.push(p)); }
      if (coDinhSi) return;   // không tháo được phần sỉ nằm trong chuyến cố định: giữ cách xếp cũ
      const itemsRe = m => itemsDon(m).map(v => v.x);
      const itemsSi = us => { const g = {}; for (const u of us) for (const p of [u, ...u.qua]) { const key = u.k + '|' + p.i; g[key] = (g[key] || 0) + p.f; }
        return Object.entries(g).map(([key, f]) => { const [k, i] = key.split('|').map(Number), x = si[k].o.it[i].x; return [x[0], x[1] * f, x[2] * f, qd(x) * f, x[4], x[5] * f, i, x[7], x[8], x[9], x[10], x[11]]; }); };
      const tenSi = k => si[k].ma + '#1';
      let chat = 0;   // đang siết mức trễ bao nhiêu phút (vòng 1)
      const nho = new Map(), dung1 = c => {   // {don, ok, km, kg}
        if (c.froz) return { don: c.froz.don, ok: true, km: kmDs(c.froz.don), kg: c.froz.kg };
        const ks = [...new Set(c.u.map(u => u.k))], key = c.rev + '|' + c.re.slice().sort().join() + '|' + c.u.map(u => u.k + ':' + u.i + ':' + u.qua.length).sort().join();
        let v = nho.get(key); if (v) return v;
        const it = [...c.re.flatMap(itemsRe), ...itemsSi(c.u)], cd = choDuocItems(it, SUC_THAT);
        let don = nganNhat([...c.re, ...ks.map(tenSi)]); if (c.rev) don = don.slice().reverse(); const km = kmDs(don);
        let ok = cd.ok; if (ok && ks.length && c.re.length && km - kmDs(nganNhat(c.re)) > (a.lsVong ?? LS_VONG) + 1e-9) ok = false;
        v = { don, ok, km, kg: cd.kg, items: it }; nho.set(key, v); return v; };
      const nhoL = new Map(), ngay = (tx, ds) => {   // lịch 1 người + vi phạm
        const tr = ds.map(c => ({ don: dung1(c).don })), key = tx + ':' + ds.map(c => (dung1(c).ok ? '' : '!') + dung1(c).don.join()).join('/');
        let v = nhoL.get(key); if (v) return v;
        const L = lich(tr, tx); let ok = ds.every(c => dung1(c).ok) && (!L.ch.length || L.ve <= KT + 30.5), km = 0, re = 0; const sx = {}, sd = {};
        for (const c of L.ch) { km += c.km; for (const d of c.dung) { const t = hm(d.luc), k = cuaSi(d.ma); if (d.tre) ok = false; if (k >= 0) { sx[k] = Math.max(sx[k] || 0, t); sd[k] = Math.min(sd[k] ?? t, t); } else { if (han0[d.ma] != null && t > han0[d.ma] - chat + 0.5) ok = false; re += t; } } }
        v = { ok, qua: L.ch.length ? Math.max(0, L.ve - KT) + quaTrua(L) : 0, km, re, sx, sd, n: L.ch.length, cho: veCho(L), ch: L.ch.filter(c => c.roi >= A0).map(c => [c.ve - c.roi, c.dung.map(d => [cuaSi(d.ma), hm(d.luc)]).filter(x => x[0] >= 0)]).filter(x => x[1].length) }; nhoL.set(key, v); return v; };
      const cham = P => { let qua = 0, km = 0, n = 0, re = 0, ok = true; const sx = {}, sd = {}; for (const t of nguoi) { const v = P[t]; ok = ok && v.ok; qua += v.qua; km += v.km; n += v.n; re += v.re; for (const k in v.sx) { sx[k] = Math.max(sx[k] || 0, v.sx[k]); sd[k] = Math.min(sd[k] ?? v.sd[k], v.sd[k]); } }
        const tong = o => Object.values(o).reduce((x, y) => x + y, 0), gioSi = tong(a.giaoPhanSauGap ? sx : sd), gioXong = a.giaoPhanSauGap ? 0 : Math.round(tong(sx));   // chủ 28/12: chấm theo phần đầu
        const rs = a.giaoPhanSauGap ? [] : nguoi.flatMap(t => P[t].cho), boLo = rs.length ? nguoi.flatMap(t => P[t].ch).filter(([dai, ds]) => ds.some(([k, t]) => t > sd[k]) && rs.some(v => v + dai <= VE_TRUA)).length : 0;   // phần sau để tới chiều dù có người về kịp đi chuyến 2 buổi sáng
        // chủ 28/12: ưu tiên tổng km thấp hơn (khách lẻ ≤ LS_CHO vẫn là luật cứng ở trên). a.uuTienKm=false = cách chấm cũ (đối chứng).
        return { ok, v: a.uuTienKm === false ? [Math.round(qua), boLo, Math.round(gioSi + TACH_PHUT_KM * km), n, Math.round(re), 0, gioXong] : [Math.round(qua), boLo, Math.round(km * 10), Math.round(gioSi), n, Math.round(re), gioXong] }; };
      const tot = (p, q) => { for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) return p[i] < q[i]; return false; };
      const chep = X => Object.fromEntries(nguoi.map(t => [t, X[t].map(c => ({ ...c, re: c.re.slice(), u: c.u.slice() }))]));
      const lichHet = X => Object.fromEntries(nguoi.map(t => [t, ngay(t, X[t])]));
      // nhét 1 đơn vị (hoặc 1 chuyến nguyên) vào chỗ tốt nhất; chấp cả lịch đang quá ca, không chấp trễ khách lẻ
      const nhet = (X, P, dv) => { let best = null;
        const thu = (t, ds) => { const v = ngay(t, ds); if (!v.ok) return; const s = cham({ ...P, [t]: v }).v; if (!best || tot(s, best.s)) best = { s, t, ds, v }; };
        for (const t of nguoi) { const l = X[t];
          if (dv.chuyen) { for (let k = 0; k <= l.length; k++) thu(t, [...l.slice(0, k), dv.chuyen, ...l.slice(k)]); continue; }
          const rieng = { re: dv.re ? [dv.re] : [], u: dv.u ? [dv.u] : [], froz: null, rev: 0 };
          if (dung1(rieng).ok) for (let k = 0; k <= l.length; k++) thu(t, [...l.slice(0, k), rieng, ...l.slice(k)]);
          l.forEach((c, j) => { if (c.froz) return; const m = { re: dv.re ? [...c.re, dv.re] : c.re, u: dv.u ? [...c.u, dv.u] : c.u, froz: null, rev: 0 };
            for (const rev of [0, 1]) { m.rev = rev; if (dung1(m).ok) thu(t, l.map((x, q) => q === j ? { ...m } : x)); } }); }
        if (!best) return false; X[best.t] = best.ds; P[best.t] = best.v; return true; };
      const boTrong = X => { for (const t of nguoi) X[t] = X[t].filter(c => c.froz || c.re.length || c.u.length); };
      let X = chuyen, P = lichHet(X), S = cham(P);
            let best = chep(X), bs = S.ok ? S.v : [1e9, 1e9, 1e9, 1e9, 1e9, 1e9, 1e9], co = S.ok, lap = 0;
      // hai lượt độc lập từ lời giải đầu, lấy lượt tốt hơn: (1) thẳng mức trễ, (2) mức NỬA rồi nới hết. Một lượt dễ kẹt (mức 45 từng ra kém phương án mức 30, PM 23/12)
      const cho = a.lsCho ?? LS_CHO;
      const dau = chep(best), luot = cho > 0 ? [[0], [cho / 2, 0]] : [[0]]; let chung = null;
      for (let z = 0; z < luot.length; z++) { const han = z === luot.length - 1 ? HAN : t0 + (HAN - t0) / 2; hat = 12345 + z; best = chep(dau);
      for (const sat of luot[z]) { chat = sat; nhoL.clear(); { const s = cham(lichHet(best)); if (s.ok) { bs = s.v; co = true; } else { bs = [1e9, 1e9, 1e9, 1e9, 1e9, 1e9, 1e9]; co = false; } }
      let ke = 0;
      for (; ke < KHONG && Date.now() < han; lap++, ke++) {
        X = chep(best); const bo = [], kieu = rnd(10);
        const ds = () => nguoi.flatMap(t => X[t].map((c, j) => ({ t, j, c })));
        const all = ds(); if (!all.length) break;
        if (kieu < 2) { const n = 1 + rnd(3); for (let q = 0; q < n; q++) { const l = ds(); if (!l.length) break; const { t, j, c } = l[rnd(l.length)];   // tháo cả chuyến
            X[t].splice(j, 1); if (c.froz) bo.push({ chuyen: c }); else { c.re.forEach(m => bo.push({ re: m })); c.u.forEach(u => bo.push({ u })); } } }
        else if (kieu < 4) { const { t, j, c } = all[rnd(all.length)]; X[t].splice(j, 1); bo.push({ chuyen: c }); if (rnd(2)) { const l = ds(); if (l.length) { const y = l[rnd(l.length)]; X[y.t].splice(y.j, 1); bo.push({ chuyen: y.c }); } } }   // đổi giờ chạy chuyến
        else { const n = 1 + rnd(6); for (let q = 0; q < n; q++) { const l = ds().filter(x => !x.c.froz && (x.c.re.length || x.c.u.length)); if (!l.length) break; const { c } = l[rnd(l.length)];
            const tong = c.re.length + c.u.length, z = rnd(tong); if (z < c.re.length) bo.push({ re: c.re.splice(z, 1)[0] }); else { const u = c.u.splice(z - c.re.length, 1)[0]; bo.push({ u });
              if (kieu >= 8) for (let w = rnd(7); w > 0; w--) { const h = c.u.findIndex(v => v.k === u.k && v.i === u.i); if (h < 0) break; bo.push({ u: c.u.splice(h, 1)[0] }); } } } }
        boTrong(X); P = lichHet(X);
        if (rnd(2)) bo.sort((p, q) => (q.re ? 1 : 0) - (p.re ? 1 : 0)); else for (let q = bo.length - 1; q > 0; q--) { const w = rnd(q + 1); [bo[q], bo[w]] = [bo[w], bo[q]]; }
        if (!bo.every(dv => nhet(X, P, dv))) continue;
        const s = cham(P); if (s.ok && !tot(bs, s.v)) { if (tot(s.v, bs)) ke = 0; best = chep(X); bs = s.v; co = true; } } }
      chat = 0; nhoL.clear(); const s = cham(lichHet(best)); if (s.ok && (!chung || tot(s.v, chung.v))) chung = { v: s.v, best: chep(best) }; }
      co = !!chung; if (chung) best = chung.best;
      timThongKe = { lap, ms: Date.now() - t0, hetGio: Date.now() >= HAN, datLuat: co };
      if (!co) return;   // không lời giải nào đạt hết luật cứng: giữ cách xếp cũ
      // ghi lại T + phan theo lời giải tốt nhất
      for (const k of Object.keys(phan)) delete phan[k];
      const dem = {};
      for (const t of nguoi) T[t] = best[t].map(c => { if (c.froz) return c.froz; const v = dung1(c), ten = {};
        for (const k of new Set(c.u.map(u => u.k))) { const ma = si[k].ma; dem[ma] = (dem[ma] || 0) + 1; ten[tenSi(k)] = ma + '#' + dem[ma];
          phan[ten[tenSi(k)]] = { o: si[k].o, pcs: c.u.filter(u => u.k === k).flatMap(u => [{ i: u.i, f: u.f, kg: u.kg, tang: false }, ...u.qua]), ghep: c.re.length > 0 }; }
        return { don: v.don.map(m => ten[m] || m), kg: v.kg, items: v.items, si: Object.fromEntries(Object.values(ten).map(m => [m, 1])) }; });
    }
    const han0 = hanLe();   // mốc chủ chốt 23/12: lịch KHÔNG có đơn sỉ + LS_CHO
    const phan = {}, chuaGhep = [];
    for (const o of dung) {
      const ma = String(o.d.ma), pc = []; o.it.forEach((v, i) => { const n = Math.max(1, Math.round(+v.x[5] || 1)); for (let k = 0; k < n; k++) pc.push({ i, f: 1 / n, kg: v.x[2] / n, tang: !!v.x[9] }); });
      pc.sort((p, q) => (q.tang - p.tang) || (q.kg - p.kg));
      const ra = ds => { const g = {}; ds.forEach(p => g[p.i] = (g[p.i] || 0) + p.f); return Object.entries(g).map(([i, f]) => { const x = o.it[i].x; return [x[0], x[1] * f, x[2] * f, qd(x) * f, x[4], x[5] * f, +i, x[7], x[8], x[9], x[10], x[11]]; }); };
      // (2) nhét vào chuyến đã có: thử các chuyến theo giờ tới điểm sỉ sớm nhất
      const ung = []; for (const tx in T) { const L = lich(T[tx], tx); L.ch.forEach((c, j) => { if (T[tx][j].don.some(m => g0(m) === ma) || !itemsChuyen(T[tx][j])) return; ung.push({ tx, j, roi: c.roi }); }); }
      ung.sort((p, q) => p.roi - q.roi);
      let con = pc;
      for (const u of ung) { if (!con.length) break; const c = T[u.tx][u.j], cu = lich(T[u.tx], u.tx), toi0 = toiCua(cu), km0c = cu.ch[u.j].km;
        let lay = [];
        for (const p of con) { const thu = [...lay, p]; if (!choDuocItems([...itemsChuyen(c), ...ra(thu)], SUC_THAT).ok) continue; lay = thu; }
        if (!lay.length || (lay.some(p => p.tang) === false && con.some(p => p.tang))) { if (con.some(p => p.tang)) continue; if (!lay.length) continue; }
        if (lay.every(p => p.tang)) continue;   // quà tặng phải đi CÙNG hàng chính, không thành một phần giao riêng (Codex bắt 23/12)
        const ten = ma + '#' + (Object.keys(phan).filter(k => g0(k) === ma).length + 1); let tot = null;
        for (let k = 0; k <= c.don.length; k++) { const ds = [...c.don.slice(0, k), ten, ...c.don.slice(k)], km = kmDs(ds); if (!tot || km < tot.km) tot = { ds, km }; }
        if (tot.km - kmDs(nganNhat(tot.ds.filter(m => g0(m) !== ma && !dung.some(q => String(q.d.ma) === g0(m))))) > (a.lsVong ?? LS_VONG) + 1e-9) continue;   // đi vòng tính so đường CHỈ khách lẻ, không cộng dồn qua từng lần chèn
        const thuT = T[u.tx].map((x, j) => j === u.j ? { ...x, don: tot.ds } : x), moi = lich(thuT, u.tx), toi1 = toiCua(moi);
        if (Object.keys(toi0).some(m => (toi1[m] ?? toi0[m]) > (han0[m] ?? toi0[m] + (a.lsCho ?? LS_CHO)) + 0.5) || moi.ve > KT + 30.5 || (a.toanNgay && moi.ch.some(c => c.dung.some(d => d.tre)))) continue;
        T[u.tx] = thuT.map((x, j) => j === u.j ? { ...x, kg: x.kg + lay.reduce((t, p) => t + p.kg, 0), items: [...itemsChuyen(c), ...ra(lay)], si: { ...x.si, [ten]: 1 } } : x);
        phan[ten] = { o, pcs: lay, ghep: true }; con = con.filter(p => !lay.includes(p)); }
      // (3) kiện còn lại: chuyến riêng đầy xe, giao người rảnh sớm nhất
      while (con.length) { let lay = []; for (const p of con) { const thu = [...lay, p]; if (choDuocItems(ra(thu), SUC_THAT).ok) lay = thu; }
        if (!lay.length) { chuaGhep.push(ma); break; }
        const ten = ma + '#' + (Object.keys(phan).filter(k => g0(k) === ma).length + 1);
        const tx = Object.keys(T).sort((p, q) => lich(T[p], p).ve - lich(T[q], q).ve)[0];
        T[tx].push({ don: [ten], kg: lay.reduce((t, p) => t + p.kg, 0), items: ra(lay), si: { [ten]: 1 } }); phan[ten] = { o, pcs: lay, ghep: false }; con = con.filter(p => !lay.includes(p)); } }
    if (a.toanNgay && dung.length) { const h = {}; for (const [k, v] of Object.entries(han0)) if (!phan[k]) h[k] = v; toiUu(h); }   // chuyến sỉ được dời, khách lẻ không trễ thêm quá lsCho
    // D3 (chủ duyệt 23/12): tìm lại cách chia cho MỌI ngày có đơn sỉ — tháo vài đơn/kiện ra rồi nhét lại chỗ tốt nhất, lặp lại. Luật cứng: khách lẻ ≤ mốc không có
    // đơn sỉ + LS_CHO, không trễ hẹn, sức chở + trần từng loại, nguyên kiện, ghép sỉ đi vòng ≤ LS_VONG, mỗi người về ≤ hết ca + 30 (nghỉ trưa: hàm lich()).
    // Chấm (chủ 28/12): phút quá ca, tổng km, tổng giờ khách sỉ nhận đủ, số chuyến, tổng giờ khách lẻ. a.uuTienKm=false: cách cũ (giờ sỉ + 10 × km). Là tìm kiếm, KHÔNG bảo đảm tốt nhất.
    if (a.toanNgay && dung.length) timSi();
    // (4) dựng kết quả như xep(), kiểm tăng ca
    const r = { ...r0, xe: [], phan: { ...(r0.phan || {}) } }; if (timThongKe) r.timSi = timThongKe; let veMax = 0, tcTx = null;
    for (const tx in T) { const L = lich(T[tx], tx); TXcua.set(tx, L); if (L.ch.length && L.ve > veMax) { veMax = L.ve; tcTx = tx; }
      L.ch.forEach((c, j) => r.xe.push({ tx, xe: 'Xe máy', don: c.don, km: c.km, roiP: c.roi, veP: c.ve, roiLuc: hh(c.roi), veLuc: hh(c.ve), dung: c.dung, kg: Math.round(T[tx][j].kg * 10) / 10, kgThat: Math.round(T[tx][j].kg * 10) / 10 })); }
    if (veMax > KT + 30.5) { const bo = dung.find(o => Object.keys(phan).some(k => g0(k) === String(o.d.ma))); if (bo) { const mb = String(bo.d.ma);
        boRa[mb] = `vượt tăng ca (${Math.round(veMax - KT)} phút > 30)`;   // giữ lịch đã thử để app cho chủ xem vì sao không kịp
        (thuBo[mb] = r.xe.filter(x => x.don.some(m => g0(m) === mb)).map(x => ({ tx: x.tx, roiLuc: x.roiLuc, veLuc: x.veLuc, ghepCung: [...new Set(x.don.map(g0))].filter(m => m !== mb), kg: x.kgThat })));
        continue; } }
    // tên phần theo giờ tới: phần tới sớm nhất mang mã gốc
    for (const o of dung) { const ma = String(o.d.ma), ks = Object.keys(phan).filter(k => g0(k) === ma); const toi = {}; r.xe.forEach(x => (x.dung || []).forEach(d => { if (ks.includes(d.ma)) toi[d.ma] = hm(d.luc); }));
      const doi = Object.fromEntries(ks.sort((p, q) => toi[p] - toi[q]).map((k, i) => [k, i ? ma + '#' + (i + 1) : ma]));
      r.xe.forEach(x => { x.don = x.don.map(m => doi[m] || m); (x.dung || []).forEach(d => { d.ma = doi[d.ma] || d.ma; }); });
      for (const k of ks) { const { pcs } = phan[k], g = {}; pcs.forEach(p => g[p.i] = (g[p.i] || 0) + p.f);
        r.phan[doi[k]] = Object.entries(g).map(([i, f]) => { const v = o.it[i], x = v.x, m = v.m, n = Math.round(x[5] * f * 1e6) / 1e6; return { sku: m.sku, ten: m.ten, dv: m.dv, hs: m.hs, ...(m.gia != null ? { gia: m.gia } : {}), sl: n, ...(x[8] > 1 ? { slCoSo: Math.round(n * x[8] * 1e6) / 1e6, moKien: x[8] } : {}) }; }); } }
    if (a.toanNgay) {
      r.nghi = [...TXcua].filter(([, L]) => L.nghi && (!L.nghi.cho || L.ch.length)).map(([tx, L]) => ({ tx, loai: 'macDinh', tuP: L.nghi.tu, denP: L.nghi.den, tu: hh(L.nghi.tu), den: hh(L.nghi.den) }));
      if (G3) {   // đơn đã giao một phần: đánh số phần tiếp theo, rồi ghép chuyến giữ vào đầu
        const dung_ = new Set(G3.xe.flatMap(x => x.don)), ten_ = {};   // tên phần mới không được trùng tên phần đã lên chuyến giữ
        const doi = m => { const b = g0(m); if (!G3.soPhan[b]) return m; if (!ten_[m]) { let k = 1, t = b; while (dung_.has(t)) t = b + '#' + ++k; dung_.add(t); ten_[m] = t; } return ten_[m]; };
        const moiPhan = {}; for (const [k, v] of Object.entries(r.phan)) moiPhan[doi(k)] = v;
        for (const x of r.xe) { for (const m of x.don) { const b = g0(m), n = doi(m); if (G3.soPhan[b] && !moiPhan[n]) { const d = (a.don || []).find(o => String(o.ma) === b); if (d) moiPhan[n] = d.mon.map(l => { const y = a.bang ? chuanMon(l, a.bang, new Set()) : l, it = monDon({ ...y, sku: String(y.sku) }); return { sku: l.sku, ten: l.ten, dv: l.dv, hs: l.hs, sl: +l.sl, ...(it[8] > 1 ? { slCoSo: l.sl * it[8], moKien: it[8] } : {}) }; }); } }
          x.don = x.don.map(doi); (x.dung || []).forEach(d => d.ma = doi(d.ma)); }
        r.phan = { ...G3.phan, ...moiPhan }; r.xe = [...G3.xe.map(x => ({ ...x, giu: true })), ...r.xe]; r.xepLai = { tuLuc: G3.tuLuc, chuyenGiu: G3.xe.length };
      }
      const hetSang = (a.nghi.tu) * 60, toi = {}; r.xe.forEach(x => (x.dung || []).forEach(d => toi[g0(d.ma)] = Math.max(toi[g0(d.ma)] || 0, hm(d.luc))));
      r.camKetTre = (a.don || []).filter(d => { const h = d.hen && typeof d.hen === 'object' ? d.hen : d.hen != null ? { den: d.hen } : null; return h && h.den != null && h.den * 60 <= hetSang + 0.5 && !(toi[String(d.ma)] <= h.den * 60 + 0.5); })
        .map(d => ({ ma: String(d.ma), toiLuc: toi[String(d.ma)] != null ? hh(toi[String(d.ma)]) : null }));
      r.khongXep = [...(r.khongXep || [])];
      const xong = [...TXcua].map(([tx, L]) => [tx, L.ch.length ? L.ve : (G3 && G3.nguoi[tx] ? G3.nguoi[tx].ve : 0)]); r.xongLuc = Object.fromEntries(xong.filter(([, v]) => v).map(([tx, v]) => [tx, hh(v)]));   // giờ hoàn thành thực tế từng người
      r.tangCa = { nguoi: xong.map(([tx, v]) => ({ tx, phut: Math.max(0, Math.round(v - KT)) })) }; r.tangCa.T1 = Math.max(0, ...r.tangCa.nguoi.map(x => x.phut)); r.tangCa.T2 = r.tangCa.nguoi.reduce((s, x) => s + x.phut, 0);
    }
    r.khongXep = [...(r0.khongXep || []), ...Object.entries(boRa).map(([ma, ly]) => ({ ma, lydo: 'không thể ghép hợp lý (' + ly + ')' })), ...chuaGhep.map(ma => ({ ma, lydo: 'quá sức xe máy' }))];
    r.khongGhep = r.khongXep.filter(k => /^không thể ghép hợp lý/.test(k.lydo)).map(({ ma, lydo }) => ({ ma, lydo }));
    const r2 = r; giaiThich_(r2, a); if (a.toanNgay) { r2.nghiNguoi = Object.fromEntries((r2.nghi || []).map(g => [g.tx, { tu: g.tu, den: g.den }])); r2.toanNgay = true; r2.dungGio = dungGio; }   // KHÔNG chạy M1b lần nữa: M1b dời chuyến lẻ ra sau để giảm chờ cho đơn chia → trái quy tắc 1, 3 (khách lẻ trước)
    r2.leTruoc = null; nhanLS(r2); r2.leTruoc.ghepVaoChuyenCo = Object.entries(phan).filter(([, v]) => v.ghep).length; r2.leTruoc.chuyenRieng = Object.entries(phan).filter(([, v]) => !v.ghep).length; r2.leTruoc.thuBo = thuBo;
    return r2;
  }
}
// Bán tải người dùng bấm thêm (a.banTai): nhận đơn ≥ KG_BT và đơn xe máy không xếp nổi (quá sức, vượt giờ), mỗi đơn đi riêng.
// Sức chở (chủ 28/12): đầy xe = 30 tải CITYCAT; các mẫu cát khác 35–40 vì nhẹ hơn → lấy 35. Hàng khác chủ chưa nói: tính theo kg, đầy = doiXe.bantai.maxKg, không có thì 777 kg (30 tải CITYCAT).
// r.banTai = [{ma, kg, km, tai, day (1 = đầy 1 xe), luot, roiLuc, veLuc, tx: null, uocGio: true}] — 1 xe chạy lần lượt; km đủ các lượt. Giờ là số ƯỚC: toc/bocPhut của doiXe.bantai, thiếu thì theo xe máy; chưa có người lái.
const BT_CITY = 30, BT_KHAC = 35, BT_KG = 777;   // dung sai 2%: vài trăm gam hàng lặt vặt không đẻ thêm lượt
function banTai_(r, a) {
  if (!r || !r.khongXep) return r;
  r.banTai = []; if (a.banTai !== true) return r;
  const bt = (a.doiXe || {}).bantai || {}, toc = +bt.toc || TOC, boc = +bt.bocPhut || BOC, don = new Map((a.don || []).map(d => [String(d.ma), d])), giu = CT, giuCan = CAN, con = []; let t = (a.batDau ?? 8.25) * 60;
  datCT_(a.don || []);
  for (const k of r.khongXep) { const m = String(k.ma), d = don.get(m);
    if (!d || !/^(bán tải riêng|không thể ghép|quá sức)/.test(k.lydo) || !CT.xy[m]) { con.push(k); continue; }
    let tai = 0, day = 0, kg = 0; if (a.bang && a.bang.cannang) CAN = a.bang.cannang;
    for (const mon of d.mon || []) { const x = a.bang ? chuanMon(mon, a.bang, new Set()) : mon, y = monDon({ ...x, sku: String(x.sku) }), T = nfc(mon.ten).toLowerCase(); kg += y[2];
      if (y[10]) continue;   // quà tặng không tính
      if (y[0] === 'tai' && !/cát tắm/.test(T)) { tai += y[1]; day += y[1] / (/citycat/.test(T) ? BT_CITY : BT_KHAC); } else day += y[2] / (+bt.maxKg || BT_KG); }
    CAN = giuCan; const luot = Math.max(1, Math.ceil(day - 0.02)), km = kmDs([m]) * luot, roi = t; t += luot * (boc + 5) + km / toc * 60;
    r.banTai.push({ ma: m, kg: Math.round(kg), km: Math.round(km * 10) / 10, tai: Math.round(tai * 100) / 100, day: Math.round(day * 100) / 100, luot, roiLuc: hhmm(roi), veLuc: hhmm(t), tx: null, uocGio: true }); }
  CT = giu; r.khongXep = con; const bo = new Set(r.banTai.map(x => x.ma)); if (r.khongGhep) r.khongGhep = r.khongGhep.filter(k => !bo.has(String(k.ma)));
  return r;
}
const API = { setDuongThat, canDoi: (ds, batDau) => { const s = canDoi_(ds, batDau * 60); return s > CHO_TAI_CHO + 0.5 ? s - CHO_TAI_CHO : 0; }, choTaiCho: CHO_TAI_CHO, kgDon: (mon, bang) => {   // cân 1 đơn đúng như bộ xếp: chuẩn hoá mã/hệ số + bảng cân của bang (thiếu cân → số ước, trả kèm danh sách)
      const giu = CAN; if (bang && bang.cannang) CAN = bang.cannang;
      try { const it = (mon || []).map(m => { const x = bang ? chuanMon(m, bang, new Set()) : m, y = monDon({ ...x, sku: String(x.sku) }); return { sku: nfc(x.sku).replace(/^'/, '').trim(), loai: y[0], kg: y[2], uoc: y[4] }; });
        return { kg: it.reduce((t, x) => t + x.kg, 0), uoc: it.filter(x => x.uoc) }; } finally { CAN = giu; } }, chiaLapDay, soat: (mon, bang, sucKg) => {   // chỉ đọc: chấm 1 chuyến xe máy theo đúng luật tải của bộ xếp (cho màn điều phối tay)
      const giu = CAN, g2 = SUC_THAT; if (bang && bang.cannang) CAN = bang.cannang; if (sucKg) SUC_THAT = sucKg;
      try { const it = (mon || []).map(m => { const x = bang ? chuanMon(m, bang, new Set()) : m; return monDon({ ...x, sku: String(x.sku) }); }), c = choDuocItems(it, SUC_THAT);
        return { ok: c.ok, kg: c.kg, loi: c.loi, dong: it.map(x => ({ loai: x[0], dinhMuc: x[1], kg: x[2], uoc: !!x[4], tang: !!x[10], catNhe: catNhe(x) })) }; } finally { CAN = giu; SUC_THAT = g2; } }, xeTai: (xoa) => { const v = XE_TAI; if (xoa) XE_TAI = []; return v; }, cam: o => { CAM = o || {}; }, nguongBT: KG_BT, dungBang: true, macDinh: MAC_DINH_B, chuanDong, chiaNguyen, chonPareto, nap, san: () => !!D, xep: a => { NGUONG_BT = a && a.banTai === true ? KG_BT : Infinity; return banTai_(a && (a.leTruoc || a.toanNgay) ? xepLeSi(a) : xepD2(a), a || {}); }, chenHen: (ds, batDau = 8.25) => { const d = chenHen(ds, batDau * 60), v = chay(d, batDau * 60); return { don: d, dung: v[2], ve: hhmm(v[0]) }; }, km: kmDs, gio: gioDs, nganNhat, choDuoc, loaiXe, khu, giai, chiaTG, dinhVi, setDuong, monDon, can: c => { CAN = c || {}; } };
// ===== App demo C2 (22/12): M1b chạy NGAY trong xep (bản sao m1b của PM d6ab5f3 + luật rời kho muộn C2h) =====
// Bản sao m1b.js của PM (nghien-cuu d6ab5f3) + 1 dòng: tôn trọng Z.canDoi của C2h. Không sửa file gốc của PM.
// Hậu xử lý thử M1b (KS dữ liệu nc-2112 mục 1, ban-do-hcm 4a1fa1b haishipper.js), chép lại để BỘ KIỂM chấm độc lập:
// giữ nguyên cách chia + người của B9; với mỗi cặp người có chung đơn chia, thử mọi thứ tự chuyến (≤ 4 chuyến/người), không tăng số chuyến
// sáng về sau 13:00 của 2 người đó, chọn ít khách chờ → ít tăng ca → về sớm. Giờ theo bộ xếp (Z.chenHen), nghỉ 60 phút ở kho trước chuyến đầu bắt đầu ≥ 12:00.
// Chỉ đổi THỨ TỰ r.xe từng người (bộ kiểm lấy thứ tự chuyến = thứ tự trong kết quả rồi tự tính lại mọi giờ) và cập nhật roiP/veP/dung/nghi phía bộ xếp.
const m1b_ = (r, Z, vao, boQua13 = false) => {   // boQua13 = M1 (không giữ số chuyến về sau 13h)
  const hm = s => s.split(':').reduce((h, m) => h * 60 + +m), g0 = x => x.replace(/#\d+$/, ''), B0 = (vao.batDau ?? 8.25) * 60, A = vao.nghi ? vao.nghi.tu * 60 : 720,
    L = vao.nghi ? (vao.nghi.den - vao.nghi.tu) * 60 : 60, KT = vao.ketThuc != null ? vao.ketThuc * 60 : 1050, N13 = vao.nghi ? vao.nghi.den * 60 : 780;
  const lich = trips => { let t = B0, nghi = null; const toi = {}, ch = []; trips.forEach((ds, j) => { if (!nghi && t >= A) { nghi = { tu: t, den: t + L }; t += L; }
      { const dl = Z.canDoi ? Z.canDoi(ds, t / 60) : 0; if (dl > 0) { let t2 = t + dl; if (!nghi && t2 >= A) { const tu = Math.max(t, A); if (t2 - tu < L) t2 = tu + L; nghi = { tu, den: tu + L }; } t = t2; } }   // C2h: rời kho muộn thay vì chờ tại nhà khách (bản sao của PM m1b d6ab5f3)
      const v = Z.chenHen(ds, t / 60); v.dung.forEach(d => toi[d.ma] = hm(d.luc)); ch.push({ roi: t, ve: hm(v.ve), don: v.don, dung: v.dung }); t = hm(v.ve); });
    return { ve: t, toi, ch, nghi, s13: ch.filter(c => c.roi < N13 && c.ve > N13).length }; };
  const per = a => a.length < 2 ? [a] : a.flatMap((x, i) => per([...a.slice(0, i), ...a.slice(i + 1)]).map(q => [x, ...q]));
  const cho = P => { const t = {}; for (const p of P) for (const [m, v] of Object.entries(p.toi)) (t[g0(m)] = t[g0(m)] || []).push(v); return Object.values(t).reduce((s, v) => s + (vao.giaoPhanSauGap ? Math.max(...v) - Math.min(...v) : Math.min(...v)), 0); };
  const T = {}; r.xe.forEach(x => (T[x.tx] = T[x.tx] || []).push(x)); const ai = {}; for (const tx in T) T[tx].forEach(x => x.don.forEach(m => (ai[g0(m)] = ai[g0(m)] || new Set()).add(tx)));
  const cap = [...new Set(Object.values(ai).filter(s => s.size > 1).map(s => [...s].sort().join('|')))], moi = {};
  for (const c of cap) { const [a, b] = c.split('|');   // người dính 2 cặp: cặp sau ghi đè (như bản gốc)
    const pa = T[a].length <= 4 ? per(T[a]) : [T[a]], pb = T[b].length <= 4 ? per(T[b]) : [T[b]], s0 = lich(T[a].map(x => x.don)).s13 + lich(T[b].map(x => x.don)).s13; let bb = null;
    for (const x of pa) for (const y of pb) { const la = lich(x.map(q => q.don)), lb = lich(y.map(q => q.don)); if (!boQua13 && la.s13 + lb.s13 > s0) continue;
      const k = [cho([la, lb]), Math.max(0, la.ve - KT) + Math.max(0, lb.ve - KT), la.ve + lb.ve];
      if (!bb || k[0] < bb.k[0] - 0.5 || (Math.abs(k[0] - bb.k[0]) <= 0.5 && (k[1] < bb.k[1] - 0.5 || (Math.abs(k[1] - bb.k[1]) <= 0.5 && k[2] < bb.k[2])))) bb = { k, x, y, la, lb }; }
    if (bb) { moi[a] = [bb.x, bb.la]; moi[b] = [bb.y, bb.lb]; } }
  if (!Object.keys(moi).length) return r;
  const hh = p => String(Math.floor(p / 60)).padStart(2, '0') + ':' + String(Math.round(p % 60)).padStart(2, '0');
  for (const [tx, [xs, l]] of Object.entries(moi)) xs.forEach((x, j) => { const c = l.ch[j]; Object.assign(x, { don: c.don, roiP: c.roi, veP: c.ve, roiLuc: hh(c.roi), veLuc: hh(c.ve), dung: c.dung }); });
  r.xe = Object.keys(T).flatMap(tx => moi[tx] ? moi[tx][0] : T[tx]);
  r.nghi = (r.nghi || []).filter(g => !moi[g.tx]).concat(Object.entries(moi).filter(([, [, l]]) => l.nghi).map(([tx, [, l]]) => ({ tx, loai: 'macDinh', tu: hh(l.nghi.tu), tuP: l.nghi.tu, den: hh(l.nghi.den), denP: l.nghi.den, tai: 'kho' })));
  r.canhBao = (r.canhBao || []).filter(c => !(c.loai === 'về sau 13h' && moi[c.tx]));
  for (const [tx, [, l]] of Object.entries(moi)) l.ch.forEach((c, j) => { if (l.nghi && c.roi >= l.nghi.tu) return; if (c.roi < N13 && c.ve > N13) r.canhBao.push({ loai: 'về sau 13h', tx, chuyen: j + 1, phut: Math.round((c.ve - N13) * 10) / 10 }); });
  r.thuM1b = Object.keys(moi); return r; };

if (typeof module !== 'undefined') module.exports = API; else G.ZakaXep = Object.assign(G.ZakaXep || {}, API);
})(typeof window !== 'undefined' ? window : globalThis);
