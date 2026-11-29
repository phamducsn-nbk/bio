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
SEC.render=(l,sec,el)=>{if(sec==="guide"){guideView(l,el);return true}if(sec==="disc"){disc(l,el);return true}if(sec==="apply"){apply(l,el);return true}return false};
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

/* ================= HƯỚNG DẪN TỰ HỌC (mục đầu tiên của bài) =================
   Dữ liệu: D.cfg.guide[lessonId] = { obj:[mục tiêu], show:bool (HS xem đáp án), items:[{id,p,t,q,o,a,ref}] }
   p: 0 Khởi động · 1 Khám phá · 2 Hiểu và giải thích · 3 Vận dụng
   t: mc · multi · yn · match (pairs) · kw (bank) · fill · ess             */
const GP=[["KHỞI ĐỘNG","Nhớ lại những điều con đã biết","#16a34a","E2F5E7"],["KHÁM PHÁ","Quan sát hình, làm thí nghiệm ảo, tìm thông tin trên web","#0284c7","DDF0FB"],["HIỂU VÀ GIẢI THÍCH","Trả lời vì sao, so sánh, nêu ý nghĩa","#7c3aed","EAE3FB"],["VẬN DỤNG","Dùng kiến thức giải quyết tình huống thực tế","#d97706","FDEBCB"]];
const GT={mc:"Tích chọn 1 đáp án",multi:"Tích chọn nhiều đáp án",yn:"Đúng / Sai",match:"Ghép cột",kw:"Chọn từ khóa điền chỗ trống",fill:"Điền ngắn",ess:"Tự viết (tự luận)"};
const gdGet=lid=>(D.cfg.guide&&D.cfg.guide[lid])||null;
function gdSet(lid,g){D.cfg.guide=D.cfg.guide||{};D.cfg.guide[lid]=g;saveD()}
const gdHas=l=>{const g=gdGet(l.id);return!!(g&&((g.obj||[]).length||(g.items||[]).length))};
SEC.first=l=>(isTeacher()||gdHas(l))?[["guide","HƯỚNG DẪN TỰ HỌC","🧭"]]:[];
SEC.hasGuide=gdHas;
const gdId=()=>"g"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const gdDraftKey=id=>"kh_gd_"+id;
const gdAns=id=>{try{return JSON.parse(localStorage.getItem(gdDraftKey(id))||"{}")}catch(e){return{}}};
const gdAnsSet=(id,o)=>{try{localStorage.setItem(gdDraftKey(id),JSON.stringify(o))}catch(e){}};
const AL="ABCD";
const gdRev={};
const gdNorm=s=>String(s==null?"":s).toLowerCase().normalize("NFC").replace(/\s+/g," ").replace(/[.,;:!?]+$/,"").trim();
function gdShuf(it){const n=(it.pairs||[]).length,a=[...Array(n).keys()];let h=0;for(const c of String(it.id))h=(h*31+c.charCodeAt(0))>>>0;const r=()=>(h=(h*1664525+1013904223)>>>0)/4294967296;for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const gdKwAns=it=>String(it.a||"").split(";").map(x=>x.trim());
function gdBank(it){const w=[...new Set([...gdKwAns(it),...String(it.bank||"").split(",").map(x=>x.trim())].filter(Boolean))];let h=0;for(const c of String(it.id))h=(h*17+c.charCodeAt(0))>>>0;return w.sort((x,y)=>((h^x.length*7919+x.charCodeAt(0))%97)-((h^y.length*7919+y.charCodeAt(0))%97)||x.localeCompare(y))}
function gdAnswerText(it){const t=it.t;
 if(t==="mc"){const i=+it.a;return isNaN(i)||!it.o?"":AL[i]+". "+(it.o[i]||"")}
 if(t==="multi")return(it.a||[]).map(i=>AL[i]+". "+((it.o||[])[i]||"")).join("; ");
 if(t==="match"){const sh=gdShuf(it);return(it.pairs||[]).map((p,i)=>(i+1)+" – "+AL[sh.indexOf(i)]).join(";  ")}
 if(t==="kw")return gdKwAns(it).map((w,i)=>(i+1)+") "+w).join("  ");
 return String(it.a||"").split("|").join("  hoặc  ")}
function gdCheckItem(it,v){const t=it.t;
 if(t==="ess")return null;
 if(t==="mc")return v===undefined||v===null?false:+v===+it.a;
 if(t==="multi"){const a=[...(it.a||[])].sort().join(),b=[...(Array.isArray(v)?v:[])].sort().join();return a===b&&a!==""}
 if(t==="yn")return v===it.a;
 if(t==="fill"){if(!String(it.a||"").trim())return null;return String(it.a).split("|").map(gdNorm).includes(gdNorm(v))}
 if(t==="match"){const n=(it.pairs||[]).length;return Array.isArray(v)&&n>0&&Array.from({length:n},(_,i)=>v[i]===i).every(Boolean)}
 if(t==="kw"){const a=gdKwAns(it);return Array.isArray(v)&&a.every((w,i)=>gdNorm(v[i])===gdNorm(w))}
 return null}

function guideView(l,el){const g=gdGet(l.id)||{obj:[],items:[]},T=isTeacher(),ans=gdAns(l.id),showA=T||g.show;
 let h="";
 if(T)h+=`<div class="tool"><b style="width:100%">🛠 Giáo viên: HƯỚNG DẪN TỰ HỌC – Bài ${l.no}</b><button class="btn sm" onclick="SEC.gdObj()">🎯 Sửa mục tiêu</button><button class="btn sm blue" onclick="SEC.gdItem('')">➕ Thêm câu vào phiếu</button><button class="btn sm warn" onclick="SEC.gdAuto(false)">🧩 Soạn nháp từ ngân hàng câu hỏi</button><button class="btn sm sec" onclick="SEC.gdAuto(true)">🧩 Soạn nháp cho cả khối (bài chưa có phiếu)</button><button class="btn sm sec" onclick="SEC.gdExportChap()">📄 Xuất cả chương (.docx)</button><label class="muted" style="font-size:13px;display:flex;align-items:center;gap:6px"><input type="checkbox" ${g.show?"checked":""} onchange="SEC.gdShow(this.checked)"> Cho học sinh xem đáp án gợi ý</label><span class="muted" style="font-size:13px;width:100%">Phiếu gồm 4 phần: Khởi động → Khám phá → Hiểu và giải thích → Vận dụng (khoảng 10–12 câu, 15–20 phút). Mỗi câu có thể ghi “xem ở đâu trên web” để học sinh kết hợp phiếu giấy với web.</span></div>`;
 const hasAny=(g.obj||[]).length||(g.items||[]).length;
 if(!hasAny){el.innerHTML=h+`<div class="empty">${T?"Bài này chưa có phiếu. Bấm “Soạn nháp từ ngân hàng câu hỏi” để có bản đầu tiên rồi chỉnh sửa, hoặc tự thêm câu.":"Phiếu hướng dẫn tự học của bài này đang được cập nhật."}</div>`;return}
 h+=`<div class="card" style="background:#f0fdf4;border:2px solid #86efac;margin:10px 0"><h3 style="margin:0 0 6px">🎯 Mục tiêu bài học</h3>${(g.obj||[]).length?`<ul style="margin:0;padding-left:22px;line-height:1.7">${g.obj.map(x=>`<li>${E(x)}</li>`).join("")}</ul>`:`<span class="muted">Chưa có mục tiêu.</span>`}</div>`;
 h+=`<div class="row" style="margin:8px 0"><button class="btn" onclick="SEC.gdDocx('${l.id}',false)">📄 Tải phiếu để in (.docx)</button>${T?`<button class="btn sec" onclick="SEC.gdDocx('${l.id}',true)">📄 Bản có đáp án (.docx)</button>`:""}<button class="btn sec sm" onclick="SEC.gdClear('${l.id}')">🗑 Làm lại phiếu</button><span class="muted" style="font-size:13px">Con có thể in phiếu ra giấy, vừa làm vừa tra cứu trên web, hoặc trả lời ngay tại đây.</span></div>`;
 let n=0;
 GP.forEach((p,pi)=>{const its=(g.items||[]).filter(x=>x.p===pi);if(!its.length)return;
  h+=`<div style="margin:14px 0 6px;padding:8px 12px;border-radius:10px;background:#${p[3]};border-left:6px solid ${p[2]}"><b style="color:${p[2]}">PHẦN ${pi+1}. ${p[0]}</b> <span class="muted" style="font-size:13px">– ${p[1]}</span></div>`;
  its.forEach(it=>{n++;h+=gdItemHTML(l,g,it,n,ans,showA,T)})});
 const st=GS[l.id],pct=st&&st.tot?Math.round(st.ok/st.tot*100):0;
 h+=`<div class="card" id="gd_sum" style="margin-top:14px;background:#fffbeb;border:2px solid #fcd34d"><div class="row"><button class="btn" onclick="SEC.gdCheck('${l.id}')">✅ Kiểm tra &amp; nộp phiếu</button><span class="muted" style="font-size:13px">Hệ thống chấm các câu tích chọn, ghép cột, chọn từ khóa, điền ngắn; câu tự viết do thầy/cô xem.</span></div>${st?`<div style="margin-top:8px;font-size:16px"><b>Kết quả:</b> đúng <b>${st.ok}/${st.tot}</b> câu tự chấm (${pct}%) · đã trả lời ${st.done}/${st.n} câu${st.tot&&st.ok<st.tot?` · <span style="color:#991b1b">Con xem lại các câu viền đỏ rồi bấm kiểm tra lại nhé.</span>`:st.tot?` · <span style="color:#166534">Tuyệt vời! 🎉</span>`:""}</div>`:""}</div>`;
 el.innerHTML=h}
function gdItemHTML(l,g,it,n,ans,showA,T){const v=ans[it.id],id=it.id,res=(GC[l.id]||{})[id],lid=l.id;let body="";
 const hole='<span style="display:inline-block;min-width:80px;border-bottom:2px dotted #64748b">&nbsp;</span>';
 let q=E(it.q).replace(/\n/g,"<br>");
 if(it.t==="kw"){let k=0;const bank=gdBank(it),cur=Array.isArray(v)?v:[];
  q=q.replace(/_{3,}/g,()=>{const i=k++;return `<select style="margin:0 3px;padding:3px 6px;border:2px solid #7c3aed;border-radius:8px;font-weight:700;color:#5b21b6;background:#faf5ff" onchange="SEC.gdSaveAt('${lid}','${id}',${i},this.value)"><option value="">▼ chọn từ</option>${bank.map(w=>`<option ${cur[i]===w?"selected":""}>${E(w)}</option>`).join("")}</select>`});
  body=`<div class="muted" style="font-size:13px;margin-top:4px">Từ khóa gợi ý: ${bank.map(w=>`<span class="pill" style="background:#ede9fe;color:#5b21b6">${E(w)}</span>`).join(" ")}</div>`}
 else q=q.replace(/_{3,}/g,hole);
 if(it.t==="mc")body=`<div style="display:grid;gap:4px;margin-top:6px">${(it.o||[]).map((o,i)=>o?`<label style="cursor:pointer"><input type="radio" name="gd_${id}" ${v===i?"checked":""} onchange="SEC.gdSave('${lid}','${id}',${i})"> <b>${AL[i]}.</b> ${E(o)}</label>`:"").join("")}</div>`;
 else if(it.t==="multi"){const cur=Array.isArray(v)?v:[];body=`<div style="display:grid;gap:4px;margin-top:6px">${(it.o||[]).map((o,i)=>o?`<label style="cursor:pointer"><input type="checkbox" ${cur.includes(i)?"checked":""} onchange="SEC.gdToggle('${lid}','${id}',${i},this.checked)"> <b>${AL[i]}.</b> ${E(o)}</label>`:"").join("")}</div>`}
 else if(it.t==="yn")body=`<div class="row" style="margin-top:6px">${["Đúng","Sai"].map(o=>`<label style="cursor:pointer;margin-right:16px"><input type="radio" name="gd_${id}" ${v===o?"checked":""} onchange="SEC.gdSave('${lid}','${id}','${o}')"> ${o}</label>`).join("")}</div>`;
 else if(it.t==="match"){const sh=gdShuf(it),cur=Array.isArray(v)?v:[];
  body=`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 14px;margin-top:8px;align-items:center"><b class="muted" style="font-size:13px">Cột A</b><b class="muted" style="font-size:13px">Chọn ở cột B</b>${(it.pairs||[]).map((pr,i)=>`<div style="background:#f1f5f9;border-radius:8px;padding:6px 10px"><b>${i+1}.</b> ${E(pr[0])}</div><select style="padding:6px;border:2px solid #0284c7;border-radius:8px" onchange="SEC.gdSaveAt('${lid}','${id}',${i},this.value===''?-1:+this.value)"><option value="">▼ ghép với…</option>${sh.map((j,pos)=>`<option value="${j}" ${cur[i]===j?"selected":""}>${AL[pos]}. ${E(it.pairs[j][1])}</option>`).join("")}</select>`).join("")}</div>`}
 else if(it.t==="fill")body=`<input type="text" style="width:100%;margin-top:6px" placeholder="Con điền câu trả lời…" value="${E(v||"")}" oninput="SEC.gdSave('${lid}','${id}',this.value)">`;
 else if(it.t==="ess")body=`<textarea rows="3" style="width:100%;margin-top:6px" placeholder="Con tự viết câu trả lời của mình…" oninput="SEC.gdSave('${lid}','${id}',this.value)">${E(v||"")}</textarea>`;
 const at=gdAnswerText(it),reveal=showA||(res===false&&g.show),ok=reveal&&at?`<div class="fb info" style="margin-top:6px"><b>Đáp án gợi ý:</b> ${br(at)}</div>`:"";
 const mark=res===true?`<span class="pill" style="background:#dcfce7;color:#166534">✓ Đúng</span>`:res===false?`<span class="pill" style="background:#fee2e2;color:#991b1b">✗ Chưa đúng – con xem lại nhé</span>`:res===null?`<span class="pill" style="background:#e0f2fe;color:#075985">✍ Thầy/cô sẽ xem câu này</span>`:"";
 const ctl=T?`<span style="float:right;white-space:nowrap"><a href="#" onclick="event.preventDefault();SEC.gdMove('${it.id}',-1)" title="Lên">▲</a> <a href="#" onclick="event.preventDefault();SEC.gdMove('${it.id}',1)" title="Xuống">▼</a> <a href="#" style="margin-left:8px" onclick="event.preventDefault();SEC.gdItem('${it.id}')">✏ Sửa</a> <a href="#" style="margin-left:8px;color:#b91c1c" onclick="event.preventDefault();SEC.gdDel('${it.id}')">🗑 Xóa</a></span>`:"";
 const bd=res===true?"border:2px solid #86efac":res===false?"border:2px solid #fca5a5":"";
 return `<div class="qbox" style="margin-bottom:10px;${bd}">${ctl}<div class="muted" style="font-size:12px">Câu ${n} · ${GT[it.t]} ${mark}</div><div class="qt">${q}</div>${it.ref?`<div style="margin-top:4px;color:#0369a1;font-size:14px">👉 <b>Xem:</b> ${E(it.ref)}</div>`:""}${body}${ok}</div>`}
const GC={};
SEC.gdSaveAt=(lid,id,i,v)=>{const a=gdAns(lid),arr=Array.isArray(a[id])?a[id]:[];arr[i]=v;a[id]=arr;gdAnsSet(lid,a)};
SEC.gdToggle=(lid,id,i,on)=>{const a=gdAns(lid),arr=Array.isArray(a[id])?a[id]:[],s=new Set(arr);on?s.add(i):s.delete(i);a[id]=[...s].sort();gdAnsSet(lid,a)};
SEC.gdCheck=lid=>{const l=findLesson(lid),g=gdGet(lid)||{items:[]},a=gdAns(lid),res={};let ok=0,tot=0,done=0,essay=[];
 g.items.forEach(it=>{const r=gdCheckItem(it,a[it.id]);res[it.id]=r;if(r!==null){tot++;if(r)ok++}else if(it.t==="ess"||it.t==="fill"){if(String(a[it.id]||"").trim())essay.push(String(it.q).slice(0,60)+" → "+String(a[it.id]).slice(0,300))}
  const v=a[it.id];if(v!==undefined&&v!==""&&!(Array.isArray(v)&&!v.filter(x=>x!==undefined&&x!==""&&x!==-1).length))done++});
 GC[lid]=res;GS[lid]={ok,tot,done,n:g.items.length};
 if(window.NET&&NET.ev){NET.ev({ev:"guide",lesson:lid,sec:"guide",mode:"learn",score:ok,max:tot,info:JSON.stringify({done,n:g.items.length,essay:essay.slice(0,6)}).slice(0,1800)});NET.flush&&NET.flush()}
 const y=window.scrollY;guideView(l,$("sec"));window.scrollTo(0,y);const sm=document.getElementById("gd_sum");if(sm)sm.scrollIntoView({block:"center",behavior:"smooth"})};
const GS={};
SEC.gdSave=(lid,id,v)=>{const a=gdAns(lid);a[id]=v;gdAnsSet(lid,a)};
SEC.gdClear=lid=>{if(!confirm("Xóa các câu trả lời con đã nhập trên phiếu này?"))return;try{localStorage.removeItem(gdDraftKey(lid))}catch(e){}delete GC[lid];delete GS[lid];gradeRender()};
SEC.gdShow=on=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};g.show=!!on;gdSet(l.id,g);gradeRender()};
SEC.gdObj=()=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};
 modal(`<h3>🎯 Mục tiêu bài học – Bài ${l.no}</h3><p class="muted">Mỗi dòng một mục tiêu, nên bắt đầu bằng động từ: Nêu được…, Trình bày được…, Giải thích được…, Vận dụng được…</p><textarea id="gd_obj" rows="7" style="width:100%">${E((g.obj||[]).join("\n"))}</textarea><div class="row" style="margin-top:8px"><button class="btn" onclick="SEC.gdObjDo()">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
SEC.gdObjDo=()=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};g.obj=$("gd_obj").value.split("\n").map(x=>x.trim()).filter(Boolean);gdSet(l.id,g);closeModal();gradeRender();toast("✅ Đã lưu mục tiêu")};
SEC.gdDel=id=>{if(!confirm("Xóa câu này khỏi phiếu?"))return;const l=findLesson(V.lesson),g=gdGet(l.id);g.items=g.items.filter(x=>x.id!==id);gdSet(l.id,g);gradeRender()};
SEC.gdMove=(id,d)=>{const l=findLesson(V.lesson),g=gdGet(l.id),a=g.items,i=a.findIndex(x=>x.id===id);if(i<0)return;let j=i+d;while(j>=0&&j<a.length&&a[j].p!==a[i].p)j+=d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];gdSet(l.id,g);gradeRender()};
let GE=null;
SEC.gdItem=id=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};GE=id?JSON.parse(JSON.stringify(g.items.find(x=>x.id===id))):{id:"",p:1,t:"mc",q:"",o:["","","",""],a:0,ref:""};
 if(GE.t==="kw"){let k=0;const w=gdKwAns(GE);GE.q=GE.q.replace(/_{3,}/g,()=>"["+(w[k++]||"")+"]")}
 modal(`<h3>${id?"✏ Sửa câu":"➕ Thêm câu"} – phiếu Bài ${l.no}</h3>
 <div class="row"><div class="fg"><label>Thuộc phần</label><select id="gd_p">${GP.map((p,i)=>`<option value="${i}" ${GE.p===i?"selected":""}>${i+1}. ${p[0]}</option>`).join("")}</select></div><div class="fg"><label>Dạng câu</label><select id="gd_t" onchange="SEC.gdType()">${Object.entries(GT).map(([k,v])=>`<option value="${k}" ${GE.t===k?"selected":""}>${v}</option>`).join("")}</select></div></div>
 <div class="fg"><label id="gd_ql">Câu hỏi</label><textarea id="gd_q" rows="3" style="width:100%">${E(GE.q)}</textarea></div>
 <div id="gd_ex"></div>
 <div class="fg"><label>👉 Xem ở đâu trên web? (không bắt buộc)</label><input type="text" id="gd_ref" style="width:100%" value="${E(GE.ref||"")}" placeholder="Ví dụ: mục HỌC BẰNG HÌNH ẢNH · Thí nghiệm ảo “Quan sát tế bào”"></div>
 <div class="row"><button class="btn" onclick="SEC.gdItemDo()">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`,true);SEC.gdType()};
SEC.gdType=()=>{const t=$("gd_t").value,box=$("gd_ex"),prev=GE;GE.t=t;const qa=$("gd_q"),lab=$("gd_ql");
 lab.textContent=t==="kw"?"Câu có chỗ trống – đặt TỪ ĐÚNG trong dấu [ ]. Ví dụ: Tế bào gồm màng, [chất tế bào] và [nhân].":t==="fill"?"Câu hỏi (dùng ___ cho chỗ trống nếu cần)":t==="match"?"Yêu cầu (ví dụ: Ghép mỗi bộ phận ở cột A với chức năng ở cột B)":"Câu hỏi";
 if(t==="mc"||t==="multi"){const o=(prev.o&&prev.o.length?prev.o:["","","",""]),ar=Array.isArray(prev.a)?prev.a:[+prev.a||0];
  box.innerHTML=`<div class="fg"><label>4 đáp án – ${t==="mc"?"chọn ● đáp án đúng":"tích ☑ tất cả đáp án đúng"}</label>${[0,1,2,3].map(i=>`<div class="row" style="margin-bottom:4px"><input type="${t==="mc"?"radio":"checkbox"}" name="gd_ok" value="${i}" ${ar.includes(i)?"checked":""}> <b>${AL[i]}.</b> <input type="text" id="gd_o${i}" style="flex:1" value="${E(o[i]||"")}"></div>`).join("")}</div>`}
 else if(t==="yn")box.innerHTML=`<div class="fg"><label>Đáp án đúng</label><select id="gd_a">${["Đúng","Sai"].map(x=>`<option ${prev.a===x?"selected":""}>${x}</option>`).join("")}</select></div>`;
 else if(t==="match"){const pr=prev.pairs&&prev.pairs.length?prev.pairs:[["",""],["",""],["",""]];
  box.innerHTML=`<div class="fg"><label>Các cặp ghép đúng (cột A ↔ cột B). Hệ thống tự xáo cột B cho học sinh. Tối đa 6 cặp.</label>${[0,1,2,3,4,5].map(i=>`<div class="row" style="margin-bottom:4px"><b>${i+1}.</b><input type="text" id="gd_l${i}" style="flex:1" placeholder="Cột A" value="${E((pr[i]||[])[0]||"")}"><span>↔</span><input type="text" id="gd_r${i}" style="flex:1" placeholder="Cột B (đúng)" value="${E((pr[i]||[])[1]||"")}"></div>`).join("")}</div>`}
 else if(t==="kw")box.innerHTML=`<div class="fg"><label>Từ nhiễu thêm vào danh sách từ khóa (cách nhau dấu phẩy, không bắt buộc)</label><input type="text" id="gd_bank" style="width:100%" value="${E(prev.bank||"")}" placeholder="ví dụ: lục lạp, thành tế bào"></div>`;
 else box.innerHTML=`<div class="fg"><label>${t==="fill"?"Đáp án đúng (nhiều cách viết thì cách nhau dấu | ; để trống = không tự chấm)":"Gợi ý đáp án (chỉ giáo viên thấy, học sinh xem nếu bạn bật)"}</label><textarea id="gd_a" rows="2" style="width:100%">${E(typeof prev.a==="string"?prev.a:"")}</textarea></div>`};
SEC.gdItemDo=()=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]},t=$("gd_t").value;let q=$("gd_q").value.trim();if(!q)return toast("Hãy nhập câu hỏi","err");
 const it={id:GE.id||gdId(),p:+$("gd_p").value,t,q,ref:$("gd_ref").value.trim()};
 if(t==="mc"||t==="multi"){it.o=[0,1,2,3].map(i=>$("gd_o"+i).value.trim());if(it.o.filter(Boolean).length<2)return toast("Cần ít nhất 2 đáp án","err");const rs=[...document.querySelectorAll("input[name=gd_ok]:checked")].map(x=>+x.value).filter(i=>it.o[i]);
  if(t==="mc")it.a=rs.length?rs[0]:0;else{if(!rs.length)return toast("Hãy tích ít nhất 1 đáp án đúng","err");it.a=rs}}
 else if(t==="match"){it.pairs=[0,1,2,3,4,5].map(i=>[$("gd_l"+i).value.trim(),$("gd_r"+i).value.trim()]).filter(x=>x[0]&&x[1]);if(it.pairs.length<2)return toast("Cần ít nhất 2 cặp ghép","err")}
 else if(t==="kw"){const ws=[...q.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].trim());if(!ws.length)return toast("Hãy đặt từ đúng trong dấu [ ] (ví dụ: [nhân])","err");it.q=q.replace(/\[[^\]]+\]/g,"___");it.a=ws.join(";");it.bank=$("gd_bank").value.trim()}
 else it.a=$("gd_a").value.trim();
 g.items=g.items||[];const i=g.items.findIndex(x=>x.id===it.id);if(i>=0){if(g.items[i].p===it.p)g.items[i]=it;else{g.items.splice(i,1);g.items.push(it)}}else g.items.push(it);
 g.items.sort((a,b)=>a.p-b.p);gdSet(l.id,g);closeModal();gradeRender();toast("✅ Đã lưu câu")};

/* ---------- soạn nháp tự động từ ngân hàng câu hỏi ---------- */
function gdDraft(l){const qs=D.questions.filter(q=>q.lesson===l.id),it=[],mk=(p,t,q,o,a,ref)=>it.push({id:gdId(),p,t,q,o,a,ref:ref||""});
 const mcs=qs.filter(q=>q.type==="mc"),tfs=qs.filter(q=>q.type==="tf"),by=lv=>mcs.filter(q=>(q.level||1)===lv);
 const used=new Set(),take=(arr,n)=>arr.filter(q=>!used.has(q.id)).slice(0,n).map(q=>(used.add(q.id),q));
 const addMc=(p,arr,ref)=>arr.forEach(q=>mk(p,"mc",q.question,(q.options||[]).slice(0,4),q.answer||0,ref));
 addMc(0,take(by(1),2));
 mk(1,"ess","Quan sát hình hoặc làm thí nghiệm ảo của bài rồi ghi lại 2 điều con nhìn thấy hoặc nhận ra.","","","mục HỌC BẰNG HÌNH ẢNH hoặc Thí nghiệm ảo của bài");
 addMc(1,take(by(1),2).concat(take(by(2),1)));
 addMc(2,take(by(2),2).concat(take(by(3),1)));
 const tf=tfs[0];if(tf)(tf.items||[]).slice(0,3).forEach(x=>mk(2,"yn",x.text,"",x.answer?"Đúng":"Sai"));
 mk(2,"ess",`Nêu ý nghĩa hoặc vai trò của nội dung chính trong bài “${l.name}”.`,"","");
 const ap=((D.cfg.apply&&D.cfg.apply[l.id])||[]).slice(0,2);
 if(ap.length)ap.forEach(x=>mk(3,"ess",x.q,"",""));else mk(3,"ess",`Hãy nêu một hiện tượng hoặc tình huống trong đời sống em có liên quan đến bài “${l.name}” và giải thích bằng kiến thức vừa học.`,"","");
 return{obj:[`Nêu được nội dung chính của bài “${l.name}”.`,`Giải thích được các khái niệm, quá trình trọng tâm của bài.`,`Vận dụng được kiến thức của bài để giải thích một hiện tượng trong đời sống.`],show:false,items:it}}
SEC.gdAuto=all=>{const l=findLesson(V.lesson);
 if(!all){const g=gdGet(l.id);if(g&&(g.items||[]).length&&!confirm("Bài này đã có phiếu. Thay bằng bản nháp mới? (câu đã soạn sẽ mất)"))return;gdSet(l.id,gdDraft(l));gradeRender();toast("✅ Đã soạn nháp. Hãy xem lại, sửa mục tiêu và các câu cho phù hợp.");return}
 const ls=lessonsOf(l.g).filter(x=>!gdHas(x));if(!ls.length)return toast("Mọi bài của khối này đều đã có phiếu");
 if(!confirm(`Soạn nháp phiếu cho ${ls.length} bài chưa có phiếu của ${gName(l.g)}? (bài đã có phiếu được giữ nguyên)`))return;
 ls.forEach(x=>{D.cfg.guide=D.cfg.guide||{};D.cfg.guide[x.id]=gdDraft(x)});saveD();gradeRender();toast(`✅ Đã soạn nháp ${ls.length} bài. Hãy rà soát từng bài.`)};

/* ---------- xuất .docx ---------- */
const W=(t,o)=>{o=o||{};return `<w:r><w:rPr>${o.b?"<w:b/>":""}${o.i?"<w:i/>":""}${o.c?`<w:color w:val="${o.c}"/>`:""}<w:sz w:val="${o.sz||24}"/><w:szCs w:val="${o.sz||24}"/></w:rPr><w:t xml:space="preserve">${xesc(t)}</w:t></w:r>`};
const WP=(inner,o)=>{o=o||{};return `<w:p><w:pPr>${o.keep?"<w:keepNext/>":""}${o.bd?`<w:pBdr><w:left w:val="single" w:sz="36" w:space="6" w:color="${o.bd}"/></w:pBdr>`:""}${o.shd?`<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>`:""}${o.tab?`<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9900"/></w:tabs>`:o.t2?`<w:tabs><w:tab w:val="left" w:pos="5400"/></w:tabs>`:""}<w:spacing w:before="${o.bf||0}" w:after="${o.af==null?80:o.af}"${o.line?` w:line="${o.line}" w:lineRule="exact"`:""}/>${o.ind?`<w:ind w:left="${o.ind}"/>`:""}${o.jc?`<w:jc w:val="${o.jc}"/>`:""}</w:pPr>${inner}</w:p>`};
const dotLine=()=>WP(`<w:r><w:tab/></w:r>`,{tab:1,af:0,line:420});
function gdDocBody(l,withAns){const g=gdGet(l.id)||{obj:[],items:[]};let x="",n=0;
 x+=WP(W("PHIẾU HƯỚNG DẪN TỰ HỌC",{b:1,sz:32,c:"166534"}),{jc:"center",af:40});
 x+=WP(W(`${gName(l.g)} · ${l.ch.name}`,{i:1,sz:22,c:"475569"}),{jc:"center",af:20});
 x+=WP(W(`Bài ${l.no}. ${l.name}`,{b:1,sz:28}),{jc:"center",af:120});
 if(withAns)x+=WP(W("BẢN DÀNH CHO GIÁO VIÊN (có đáp án gợi ý)",{b:1,sz:22,c:"b91c1c"}),{jc:"center",af:100});
 x+=WP(W("Họ và tên: ")+`<w:r><w:rPr><w:sz w:val="24"/></w:rPr><w:tab/></w:r>`+W("  Lớp: ___________"),{tab:1,af:160});
 if((g.obj||[]).length){x+=WP(W("🎯 MỤC TIÊU BÀI HỌC".replace("🎯 ",""),{b:1,c:"166534"}),{shd:"E2F5E7",bf:60,keep:1});g.obj.forEach(o=>{x+=WP(W("•  "+o),{ind:300,af:40})})}
 x+=WP(W("Cách làm: in phiếu, vừa làm vừa khai thác nội dung trên web (www.nbk.edu.vn). Câu có ký hiệu → Xem: chỉ nơi cần tra cứu.",{i:1,sz:21,c:"475569"}),{bf:80,af:100});
 GP.forEach((p,pi)=>{const its=(g.items||[]).filter(y=>y.p===pi);if(!its.length)return;
  x+=WP(W(`PHẦN ${pi+1}. ${p[0]}`,{b:1,c:p[2].slice(1)})+W(`  – ${p[1]}`,{i:1,sz:21,c:"475569"}),{shd:p[3],bd:p[2].slice(1),bf:140,af:80,keep:1});
  its.forEach(it=>{n++;const q=it.q.replace(/_{3,}/g,"……………………");
   x+=WP(W(`Câu ${n}. `,{b:1})+W(q),{keep:1,af:40});
   if(it.ref)x+=WP(W("→ Xem: "+it.ref,{i:1,sz:21,c:"0369a1"}),{ind:300,af:40,keep:1});
   if(it.t==="mc"||it.t==="multi"){const o=(it.o||[]).map((t,i)=>t?`${it.t==="multi"?"☐ ":""}${AL[i]}. ${t}`:"").filter(Boolean),long=it.t==="multi"||o.some(t=>t.length>30);
    if(it.t==="multi")x+=WP(W("(Tích vào tất cả đáp án đúng)",{i:1,sz:21,c:"475569"}),{ind:400,af:20,keep:1});
    if(long)o.forEach(t=>{x+=WP(W(t),{ind:400,af:20})});else x+=WP(W(o.join("          ")),{ind:400,af:60})}
   else if(it.t==="yn")x+=WP(W("☐ Đúng            ☐ Sai"),{ind:400,af:60});
   else if(it.t==="match"){const sh=gdShuf(it);x+=WP(W("Cột A",{b:1,sz:22})+`<w:r><w:tab/></w:r>`+W("Cột B",{b:1,sz:22}),{t2:1,ind:300,af:20,keep:1});
    (it.pairs||[]).forEach((pr,i)=>{x+=WP(W(`${i+1}. ${pr[0]}`)+`<w:r><w:tab/></w:r>`+W(`${AL[i]}. ${it.pairs[sh[i]][1]}`),{t2:1,ind:300,af:40})});
    x+=WP(W("Ghép: "+(it.pairs||[]).map((_,i)=>`${i+1} – ____`).join("    ")),{ind:300,af:60})}
   else if(it.t==="kw"){x+=WP(W("Từ khóa gợi ý:  ",{b:1,sz:22,c:"5b21b6"})+W(gdBank(it).join("   |   "),{sz:22}),{shd:"EAE3FB",ind:300,af:60})}
   else if(it.t==="fill")x+=dotLine();
   else{x+=dotLine();x+=dotLine();x+=dotLine()}
   if(withAns){const at=gdAnswerText(it);if(at)x+=WP(W("Đáp án: ",{b:1,c:"b91c1c",sz:21})+W(at,{c:"b91c1c",sz:21}),{ind:400,af:60})}})});
 x+=WP(W("Hết phiếu · Hệ thống tự học KHTN & Sinh học – www.nbk.edu.vn",{i:1,sz:20,c:"64748b"}),{jc:"center",bf:160});
 return x}
const pageBreak=`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
function gdBuildDocx(bodies){
 const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 return zipBlob({
  "[Content_Types].xml":H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
  "_rels/.rels":H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  "word/_rels/document.xml.rels":H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
  "word/styles.xml":H+`<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
  "word/document.xml":H+`<w:document ${NS}><w:body>${bodies.join(pageBreak)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="1134" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`
 },"application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
const fname=l=>"Phieu-tu-hoc-"+gName(l.g).replace(/\s/g,"")+"-Bai"+l.no+".docx";
SEC.gdDocx=(lid,ans)=>{const l=findLesson(lid);if(!gdHas(l))return toast("Bài này chưa có phiếu","err");download(gdBuildDocx([gdDocBody(l,!!ans)]),fname(l)+"");toast("✅ Đã tải phiếu (.docx). Mở bằng Word để in hoặc chỉnh sửa.")};
SEC.gdExportChap=()=>{const l=findLesson(V.lesson),ls=l.ch.lessons.map(x=>findLesson(x.id)).filter(x=>x&&gdHas(x));if(!ls.length)return toast("Chương này chưa có phiếu nào","err");
 const ans=confirm("Xuất kèm đáp án (bản cho giáo viên)?\nOK = có đáp án · Hủy = bản cho học sinh");download(gdBuildDocx(ls.map(x=>gdDocBody(x,ans))),`Phieu-tu-hoc-${gName(l.g).replace(/\s/g,"")}-${l.ch.name.replace(/[^\p{L}\p{N}]+/gu,"-").slice(0,30)}${ans?"-DapAn":""}.docx`);toast(`✅ Đã xuất ${ls.length} phiếu của chương`)};
})();
