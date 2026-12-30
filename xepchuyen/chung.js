/* ZAKA · Dùng chung danh sách chờ + chuyến xếp giao giữa mọi máy (30/12/2026). Tệp này viết tay, không do dung_xc.py ghép.
   Chủ: "nhân viên đã gộp các đơn trong ngày giơ tôi vào sắp mà khong thấy".
   Màn xếp chuyến (man.js) vẫn ghi kho riêng trên máy như cũ; tệp này so kho đó với bản chung trên máy chủ rồi gộp ba bên:
   goc = bản hai bên giống nhau lần cuối, may = kho máy này, sv = bản máy chủ. Gộp theo TỪNG đơn, TỪNG chuyến.
   Máy chưa tải một đơn về thì không được coi là đã bỏ đơn đó (biet). Chỉ mã đơn và cách xếp: không tên, SĐT, địa chỉ khách, không tiền. */
(function(G){
  if(G.XepChung) return;
  var KCHO='zaka_xc_cho', KTX='zaka_xc_tuxep', KNS='zaka_xc_nhansu', KGOC='zaka_xc_goc';
  function chuan(v){ return v&&typeof v==='object'?Array.isArray(v)?'['+v.map(chuan).join()+']':'{'+Object.keys(v).filter(function(k){ return v[k]!==undefined }).sort().map(function(k){ return JSON.stringify(k)+':'+chuan(v[k]) }).join()+'}':JSON.stringify(v===undefined?null:v) }
  function giong(a,b){ return chuan(a)===chuan(b) }
  function chep(v){ return v===undefined?undefined:JSON.parse(JSON.stringify(v)) }
  function trong_(){ return {ngay:'',gio:0,don:{},bo:{},ns:{},tin:{},chuyen:[]} }
  function du(s){ return Object.assign(trong_(),chep(s)||{}) }
  // Sang ngày mới: chuyến giao xong và chuyến xếp dở hôm trước cất đi; đơn chưa giao, đơn hoãn quay lại chờ
  function sangNgay(st,nay){ if(!st.ngay||st.ngay>=nay){ st.ngay=st.ngay||nay; return st } st=du(st); var con={};
    st.chuyen=st.chuyen.filter(function(c){ return c.tt==='chot'||c.tt==='dang' }); st.chuyen.forEach(function(c){ c.d.forEach(function(p){ con[p.ma]=1 }) });
    Object.keys(st.don).forEach(function(m){ if(st.don[m].khoa&&!con[m]) delete st.don[m]; else delete st.don[m].moi }); st.bo={}; st.tin={}; st.gio=0; st.ngay=nay; return st }
  // Gộp ba bên từng khoá: chỉ một bên đổi thì lấy bên đó; cả hai cùng đổi một chỗ thì gộp tiếp vào trong, không gộp được thì lấy bản máy chủ
  function gopO(g,m,s,biet){ g=g||{}; m=m||{}; s=s||{}; var ra={}; Object.keys(Object.assign({},s,m)).forEach(function(k){ var a=g[k], b=m[k], c=s[k], v;
      if((biet&&!biet(k))||giong(a,b)) v=c; else if(giong(a,c)||giong(b,c)) v=b;
      else if(b===undefined||c===undefined) v=b===undefined?c:b;   // một máy bỏ, máy kia vừa sửa: giữ lại, thà thừa còn hơn mất
      else v=typeof b==='object'&&b&&typeof c==='object'&&c&&!Array.isArray(b)&&!Array.isArray(c)?gopO(a,b,c):c;
      if(v!==undefined) ra[k]=chep(v) }); return ra }
  function theoId(ds){ var o={}; ds.forEach(function(c){ o[c.id]=c }); return o }
  function vo(c){ if(!c) return undefined; var x=chep(c); delete x.d; return x }
  function cho(ds,ma){ var o={}; ds.forEach(function(c){ c.d.forEach(function(p){ if(p.ma===ma) o[c.id]=p }) }); return o }   // đơn này đang nằm ở chuyến nào, bao nhiêu
  function daChot(ds,ma){ return ds.some(function(c){ return c.chot&&c.d.some(function(p){ return p.ma===ma }) }) }
  function gop(goc,may,sv,biet,huy){ biet=biet||function(){ return true }; goc=du(goc); may=du(may); sv=du(sv);
    var nay=[goc.ngay,may.ngay,sv.ngay].sort().pop(); if(nay){ goc=sangNgay(goc,nay); may=sangNgay(may,nay); sv=sangNgay(sv,nay) }
    var ra={ngay:nay,don:gopO(goc.don,may.don,sv.don,biet),bo:gopO(goc.bo,may.bo,sv.bo,biet),ns:gopO(goc.ns,may.ns,sv.ns),tin:gopO(goc.tin,may.tin,sv.tin),gio:giong(goc.gio,may.gio)?sv.gio:may.gio,chuyen:[]};
    var g=theoId(goc.chuyen), m=theoId(may.chuyen), s=theoId(sv.chuyen), chon={}, ma={};
    [goc,may,sv].forEach(function(x){ x.chuyen.forEach(function(c){ c.d.forEach(function(p){ ma[p.ma]=1 }) }) });
    Object.keys(ma).forEach(function(k){ var a=cho(goc.chuyen,k), b=cho(may.chuyen,k), c=cho(sv.chuyen,k), layMay=biet(k)&&!giong(a,b)&&(giong(a,c)||(daChot(may.chuyen,k)&&!daChot(sv.chuyen,k))); chon[k]=layMay?b:c });
    sv.chuyen.concat(may.chuyen.filter(function(c){ return !s[c.id] })).forEach(function(c0){ var id=c0.id, G0=g[id], M=m[id], S=s[id];
      var anGoc=G0&&G0.d.some(function(p){ return !biet(p.ma) });   // máy này không thấy hết đơn của chuyến thì không được kết luận là đã xoá chuyến
      if(!M&&G0&&S&&giong(G0,S)&&!anGoc) return; if(!S&&G0&&M&&giong(G0,M)) return;
      var chotMay=M&&M.chot&&!(S&&S.chot)&&!(G0&&G0.chot), chotSv=S&&S.chot&&!(M&&M.chot)&&!(G0&&G0.chot), c; if(chotMay) c=vo(M); else if(chotSv) c=vo(S); else c=!M?vo(S):!S?vo(M):gopO(vo(G0),vo(M),vo(S));
      var dayMay=!chotSv&&M&&(!S||(G0&&giong(G0.d,S.d))||chotMay), thu=(dayMay?M:S||M).d, kia=(dayMay?S:M)||{d:[]}, d=[], co={};
      thu.forEach(function(p){ if(chon[p.ma][id]&&!co[p.ma]){ co[p.ma]=1; d.push(chep(chon[p.ma][id])) } });
      if(!chotMay&&!chotSv) kia.d.concat(S?S.d:[]).forEach(function(p,i,all){ if(co[p.ma]||!chon[p.ma][id]) return; co[p.ma]=1; var truoc=i?all[i-1].ma:null, vt=d.findIndex(function(x){ return x.ma===truoc }); d.splice(vt<0&&truoc?d.length:vt+1,0,chep(chon[p.ma][id])) });   // đứng ngay sau đơn vốn đứng trước nó. Tuyến vừa chốt thì giữ y lúc chốt, đơn máy kia nhét thêm quay về chờ xếp
      c.d=d; ra.chuyen.push(c) });
    (huy||[]).forEach(function(k){ if(ra.don[k]) ra.tin[k]=daChot(ra.chuyen,k)?2:1; delete ra.don[k]; delete ra.bo[k]; ra.chuyen.forEach(function(c){ c.d=c.d.filter(function(p){ return p.ma!==k }) }) });
    ra.chuyen.forEach(function(c){ c.d=c.d.filter(function(p){ return ra.don[p.ma] }) });   // đơn đã rời danh sách thì rời cả chuyến
    ra.chuyen=ra.chuyen.filter(function(c){ return c.d.length }); return ra }
  G.XepChung={gop:gop,sangNgay:sangNgay,giong:giong};
  if(typeof localStorage==='undefined') return;

  // ---------- Đọc, ghi kho trên máy (đúng dạng man.js đang dùng) ----------
  function doc(k){ try{ return JSON.parse(localStorage.getItem(k)) }catch(e){ return null } }
  function ghi(k,v){ var s=JSON.stringify(v); if(localStorage.getItem(k)!==s) localStorage.setItem(k,s) }
  function idMoi(){ return 'C'+Date.now().toString(36)+Math.random().toString(36).slice(2,6) }
  // Mỗi chuyến một mã riêng: tách / chia chuyến là chép chuyến cũ nên dễ trùng mã, gộp vào sẽ ra thừa chuyến
  function maRieng(ds){ var co={}, doi=0; ds.forEach(function(c){ if(!c.id||co[c.id]){ c.id=idMoi(); doi=1 } co[c.id]=1 }); return doi }
  function docMay(){ var c=doc(KCHO)||{}, t=doc(KTX)||{}, st=trong_(); st.ngay=c.ngay||''; st.gio=t.gio||0; st.bo=t.bo||{}; st.ns=doc(KNS)||{}; st.tin=((doc(KGOC)||{}).st||{}).tin||{};
    (c.ds||[]).forEach(function(m){ st.don[m]=(c.co||{})[m]||{} }); if(maRieng(t.c||[])) ghi(KTX,t);
    st.chuyen=(t.c||[]).filter(function(x){ return x.d&&x.d.length }); return chep(st) }   // chuyến vừa mở còn trống: chỉ ở máy này
  function ghiMay(st,tb){ var c=doc(KCHO)||{}, t=doc(KTX)||{}, dang=((t.c||[])[t.i]||{}).id, rong=(t.c||[]).filter(function(x){ return !(x.d&&x.d.length) }), co={}, cu=(c.ds||[]).filter(function(m){ return st.don[m] });
    var ds=cu.concat(Object.keys(st.don).filter(function(m){ return cu.indexOf(m)<0 })); ds.forEach(function(m){ co[m]=st.don[m] });
    var n={ds:ds,co:co,ngay:st.ngay}; if((c.tb||[]).length||tb.length) n.tb=(c.tb||[]).concat(tb); ghi(KCHO,n);
    var ch=st.chuyen.concat(rong), i=ch.findIndex(function(x){ return x.id===dang }); ghi(KTX,{c:ch,i:Math.max(0,i),gio:st.gio,bo:st.bo}); ghi(KNS,st.ns) }

  // ---------- Đồng bộ ----------
  var noi=null, dang=null, lai=false, hen=0, X={ver:'',luc:0,loi:'',cho:false};   // noi = {gui(goi)→Promise(trả lời), biet(ma), ban() màn đang dở tay, moi() kho vừa đổi}
  function bao(){ try{ noi&&noi.bao&&noi.bao(X) }catch(e){} }
  function conKhac(){ var g=doc(KGOC); return !giong(gop(g&&g.st,docMay(),g&&g.st,noi.biet),du(g&&g.st)) }
  async function chay(kieu){ var g=doc(KGOC)||{lan:-1,st:null}, S={lan:g.lan,st:g.st}, huy=noi.huy?noi.huy():[], daBao={}, j;   // noi.huy: đơn chính máy này vừa huỷ, chưa kịp lên máy chủ
    if(kieu||g.lan<0){ j=await noi.gui({op:'doc'}); if(!j||!j.ok) throw new Error(j&&j.loi||'mất mạng'); S={lan:j.lan,st:j.st}; huy=huy.concat(j.huy||[]) }
    for(var k=0;k<5;k++){
      if(noi.ban()){ lai=true; return false }   // đang mở hộp con hoặc đang gõ: để yên màn, lát nữa làm lại
      var may=docMay(), st=gop(g.st,may,S.st,noi.biet,huy), cu=g.st?du(g.st).tin:st.tin, tb=Object.keys(st.tin).filter(function(m){ return !cu[m]&&!daBao[m] }).map(function(m){ daBao[m]=1; return noi.so(m)+' đã huỷ nên rời danh sách.'+(st.tin[m]===2?' Đơn nằm trong tuyến đã chốt: báo người giao.':'') });   // tin huỷ nằm trong bản chung: máy nào cũng được báo, đúng một lần
      if(!giong(may,st)||tb.length){ ghiMay(st,tb); noi.moi() }
      if(giong(st,du(S.st))){ ghi(KGOC,{lan:S.lan,st:st}); return true }
      j=await noi.gui({op:'ghi',lan:S.lan,st:st});
      if(j&&j.ok){ ghi(KGOC,{lan:j.lan,st:st}); X.ver=j.ver||X.ver; return true }
      if(!j||!j.vaCham) throw new Error(j&&j.loi||'mất mạng'); S={lan:j.lan,st:j.st}; huy=huy.concat(j.huy||[]) }
    throw new Error('nhiều máy đang sửa cùng lúc') }
  /* kieu=1: hỏi máy chủ trước (mở màn, hoặc máy chủ báo có bản mới). Không thì chỉ gửi khi máy này có thay đổi. */
  function dongBo(kieu){ if(!noi||!X.cho) return Promise.resolve(false); if(dang){ lai=true; if(kieu) X.hoi=1; return dang }
    clearTimeout(hen); kieu=kieu||X.hoi; X.hoi=0; dang=chay(kieu).then(function(ok){ if(ok){ X.luc=Date.now(); X.loi='' } return ok },function(e){ X.loi=e&&e.message||String(e); if(kieu) X.hoi=1; return false })
      .then(function(ok){ dang=null; bao(); if(lai||!ok||conKhac()){ lai=false; clearTimeout(hen); hen=setTimeout(dongBo,ok?1500:X.loi?20000:2500) } return ok }); return dang }
  X.noi=function(n){ noi=n };
  X.sau=function(){ if(!X.cho) return; clearTimeout(hen); hen=setTimeout(dongBo,2500) };   // máy này vừa sửa
  X.ver_=function(v){ if(v===undefined) return; var lan1=!X.cho; X.cho=true; if(lan1||(v&&v!==X.ver)||X.hoi){ X.ver=v; return dongBo(1) } if(conKhac()) return dongBo() };   // trả lời tt=1 của máy chủ; máy chủ cũ không có thì giữ cách cũ
  X.maRieng=maRieng; X.dongBo=dongBo; X.docMay=docMay; X.ghiMay=ghiMay; X.conKhac=function(){ return !!noi&&X.cho&&conKhac() };
  Object.assign(G.XepChung,X); Object.keys(X).forEach(function(k){ if(typeof X[k]!=='function') Object.defineProperty(G.XepChung,k,{get:function(){ return X[k] },set:function(v){ X[k]=v }}) });
})(typeof self!=='undefined'?self:globalThis);
if(typeof module!=='undefined') module.exports=globalThis.XepChung;
