/* =====================================================================
   SEC – CÁC MỤC BỔ SUNG TRONG BÀI HỌC (module rời, chạy kèm index.html)
   Tệp này: sec.js · Gồm: TRAO ĐỔI – THẢO LUẬN · VẬN DỤNG · HỌC BẰNG HÌNH ẢNH (zoom sâu)
   Thảo luận và Vận dụng cần kết nối Google Sheets (net.js). Thiếu tệp này web vẫn chạy bình thường.
   ===================================================================== */
(function(){
"use strict";
const SEC=window.SEC={};
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const G=id=>document.getElementById(id);
const br=s=>E(s).replace(/\n/g,"<br>");
const netOn=()=>!!(window.NET&&NET.on());
const nd=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").trim();
const when=t=>{const d=new Date(t);return d.toLocaleString("vi-VN",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})};
const who=()=>typeof student!=="undefined"?student:null;

/* ---------- đăng ký mục vào bài ---------- */
SEC.mid=l=>{const n=(D.cfg.apply&&D.cfg.apply[l.id]||[]).length;return(isTeacher()||n)?[["apply","VẬN DỤNG","✍️"]]:[]};
SEC.end=l=>(netOn()||isTeacher())?[["disc","TRAO ĐỔI – THẢO LUẬN","💬"]]:[];
SEC.render=(l,sec,el)=>{if(sec==="disc"){disc(l,el);return true}if(sec==="apply"){apply(l,el);return true}return false};
SEC.isZoom=name=>nd(name)==="hoc bang hinh anh";

/* ================= TRAO ĐỔI – THẢO LUẬN ================= */
let dTimer=0;const DS={replyTo:""};
function disc(l,el){clearInterval(dTimer);
 if(!netOn()){el.innerHTML=`<div class="empty">${isTeacher()?"Mục này cần kết nối Google Sheets. Vào <b>☁ Kết nối & HS</b> để cài đặt.":"Mục trao đổi chưa được bật."}</div>`;return}
 el.innerHTML=`<div class="fb info">💬 Con đặt câu hỏi về bài học ở đây. Thầy/cô và các bạn có thể trả lời. Hãy đặt câu hỏi rõ ràng, lịch sự và tôn trọng nhau nhé.</div>
 <div class="fg"><textarea id="dcNew" maxlength="1500" rows="3" style="width:100%" placeholder="Con muốn hỏi hoặc chia sẻ điều gì về bài này?"></textarea><div class="row" style="margin-top:6px"><button class="btn" onclick="SEC.dPost('')">📨 Gửi câu hỏi</button><button class="btn sec sm" onclick="SEC.dLoad()">🔄 Làm mới</button><span class="muted" id="dcSt"></span></div></div><div id="dcList"><div class="muted">Đang tải…</div></div>`;
 DS.lesson=l.id;dLoad();dTimer=setInterval(()=>{if(!G("dcList")||document.hidden){if(!G("dcList"))clearInterval(dTimer);return}if(!document.activeElement||!/TEXTAREA|INPUT/.test(document.activeElement.tagName))dLoad(true)},25000)}
async function dLoad(quiet){const box=G("dcList");if(!box)return;try{const r=await NET.post("disc_list",{lesson:DS.lesson});if(!r||!r.ok){if(!quiet)box.innerHTML=`<div class="fb bad">${E(NET.errTxt(r&&r.error))}</div>`;return}DS.items=r.items;dDraw()}catch(e){if(!quiet)box.innerHTML=`<div class="fb bad">Không kết nối được máy chủ. Con kiểm tra mạng nhé.</div>`}}
SEC.dLoad=()=>dLoad();
function dDraw(){const box=G("dcList");if(!box)return;const all=DS.items||[],top=all.filter(x=>!x.parent).sort((a,b)=>b.t-a.t),rep=p=>all.filter(x=>x.parent===p).sort((a,b)=>a.t-b.t),me=who(),T=isTeacher();
 const item=(x,sub)=>{const st=sub?`margin:6px 0 0 18px;padding:8px 10px;border-left:3px solid ${x.role==="GV"?"#16a34a":"#cbd5e1"};background:#f8fafc;border-radius:8px`:"margin-bottom:10px";
  return `<div class="${sub?"":"qbox"}" style="${st}"><div style="font-size:13px"><b>${E(x.name)}</b>${x.role==="GV"?` <span class="pill" style="background:#dcfce7;color:#166534">👩‍🏫 Giáo viên</span>`:x.cls?` <span class="muted">· ${E(x.cls)}</span>`:""} <span class="muted">· ${when(x.t)}</span>${T?` <a href="#" style="margin-left:8px;color:#b91c1c" onclick="event.preventDefault();SEC.dHide('${x.id}')">Ẩn</a>`:""}</div><div style="margin-top:3px">${br(x.text)}</div>${sub?"":`<div style="margin-top:6px"><a href="#" onclick="event.preventDefault();SEC.dReply('${x.id}')">↩ Trả lời</a></div>`}</div>`};
 box.innerHTML=top.length?top.map(p=>`<div>${item(p,false)}<div style="margin:-4px 0 12px">${rep(p.id).map(r=>item(r,true)).join("")}${DS.replyTo===p.id?`<div style="margin:8px 0 0 18px"><textarea id="dcRep" rows="2" maxlength="1500" style="width:100%" placeholder="Viết câu trả lời…"></textarea><div class="row" style="margin-top:4px"><button class="btn sm" onclick="SEC.dPost('${p.id}')">Gửi trả lời</button><button class="btn sec sm" onclick="SEC.dReply('')">Hủy</button></div></div>`:""}</div></div>`).join(""):`<div class="empty">Chưa có câu hỏi nào. Con hãy là người đầu tiên đặt câu hỏi nhé!</div>`}
SEC.dReply=id=>{DS.replyTo=id;dDraw();if(id)setTimeout(()=>G("dcRep")?.focus(),30)};
SEC.dPost=async parent=>{const ta=G(parent?"dcRep":"dcNew"),text=(ta?.value||"").trim();if(!text)return toast("Con hãy nhập nội dung nhé","err");
 const T=isTeacher(),me=who();if(!T&&(!me||!me.name)){toast("Con cần đăng nhập hoặc nhập họ tên trước khi đặt câu hỏi.","err");return stuForm()}
 if(T&&!NET.adminKey()){toast("Thầy/cô cần nhập khóa quản trị ở ☁ Kết nối & HS để trả lời với tư cách giáo viên.","err");return}
 const st=G("dcSt");if(st)st.textContent="Đang gửi…";
 try{const r=await NET.post("disc_post",{lesson:DS.lesson,parent,text,tname:"Thầy/cô"},T);if(!r||!r.ok){toast(NET.errTxt(r&&r.error),"err");if(st)st.textContent="";return}
  if(ta)ta.value="";DS.replyTo="";if(st)st.textContent="";await dLoad();toast("✅ Đã gửi")}catch(e){toast("Không gửi được, kiểm tra mạng nhé","err");if(st)st.textContent=""}};
SEC.dHide=async id=>{if(!confirm("Ẩn bài viết này khỏi mục trao đổi?"))return;try{const r=await NET.post("disc_hide",{id},true);if(r&&r.ok)dLoad();else toast(NET.errTxt(r&&r.error),"err")}catch(e){toast("Không kết nối được máy chủ","err")}};

/* ================= VẬN DỤNG ================= */
const AP={img:{},fb:{}};
const keysGet=()=>store.get("kh_apply_keys",{});
function applyList(lid){return(D.cfg.apply&&D.cfg.apply[lid])||[]}
function apply(l,el){const list=applyList(l.id),T=isTeacher(),lv={dat:["✅ Rất tốt","#dcfce7","#166534"],mot_phan:["🟡 Con làm được một phần","#fef9c3","#854d0e"],chua:["🔵 Con cần bổ sung thêm","#e0f2fe","#075985"]};
 let tools="";
 if(T)tools=`<div class="tool"><b style="width:100%">🛠 Giáo viên: câu hỏi VẬN DỤNG – Bài ${l.no}</b><button class="btn sm" onclick="SEC.apAdd()">➕ Thêm câu</button><button class="btn sm blue" onclick="$('apXls').click()">📥 Nhập từ Excel</button><button class="btn sm sec" onclick="SEC.apTpl()">⬇ Mẫu Excel</button><button class="btn sm warn" onclick="SEC.apSync()">☁ Đồng bộ đáp án lên máy chủ</button><button class="btn sm sec" onclick="SEC.apSubs()">👀 Xem bài làm của học sinh</button><input type="file" id="apXls" accept=".xlsx" class="hidden" onchange="SEC.apXls(this.files[0]);this.value=''"><span class="muted" style="font-size:13px;width:100%">Câu hỏi hiện cho học sinh; <b>gợi ý đáp án và từ khóa chỉ lưu trên Google Sheet</b> để làm cơ sở phản hồi, học sinh không xem được.${netOn()?"":" <b>Chưa kết nối Google Sheets</b> nên chưa có phản hồi tự động."}</span></div>`;
 const keys=keysGet();
 el.innerHTML=tools+(list.length?`<div class="fb info">✍️ Hãy vận dụng kiến thức của bài vào thực tế. Con có thể <b>gõ câu trả lời</b> hoặc <b>viết ra giấy rồi chụp ảnh</b> tải lên. Sau khi gửi, thầy/cô và hệ thống sẽ nhận xét bước đầu để con biết mình làm đã đúng hướng chưa.</div>`+list.map((q,i)=>{const f=AP.fb[q.id],draft=LSget("kh_apd_"+q.id),img=AP.img[q.id];return `<div class="qbox" style="margin-bottom:14px" id="apq_${q.id}"><div class="qn">Câu vận dụng ${i+1}${T?` <span class="muted" style="font-weight:400">· ${keys[q.id]?.hint?"đã có gợi ý đáp án":"<b style='color:#b45309'>chưa có gợi ý đáp án</b>"}</span> <a href="#" style="color:#b91c1c;font-weight:400" onclick="event.preventDefault();SEC.apDel('${q.id}')">xóa</a>`:""}</div><div class="qt">${br(q.q)}</div>
  <textarea id="apt_${q.id}" rows="4" maxlength="3000" style="width:100%;margin-top:6px" placeholder="Con gõ câu trả lời ở đây…" oninput="SEC.apDraft('${q.id}',this.value)">${E(draft||"")}</textarea>
  <div class="row" style="margin-top:6px"><label class="btn sm blue" style="cursor:pointer">📷 Chụp ảnh<input type="file" accept="image/*" capture="environment" class="hidden" onchange="SEC.apImg('${q.id}',this.files[0]);this.value=''"></label><label class="btn sm sec" style="cursor:pointer">🖼 Chọn ảnh từ máy<input type="file" accept="image/*" class="hidden" onchange="SEC.apImg('${q.id}',this.files[0]);this.value=''"></label>${img?`<a href="#" onclick="event.preventDefault();SEC.apImg('${q.id}',null)" style="color:#b91c1c">✖ Bỏ ảnh</a>`:""}</div>
  ${img?`<img src="${img}" style="max-width:100%;max-height:220px;margin-top:6px;border-radius:10px;border:1px solid #cbd5e1">`:""}
  <div class="row" style="margin-top:8px"><button class="btn" id="apb_${q.id}" onclick="SEC.apSend('${l.id}','${q.id}')">📨 Gửi bài & nhận phản hồi</button></div>
  ${f?`<div class="fb" style="margin-top:8px;background:${(lv[f.level]||["","#f1f5f9"])[1]};color:${(lv[f.level]||["","","#334155"])[2]}">${f.level&&lv[f.level]?`<b>${lv[f.level][0]}</b><br>`:""}${br(f.fb)}</div>`:""}</div>`}).join(""):`<div class="empty">${T?"Chưa có câu hỏi. Bấm “Thêm câu” hoặc nhập từ Excel.":"Bài này chưa có câu hỏi vận dụng."}</div>`)}
const LSget=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}};
SEC.apDraft=(id,v)=>{try{localStorage.setItem("kh_apd_"+id,v)}catch(e){}};
SEC.apImg=async(id,f)=>{if(!f){delete AP.img[id];return secRender()}try{AP.img[id]=await shrinkImage(await readDataURL(f),1280,.78);const t=G("apt_"+id);if(t)SEC.apDraft(id,t.value);secRender();setTimeout(()=>G("apq_"+id)?.scrollIntoView({block:"center"}),50)}catch(e){toast("Không đọc được ảnh","err")}};
SEC.apSend=async(lid,qid)=>{const text=(G("apt_"+qid)?.value||"").trim(),img=AP.img[qid]||"";if(!text&&!img)return toast("Con hãy gõ câu trả lời hoặc chọn ảnh bài làm nhé","err");
 const me=who();if(!me||!me.name){toast("Con cần đăng nhập hoặc nhập họ tên trước khi gửi bài.","err");return stuForm()}
 if(!netOn()){toast("Chưa kết nối máy chủ nên chưa nhận xét được. Bài của con đã được lưu nháp trên máy.","err");return}
 const b=G("apb_"+qid);b.disabled=true;b.textContent="⏳ Đang gửi và chấm bước đầu…";
 try{const r=await NET.post("apply_submit",{lesson:lid,qid,text,img});if(!r||!r.ok){toast(NET.errTxt(r&&r.error),"err");b.disabled=false;b.textContent="📨 Gửi bài & nhận phản hồi";return}
  AP.fb[qid]={fb:r.fb,level:r.level};if(window.NET)NET.ev({ev:"apply",lesson:lid,sec:"apply",mode:"learn",info:JSON.stringify({q:qid,lv:r.level})});secRender();setTimeout(()=>G("apq_"+qid)?.scrollIntoView({block:"center"}),50)}
 catch(e){toast("Không gửi được, con kiểm tra mạng rồi gửi lại nhé","err");b.disabled=false;b.textContent="📨 Gửi bài & nhận phản hồi"}};
/* --- giáo viên --- */
function applySet(lid,items){D.cfg.apply=D.cfg.apply||{};D.cfg.apply[lid]=items;saveD()}
SEC.apAdd=()=>{modal(`<h3>➕ Thêm câu VẬN DỤNG</h3><div class="fg"><label>Câu hỏi (liên hệ kiến thức bài học với thực tế)</label><textarea id="ap_q" rows="3" style="width:100%" placeholder="Vì sao khi trồng cây trong nhà, em nên đặt cây gần cửa sổ?"></textarea></div><div class="fg"><label>Gợi ý đáp án (chỉ giáo viên và hệ thống thấy)</label><textarea id="ap_h" rows="4" style="width:100%" placeholder="Cây cần ánh sáng để quang hợp; thiếu sáng cây vàng, yếu…"></textarea></div><div class="fg"><label>Từ khóa/ý chính (cách nhau dấu ;) – dùng để nhận xét tự động khi chưa có AI</label><input type="text" id="ap_k" style="width:100%" placeholder="ánh sáng; quang hợp; chất hữu cơ"></div><div class="row"><button class="btn" onclick="SEC.apAddDo()">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
SEC.apAddDo=()=>{const q=G("ap_q").value.trim();if(!q)return toast("Hãy nhập câu hỏi","err");const l=findLesson(V.lesson),id="a"+newId(),ls=applyList(l.id).slice();ls.push({id,q});applySet(l.id,ls);const k=keysGet();k[id]={lesson:l.id,q,hint:G("ap_h").value.trim(),kw:G("ap_k").value.trim()};store.set("kh_apply_keys",k);closeModal();secRender();toast("✅ Đã thêm. Nhớ bấm “Đồng bộ đáp án lên máy chủ”.")};
SEC.apDel=id=>{if(!confirm("Xóa câu vận dụng này?"))return;const l=findLesson(V.lesson);applySet(l.id,applyList(l.id).filter(x=>x.id!==id));const k=keysGet();delete k[id];store.set("kh_apply_keys",k);secRender()};
SEC.apSync=async()=>{if(!netOn()||!NET.adminKey())return toast("Cần kết nối Google Sheets và nhập khóa quản trị (☁ Kết nối & HS).","err");const k=keysGet();
 const items=Object.entries(D.cfg.apply||{}).flatMap(([lid,ls])=>ls.map(x=>({lesson:lid,id:x.id,q:x.q,hint:(k[x.id]||{}).hint||"",kw:(k[x.id]||{}).kw||""})));
 if(!items.length)return toast("Chưa có câu hỏi nào để đồng bộ","err");
 try{const r=await NET.post("apply_put",{items},true);if(r&&r.ok)toast(`✅ Đã đồng bộ ${r.n} câu (gợi ý đáp án) lên Google Sheet`);else toast(NET.errTxt(r&&r.error),"err")}catch(e){toast("Không kết nối được máy chủ","err")}};
SEC.apTpl=()=>download(buildWorkbook([{name:"VanDung",head:["Lesson (số bài)","Question (câu hỏi vận dụng)","Hint (gợi ý đáp án)","Keywords (từ khóa, cách nhau ;)"],rows:[["","Vì sao nên đặt cây gần cửa sổ?","Cây cần ánh sáng để quang hợp, thiếu sáng cây vàng và yếu.","ánh sáng; quang hợp; chất hữu cơ"],["","Giải thích vì sao khi chạy nhanh em thở gấp hơn.","Cơ thể cần nhiều năng lượng nên tăng hô hấp tế bào, cần nhiều O2 và thải CO2.","năng lượng; hô hấp; oxygen; carbon dioxide"]],widths:[16,60,60,40]}],[["Hướng dẫn"],["Mỗi dòng là một câu vận dụng. Để trống cột Lesson thì câu thuộc bài đang mở; hoặc ghi số bài của lớp đang chọn."],["Hint là gợi ý đáp án (học sinh không thấy). Keywords dùng để nhận xét tự động khi chưa dùng AI."],["Sau khi nhập nhớ bấm “Đồng bộ đáp án lên máy chủ”."]]),"Mau-VAN-DUNG.xlsx");
SEC.apXls=async f=>{if(!f)return;try{const sh=await xlsxSheets(await f.arrayBuffer()),s=sh.find(x=>!/hướng dẫn/i.test(x.name))||sh[0],rows=s.rows;if(rows.length<2)return toast("Tệp chưa có dữ liệu","err");
 const h=rows[0].map(nd),ci=(re,d)=>{const i=h.findIndex(x=>re.test(x));return i<0?d:i};const iL=ci(/lesson|bai/,0),iQ=ci(/question|cau hoi/,1),iH=ci(/hint|goi y/,2),iK=ci(/keyword|tu khoa/,3);
 const cur=findLesson(V.lesson),g=cur.g,all=lessonsOf(g),k=keysGet();let n=0,bad=0;const by={};
 rows.slice(1).forEach(r=>{const q=String(r[iQ]||"").trim();if(!q)return;const raw=String(r[iL]||"").trim();let l=cur;if(raw){l=all.find(x=>String(x.no)===raw.replace(/^bai\s*/i,"")||nd(x.name)===nd(raw));if(!l){bad++;return}}
  const id="a"+newId();(by[l.id]=by[l.id]||[]).push({id,q});k[id]={lesson:l.id,q,hint:String(r[iH]||"").trim(),kw:String(r[iK]||"").trim()};n++});
 Object.entries(by).forEach(([lid,add])=>applySet(lid,applyList(lid).concat(add)));store.set("kh_apply_keys",k);secRender();toast(`✅ Đã nhập ${n} câu${bad?` (${bad} dòng không tìm thấy bài)`:""}. Bấm “Đồng bộ đáp án lên máy chủ”.`)}catch(e){toast("Không đọc được tệp Excel: "+e.message,"err")}};
SEC.apSubs=async()=>{if(!netOn()||!NET.adminKey())return toast("Cần kết nối Google Sheets và nhập khóa quản trị.","err");
 try{const r=await NET.post("apply_list",{},true);if(!r||!r.ok)return toast(NET.errTxt(r&&r.error),"err");const l=findLesson(V.lesson),L=r.items.filter(x=>x.lesson===l.id).reverse(),qs=Object.fromEntries(applyList(l.id).map((x,i)=>[x.id,i+1]));
  modal(`<h3>👀 Bài làm VẬN DỤNG – Bài ${l.no}</h3>${L.length?`<div style="max-height:60vh;overflow:auto">${L.map(x=>`<div class="qbox" style="margin-bottom:8px"><b>${E(x.name)}</b> · ${E(x.cls)} · <span class="muted">câu ${qs[x.qid]||"?"} · ${when(x.t)}</span><div>${br(x.text)}</div>${x.img?`<a href="${E(x.img)}" target="_blank" rel="noopener">🖼 Xem ảnh bài làm</a>`:""}<div class="fb info" style="margin-top:4px">${br(x.fb)}</div></div>`).join("")}</div>`:`<div class="empty">Chưa có bài làm nào.</div>`}<div class="row"><button class="btn" onclick="closeModal()">Đóng</button></div>`,true)}catch(e){toast("Không kết nối được máy chủ","err")}};

/* ================= HỌC BẰNG HÌNH ẢNH: zoom sâu như Google Earth ================= */
const ZL=[1,2,3,5,8];
const zFind=id=>materials.find(m=>m.id===id);
SEC.zoomTools=(l,sec)=>isTeacher()?`<div class="tool"><b style="width:100%">🔍 Giáo viên: ảnh phóng to sâu – Bài ${l.no}</b><button class="btn sm" onclick="$('zIn').click()">🖼 Tải ảnh lên (nên ≥ 2000 px)</button><input type="file" id="zIn" accept="image/*" class="hidden" onchange="SEC.zAdd(this.files[0]);this.value=''"><span class="muted" style="font-size:13px">Sau khi tải ảnh, bấm <b>📍 Thêm chú thích</b>, phóng to vào bộ phận cần ghi chú rồi bấm lên ảnh để đặt nhãn (tên bào quan, chức năng…). Chú thích chỉ hiện khi học sinh phóng đến mức đã chọn.</span></div>`:"";
SEC.zAdd=async f=>{if(!f)return;try{const raw=await readDataURL(f),data=await shrinkImage(raw,3200,.86),m={id:newId(),lesson:V.lesson,section:V.sec,kind:"zoom",name:(f.name||"Hình").replace(/\.\w+$/,""),mime:"image/jpeg",size:Math.round(data.length*.75),data,hot:[],order:nextOrder()};await idbPut(m);materials.push(m);saveD();secRender();toast("✅ Đã thêm ảnh. Bấm “📍 Thêm chú thích” để gắn nhãn.")}catch(e){toast("Không đọc được ảnh","err")}};
SEC.zoomView=m=>`<div class="zwrap"><div class="zv" id="zv_${m.id}" data-id="${m.id}"><canvas></canvas><div class="zpins"></div>
 <div class="zbar"><button data-z="in" title="Phóng to">＋</button><button data-z="out" title="Thu nhỏ">－</button><button data-z="fit" title="Về toàn cảnh">⟲</button><button data-z="lab" title="Ẩn/hiện nhãn">🏷</button><button data-z="full" title="Toàn màn hình">⛶</button></div>
 <div class="ztour">${(m.hot||[]).length?`<button data-z="tour">🧭 Tham quan có hướng dẫn</button>`:""}${isTeacher()?`<button data-z="add">📍 Thêm chú thích</button>`:""}</div>
 <div class="zhint">Kéo để di chuyển · cuộn chuột / hai ngón để phóng to · bấm vào chấm để xem chú thích</div><div class="zinfo hidden"></div></div>${isTeacher()?`<div class="muted" style="font-size:13px;margin-top:4px">Có ${(m.hot||[]).length} chú thích. Bấm chấm trên ảnh để sửa hoặc xóa.</div>`:""}</div>`;
SEC.init=()=>{document.querySelectorAll(".zv:not([data-ready])").forEach(zInit)};
function zInit(box){box.dataset.ready="1";const m=zFind(box.dataset.id);if(!m)return;
 const cv=box.querySelector("canvas"),ctx=cv.getContext("2d"),pins=box.querySelector(".zpins"),info=box.querySelector(".zinfo"),img=new Image();
 let cw=0,ch=0,s0=1,s=1,ox=0,oy=0,labels=true,adding=false,anim=0,tour=-1;const dpr=Math.min(2,window.devicePixelRatio||1);
 const iw=()=>img.naturalWidth,ih=()=>img.naturalHeight,zr=()=>s/s0,maxZ=()=>14;
 function size(){const r=box.getBoundingClientRect();cw=Math.max(200,r.width);ch=Math.max(200,r.height);cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);s0=Math.min(cw/iw(),ch/ih());if(!s||s<s0)s=s0}
 function clamp(){const w=iw()*s,h=ih()*s;ox=w<=cw?(cw-w)/2:Math.min(0,Math.max(cw-w,ox));oy=h<=ch?(ch-h)/2:Math.min(0,Math.max(ch-h,oy))}
 function draw(){clamp();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#0f172a";ctx.fillRect(0,0,cw,ch);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.drawImage(img,ox,oy,iw()*s,ih()*s);drawPins()}
 function drawPins(){const z=zr();pins.innerHTML=(m.hot||[]).map((h,i)=>{const x=ox+h.x*iw()*s,y=oy+h.y*ih()*s;if(z<h.z*.85||x<-20||y<-20||x>cw+20||y>ch+20)return"";const lab=labels&&(h.z<=1||z>=h.z*1.25);return `<div class="zpin ${lab?"lab":""}" style="left:${x}px;top:${y}px" data-i="${i}"><i>${i+1}</i>${lab?`<span>${E(h.title)}</span>`:""}</div>`}).join("")}
 function zoomAt(f,px,py){const n=Math.min(maxZ()*s0,Math.max(s0,s*f)),k=n/s;ox=px-(px-ox)*k;oy=py-(py-oy)*k;s=n;draw()}
 function fly(fx,fy,z,done){cancelAnimationFrame(anim);const ts=Math.min(maxZ()*s0,Math.max(s0,z*s0)),sx=s,sox=ox,soy=oy,t0=performance.now(),D=650;
  const tx=cw/2-fx*iw()*ts,ty=ch/2-fy*ih()*ts;
  const step=t=>{let p=Math.min(1,(t-t0)/D);p=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;const ls=Math.exp(Math.log(sx)+(Math.log(ts)-Math.log(sx))*p);s=ls;
   /* nội suy tâm màn hình để bay mượt */const cx0=(cw/2-sox)/sx/iw(),cy0=(ch/2-soy)/sx/ih(),cx=cx0+(fx-cx0)*p,cy=cy0+(fy-cy0)*p;ox=cw/2-cx*iw()*s;oy=ch/2-cy*ih()*s;draw();if(p<1)anim=requestAnimationFrame(step);else{ox=tx;oy=ty;s=ts;draw();done&&done()}};anim=requestAnimationFrame(step)}
 function show(i){const h=m.hot[i];if(!h)return;info.classList.remove("hidden");info.innerHTML=`<b>${i+1}. ${E(h.title)}</b>${h.text?`<div>${br(h.text)}</div>`:""}<div class="row" style="margin-top:6px"><button class="btn sm" data-a="go">🔎 Phóng đến đây</button>${tour>=0?`<button class="btn sm sec" data-a="prev">◀</button><button class="btn sm sec" data-a="next">▶</button>`:""}${isTeacher()?`<button class="btn sm sec" data-a="edit">✏ Sửa</button><button class="btn sm red" data-a="del">🗑 Xóa</button>`:""}<button class="btn sm sec" data-a="x">✖</button></div>`;info.dataset.i=i}
 function goHot(i){const h=m.hot[i];if(!h)return;fly(h.x,h.y,Math.max(h.z*1.6,2.2),()=>show(i))}
 info.addEventListener("click",e=>{const a=e.target.closest("[data-a]")?.dataset.a;if(!a)return;const i=+info.dataset.i;
  if(a==="x"){info.classList.add("hidden");tour=-1}else if(a==="go")goHot(i);else if(a==="next"){tour=(tour+1)%m.hot.length;goHot(tour)}else if(a==="prev"){tour=(tour-1+m.hot.length)%m.hot.length;goHot(tour)}else if(a==="edit")form(i);else if(a==="del"){if(confirm("Xóa chú thích này?")){m.hot.splice(i,1);save();info.classList.add("hidden");draw()}}});
 function save(){idbPut(m);saveD()}
 function form(i,at){const h=i!=null?m.hot[i]:null,z0=h?h.z:ZL.reduce((a,b)=>Math.abs(b-zr())<Math.abs(a-zr())?b:a,1);
  modal(`<h3>${h?"✏ Sửa":"📍 Thêm"} chú thích</h3><div class="fg"><label>Tên (ví dụ: Nhân tế bào)</label><input type="text" id="zh_t" style="width:100%" maxlength="80" value="${E(h?.title||"")}"></div><div class="fg"><label>Giải thích / chức năng</label><textarea id="zh_x" rows="4" style="width:100%" maxlength="800">${E(h?.text||"")}</textarea></div><div class="fg"><label>Hiện khi học sinh phóng đại từ mức</label><select id="zh_z">${ZL.map(v=>`<option value="${v}" ${v===z0?"selected":""}>${v}×${v===1?" (thấy ngay từ toàn cảnh)":""}</option>`).join("")}</select></div><div class="row"><button class="btn" id="zh_ok">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`);
  G("zh_ok").onclick=()=>{const t=G("zh_t").value.trim();if(!t)return toast("Hãy nhập tên chú thích","err");const o={id:h?.id||newId(),x:h?h.x:at.x,y:h?h.y:at.y,z:+G("zh_z").value,title:t,text:G("zh_x").value.trim()};if(h)m.hot[i]=o;else m.hot.push(o);save();closeModal();draw();const w=box.closest(".zwrap");if(w)SEC.refreshHot&&0}}
 /* tương tác */
 const ptr=new Map();let drag=null,moved=0,pinch0=null;
 cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,{x:e.offsetX,y:e.offsetY});moved=0;cancelAnimationFrame(anim);if(ptr.size===1)drag={x:e.offsetX,y:e.offsetY,ox,oy};else if(ptr.size===2){const [a,b]=[...ptr.values()];pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),s}}});
 cv.addEventListener("pointermove",e=>{if(!ptr.has(e.pointerId))return;ptr.set(e.pointerId,{x:e.offsetX,y:e.offsetY});
  if(ptr.size===2&&pinch0){const [a,b]=[...ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y),n=Math.min(maxZ()*s0,Math.max(s0,pinch0.s*d/pinch0.d)),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,k=n/s;ox=mx-(mx-ox)*k;oy=my-(my-oy)*k;s=n;moved=9;draw()}
  else if(drag){const dx=e.offsetX-drag.x,dy=e.offsetY-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));ox=drag.ox+dx;oy=drag.oy+dy;draw()}});
 const up=e=>{ptr.delete(e.pointerId);if(ptr.size<2)pinch0=null;if(ptr.size===0){if(adding&&moved<6){const x=(e.offsetX-ox)/(iw()*s),y=(e.offsetY-oy)/(ih()*s);if(x>=0&&x<=1&&y>=0&&y<=1){adding=false;box.classList.remove("adding");form(null,{x,y})}}drag=null}else if(ptr.size===1){const p=[...ptr.values()][0];drag={x:p.x,y:p.y,ox,oy}}};
 cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
 cv.addEventListener("wheel",e=>{e.preventDefault();cancelAnimationFrame(anim);zoomAt(Math.exp(-e.deltaY*.0016),e.offsetX,e.offsetY)},{passive:false});
 cv.addEventListener("dblclick",e=>{if(!adding)fly((e.offsetX-ox)/(iw()*s),(e.offsetY-oy)/(ih()*s),Math.min(maxZ(),zr()*2.2))});
 cv.addEventListener("contextmenu",e=>e.preventDefault());
 pins.addEventListener("click",e=>{const p=e.target.closest(".zpin");if(!p)return;tour=-1;const i=+p.dataset.i;show(i)});
 box.addEventListener("click",e=>{const z=e.target.closest("[data-z]")?.dataset.z;if(!z)return;
  if(z==="in")zoomAt(1.6,cw/2,ch/2);else if(z==="out")zoomAt(1/1.6,cw/2,ch/2);else if(z==="fit")fly(.5,.5,1);else if(z==="lab"){labels=!labels;draw()}
  else if(z==="full"){(document.fullscreenElement?document.exitFullscreen():box.requestFullscreen&&box.requestFullscreen())}
  else if(z==="tour"){tour=0;goHot(0)}else if(z==="add"){adding=!adding;box.classList.toggle("adding",adding);if(adding)toast("Phóng to đến bộ phận cần ghi chú rồi bấm lên ảnh để đặt nhãn")}});
 img.onload=()=>{size();s=s0;ox=oy=0;draw()};img.src=m.data;
 new ResizeObserver(()=>{if(img.complete&&iw()){const rel=zr();size();s=Math.max(s0,rel*s0);draw()}}).observe(box);
 document.addEventListener("fullscreenchange",()=>setTimeout(()=>{if(img.complete&&iw()){size();s=Math.max(s0,s);draw()}},100))}
})();
