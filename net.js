/* =====================================================================
   NET – KẾT NỐI GOOGLE SHEETS (module rời, chạy kèm index.html)
   Tệp này: net.js · Cấu hình công khai: net-config.json (xuất từ tab ☁ Kết nối)
   Chức năng: đăng nhập mã code · ghi thời lượng học/ôn/kiểm tra · báo cáo độ tin cậy · thi online · cấp mã học sinh
   Thiếu tệp này hoặc chưa cấu hình: web vẫn chạy bình thường (chỉ nhập tên, lớp, lưu trên máy).
   ===================================================================== */
(function(){
"use strict";
const N=window.NET={cfg:null,ready:null};
const G=id=>document.getElementById(id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},del(k){try{localStorage.removeItem(k)}catch(e){}}};
const rnd=n=>Math.floor(Math.random()*n);
N.u={esc,LS,rnd};
const DEV=(()=>{let d=LS.get("kh_dev",null);if(!d){d=Math.random().toString(36).slice(2,10)+Date.now().toString(36).slice(-4);LS.set("kh_dev",d)}return d})();

/* ---------- cấu hình ---------- */
const DEF={url:"",key:"",allowName:true,aiLearn:true,savedAt:0};
N.on=()=>!!(N.cfg&&N.cfg.url&&N.cfg.key);
N.aiAllowed=()=>!N.cfg||N.cfg.aiLearn!==false;
N.adminKey=()=>LS.get("kh_net_admin","");
N.saveCfg=c=>{N.cfg={...DEF,...c,savedAt:Date.now()};LS.set("kh_net_cfg",N.cfg)};
N.publicCfg=()=>({app:"khtn-net",url:N.cfg.url,key:N.cfg.key,allowName:N.cfg.allowName!==false,aiLearn:N.cfg.aiLearn!==false,savedAt:N.cfg.savedAt});
N.ready=(async()=>{let loc=LS.get("kh_net_cfg",null),rem=null;
 try{const r=await fetch("net-config.json?"+Date.now(),{cache:"no-store"});if(r.ok){const j=await r.json();if(j&&j.app==="khtn-net")rem=j}}catch(e){}
 N.cfg=(loc&&(!rem||(loc.savedAt||0)>=(rem.savedAt||0)))?loc:(rem||loc||null);
 if(N.cfg&&!N.cfg.savedAt)N.cfg.savedAt=0;
 if(N.on()){startTrack();setInterval(()=>N.flush(),30000);const s=stu();if(s&&s.name)N.visit(s.code?'code':'name')}
 return N.cfg})();

/* ---------- gọi máy chủ ---------- */
function stu(){try{return typeof student!=="undefined"?student:null}catch(e){return null}}
N.ident=()=>{const s=stu();return s?{code:s.code||"",token:s.token||"",name:s.name||"",cls:s.class&&s.class!=="—"?s.class:(s.class||""),dev:DEV}:{dev:DEV}};
N.post=async(a,p,admin,keep)=>{if(!N.on())throw new Error("noconfig");
 const body={a,key:N.cfg.key,...(admin?{admin:N.adminKey()}:N.ident()),...(p||{})};
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),28000);
 try{const r=await fetch(N.cfg.url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(body),redirect:"follow",signal:ac.signal,keepalive:!!keep&&JSON.stringify(body).length<60000});
  const j=await r.json();if(j&&j.error==="mustchange"&&!admin&&stu()&&stu().code&&N.forcePw){stu().must=true;try{store.set("kh_student",stu())}catch(e){}setTimeout(()=>N.forcePw(""),50)}return j}finally{clearTimeout(t)}};
const errTxt=e=>({noai:"Trợ lý AI chưa được bật nên chưa gợi ý được. Con cứ làm theo hiểu biết của mình rồi gửi bài nhé.",none:"Chưa tìm thấy câu hỏi này trên máy chủ.",badword:"Nội dung có từ ngữ chưa phù hợp. Con hãy viết lại lịch sự, tôn trọng thầy cô và các bạn nhé.",badold:"Mật khẩu hiện tại chưa đúng.",short:"Mật khẩu mới cần ít nhất 6 ký tự.",weak:"Mật khẩu không được trùng với mã code.",same:"Mật khẩu mới phải khác mật khẩu cũ.",mustchange:"Con cần đổi mật khẩu trước khi tiếp tục.",bad:"Mã code hoặc mật khẩu chưa đúng.",locked:"Nhập sai nhiều lần. Con chờ khoảng 15 phút rồi thử lại nhé.",key:"Khóa kết nối không khớp. Nhờ thầy/cô kiểm tra lại cài đặt.",admin:"Khóa quản trị chưa đúng (tab ☁ Kết nối).",login:"Bài này yêu cầu đăng nhập bằng mã code. Con hãy đăng nhập lại (có thể mật khẩu vừa được đổi).",name:"Con cần nhập họ tên hoặc mã code trước.",early:"Chưa đến giờ làm bài.",closed:"Bài thi đã đóng.",done:"Con đã nộp bài thi này rồi.",rate:"Con gửi quá nhanh, chờ một chút nhé.",auth:"Phiên đăng nhập không hợp lệ, hãy đăng nhập lại."}[e]||("Lỗi: "+e));
N.errTxt=errTxt;

/* ---------- hàng đợi sự kiện học tập ---------- */
const QK="kh_netq";let flushing=false;
N.ev=row=>{const s=stu();if(!N.on()||!s||!s.name||(typeof adminOK!=="undefined"&&adminOK&&typeof asStudent!=="undefined"&&asStudent))return;
 const q=LS.get(QK,[]);q.push({t:Date.now(),...row});if(q.length>600)q.splice(0,q.length-600);LS.set(QK,q);if(q.length>=12)N.flush()};
N.flush=async(keep)=>{if(!N.on()||flushing)return;const q=LS.get(QK,[]);if(!q.length||!stu())return;flushing=true;const part=q.slice(0,80);
 try{const r=await N.post("log",{rows:part},false,keep);if(r&&r.ok){const cur=LS.get(QK,[]);LS.set(QK,cur.slice(part.length))}}catch(e){}finally{flushing=false}};

/* ---------- đo thời gian học thật (chỉ tính khi tab đang mở + có thao tác) ---------- */
let seg=null,lastAct=Date.now(),tickT=0;
const ctxNow=()=>{try{if(typeof V==="undefined")return null;if(window.NET_EXAM)return{mode:"exam",lesson:"",sec:"exam"};
  if(V.name!=="lesson"||!V.lesson)return null;const sec=V.sec||"map";
  const inTest=(typeof T!=="undefined"&&T&&!T.done);
  return{mode:(sec==="test"||inTest)?"test":sec==="review"?"review":"learn",lesson:V.lesson,sec}}catch(e){return null}};
const same=(a,b)=>a&&b&&a.mode===b.mode&&a.lesson===b.lesson&&a.sec===b.sec;
function pushSeg(force){if(!seg)return null;const s=seg;seg=null;if(s.mode==="exam")return s;
 if(s.wall<5&&!force)return s;if(s.wall>=1||s.act>=1)N.ev({ev:"time",mode:s.mode,lesson:s.lesson,sec:s.sec,act:s.act,wall:s.wall,hid:s.hid});return s}
function tick(){const c=ctxNow(),now=Date.now();
 if(!same(seg,c)){pushSeg();seg=c?{...c,act:0,wall:0,hid:0}:null}
 if(seg&&!document.hidden){seg.wall++;if(now-lastAct<45000){seg.act++;try{sessionStorage.setItem('kh_vs',String(now))}catch(e){}}if(seg.wall>=120){const k={...seg};pushSeg();seg={...k,act:0,wall:0,hid:0}}}}
function startTrack(){if(tickT)return;tickT=setInterval(tick,1000);
 const touch=()=>{lastAct=Date.now()};["pointerdown","keydown","scroll","touchstart","input"].forEach(e=>addEventListener(e,touch,{passive:true,capture:true}));
 document.addEventListener("visibilitychange",()=>{if(document.hidden){if(seg)seg.hid++;pushSeg();N.flush(true)}});
 addEventListener("pagehide",()=>{pushSeg();N.flush(true)})}
N.endSeg=()=>pushSeg(true);
/* mỗi lượt vào học (đăng nhập, hoặc mở lại trang sau ≥ 30 phút không hoạt động) được ghi một lần */
N.visit=(via,force)=>{const now=Date.now();let last=0;try{last=+sessionStorage.getItem("kh_vs")||0}catch(e){}
 if(!force&&last&&now-last<1800000)return;try{sessionStorage.setItem("kh_vs",String(now))}catch(e){}
 N.ev({ev:"visit",mode:"login",info:JSON.stringify({via})});N.flush()};

/* ---------- móc từ web chính ---------- */
let lastQ=0;
N.score=r=>{if(!N.on())return;
 if(r.kind==="practice"){const now=Date.now(),dt=lastQ&&now-lastQ<120000?now-lastQ:0;lastQ=now;
  N.ev({ev:"q",lesson:r.lesson,sec:"review",score:r.ok?1:0,max:1,info:JSON.stringify({dt,type:r.type})})}
 else if(r.kind==="test"){let sec=0;try{sec=Math.round(T.mins*60-Math.max(0,T.end-Date.now())/1000)}catch(e){}
  const s=pushSeg(true);N.ev({ev:"test",lesson:r.lesson,sec:"test",mode:"test",act:sec,hid:s?s.hid:0,score:r.score,max:10,info:JSON.stringify({n:(r.mc?.[1]||0)+(r.tf?.[1]||0),mc:r.mc,tf:r.tf})});N.flush()}};
N.aiUsed=()=>N.ev({ev:"ai",lesson:typeof V!=="undefined"?V.lesson:"",mode:"learn"});

/* ---------- màn hình đăng nhập học sinh ---------- */
let gTab=LS.get("kh_gtab","code");
N.gate=()=>{const g=G("gate");g.classList.remove("hidden");const allow=N.cfg.allowName!==false;if(!allow)gTab="code";
 const s=stu();
 g.innerHTML=`<div class="gb"><div style="font-size:54px">🌿🦋🐢</div><h1>HỆ THỐNG TỰ HỌC<br>KHTN &amp; SINH HỌC</h1>
 <div class="seg" style="margin:10px 0">${[["code","🔑 NHẬP MÃ CODE"],...(allow?[["name","✏️ NHẬP TÊN, LỚP"]]:[])].map(([k,t])=>`<button class="${gTab===k?"on":""}" onclick="NET.gTab('${k}')">${t}</button>`).join("")}</div>
 ${gTab==="code"?`<p class="muted" style="margin:4px 0 10px">Nhập mã code và mật khẩu thầy/cô đã cấp. Kết quả học tập của con sẽ được ghi nhận chính xác.</p>
 <input id="ncode" type="text" placeholder="Mã code (ví dụ: NBK0014)" autocomplete="username" autocapitalize="characters" style="text-transform:uppercase" value="${esc(s?.code||"")}"><input id="npw" type="password" placeholder="Mật khẩu" autocomplete="current-password" onkeydown="if(event.key==='Enter')NET.login()">
 <div id="nerr" class="bad2" style="min-height:22px;margin-top:4px"></div>
 <div class="row" style="justify-content:center;margin-top:6px"><button class="btn" id="nbtn" onclick="NET.login()" style="font-size:18px;padding:11px 26px">Vào học 🚀</button></div>
 <div class="muted" style="margin-top:8px;font-size:13px">Quên mật khẩu? Con nhờ thầy/cô cấp lại nhé.</div>`
 :`<p class="muted" style="margin:4px 0 10px">Nhập họ tên và lớp để hệ thống ghi nhận nỗ lực học tập của con. <i>(Chế độ này chưa xác thực bằng mã code.)</i></p>
 <input id="sn" type="text" placeholder="Họ và tên của con" autocomplete="name" value="${esc(s&&!s.code?s.name:"")}"><input id="sc" type="text" placeholder="Lớp (ví dụ: 7A2)" value="${esc(s&&!s.code?s.class:"")}" onkeydown="if(event.key==='Enter')saveStu()">
 <div class="row" style="justify-content:center;margin-top:10px"><button class="btn" onclick="saveStu()" style="font-size:18px;padding:11px 26px">Vào học 🚀</button><button class="btn sec" onclick="skipStu()">Bỏ qua</button></div>`}
 <div class="muted" style="margin-top:14px;font-size:14px">Giao diện: ${VM.map(([k,i,n])=>`<button class="btn sec sm" data-vm="${k}" style="margin:2px">${i} ${n}</button>`).join("")}</div>
 <div style="margin-top:12px"><a href="#" onclick="event.preventDefault();askAdmin()" style="color:var(--mut);font-size:13px">🔐 Quản trị</a></div></div>`;applyView();
 setTimeout(()=>G(gTab==="code"?"ncode":"sn")?.focus(),60)};
N.gTab=k=>{gTab=k;LS.set("kh_gtab",k);N.gate()};
N.login=async()=>{const code=G("ncode").value.trim().toUpperCase(),pw=G("npw").value,er=G("nerr"),b=G("nbtn");
 if(!code||!pw){er.textContent="Con hãy nhập đủ mã code và mật khẩu nhé.";return}
 b.disabled=true;b.textContent="Đang kiểm tra…";er.textContent="";
 try{const r=await N.post("login",{code,pw},false);
  if(!r||!r.ok){er.textContent=errTxt(r&&r.error);b.disabled=false;b.textContent="Vào học 🚀";return}
  student={name:r.name,class:r.cls||"—",code:r.code,token:r.token,verified:true,must:!!r.mustChange};store.set("kh_student",student);
  G("gate").classList.add("hidden");
  if(student.must){N.forcePw(pw);return}
  handOff(false);N.visit("code",true);render();toast("✅ Xin chào "+r.name+"!")}
 catch(e){er.textContent="Không kết nối được máy chủ. Con kiểm tra mạng rồi thử lại nhé.";b.disabled=false;b.textContent="Vào học 🚀"}};
/* ---------- BẮT BUỘC đổi mật khẩu mặc định (không đóng được, tải lại trang vẫn hiện) ---------- */
const pwRule=(a,code)=>a.length<6?"Mật khẩu mới cần ít nhất 6 ký tự.":!/[A-Za-zÀ-ỹ]/.test(a)||!/\d/.test(a)?"Mật khẩu nên có cả chữ và số (ví dụ: Toan2025).":a.toUpperCase()===String(code||"").toUpperCase()?"Mật khẩu không được trùng với mã code.":"";
N.forcePw=(oldPw)=>{let o=G("pwforce");if(!o){o=document.createElement("div");o.id="pwforce";o.style.cssText="position:fixed;inset:0;z-index:99999;background:linear-gradient(135deg,#14532d,#0f766e);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto";document.body.appendChild(o)}
 const s=stu()||{};
 o.innerHTML=`<div style="background:#fff;border-radius:18px;max-width:440px;width:100%;padding:22px;box-shadow:0 20px 60px #0006"><div style="font-size:44px;text-align:center">🔐</div><h2 style="margin:6px 0;text-align:center">Đổi mật khẩu lần đầu</h2>
 <p class="muted" style="margin:0 0 10px;text-align:center">Chào <b>${esc(s.name||"")}</b>! Mật khẩu thầy/cô cấp chỉ dùng <b>một lần</b>. Con hãy tạo mật khẩu riêng để chỉ mình con vào được tài khoản <b>${esc(s.code||"")}</b> nhé.</p>
 <input type="password" id="fp0" placeholder="Mật khẩu hiện tại (do thầy/cô cấp)" autocomplete="current-password" value="${esc(oldPw||"")}" style="width:100%;padding:10px;margin:4px 0">
 <input type="password" id="fp1" placeholder="Mật khẩu mới (ít nhất 6 ký tự, có chữ và số)" autocomplete="new-password" style="width:100%;padding:10px;margin:4px 0" oninput="NET.fpStrength()">
 <div id="fps" style="height:6px;background:#e2e8f0;border-radius:4px;margin:2px 0 6px"><i style="display:block;height:100%;width:0;border-radius:4px;background:#ef4444;transition:.2s"></i></div>
 <input type="password" id="fp2" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" style="width:100%;padding:10px;margin:4px 0" onkeydown="if(event.key==='Enter')NET.forceDo()">
 <label class="muted" style="display:flex;gap:6px;align-items:center;font-size:13px;margin:4px 0"><input type="checkbox" onchange="['fp0','fp1','fp2'].forEach(i=>document.getElementById(i).type=this.checked?'text':'password')"> Hiện mật khẩu</label>
 <div id="fpm" class="bad2" style="min-height:22px"></div>
 <button class="btn" id="fpb" style="width:100%;font-size:17px;padding:11px" onclick="NET.forceDo()">Đổi mật khẩu &amp; vào học 🚀</button>
 <div style="text-align:center;margin-top:10px"><a href="#" style="font-size:13px;color:#64748b" onclick="event.preventDefault();NET.forceOut()">Thoát, đăng nhập bằng tài khoản khác</a></div></div>`;
 setTimeout(()=>G(oldPw?"fp1":"fp0")?.focus(),60)};
N.fpStrength=()=>{const v=G("fp1").value,sc=(v.length>=6)+(v.length>=9)+(/[A-Z]/.test(v)&&/[a-z]/.test(v))+(/\d/.test(v))+(/[^A-Za-z0-9]/.test(v)),b=G("fps").firstChild;b.style.width=Math.min(100,sc*22)+"%";b.style.background=sc<=2?"#ef4444":sc<=3?"#f59e0b":"#16a34a"};
N.forceOut=()=>{store.set("kh_student",null);student=null;const o=G("pwforce");if(o)o.remove();N.gate()};
N.forceDo=async()=>{const s=stu()||{},o=G("fp0").value,a=G("fp1").value,b=G("fp2").value,m=G("fpm"),btn=G("fpb");
 if(!o)return m.textContent="Con hãy nhập mật khẩu hiện tại (mật khẩu thầy/cô cấp).";
 const e=pwRule(a,s.code);if(e)return m.textContent=e;if(a===o)return m.textContent="Mật khẩu mới phải khác mật khẩu cũ.";if(a!==b)return m.textContent="Hai mật khẩu mới chưa giống nhau.";
 btn.disabled=true;btn.textContent="Đang lưu…";m.textContent="";
 try{const r=await N.post("pw_change",{pw:a,old:o});
  if(r&&r.ok){student.token=r.token;student.must=false;store.set("kh_student",student);const ov=G("pwforce");if(ov)ov.remove();handOff(false);N.visit("code",true);render();toast("✅ Đã đổi mật khẩu. Chúc con học tốt!");return}
  m.textContent=errTxt(r&&r.error)}catch(x){m.textContent="Không kết nối được máy chủ. Con thử lại nhé."}
 btn.disabled=false;btn.textContent="Đổi mật khẩu & vào học 🚀"};
/* kiểm tra khi mở lại trang: còn mật khẩu mặc định thì vẫn bắt đổi */
N.mustCheck=()=>{const s=stu();if(s&&s.code&&s.must){N.forcePw("");return true}return false};
/* đổi mật khẩu tự nguyện (cần mật khẩu hiện tại) */
N.pwForm=()=>{modal(`<h3>🔑 Đổi mật khẩu</h3><input type="password" id="pw0" placeholder="Mật khẩu hiện tại" style="width:100%;padding:10px;margin:8px 0"><input type="password" id="pw1" placeholder="Mật khẩu mới (ít nhất 6 ký tự, có chữ và số)" style="width:100%;padding:10px;margin:8px 0"><input type="password" id="pw2" placeholder="Nhập lại mật khẩu mới" style="width:100%;padding:10px"><div id="pwm" class="bad2" style="min-height:22px"></div><div class="row"><button class="btn" onclick="NET.pwDo()">Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
N.pwDo=async()=>{const o=G("pw0").value,a=G("pw1").value,b=G("pw2").value,m=G("pwm"),s=stu()||{};if(!o)return m.textContent="Hãy nhập mật khẩu hiện tại.";const e=pwRule(a,s.code);if(e)return m.textContent=e;if(a!==b)return m.textContent="Hai mật khẩu chưa giống nhau.";
 try{const r=await N.post("pw_change",{pw:a,old:o});if(r&&r.ok){student.token=r.token;student.must=false;store.set("kh_student",student);closeModal();toast("✅ Đã đổi mật khẩu")}else m.textContent=errTxt(r&&r.error)}catch(e){m.textContent="Không kết nối được máy chủ."}};
N.badge=()=>{const s=stu();return s&&s.code?` · <span title="Đã xác thực bằng mã code" style="color:#15803d">✔ ${esc(s.code)}</span> · <a href="#" onclick="event.preventDefault();NET.pwForm()">🔑 Đổi mật khẩu</a>`:""};

/* ---------- QUẢN TRỊ: ☁ Kết nối · mã học sinh · báo cáo · thi online ---------- */
const nd=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d");
const AS={tab:"c",stu:null,gen:null,rep:null,repCls:"",exams:null,res:null,qs:""};
const ATAB=[["c","🔌 Kết nối"],["s","🎓 Mã học sinh"],["r","📊 Báo cáo & độ tin cậy"],["e","🌐 Thi online"]];
N.admin=()=>{const m=G("main");
 m.innerHTML=`<div class="card"><h2>☁ Kết nối Google Sheets · Mã học sinh · Thi online</h2>
 <div class="tabs" style="margin-bottom:10px">${ATAB.map(([k,n])=>`<button class="${AS.tab===k?"on":""}" onclick="NET.tab('${k}')">${n}</button>`).join("")}</div><div id="nadm"></div></div>`;
 ({c:tabConn,s:tabStu,r:tabRep,e:tabExam})[AS.tab]()};
N.tab=k=>{AS.tab=k;N.admin()};
const need=()=>{if(N.on()&&N.adminKey())return true;toast("Hãy cài đặt kết nối và khóa quản trị ở tab 🔌 Kết nối trước.","err");return false};
const ts=t=>t?new Date(t).toLocaleString("vi-VN"):"";

/* --- 1. Kết nối --- */
function tabConn(){const c=N.cfg||DEF;
 G("nadm").innerHTML=`<div class="fb info">Nơi lưu kết quả học tập của học sinh: một Google Sheet của thầy/cô. Cài mã <b>Code.gs</b> (tệp kèm theo) vào Sheet, triển khai thành “Ứng dụng web”, rồi dán địa chỉ vào đây.</div>
 <div class="fg"><label>Địa chỉ Web app (kết thúc bằng /exec)</label><input type="text" id="nc_url" style="width:100%" value="${esc(c.url)}" placeholder="https://script.google.com/macros/s/…/exec"></div>
 <div class="row" style="gap:14px;align-items:flex-start"><div class="fg" style="flex:1;min-width:220px"><label>Khóa chung LOG_KEY <span class="muted">(công khai, chỉ cho phép ghi)</span></label><input type="text" id="nc_key" style="width:100%" value="${esc(c.key)}"></div>
 <div class="fg" style="flex:1;min-width:220px"><label>Khóa quản trị ADMIN_KEY <span class="muted">(chỉ lưu trên máy này, KHÔNG đưa lên GitHub)</span></label><input type="password" id="nc_adm" style="width:100%" value="${esc(N.adminKey())}" autocomplete="off"></div></div>
 <div class="fg"><label><input type="checkbox" id="nc_name" ${c.allowName!==false?"checked":""}> Cho phép học sinh vào bằng <b>nhập tên, lớp</b> (chưa xác thực). Bỏ chọn để bắt buộc dùng mã code.</label></div>
 <div class="fg"><label><input type="checkbox" id="nc_ai" ${c.aiLearn!==false?"checked":""}> Cho phép học sinh dùng <b>trợ lý AI tra cứu</b> trong lúc học (luôn tắt khi đang làm bài kiểm tra). Mỗi lượt hỏi được ghi lại.</label></div>
 <div class="row"><button class="btn" onclick="NET.saveConn()">💾 Lưu & kiểm tra kết nối</button><button class="btn blue" onclick="NET.dlCfg()">⬇ Tải net-config.json</button></div>
 <div id="nc_msg" style="margin-top:8px"></div>
 <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:700">Các bước đưa lên mạng</summary><ol style="line-height:1.7"><li>Lưu cài đặt, bấm <b>Tải net-config.json</b>.</li><li>Tải lên GitHub, cùng thư mục với <code>index.html</code>: <code>index.html</code>, <code>esl.js</code>, <code>net.js</code>, <code>esl-data.json</code>, <code>net-config.json</code>.</li><li>Học sinh mở trang sẽ thấy màn hình đăng nhập 2 lựa chọn. Kết quả tự gửi về Google Sheet.</li></ol><p class="muted">Khóa quản trị chỉ dùng để cấp mã, đặt lại mật khẩu, xem báo cáo và tạo bài thi; khóa này không nằm trong tệp công khai nào.</p></details>`}
N.saveConn=async()=>{const url=G("nc_url").value.trim(),key=G("nc_key").value.trim();LS.set("kh_net_admin",G("nc_adm").value.trim());
 N.saveCfg({url,key,allowName:G("nc_name").checked,aiLearn:G("nc_ai").checked});const m=G("nc_msg");
 if(!url||!key){m.innerHTML=`<div class="fb hint">Đã lưu. Cần nhập cả địa chỉ và khóa chung để kết nối.</div>`;return}
 m.innerHTML=`<div class="muted">Đang kiểm tra…</div>`;
 try{const r=await N.post("ping");if(!r||!r.ok){m.innerHTML=`<div class="fb bad">Máy chủ trả lời: ${esc(errTxt(r&&r.error))}</div>`;return}
  let a="";if(N.adminKey()){const q=await N.post("students_list",{},true);a=q&&q.ok?` · Khóa quản trị đúng (${q.items.length} học sinh đã cấp mã).`:` · <b>Khóa quản trị chưa đúng.</b>`}else a=" · Chưa nhập khóa quản trị.";
  m.innerHTML=`<div class="fb good">✅ Kết nối thành công${a}</div>`;startTrackSafe()}
 catch(e){m.innerHTML=`<div class="fb bad">Không kết nối được. Kiểm tra lại địa chỉ Web app và quyền “Anyone”.</div>`}};
const startTrackSafe=()=>{};
N.dlCfg=()=>{if(!N.on())return toast("Chưa có cấu hình để tải","err");download(new Blob([JSON.stringify(N.publicCfg(),null,1)],{type:"application/json"}),"net-config.json");toast("✅ Đã tải net-config.json – tải lên GitHub cùng index.html")};

/* --- 2. Mã học sinh --- */
const PWC={num:"0123456789",mix:"abcdefghjkmnpqrstuvwxyz23456789"};
const genPw=(n,t)=>{const s=PWC[t]||PWC.mix;let o="";const a=crypto.getRandomValues(new Uint32Array(n));for(let i=0;i<n;i++)o+=s[a[i]%s.length];return o};
function parseList(txt){const L=txt.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(s=>s.split(/[\t;,]/).map(x=>x.trim()));return rowsToStu(L)}
function rowsToStu(rows){rows=rows.filter(r=>r&&r.some(x=>String(x||"").trim()));if(!rows.length)return[];
 const h=rows[0].map(x=>nd(x));let ni=h.findIndex(x=>/ho.*ten|^ten$|name|hoc sinh/.test(x)),ci=h.findIndex(x=>/^lop|class/.test(x)),mi=h.findIndex(x=>/^ma\b|code|ma hs|ma so/.test(x));
 let start=0;if(ni>=0||ci>=0)start=1;else{ni=0;ci=1;mi=-1}if(ni<0)ni=0;if(ci<0)ci=ni===0?1:0;
 return rows.slice(start).map(r=>({name:String(r[ni]||"").trim(),cls:String(r[ci]||"").trim().toUpperCase(),code:mi>=0?String(r[mi]||"").trim().toUpperCase():""})).filter(x=>x.name)}

/* --- sổ mã đã tạo (ghi nhớ trên máy này) --- */
const REGK="kh_net_reg";
const regGet=()=>LS.get(REGK,{});
function regPut(rows,sent){const r=regGet(),t=Date.now();rows.forEach(x=>{if(!x.code)return;const o=r[x.code]||{};r[x.code]={code:x.code,name:x.name,cls:x.cls,pw:x.pw||o.pw||"",at:x.pw?t:(o.at||t),sent:sent!=null?sent:!!o.sent}});LS.set(REGK,r)}
const allCodes=()=>{const m=new Map();Object.values(regGet()).forEach(x=>m.set(x.code,x));(AS.srv||[]).forEach(x=>m.set(x.code,{...(m.get(x.code)||{}),...x,pw:(m.get(x.code)||{}).pw||""}));return m};
const maxNum=pre=>{const re=new RegExp("^"+pre+"(\\d+)$");let mx=0,dg=0;allCodes().forEach((x,c)=>{const m=re.exec(c);if(m){mx=Math.max(mx,+m[1]);dg=Math.max(dg,m[1].length)}});return{mx,dg}};
function topPrefix(){const c={};allCodes().forEach((x,k)=>{const m=/^([A-Z]+)\d+$/.exec(k);if(m)c[m[1]]=(c[m[1]]||0)+1});const e=Object.entries(c).sort((a,b)=>b[1]-a[1]);return e.length?e[0][0]:null}
const curMode=()=>{const r=document.querySelector('input[name="ns_md"]:checked');return r?r.value:"cont"};
N.genMode=()=>{const m=curMode(),i=G("ns_md_i"),pre=G("ns_pre"),st=G("ns_st"),dg=G("ns_dg");if(!i)return;
 if(m==="cont"){const tp=topPrefix();if(tp&&!pre.dataset.touched){pre.value=tp}const P=(pre.value||"").toUpperCase().replace(/[^A-Z0-9]/g,""),{mx,dg:d}=maxNum(P);if(d&&dg)dg.value=Math.max(+dg.value||0,d);st.value=mx+1;st.readOnly=true;st.style.opacity=.6;
  i.innerHTML=mx?`Đã có <b>${allCodes().size}</b> mã (cao nhất <b>${P}${String(mx).padStart(+dg.value||4,"0")}</b>). Mã mới sẽ tiếp nối từ <b>${P}${String(mx+1).padStart(+dg.value||4,"0")}</b>. Học sinh đã có mã (trùng họ tên + lớp) giữ nguyên mã cũ.`:`Chưa có mã nào với ký tự đầu “${P}” – sẽ bắt đầu từ số ${st.value}.`}
 else{st.readOnly=false;st.style.opacity=1;i.innerHTML=`Tự đặt ký tự đầu, số chữ số và số bắt đầu. Mã trùng với mã đã có sẽ tự được bỏ qua.`}
 N.genPrev()};
function tabStu(){const o=LS.get("kh_net_gen",{prefix:"NBK",digits:4,start:1,pwlen:6,pwtype:"mix",cont:true,mode:"cont"});AS.opt=o;if(!o.mode)o.mode=o.cont===false?"new":"cont";
 G("nadm").innerHTML=`<div class="fb info">Nạp danh sách học sinh các lớp → chọn kiểu mã → hệ thống tạo mã và mật khẩu → gửi lên Google Sheet và tải file để in phát cho học sinh. <b>Mật khẩu chỉ hiện một lần ở bước này</b> (máy chủ chỉ lưu bản mã hóa), nên hãy tải file ngay.</div>
 <div class="row" style="align-items:flex-start;gap:14px"><div class="fg" style="flex:1;min-width:260px"><label>① Danh sách học sinh – tải Excel/CSV (cột <b>Họ tên</b>, <b>Lớp</b>) hoặc dán vào ô dưới (mỗi dòng: Họ tên, Lớp)</label>
 <input type="file" id="ns_file" accept=".xlsx,.csv,.txt" onchange="NET.stuFile(this.files[0])"><button class="btn sec sm" onclick="NET.stuTpl()">⬇ Mẫu Excel</button>
 <textarea id="ns_txt" rows="4" style="width:100%;margin-top:6px" placeholder="Nguyễn Văn An, 10A1&#10;Trần Thị Bình, 10A1" oninput="NET.stuPaste()"></textarea></div>
 <div class="fg" style="min-width:260px"><label>② Kiểu mã code</label>
 <div class="row" style="gap:14px;margin-bottom:4px"><label style="font-weight:700"><input type="radio" name="ns_md" value="cont" ${o.mode!=="new"?"checked":""} onchange="NET.genMode()"> ➕ Tiếp mã đã có</label><label style="font-weight:700"><input type="radio" name="ns_md" value="new" ${o.mode==="new"?"checked":""} onchange="NET.genMode()"> 🆕 Tạo mã mới</label></div>
 <div class="muted" id="ns_md_i" style="margin-bottom:4px"></div><div class="row"><span>Ký tự đầu</span><input type="text" id="ns_pre" value="${esc(o.prefix)}" style="width:80px;text-transform:uppercase" oninput="this.dataset.touched=1;NET.genMode()"><span>Số chữ số</span><input type="number" id="ns_dg" value="${o.digits}" min="2" max="8" style="width:64px" oninput="NET.genMode()"><span>Bắt đầu từ</span><input type="number" id="ns_st" value="${o.start}" min="1" style="width:80px" oninput="NET.genPrev()"></div>
 <div class="muted" id="ns_ex" style="margin:4px 0"></div>
 <label>Mật khẩu ban đầu</label><div class="row"><select id="ns_pt"><option value="mix" ${o.pwtype==="mix"?"selected":""}>chữ + số (khó đoán)</option><option value="num" ${o.pwtype==="num"?"selected":""}>chỉ số</option></select><span>độ dài</span><input type="number" id="ns_pl" value="${o.pwlen}" min="4" max="12" style="width:64px"></div>
 </div></div>
 <div class="row"><button class="btn" onclick="NET.genDo()">⚙ Tạo mã & mật khẩu</button></div>
 <div id="ns_prev"></div><div id="ns_reg" style="margin-top:16px"></div><div id="ns_srv" style="margin-top:16px"></div>`;NET.genMode();drawReg();srvList()}
N.genPrev=()=>{const p=(G("ns_pre").value||"").toUpperCase(),d=+G("ns_dg").value||4,s=+G("ns_st").value||1;G("ns_ex").textContent=`Ví dụ: ${p}${String(s).padStart(d,"0")}, ${p}${String(s+1).padStart(d,"0")}… (dài ${p.length+d} ký tự)`};
N.stuFile=async f=>{if(!f)return;try{let rows;if(/\.xlsx$/i.test(f.name)){const sh=await xlsxSheets(await f.arrayBuffer());const use=sh.find(x=>!/hướng dẫn/i.test(x.name))||sh[0];rows=use.rows}else rows=(await f.text()).split(/\r?\n/).map(s=>s.split(/[\t;,]/));AS.stu=rowsToStu(rows);toast(`Đã đọc ${AS.stu.length} học sinh`)}catch(e){toast("Không đọc được tệp: "+e.message,"err")}};
N.stuPaste=()=>{AS.stu=parseList(G("ns_txt").value)};
N.stuTpl=()=>download(buildWorkbook([{name:"HocSinh",head:["Họ tên","Lớp"],rows:[["Nguyễn Văn An","10A1"],["Trần Thị Bình","10A1"],["Lê Minh Châu","10A2"]],widths:[28,10]}],[["Hướng dẫn"],["Cột A: Họ tên · Cột B: Lớp. Mỗi học sinh một dòng. Xóa 3 dòng ví dụ rồi nhập danh sách thật."]]),"Mau-danh-sach-hoc-sinh.xlsx");
async function srvList(){const b=G("ns_srv");if(!N.on()||!N.adminKey()){b.innerHTML=`<div class="muted">Chưa kết nối máy chủ (tab 🔌 Kết nối) – vẫn tạo và tải được file, nhưng cần kết nối để học sinh đăng nhập được.</div>`;return}
 b.innerHTML=`<div class="muted">Đang tải danh sách đã cấp…</div>`;
 try{const r=await N.post("students_list",{},true);if(!r.ok){b.innerHTML=`<div class="fb bad">${esc(errTxt(r.error))}</div>`;return}AS.srv=r.items;drawSrv();drawReg();N.genMode()}catch(e){b.innerHTML=`<div class="fb bad">Không kết nối được máy chủ.</div>`}}
function drawSrv(){const b=G("ns_srv"),q=nd(AS.qs||""),L=(AS.srv||[]).filter(x=>!q||nd(x.name+" "+x.code+" "+x.cls).includes(q));
 b.innerHTML=`<h3>🗂 Học sinh đã có mã trên máy chủ (${(AS.srv||[]).length})</h3><div class="row"><input type="text" placeholder="Tìm tên, mã, lớp…" value="${esc(AS.qs||"")}" oninput="AS_qs(this.value)" style="min-width:200px"><button class="btn blue sm" onclick="NET.setPw()">🔑 THAY ĐỔI MẬT KHẨU</button><button class="btn sec sm" onclick="NET.resetClass()">🔄 Đặt lại mật khẩu cả một lớp</button><button class="btn sec sm" onclick="NET.forceAll()">🔒 Bắt tất cả đổi mật khẩu lần đăng nhập tới</button></div><p class="muted" style="margin:6px 0">🔐 Học sinh <b>bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên</b> bằng mật khẩu cấp. Chưa đổi thì máy chủ không ghi nhận kết quả học. Chưa đổi: <b>${(AS.srv||[]).filter(x=>x.must).length}</b>/${(AS.srv||[]).length} học sinh. Đặt lại mật khẩu sẽ bắt đổi lại.</p>
 <div style="max-height:320px;overflow:auto"><table class="t"><tr><th>Mã</th><th>Họ tên</th><th>Lớp</th><th>Mật khẩu</th><th></th></tr>${L.slice(0,300).map(x=>`<tr><td><b>${esc(x.code)}</b></td><td>${esc(x.name)}</td><td>${esc(x.cls)}</td><td>${x.must?`<span style="color:#b45309">⚠ Chưa đổi (mặc định)</span>`:`<span style="color:#15803d">✔ Đã tự đổi</span>`}</td><td><button class="btn sec sm" onclick="NET.reset('${esc(x.code)}')">🔄 Đặt lại mật khẩu</button></td></tr>`).join("")}</table></div>`}
N.forceAll=async()=>{if(!confirm("Bắt TẤT CẢ học sinh đã có mã phải đổi mật khẩu ở lần đăng nhập tới? (dùng cho học sinh cấp mã từ trước khi có chức năng này, hoặc muốn đổi định kỳ)"))return;try{const r=await N.post("students_force",{},true);if(!r||!r.ok)return toast(errTxt(r&&r.error),"err");toast(`✅ Đã yêu cầu ${r.n} học sinh đổi mật khẩu`);srvList()}catch(e){toast("Không kết nối được máy chủ","err")}};
window.AS_qs=v=>{AS.qs=v;drawSrv();const i=document.querySelector("#ns_srv input");if(i){i.focus();i.setSelectionRange(v.length,v.length)}};
N.genDo=async()=>{if(!AS.stu||!AS.stu.length)return toast("Hãy tải danh sách hoặc dán danh sách học sinh trước","err");
 const mode=curMode(),o={prefix:(G("ns_pre").value||"").toUpperCase().replace(/[^A-Z0-9]/g,""),digits:Math.max(2,Math.min(8,+G("ns_dg").value||4)),start:Math.max(1,+G("ns_st").value||1),pwlen:Math.max(4,Math.min(12,+G("ns_pl").value||6)),pwtype:G("ns_pt").value,mode,cont:mode==="cont"};LS.set("kh_net_gen",o);
 const A=allCodes();let n=o.start;if(mode==="cont")n=maxNum(o.prefix).mx+1;
 const used=new Set(A.keys());
 const exist=new Map();A.forEach(x=>{if(x.name)exist.set(nd(x.name)+"|"+nd(x.cls||"—"),x.code)});let dup=0;
 const out=AS.stu.map(s=>{let code=s.code;if(!code){const k=nd(s.name)+"|"+nd(s.cls||"—");if(mode==="cont"&&exist.has(k)){code=exist.get(k);dup++}else{do{code=o.prefix+String(n++).padStart(o.digits,"0")}while(used.has(code));}}used.add(code);return{code,name:s.name,cls:s.cls||"—",pw:genPw(o.pwlen,o.pwtype)}});
 AS.gen=out;regPut(out,false);drawGen(dup);drawReg();N.genMode()};
function drawGen(dup){const g=AS.gen,b=G("ns_prev");
 b.innerHTML=`<h3>③ Đã tạo ${g.length} mã${dup?` <span class="muted">(${dup} học sinh đã có mã nên giữ mã cũ và cấp mật khẩu mới)</span>`:""}</h3>
 <div class="row"><button class="btn" onclick="NET.genSend()">☁ Gửi lên Google Sheet</button><button class="btn blue" onclick="NET.genXlsx()">⬇ Tải Excel (để in)</button><button class="btn warn" onclick="NET.genCards()">🖨 In thẻ đăng nhập</button></div><div id="ns_sm" style="margin:6px 0"></div>
 <div style="max-height:300px;overflow:auto"><table class="t"><tr><th>#</th><th>Mã code</th><th>Họ tên</th><th>Lớp</th><th>Mật khẩu</th></tr>${g.slice(0,400).map((x,i)=>`<tr><td>${i+1}</td><td><b>${esc(x.code)}</b></td><td>${esc(x.name)}</td><td>${esc(x.cls)}</td><td><code>${esc(x.pw)}</code></td></tr>`).join("")}</table></div>`}
N.genSend=async()=>{if(!need())return;const g=AS.gen,m=G("ns_sm");let sent=0;
 try{for(let i=0;i<g.length;i+=60){m.innerHTML=`<div class="muted">Đang gửi ${Math.min(g.length,i+60)}/${g.length}…</div>`;const r=await N.post("students_put",{rows:g.slice(i,i+60)},true);if(!r||!r.ok){m.innerHTML=`<div class="fb bad">${esc(errTxt(r&&r.error))}</div>`;return}sent+=r.n}
  m.innerHTML=`<div class="fb good">✅ Đã gửi ${sent} học sinh lên Google Sheet. Hãy tải file Excel / in thẻ để phát cho học sinh.</div>`;AS.sent=true;regPut(g,true);srvList()}
 catch(e){m.innerHTML=`<div class="fb bad">Gửi chưa xong, kiểm tra mạng rồi thử lại.</div>`}};
const safeName=(s,u)=>{let n=String(s).replace(/[\\\/\?\*\[\]:]/g,"").slice(0,28)||"Lop";let k=n,i=2;while(u.has(k))k=n.slice(0,25)+"_"+i++;u.add(k);return k};
N.genXlsx=(list,tag)=>{const g=list||AS.gen;if(!g||!g.length)return;const u=new Set(["TatCa"]),cl=[...new Set(g.map(x=>x.cls))].sort();
 const mk=(name,L)=>({name,head:["STT","Mã code","Họ tên","Lớp","Mật khẩu"],rows:L.map((x,i)=>[i+1,x.code,x.name,x.cls,x.pw]),widths:[6,14,30,10,14]});
 download(buildWorkbook([mk("TatCa",g),...cl.map(c=>mk(safeName(c,u),g.filter(x=>x.cls===c)))],[["Hướng dẫn"],["Mỗi học sinh một mã code và mật khẩu ban đầu. In từng sheet theo lớp, cắt phát cho học sinh. Học sinh có thể tự đổi mật khẩu sau khi đăng nhập."],["Giữ file này an toàn: mật khẩu không thể xem lại trên máy chủ (chỉ có thể đặt lại)."],["Ô mật khẩu trống / “(đã tự đổi)”: học sinh đã tự đổi mật khẩu hoặc mật khẩu không còn lưu – cần đặt lại nếu quên."]]),`Ma-dang-nhap${tag?"-"+tag:""}-${new Date().toISOString().slice(0,10)}.xlsx`);toast(`✅ Đã tải file mã đăng nhập (${g.length} học sinh)`)};
/* --- sổ mã đã tạo: xuất toàn bộ / chọn lớp --- */
function regRows(){const out=[];allCodes().forEach((x,c)=>{if(!x.name)return;const known=!!x.pw&&(x.must!==false);out.push({code:c,name:x.name,cls:x.cls||"—",pw:known?x.pw:(x.pw||x.must===false?"(đã tự đổi)":""),has:known})});return out.sort((a,b)=>a.cls.localeCompare(b.cls,"vi")||a.code.localeCompare(b.code))}
function drawReg(){const b=G("ns_reg");if(!b)return;const R=regRows(),cl={};R.forEach(x=>cl[x.cls]=(cl[x.cls]||0)+1);const sel=AS.regSel||{},sc=AS.regScope||"all";
 if(!R.length){b.innerHTML=`<h3>📦 Mã đã tạo</h3><div class="muted">Chưa có mã nào. Các mã tạo ở bước ③ sẽ được ghi nhớ tại đây (trên trình duyệt này) để tiếp mã và xuất lại bất cứ lúc nào.</div>`;return}
 b.innerHTML=`<h3>📦 Mã đã tạo – ghi nhớ đến hiện tại (${R.length} học sinh · ${Object.keys(cl).length} lớp)</h3>
 <div class="row" style="gap:16px;margin-bottom:6px"><label style="font-weight:700"><input type="radio" name="ns_sc" value="all" ${sc==="all"?"checked":""} onchange="NET.regScope('all')"> Xuất toàn bộ</label><label style="font-weight:700"><input type="radio" name="ns_sc" value="cls" ${sc==="cls"?"checked":""} onchange="NET.regScope('cls')"> Chọn lớp</label></div>
 <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:8px;${sc==="cls"?"":"opacity:.45;pointer-events:none"}">${Object.keys(cl).sort((a,b)=>a.localeCompare(b,"vi")).map(c=>`<label style="border:1px solid #cbd5e1;border-radius:8px;padding:4px 8px"><input type="checkbox" value="${esc(c)}" ${sel[c]?"checked":""} onchange="NET.regSel(this.value,this.checked)"> ${esc(c)} <span class="muted">(${cl[c]})</span></label>`).join("")}<button class="btn sec sm" onclick="NET.regAll(true)">Chọn hết</button><button class="btn sec sm" onclick="NET.regAll(false)">Bỏ chọn</button></div>
 <div class="row"><button class="btn blue" onclick="NET.regXlsx()">⬇ Tải Excel (${regPick().length})</button><button class="btn warn" onclick="NET.regCards()">🖨 In thẻ đăng nhập</button><button class="btn sec sm" onclick="NET.regClear()">🗑 Xóa sổ ghi nhớ trên máy này</button></div>
 <p class="muted" style="margin:6px 0">Mật khẩu chỉ được lưu ở trình duyệt này (máy chủ chỉ giữ bản mã hóa). Học sinh đã tự đổi mật khẩu sẽ hiện “(đã tự đổi)”.</p>`}
N.regDraw=drawReg;N.regScope=v=>{AS.regScope=v;drawReg()};N.regSel=(c,v)=>{AS.regSel=AS.regSel||{};AS.regSel[c]=v;drawReg()};
function regPick(){const R=regRows();if((AS.regScope||"all")==="all")return R;const s=AS.regSel||{};return R.filter(x=>s[x.cls])}
N.regAll=v=>{AS.regSel={};if(v)regRows().forEach(x=>AS.regSel[x.cls]=true);drawReg()};
N.regXlsx=()=>{const L=regPick();if(!L.length)return toast("Hãy chọn ít nhất một lớp","err");const sc=AS.regScope==="cls"?[...new Set(L.map(x=>x.cls))].join("_").replace(/[^\w\-]/g,""):"toan-bo";N.genXlsx(L,sc)};
N.regCards=()=>{const L=regPick();if(!L.length)return toast("Hãy chọn ít nhất một lớp","err");const ok=L.filter(x=>x.has);if(!ok.length)return toast("Không có học sinh nào còn lưu mật khẩu để in thẻ","err");if(ok.length<L.length)toast(`Bỏ qua ${L.length-ok.length} học sinh đã tự đổi mật khẩu`);N.genCards(ok)};
N.regClear=()=>{if(confirm("Xóa sổ ghi nhớ mật khẩu đã tạo trên máy này? Mã trên máy chủ không bị ảnh hưởng, nhưng sẽ không xuất lại được mật khẩu cũ.")){LS.set(REGK,{});drawReg();N.genMode()}};
N.genCards=(list)=>{const g=list||AS.gen;if(!g||!g.length)return;const url=location.origin+location.pathname.replace(/[^\/]*$/,"");
 const cards=g.map(x=>`<div class="c"><div class="h">HỆ THỐNG TỰ HỌC KHTN &amp; SINH HỌC</div><div class="u">${esc(url)}</div><div class="n">${esc(x.name)}</div><div class="k">Lớp ${esc(x.cls)}</div><table><tr><td>Mã code</td><td><b>${esc(x.code)}</b></td></tr><tr><td>Mật khẩu</td><td><b>${esc(x.pw)}</b></td></tr></table><div class="f">Con có thể đổi mật khẩu sau khi đăng nhập. Quên mật khẩu, nhờ thầy/cô cấp lại.</div></div>`).join("");
 const html=`<!doctype html><meta charset="utf-8"><title>Thẻ đăng nhập</title><style>@page{size:A4;margin:8mm}body{font-family:Arial,sans-serif;margin:0}.g{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.c{border:1.5px dashed #444;border-radius:8px;padding:8px 10px;height:62mm;box-sizing:border-box;page-break-inside:avoid;overflow:hidden}.h{font-weight:700;color:#15803d;font-size:11pt}.u{font-size:8.5pt;color:#555;word-break:break-all}.n{font-size:14pt;font-weight:700;margin-top:6px}.k{font-size:10.5pt;margin-bottom:4px}table{border-collapse:collapse;width:100%}td{border:1px solid #999;padding:4px 8px;font-size:12pt}td:first-child{width:30%;background:#f1f5f9}.f{font-size:8pt;color:#666;margin-top:4px}@media screen{body{background:#eee;padding:10px}.c{background:#fff}}</style><div class="g">${cards}</div><script>onload=()=>setTimeout(()=>print(),400)<\/script>`;
 const w=window.open(URL.createObjectURL(new Blob([html],{type:"text/html"})),"_blank");if(!w){download(new Blob([html],{type:"text/html"}),"The-dang-nhap.html");toast("Trình duyệt chặn cửa sổ in – đã tải file The-dang-nhap.html, mở file rồi in")}};
N.reset=async code=>{if(!need())return;const x=(AS.srv||[]).find(s=>s.code===code);if(!x)return;const o=LS.get("kh_net_gen",{pwlen:6,pwtype:"mix"}),pw=genPw(o.pwlen||6,o.pwtype||"mix");
 try{const r=await N.post("student_reset",{code,pw},true);if(!r||!r.ok)return toast(errTxt(r&&r.error),"err");AS.last=[{code:x.code,name:x.name,cls:x.cls,pw}];regPut(AS.last,true);
  modal(`<h3>🔄 Đã đặt lại mật khẩu</h3><p><b>${esc(x.name)}</b> · lớp ${esc(x.cls)}</p><table class="t"><tr><td>Mã code</td><td><b>${esc(x.code)}</b></td></tr><tr><td>Mật khẩu mới</td><td><b style="font-size:20px">${esc(pw)}</b></td></tr></table><p class="muted">Ghi lại hoặc in ngay – mật khẩu không xem lại được.</p><div class="row"><button class="btn warn" onclick="NET.genCards(AS_last())">🖨 In thẻ</button><button class="btn" onclick="closeModal()">Đóng</button></div>`)}catch(e){toast("Không kết nối được máy chủ","err")}};
window.AS_last=()=>AS.last;
N.setPw=()=>{if(!need())return;const cnt={};(AS.srv||[]).forEach(x=>cnt[x.cls]=(cnt[x.cls]||0)+1);const cl=Object.keys(cnt).sort();
 modal(`<h3>🔑 Thay đổi mật khẩu theo lớp</h3><div class="row" style="margin:6px 0"><b>Chọn lớp:</b><button class="btn sec sm" onclick="document.querySelectorAll('.spw_c').forEach(c=>c.checked=true)">Chọn tất cả</button><button class="btn sec sm" onclick="document.querySelectorAll('.spw_c').forEach(c=>c.checked=false)">Bỏ chọn</button></div>
 <div style="max-height:200px;overflow:auto;border:1px solid #ddd;border-radius:8px;padding:8px;margin-bottom:8px">${cl.map(c=>`<label style="display:inline-block;min-width:150px;margin:2px 8px 2px 0"><input type="checkbox" class="spw_c" value="${esc(c)}"> ${esc(c)} <span class="muted">(${cnt[c]})</span></label>`).join("")||'<span class="muted">Chưa có học sinh.</span>'}</div>
 <div class="fg"><label>Mật khẩu mới (chỉ chữ cái không dấu và số, 4–20 ký tự)</label><input type="text" id="spw_pw" maxlength="20" autocomplete="off" style="width:100%" oninput="this.value=this.value.replace(/[^A-Za-z0-9]/g,'')" placeholder="Ví dụ: 123456 hoặc Sinh2026"></div>
 <label style="display:block;margin:8px 0"><input type="checkbox" id="spw_must" checked> Yêu cầu học sinh đổi mật khẩu ở lần đăng nhập đầu tiên</label>
 <p class="muted">Tất cả học sinh trong các lớp đã chọn sẽ dùng chung mật khẩu này. Mật khẩu cũ không còn dùng được.</p>
 <div class="row"><button class="btn" onclick="NET.setPwDo()">✔ Đổi mật khẩu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
N.setPwDo=async()=>{const classes=[...document.querySelectorAll(".spw_c:checked")].map(c=>c.value),pw=G("spw_pw").value,must=G("spw_must").checked;
 if(!classes.length)return toast("Hãy tích chọn ít nhất một lớp","err");if(!/^[A-Za-z0-9]{4,20}$/.test(pw))return toast("Mật khẩu chỉ gồm chữ cái không dấu và số, từ 4 đến 20 ký tự","err");
 const L=(AS.srv||[]).filter(x=>classes.includes(x.cls));if(!confirm(`Đặt mật khẩu "${pw}" cho ${L.length} học sinh (${classes.join(", ")})?${must?"\nHọc sinh sẽ phải đổi mật khẩu ở lần đăng nhập đầu.":"\nHọc sinh KHÔNG bị bắt đổi mật khẩu."}`))return;
 try{const r=await N.post("students_setpw",{classes,pw,must},true);if(!r||!r.ok)return toast(r&&r.error==="pwfmt"?"Mật khẩu chỉ gồm chữ cái không dấu và số (4–20 ký tự)":errTxt(r&&r.error),"err");regPut(L.map(x=>({...x,pw})),true);closeModal();toast(`✅ Đã đổi mật khẩu cho ${r.n} học sinh`);srvList()}catch(e){toast("Không kết nối được máy chủ","err")}};
N.resetClass=()=>{if(!need())return;const cl=[...new Set((AS.srv||[]).map(x=>x.cls))].sort();modal(`<h3>🔄 Đặt lại mật khẩu cả lớp</h3><select id="rc_cls" style="width:100%;margin:8px 0">${cl.map(c=>`<option>${esc(c)}</option>`).join("")}</select><div class="row"><button class="btn" onclick="NET.resetClassDo()">Đặt lại</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
N.resetClassDo=async()=>{const c=G("rc_cls").value,L=(AS.srv||[]).filter(x=>x.cls===c);if(!confirm(`Đặt lại mật khẩu cho ${L.length} học sinh lớp ${c}? Mật khẩu cũ sẽ không dùng được nữa.`))return;
 const o=LS.get("kh_net_gen",{pwlen:6,pwtype:"mix"}),g=L.map(x=>({...x,pw:genPw(o.pwlen||6,o.pwtype||"mix")}));
 try{for(const x of g){const r=await N.post("student_reset",{code:x.code,pw:x.pw},true);if(!r||!r.ok)throw new Error(r&&r.error)}regPut(g,true);AS.gen=g;closeModal();AS.tab="s";N.admin();drawGen(0);toast(`✅ Đã đặt lại mật khẩu ${g.length} học sinh – tải file hoặc in thẻ ngay`)}catch(e){toast("Chưa xong: "+(e.message||e),"err")}};

/* --- 3. Báo cáo & độ tin cậy --- */
function tabRep(){G("nadm").innerHTML=`<div class="fb info">Báo cáo tổng hợp từ Google Sheet: thời lượng <b>học</b> và <b>ôn tập</b> được tính theo thời gian <i>thực sự có thao tác</i> (tab đang mở, có bấm/gõ/cuộn), cùng kết quả luyện tập và kiểm tra. Cột <b>Độ tin cậy</b> cho biết dữ liệu có đáng tin hay không.</div>
 <div class="row"><button class="btn" onclick="NET.repLoad()">🔄 Cập nhật báo cáo</button><select id="rp_cls" onchange="AS.repCls=this.value;NET.repDraw()"><option value="">Tất cả lớp</option></select><button class="btn blue sm" onclick="NET.repXlsx()">⬇ Xuất Excel</button></div>
 <details style="margin:8px 0"><summary style="cursor:pointer;font-weight:700">Độ tin cậy được tính thế nào?</summary><ul style="line-height:1.6"><li><b>Tự nhập tên</b> (không dùng mã code): trừ điểm, vì ai cũng có thể nhập tên người khác.</li><li><b>Mở trang lâu nhưng ít thao tác</b>: thời gian mở trang nhiều mà ít bấm/cuộn.</li><li><b>Trả lời luyện tập quá nhanh</b>: trung vị dưới 2,5 giây mỗi câu (nghi đoán mò).</li><li><b>Bài kiểm tra làm quá nhanh</b> hoặc <b>rời màn hình nhiều lần</b>.</li><li><b>Điểm kiểm tra cao hơn nhiều so với luyện tập</b>, hoặc điểm cao nhưng gần như chưa học.</li><li><b>Vi phạm quy chế thi online</b>; <b>dùng chung thiết bị</b> với nhiều tên.</li></ul><p class="muted">≥ 75: Tin cậy · 50–74: Cần xem lại · dưới 50: Nghi vấn. Đây là gợi ý để thầy/cô xem xét, không phải kết luận gian lận. Số liệu do trình duyệt của học sinh gửi nên không tuyệt đối; điểm thi online được chấm tại máy chủ nên đáng tin hơn.</p></details><div id="rp_box"><div class="muted">Bấm “Cập nhật báo cáo”.</div></div>`;if(AS.rep)N.repDraw()}
N.repLoad=async()=>{if(!need())return;G("rp_box").innerHTML=`<div class="muted">Đang tổng hợp…</div>`;try{const r=await N.post("report",{},true);if(!r||!r.ok){G("rp_box").innerHTML=`<div class="fb bad">${esc(errTxt(r&&r.error))}</div>`;return}AS.rep=r;N.repDraw()}catch(e){G("rp_box").innerHTML=`<div class="fb bad">Không kết nối được máy chủ.</div>`}};
N.repDraw=()=>{const r=AS.rep;if(!r)return;const cl=[...new Set(r.rows.map(x=>x[1]))].sort(),sel=G("rp_cls");if(sel&&sel.options.length<=1){cl.forEach(c=>{const o=document.createElement("option");o.textContent=c;sel.append(o)});sel.value=AS.repCls||""}
 const L=r.rows.filter(x=>!AS.repCls||x[1]===AS.repCls),col={"Tin cậy":"#15803d","Cần xem lại":"#b45309","Nghi vấn":"#b91c1c"};
 const sum=["Tin cậy","Cần xem lại","Nghi vấn"].map(k=>`<span style="color:${col[k]};font-weight:700">${k}: ${L.filter(x=>x[15]===k).length}</span>`).join(" · ");
 G("rp_box").innerHTML=`<div style="margin:6px 0">${L.length} học sinh · ${sum} <span class="muted">· cập nhật ${ts(r.at)}</span></div><div style="overflow:auto;max-height:520px"><table class="t"><tr>${r.head.map((h,i)=>`<th class="${(i>=3&&i<=4)||(i>=6&&i<=14)?"n":""}">${esc(h)}</th>`).join("")}</tr>${L.map(x=>`<tr>${x.map((v,i)=>`<td class="${(i>=3&&i<=4)||(i>=6&&i<=14)?"n":""}" ${i===15?`style="color:${col[v]||"inherit"};font-weight:700"`:""}>${esc(v)}</td>`).join("")}</tr>`).join("")}</table></div>`};
N.repXlsx=()=>{const r=AS.rep;if(!r)return toast("Hãy cập nhật báo cáo trước","err");const L=r.rows.filter(x=>!AS.repCls||x[1]===AS.repCls);download(buildWorkbook([{name:"BaoCao",head:r.head,rows:L,widths:[26,8,12,10,12,18,10,12,12,14,12,12,10,10,14,14,60]}],[["Hướng dẫn"],["Báo cáo thời lượng học, ôn tập, kết quả và độ tin cậy từng học sinh."]]),`Bao-cao-hoc-tap-${new Date().toISOString().slice(0,10)}.xlsx`)};

/* --- 4. Thi online (danh sách + kết quả) --- */
function tabExam(){G("nadm").innerHTML=`<div class="fb info">Bài thi online được tạo từ <b>📝 RA ĐỀ KIỂM TRA</b> (sau khi chọn câu, bấm <b>🌐 XUẤT BÀI THI ONLINE</b>). Học sinh phải đăng nhập bằng mã code; bài được chấm tại máy chủ. Mỗi lần học sinh rời màn hình được ghi lại; quá số lần cho phép thì bài tự đóng và ghi chú “vi phạm quy chế thi”.</div>
 <div class="row"><button class="btn" onclick="NET.exLoad()">🔄 Tải danh sách bài thi</button></div><div id="ex_box"></div><div id="ex_res" style="margin-top:12px"></div>`;if(AS.exams)drawEx()}
N.exLoad=async()=>{if(!need())return;try{const r=await N.post("exam_list");if(!r.ok)return toast(errTxt(r.error),"err");AS.exams=r;drawEx()}catch(e){toast("Không kết nối được máy chủ","err")}};
function drawEx(){const r=AS.exams;G("ex_box").innerHTML=r.items.length?`<table class="t"><tr><th>Bài thi</th><th>Bắt đầu</th><th>Kết thúc</th><th class="n">Phút</th><th class="n">Rời màn hình</th><th></th></tr>${r.items.map(x=>`<tr><td><b>${esc(x.title)}</b></td><td>${ts(x.start)}</td><td>${ts(x.end)}</td><td class="n">${x.mins}</td><td class="n">≤ ${x.maxLeave}</td><td><button class="btn sm" onclick="NET.exRes('${esc(x.id)}')">Xem kết quả</button> <button class="btn sec sm" onclick="NET.exLink('${esc(x.id)}')">🔗 Link</button> <button class="btn sec sm" onclick="NET.exClose('${esc(x.id)}')">Đóng bài</button></td></tr>`).join("")}</table>`:`<div class="empty">Chưa có bài thi online nào đang mở.</div>`}
N.examLink=id=>location.origin+location.pathname.replace(/[^\/]*$/,"")+"?thi="+encodeURIComponent(id);
N.copyLink=elId=>{const e=G(elId);if(!e)return;e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast("✅ Đã sao chép link"),()=>{document.execCommand("copy");toast("✅ Đã sao chép link")})}catch(x){document.execCommand("copy");toast("✅ Đã sao chép link")}};
N.exLink=id=>modal(`<h3>🔗 Link bài thi</h3><div class="row"><input type="text" id="xl_link" readonly style="flex:1;min-width:240px" value="${esc(N.examLink(id))}" onfocus="this.select()"><button class="btn sm" onclick="NET.copyLink('xl_link')">📋 Sao chép</button></div><div class="muted" style="margin-top:6px">Link chỉ vào làm được trong khung giờ đã đặt cho bài thi; muốn gia hạn hãy tạo lại bài thi với thời gian mới.</div><div class="row"><button class="btn sec" onclick="closeModal()">Đóng</button></div>`);
N.exClose=async id=>{if(!confirm("Đóng bài thi này? Học sinh sẽ không thấy và không vào làm được nữa (kết quả đã nộp vẫn còn trong Sheet)."))return;const r=await N.post("exam_close",{id,open:false},true);if(r&&r.ok){toast("Đã đóng bài thi");N.exLoad()}};
N.exRes=async id=>{try{const r=await N.post("exam_results",{id},true);if(!r.ok)return toast(errTxt(r.error),"err");AS.res=r.items;const L=r.items.slice().sort((a,b)=>String(a.cls).localeCompare(b.cls)||String(a.name).localeCompare(b.name));
 G("ex_res").innerHTML=`<h3>Kết quả (${L.length} lượt)</h3><div style="overflow:auto;max-height:420px"><table class="t"><tr><th>Họ tên</th><th>Lớp</th><th>Mã</th><th class="n">Điểm</th><th class="n">Giây làm</th><th class="n">Rời màn hình</th><th>Ghi chú</th></tr>${L.map(x=>`<tr style="${/VI PHẠM/.test(x.note||"")?"background:#fee2e2":""}"><td>${esc(x.name)}</td><td>${esc(x.cls)}</td><td>${esc(x.code||"(tự nhập)")}</td><td class="n"><b>${x.submitted?esc(x.score):"—"}</b></td><td class="n">${esc(x.sec)}</td><td class="n">${esc(x.leave)}</td><td>${x.submitted?esc(x.note||""):"<i>Chưa nộp</i>"}</td></tr>`).join("")}</table></div><button class="btn blue sm" style="margin-top:6px" onclick="NET.exXlsx('${esc(id)}')">⬇ Xuất Excel</button>`}catch(e){toast("Không kết nối được máy chủ","err")}};
N.exXlsx=id=>{const L=(AS.res||[]);download(buildWorkbook([{name:"KetQua",head:["Họ tên","Lớp","Mã","Điểm","Giây làm","Rời màn hình","Ghi chú"],rows:L.map(x=>[x.name,x.cls,x.code||"(tự nhập)",x.submitted?x.score:"",x.sec,x.leave,x.submitted?x.note:"Chưa nộp"]),widths:[26,8,12,8,10,12,60]}],[["Hướng dẫn"],["Kết quả bài thi online."]]),`Ket-qua-thi-${id}.xlsx`)};

/* ---------- THI ONLINE: giáo viên xuất đề ---------- */
const pad2=n=>String(n).padStart(2,"0");
const dtl=t=>{const d=new Date(t);return `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`};
let pendingQs=null;
N.exportExam=(qs,opt)=>{opt=opt||{};if(!qs||!qs.length)return toast("Hãy chọn câu hỏi cho đề trước","err");if(!N.on())return toast("Cần kết nối Google Sheets trước (tab ☁ Kết nối).","err");if(!N.adminKey())return toast("Chưa nhập khóa quản trị ở tab ☁ Kết nối.","err");
 pendingQs=qs;const mc=qs.filter(q=>q.type==="mc").length,sa=qs.filter(q=>q.type==="sa").length,tf=qs.length-mc-sa,t0=Math.ceil(Date.now()/600000)*600000;
 let title="";try{title=exTitle()+" – "+gName(EX.g)}catch(e){}let mins=45;try{mins=EX.time||45}catch(e){}if(opt.title)title=opt.title;if(opt.mins)mins=opt.mins;
 modal(`<h3>🌐 Xuất bài thi online</h3><p class="muted">${qs.length} câu (${mc} trắc nghiệm, ${tf} đúng/sai${sa?`, ${sa} trả lời ngắn`:""}). Câu hỏi và đáp án được lưu trên Google Sheet; học sinh chỉ nhận câu hỏi, đáp án được chấm tại máy chủ.</p>
 <div class="fg"><label>Tên bài thi</label><input type="text" id="xo_t" style="width:100%" value="${esc(title)}"></div>
 <div class="row" style="gap:12px"><div class="fg"><label>Thời gian bắt đầu</label><input type="datetime-local" id="xo_s" value="${dtl(t0)}"></div><div class="fg"><label>Thời gian kết thúc (đóng bài)</label><input type="datetime-local" id="xo_e" value="${dtl(t0+86400000)}"></div><div class="fg"><label>Thời lượng làm bài (phút)</label><input type="number" id="xo_m" min="1" max="240" value="${mins}" style="width:90px"></div></div>
 <div class="row" style="gap:12px"><div class="fg"><label>Số lần rời màn hình cho phép</label><input type="number" id="xo_l" min="0" max="10" value="3" style="width:90px"></div></div>
 <div class="fg"><label><input type="checkbox" id="xo_sc" checked> Cho học sinh xem điểm ngay sau khi nộp</label><br><label><input type="checkbox" id="xo_nl" checked> Bắt buộc đăng nhập bằng mã code (khuyên dùng)</label></div>
 <div class="fb hint">Quá số lần rời màn hình cho phép, bài thi tự đóng, vẫn chấm phần đã làm và ghi chú <b>“vi phạm quy chế thi”</b>. Học sinh vào lại sẽ tính tiếp thời gian còn lại, không được làm lại.</div>
 <div class="row"><button class="btn" id="xo_b" onclick="NET.exportDo()">🚀 Xuất bài thi</button><button class="btn sec" onclick="closeModal()">Hủy</button></div><div id="xo_m2"></div>`)};
N.exportDo=async()=>{const qs=pendingQs;if(!qs)return;const s=new Date(G("xo_s").value).getTime(),e=new Date(G("xo_e").value).getTime(),m=+G("xo_m").value||45,lv=Math.max(0,+G("xo_l").value||0);
 if(!s||!e||e<=s)return toast("Thời gian bắt đầu/kết thúc chưa hợp lệ","err");if(e<Date.now())return toast("Thời gian kết thúc đã qua","err");
 const id="x"+Date.now().toString(36),ex={id,title:G("xo_t").value.trim()||"Bài kiểm tra",start:s,end:e,mins:m,maxLeave:lv,showScore:G("xo_sc").checked,needLogin:G("xo_nl").checked,questions:qs.map(q=>q.type==="mc"?{type:"mc",question:q.question,options:q.options,answer:q.answer}:q.type==="sa"?{type:"sa",question:q.question,answer:q.answer,grid:!!q.grid}:{type:"tf",question:q.question,items:q.items.map(i=>({text:i.text,answer:!!i.answer}))})};
 const b=G("xo_b");b.disabled=true;b.textContent="Đang xuất…";
 try{const r=await N.post("exam_put",{exam:ex},true);if(!r||!r.ok){G("xo_m2").innerHTML=`<div class="fb bad">${esc(errTxt(r&&r.error))}</div>`;b.disabled=false;b.textContent="🚀 Xuất bài thi";return}
  const url=N.examLink(id);
  modal(`<h3>✅ Đã tạo đề thi online</h3><p><b>${esc(ex.title)}</b><br>${ts(s)} → ${ts(e)} · ${m} phút · rời màn hình tối đa ${lv} lần</p><div class="fb good"><b>🔗 Link giao cho học sinh</b> (chỉ vào được từ <b>${ts(s)}</b> đến <b>${ts(e)}</b>):<div class="row" style="margin-top:6px"><input type="text" id="xo_link" readonly style="flex:1;min-width:240px" value="${esc(url)}" onfocus="this.select()"><button class="btn sm" onclick="NET.copyLink('xo_link')">📋 Sao chép link</button></div></div><div class="fb info">Học sinh mở link, đăng nhập bằng mã code (nếu bắt buộc) rồi làm bài. Mỗi em nhận <b>thứ tự câu và đáp án A–D khác nhau</b>. Ngoài khung giờ trên, link báo “chưa đến giờ” hoặc “đã đóng”. Xem kết quả ở <b>☁ Kết nối → 🌐 Thi online</b>.</div><div class="row"><button class="btn" onclick="closeModal();go({name:'adm',adm:'net'});NET.tab('e')">Xem bài thi</button><button class="btn sec" onclick="closeModal()">Đóng</button></div>`)}
 catch(err){G("xo_m2").innerHTML=`<div class="fb bad">Không kết nối được máy chủ.</div>`;b.disabled=false;b.textContent="🚀 Xuất bài thi"}};

/* ---------- THI ONLINE: học sinh ---------- */
let X=null;
N.busy=()=>!!X&&!X.done;
N.home=async()=>{const m=G("main"),s=stu();
 m.innerHTML=`<div class="card"><h2>🌐 Thi online</h2><div id="xh"><div class="muted">Đang tải danh sách bài thi…</div></div></div>`;
 if(!s||!s.name){G("xh").innerHTML=`<div class="fb hint">Con cần đăng nhập (bằng mã code) trước khi làm bài thi.</div><button class="btn" onclick="stuForm()">Đăng nhập</button>`;return}
 try{const r=await N.post("exam_list");if(!r.ok){G("xh").innerHTML=`<div class="fb bad">${esc(errTxt(r.error))}</div>`;return}
  const off=r.now-Date.now(),now=Date.now()+off;
  G("xh").innerHTML=(s.code?`<div style="margin-bottom:8px">👤 <b>${esc(s.name)}</b> · ${esc(s.class)} · mã <b>${esc(s.code)}</b></div>`:`<div class="fb hint">Con đang vào bằng tên, lớp (chưa xác thực). Bài thi yêu cầu mã code sẽ không mở được.</div>`)+
  (N.thiBanner(r.items)+(r.items.length?r.items.slice().sort((a,b)=>(b.id===window.__thi)-(a.id===window.__thi)).map(x=>{const st=now<x.start?"early":now>x.end?"closed":"open";return `<div class="qbox" style="margin-bottom:10px;${x.id===window.__thi?"border:2px solid #16a34a;":""}"><div class="qt"><b>${esc(x.title)}</b>${x.id===window.__thi?" <span class=\"pill\">🔗 Bài thi được giao</span>":""}</div><div class="muted">Mở: ${ts(x.start)} → ${ts(x.end)} · Thời gian làm bài: <b>${x.mins} phút</b> · Cho phép rời màn hình tối đa <b>${x.maxLeave}</b> lần</div>
   <div style="margin-top:8px">${st==="open"?`<button class="btn" onclick="NET.examGo('${esc(x.id)}')">▶ Vào thi</button>`:st==="early"?`<span class="pill">⏳ Chưa đến giờ</span>`:`<span class="pill">🔒 Đã đóng</span>`}</div></div>`}).join(""):`<div class="empty">Hiện chưa có bài thi online nào.</div>`))}
 catch(e){G("xh").innerHTML=`<div class="fb bad">Không kết nối được máy chủ. Con kiểm tra mạng rồi thử lại nhé.</div>`}};
N.thiBanner=items=>{const t=window.__thi;if(!t)return"";return items.some(x=>x.id===t)?`<div class="fb good" style="margin-bottom:8px">🔗 Con đang mở bài thi được thầy/cô giao qua link (ở đầu danh sách). Đăng nhập rồi bấm <b>▶ Vào thi</b> khi đến giờ.</div>`:`<div class="fb bad" style="margin-bottom:8px">🔒 Link bài thi này không còn hiệu lực: bài thi không tồn tại hoặc đã đóng. Con hỏi lại thầy/cô nhé.</div>`};
N.examGo=id=>{window.__xid=id;modal(`<h3>📋 Quy chế làm bài</h3><ul style="line-height:1.7"><li>Bài thi có <b>giới hạn thời gian</b>; hết giờ hệ thống tự nộp.</li><li><b>Không rời khỏi màn hình bài thi</b> (chuyển tab, chuyển ứng dụng, mở cửa sổ khác để tra cứu). Mỗi lần rời được ghi lại.</li><li>Rời quá số lần cho phép, bài thi <b>tự đóng</b> và ghi chú <b>vi phạm quy chế thi</b>.</li><li>Nếu bị mất mạng hoặc tải lại trang, con vào lại để làm tiếp, thời gian vẫn trôi.</li><li>Mỗi học sinh chỉ làm <b>một lần</b>.</li></ul><div class="row"><button class="btn" onclick="NET.examBegin()">Tôi đã hiểu – Bắt đầu làm bài</button><button class="btn sec" onclick="closeModal()">Để sau</button></div>`)};
N.examBegin=async()=>{const id=window.__xid;closeModal();
 try{const r=await N.post("exam_start",{id});if(!r||!r.ok){toast(errTxt(r&&r.error)+(r&&r.start?" ("+ts(r.start)+")":""),"err");return}
  const sv=LS.get("kh_xans_"+id,null);
  X={id,title:r.title,qs:r.questions,off:r.now-Date.now(),end:r.endAt,max:r.maxLeave,viol:r.violations||0,am:[],at:[],as:[],done:false,away:false,began:r.began};
  if(sv&&sv.began===r.began){X.am=sv.am||[];X.at=sv.at||[];X.as=sv.as||[]}
  window.NET_EXAM=true;N.endSeg();xRender();xListen()}
 catch(e){toast("Không kết nối được máy chủ","err")}};
const xNow=()=>Date.now()+X.off;
function xRender(){const t=X,n=t.qs.length;let h=`<div id="clock"><div class="ck1">⏱ <span id="xclk">--:--</span><span>· Đã làm <b id="xdn">0</b>/${n}</span><span class="pill" id="xvl" title="Số lần rời màn hình">⚠ Rời màn hình: ${t.viol}/${t.max}</span><button class="btn sm sec" style="margin-left:auto" onclick="NET.xSheet()" title="Tích đáp án trên phiếu trả lời">🧾 Phiếu trả lời</button><button class="btn sm warn" onclick="NET.xSubmit()">📩 Nộp bài</button></div><div class="qstrip">${t.qs.map((_,k)=>`<span class="qd" id="xqd${k}" onclick="NET.xJump(${k})">${k+1}</span>`).join("")}</div></div><h3>${esc(t.title)}</h3><div style="user-select:none;-webkit-user-select:none">`;
 let a=0,b=0;h+=t.qs.map((q,k)=>{if(q.type==="sa"&&q.grid)return `<div class="qbox" id="xq${k}" style="margin-bottom:10px"><div class="qn">Câu ${k+1} (trả lời ngắn)</div><div class="qt">${esc(q.question)}</div>${N.saGrid(k,t.as[k]||"")}<div class="muted" style="font-size:12px;margin-top:4px">Điền vào 6 ô: 3 ô phần nguyên · ô dấu phẩy · 2 ô phần thập phân (làm tròn 2 chữ số sau dấu phẩy). Số âm: ghi dấu − ở ô đầu.</div></div>`;if(q.type==="sa")return `<div class="qbox" id="xq${k}" style="margin-bottom:10px"><div class="qn">Câu ${k+1} (trả lời ngắn)</div><div class="qt">${esc(q.question)}</div><input type="text" autocomplete="off" inputmode="text" style="width:100%;max-width:360px;font-size:18px;padding:8px;border:2px solid #cbd5e1;border-radius:8px" placeholder="Nhập đáp án" value="${esc(t.as[k]||"")}" oninput="NET.xSa(${k},this.value)"><div class="muted" style="font-size:12px;margin-top:4px">Ghi ngắn gọn (số hoặc từ). Số thập phân dùng dấu chấm hoặc dấu phẩy đều được.</div></div>`;if(q.type==="mc")return `<div class="qbox" id="xq${k}" style="margin-bottom:10px"><div class="qn">Câu ${k+1}</div><div class="qt">${esc(q.question)}</div>${q.options.map((o,i)=>`<button class="opt ${t.am[k]===i?"sel":""}" onclick="NET.xPick(${k},${i})"><b>${L[i]}</b><span>${esc(o)}</span></button>`).join("")}</div>`;
  return `<div class="qbox" id="xq${k}" style="margin-bottom:10px"><div class="qn">Câu ${k+1} (đúng/sai)</div><div class="qt">${esc(q.question)}</div><table class="tf"><tr><th>Mệnh đề</th><th class="c">Đúng</th><th class="c">Sai</th></tr>${q.items.map((it,i)=>`<tr><td>${AB[i]}) ${esc(it.text)}</td><td class="c"><input type="radio" name="xt${k}_${i}" ${t.at[k]?.[i]===true?"checked":""} onchange="NET.xTf(${k},${i},true)"></td><td class="c"><input type="radio" name="xt${k}_${i}" ${t.at[k]?.[i]===false?"checked":""} onchange="NET.xTf(${k},${i},false)"></td></tr>`).join("")}</table></div>`}).join("");
 h+=`</div><button class="btn" style="font-size:18px;padding:12px 26px" onclick="NET.xSubmit()">📩 Nộp bài</button>`;
 G("main").innerHTML=`<div class="card">${h}</div>`;if(window.toFirstQ)toFirstQ("xq0");else scrollTo(0,0);xMark();xTick()}
const xAns=()=>({q:X.qs.map((q,k)=>q.type==="mc"?(X.am[k]==null?null:X.am[k]):q.type==="sa"?((X.as[k]||"").trim()||null):q.items.map((_,i)=>X.at[k]?.[i]==null?null:X.at[k][i]))});
function xSave(){LS.set("kh_xans_"+X.id,{began:X.began,am:X.am,at:X.at,as:X.as})}
N.saGrid=(k,v)=>{const m=String(v||"").match(/^(-?)(\d*)(?:,(\d*))?$/),neg=!!(m&&m[1]),iv=m?m[2].split("").slice(neg?-2:-3):[],dv=m&&m[3]?m[3].split(""):[];while(iv.length<(neg?2:3))iv.unshift("");if(neg)iv.unshift("-");const cs=[iv[0],iv[1],iv[2],",",dv[0]||"",dv[1]||""];
 return `<div id="sg${k}" style="display:flex;gap:0;margin-top:6px">${cs.map((c,j)=>j===3?`<span style="display:inline-block;width:42px;height:48px;line-height:48px;text-align:center;font-size:26px;font-weight:700;border:2px solid #111;margin-right:-2px">,</span>`:`<input type="text" inputmode="${j===0?"text":"numeric"}" maxlength="1" data-g="${j}" value="${esc(c)}" autocomplete="off" style="width:42px;height:48px;text-align:center;font-size:26px;font-weight:700;border:2px solid #111;border-radius:0;margin-right:-2px;padding:0;color:#b91c1c" oninput="NET.xSg(${k},this)" onkeydown="NET.xSgK(event,this)">`).join("")}</div>`};
N.xSg=(k,el)=>{const j=+el.dataset.g,re=j===0?/[^0-9\-−]/g:/[^0-9]/g;el.value=el.value.replace(re,"").replace("−","-").slice(0,1);const g=document.getElementById("sg"+k),ins=[...g.querySelectorAll("input")].map(i=>i.value),ip=ins.slice(0,3).join(""),dp=ins.slice(3).join("");N.xSa(k,(ip||dp)?ip+(dp?","+dp:""):"");if(el.value){const nx=g.querySelectorAll("input")[[...g.querySelectorAll("input")].indexOf(el)+1];nx&&nx.focus()}};
N.xSgK=(e,el)=>{if(e.key==="Backspace"&&!el.value){const a=[...el.parentNode.querySelectorAll("input")],p=a[a.indexOf(el)-1];p&&p.focus()}};
N.xSa=(k,v)=>{X.as[k]=v;xMark();xSave()};
/* ===== 🧾 PHIẾU TRẢ LỜI (tích đáp án kiểu phiếu TNKQ; đồng bộ với các ô trong đề) ===== */
function xSheetHTML(){const t=X,M="#be185d",LT="ABCDEF",mc=[],tf=[],sa=[];t.qs.forEach((q,k)=>(q.type==="mc"?mc:q.type==="tf"?tf:q.type==="sa"?sa:[]).push(k));
 const bb=(on,js,lab)=>`<span class="xsb${on?" on":""}" onclick="${js}" title="${lab||""}"></span>`;let h="";
 if(mc.length){h+=`<div class="xsh">PHẦN I</div><div class="xsrow">`;for(let s=0;s<mc.length;s+=10){const g=mc.slice(s,s+10),no=Math.max(...g.map(k=>t.qs[k].options.length));h+=`<div class="xsbox"><div class="xsr"><b></b>${LT.slice(0,no).split("").map(l=>`<i>${l}</i>`).join("")}</div>${g.map(k=>`<div class="xsr"><b>${k+1}</b>${t.qs[k].options.map((_,i)=>bb(t.am[k]===i,`NET.xSB('m',${k},${i})`,LT[i])).join("")}</div>`).join("")}</div>`}h+=`</div>`}
 if(tf.length){h+=`<div class="xsh">PHẦN II</div><div class="xsrow">${tf.map(k=>`<div class="xsbox"><div class="xsc">Câu ${k+1}</div><div class="xsr"><b></b><i>Đúng</i><i>Sai</i></div>${t.qs[k].items.map((_,i)=>`<div class="xsr"><b>${"abcdef"[i]})</b>${bb(t.at[k]?.[i]===true,`NET.xSB('t',${k},${i},1)`,"Đúng")}${bb(t.at[k]?.[i]===false,`NET.xSB('t',${k},${i},0)`,"Sai")}</div>`).join("")}</div>`).join("")}</div>`}
 if(sa.length){h+=`<div class="xsh">PHẦN III</div><div class="xsrow">${sa.map(k=>{const v=String(t.as[k]||""),cs=v.split("").slice(0,4);const row=(lab,sym,cols)=>`<div class="xsr"><b>${lab}</b>${[0,1,2,3].map(j=>cols.includes(j)?bb(cs[j]===sym,`NET.xSB('s',${k},${j},'${sym}')`,sym):'<span class="xsb" style="visibility:hidden"></span>').join("")}</div>`;
  return `<div class="xsbox"><div class="xsc">Câu ${k+1}</div>${v.length>4?`<div class="muted" style="font-size:11px;color:#b45309">Phiếu chỉ ghi tối đa 4 ký tự</div>`:""}${row("–","-",[0])}${row(",",",",[1,2])}${[0,1,2,3,4,5,6,7,8,9].map(d=>row(d,String(d),[0,1,2,3])).join("")}</div>`}).join("")}</div>`}
 return h||'<div class="muted">Bài thi chưa có câu để tích.</div>'}
N.xSheet=()=>{if(!X||X.done)return;modal(`<style>.xsh{font-weight:800;margin:10px 0 4px;font-size:16px}.xsrow{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}.xsbox{border:2px solid #be185d;background:#fff;border-radius:4px;padding:6px 8px}.xsr{display:flex;align-items:center;gap:7px;height:30px}.xsr b{width:26px;text-align:right;font-size:14px}.xsr i{width:24px;text-align:center;font-size:12px;color:#be185d;font-style:normal}.xsc{font-weight:800;margin-bottom:2px}.xsb{display:inline-block;width:22px;height:22px;border:2px solid #be185d;border-radius:50%;cursor:pointer;box-sizing:border-box}.xsb.on{background:#be185d}#xsheet{background:#ffe9ec;padding:8px;border-radius:8px}</style><h3>🧾 Phiếu trả lời</h3><div class="muted" style="font-size:13px;margin-bottom:6px">Bấm vào ô tròn để tô đáp án. Kết quả tự đồng bộ với bài làm. Phần III: mỗi cột một ký tự (dấu − chỉ ở cột 1, dấu phẩy ở cột 2 hoặc 3).</div><div id="xsheet" style="max-height:62vh;overflow:auto">${xSheetHTML()}</div><div class="row" style="margin-top:8px"><button class="btn" onclick="closeModal()">Xong</button></div>`,true)};
N.xSB=(ty,k,a,b)=>{if(!X||X.done)return;
 if(ty==="m")N.xPick(k,X.am[k]===a?null:a);
 else if(ty==="t"){const cur=X.at[k]?.[a],nv=b===1,val=cur===nv?null:nv;(X.at[k]=X.at[k]||[])[a]=val;xMark();xSave();const rs=document.querySelectorAll(`input[name="xt${k}_${a}"]`);if(rs.length>1){rs[0].checked=val===true;rs[1].checked=val===false}}
 else{const cs=String(X.as[k]||"").split("").slice(0,4);while(cs.length<4)cs.push("");cs[a]=cs[a]===b?"":b;const v=cs.join("").replace(/\s/g,"");N.xSa(k,v);const g=G("sg"+k);if(g)g.outerHTML=N.saGrid(k,v);else{const inp=document.querySelector(`#xq${k} input[type=text]`);if(inp)inp.value=v}}
 const e=G("xsheet");if(e){const st=e.scrollTop;e.innerHTML=xSheetHTML();e.scrollTop=st}};

function xMark(){let n=0;const st={};X.qs.forEach((q,k)=>{const d=q.type==="mc"?X.am[k]!=null:q.type==="sa"?!!(X.as[k]||"").trim():q.items.every((_,i)=>X.at[k]?.[i]!=null);st["x"+k]=d?2:(q.type==="tf"&&q.items.some((_,i)=>X.at[k]?.[i]!=null)?1:0);G("xqd"+k)?.classList.toggle("done",d);G("xqd"+k)?.classList.toggle("part",st["x"+k]===1);n+=d});if(G("xdn"))G("xdn").textContent=n;if(window.qpSet)qpSet(st)}
N.xJump=k=>G("xq"+k)?.scrollIntoView({behavior:"smooth",block:"center"});
N.xPick=(k,i)=>{X.am[k]=i;document.querySelectorAll(`#xq${k} .opt`).forEach((b,j)=>b.classList.toggle("sel",j===i));xMark();xSave()};
N.xTf=(k,i,v)=>{(X.at[k]=X.at[k]||[])[i]=v;xMark();xSave()};
function xTick(){if(!X||X.done)return;const left=X.end-xNow(),c=G("xclk");if(c){const s=Math.max(0,Math.ceil(left/1000));c.textContent=pad2(Math.floor(s/60))+":"+pad2(s%60);c.style.color=left<60000?"#dc2626":""}if(left<=0)N.xSubmit("time")}
/* theo dõi rời màn hình */
let xTimer=0,xBlurT=0;
function xLeave(){if(!X||X.done||X.away)return;X.away=true;X.viol++;const v=G("xvl");if(v)v.textContent=`⚠ Rời màn hình: ${X.viol}/${X.max}`;
 N.post("exam_violation",{id:X.id,n:X.viol},false,true).catch(()=>{});
 if(X.viol>X.max)N.xSubmit("violation")}
function xBack(){if(!X||X.done||!X.away)return;X.away=false;if(X.viol>X.max)return;
 modal(`<h3>⚠ Cảnh báo rời màn hình</h3><p>Con vừa rời khỏi màn hình bài thi. Đây là lần <b>${X.viol}/${X.max}</b>.</p><p>${X.viol>=X.max?"<b>Nếu con rời màn hình thêm một lần nữa, bài thi sẽ tự đóng</b> và bị ghi chú vi phạm quy chế thi.":`Còn được phép <b>${X.max-X.viol}</b> lần nữa.`}</p><button class="btn" onclick="closeModal()">Tôi đã hiểu, tiếp tục làm bài</button>`)}
function xListen(){const vis=()=>document.hidden?xLeave():xBack(),blur=()=>{clearTimeout(xBlurT);xBlurT=setTimeout(()=>{if(!document.hasFocus())xLeave()},350)},foc=()=>{clearTimeout(xBlurT);if(!document.hidden)xBack()},
 stop=e=>{if(X&&!X.done)e.preventDefault()},bu=e=>{if(X&&!X.done){e.preventDefault();e.returnValue=""}};
 X.h={vis,blur,foc,stop,bu};document.addEventListener("visibilitychange",vis);addEventListener("blur",blur);addEventListener("focus",foc);["copy","cut","paste","contextmenu"].forEach(ev=>document.addEventListener(ev,stop));addEventListener("beforeunload",bu);
 xTimer=setInterval(xTick,1000)}
function xUnlisten(){if(!X||!X.h)return;const h=X.h;document.removeEventListener("visibilitychange",h.vis);removeEventListener("blur",h.blur);removeEventListener("focus",h.foc);["copy","cut","paste","contextmenu"].forEach(ev=>document.removeEventListener(ev,h.stop));removeEventListener("beforeunload",h.bu);clearInterval(xTimer);clearTimeout(xBlurT)}
N.xSubmit=async reason=>{if(!X||X.done||X.sending)return;
 if(!reason){const un=X.qs.filter((q,k)=>q.type==="mc"?X.am[k]==null:q.type==="sa"?!(X.as[k]||"").trim():!q.items.every((_,i)=>X.at[k]?.[i]!=null)).length;if(un&&!confirm(`Con còn ${un} câu chưa làm xong. Vẫn nộp bài?`))return}
 X.sending=true;closeModal();
 try{const r=await N.post("exam_submit",{id:X.id,answers:xAns(),violations:X.viol,reason:reason||""},false,true);
  if(!r||!r.ok){X.sending=false;if(r&&r.error==="done"){xFinish({note:"",showScore:false,done:true});return}toast(errTxt(r&&r.error),"err");xRetry();return}
  xFinish(r,reason)}
 catch(e){X.sending=false;xRetry()}};
function xRetry(){modal(`<h3>⚠ Chưa nộp được bài</h3><p>Không kết nối được máy chủ. Bài làm của con vẫn được giữ. Hãy kiểm tra mạng rồi bấm nộp lại.</p><div class="row"><button class="btn" onclick="closeModal();NET.xSubmit(X_reason())">Nộp lại</button></div>`)}
window.X_reason=()=>X&&X.viol>X.max?"violation":"";
function xFinish(r,reason){X.done=true;if(window.qpClose)qpClose();xUnlisten();LS.del("kh_xans_"+X.id);window.NET_EXAM=false;closeModal();
 const vio=X.viol>X.max;
 G("main").innerHTML=`<div class="card" style="text-align:center"><div style="font-size:54px">${vio?"🚫":"📩"}</div><h2>${vio?"Bài thi đã bị đóng":"Đã nộp bài"}</h2>${r.showScore&&r.score!=null?`<div class="score">${esc(r.score)}<span style="font-size:22px">/10</span></div><p>Trắc nghiệm: <b>${esc(r.mcOk)}/${esc(r.mcN)}</b> câu đúng${r.saN?` · Trả lời ngắn: <b>${esc(r.saOk)}/${esc(r.saN)}</b>`:""}</p>`:`<p>Bài làm của con đã được ghi nhận. Thầy/cô sẽ công bố kết quả sau.</p>`}
 ${vio?`<div class="fb bad" style="text-align:left">Con đã rời màn hình ${X.viol} lần (quá số lần cho phép ${X.max}). Bài thi được tự động đóng; kết quả vẫn được tính đến lúc đóng bài và có ghi chú <b>vi phạm quy chế thi</b>.</div>`:reason==="time"?`<div class="fb hint">Hết giờ, hệ thống đã tự nộp bài.</div>`:""}
 <button class="btn" onclick="go({name:'online'})">Về danh sách bài thi</button></div>`;scrollTo(0,0)}
/* link giao bài: ?thi=ID → tự mở mục Thi online khi học sinh đã vào được trang */
try{const m=location.search.match(/[?&]thi=([\w%.\-]+)/);if(m){window.__thi=decodeURIComponent(m[1]);let was=null,n=0;const t=setInterval(()=>{n++;const g=G("gate"),hid=!g||g.classList.contains("hidden");if(window.go&&G("main")&&hid&&was!==true&&!(X&&!X.done)){try{go({name:"online"})}catch(e){}}was=hid;if(n>240)clearInterval(t)},500)}}catch(e){}
/* ---------- kết thúc module ---------- */
})();
