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
const badMask=w=>String(w).split(" ").map(x=>x.charAt(0)+"*".repeat(Math.max(1,x.length-1))).join(" ");
function badWarn(ta,words){if(!ta)return;let w=ta.parentNode.querySelector(".badwarn");if(!w){w=document.createElement("div");w.className="fb bad badwarn";w.style.marginTop="6px";ta.insertAdjacentElement("afterend",w)}
 w.innerHTML=`⚠️ <b>Nội dung chưa được gửi.</b> Bài viết có từ ngữ chưa phù hợp: <b>${words.slice(0,4).map(x=>"“"+E(badMask(x))+"”").join(", ")}</b>.<br>Con hãy dùng lời lẽ lịch sự, tôn trọng thầy cô và các bạn (xưng “con” với thầy cô, “mình/tớ” và gọi bạn là “bạn/cậu”), không dùng từ tục, chửi bậy hay khiêu khích. Sửa lại rồi gửi nhé.`;
 ta.style.borderColor="#dc2626";ta.focus();toast("Nội dung có từ ngữ chưa phù hợp, con hãy sửa lại nhé","err");
 ta.addEventListener("input",function f(){const x=ta.parentNode.querySelector(".badwarn");if(x&&!khBad(ta.value).length){x.remove();ta.style.borderColor=""}},{once:false})}
SEC.dPost=async parent=>{const ta=G(parent?"dcRep":"dcNew"),text=(ta?.value||"").trim();if(!text)return toast("Con hãy nhập nội dung nhé","err");
 if(!isTeacher()){const bw=khBad(text);if(bw.length){badWarn(ta,bw);return}}
 const T=isTeacher(),me=who();if(!T&&(!me||!me.name)){toast("Con cần đăng nhập hoặc nhập họ tên trước khi đặt câu hỏi.","err");return stuForm()}
 if(T&&!NET.adminKey()){toast("Thầy/cô cần nhập khóa quản trị ở ☁ Kết nối & HS để trả lời với tư cách giáo viên.","err");return}
 const st=G("dcSt");if(st)st.textContent="Đang gửi…";
 try{const r=await NET.post("disc_post",{lesson:DS.lesson,parent,text,tname:"Thầy/cô"},T);if(!r||!r.ok){toast(NET.errTxt(r&&r.error),"err");if(st)st.textContent="";return}
  if(ta)ta.value="";DS.replyTo="";if(st)st.textContent="";await dLoad();toast("✅ Đã gửi");if(T&&SEC.bellPoll)SEC.bellPoll()}catch(e){toast("Không gửi được, kiểm tra mạng nhé","err");if(st)st.textContent=""}};
SEC.dHide=async id=>{if(!confirm("Ẩn bài viết này khỏi mục trao đổi?"))return;try{const r=await NET.post("disc_hide",{id},true);if(r&&r.ok)dLoad();else toast(NET.errTxt(r&&r.error),"err")}catch(e){toast("Không kết nối được máy chủ","err")}};

/* ================= VẬN DỤNG ================= */
const AP={img:{},fb:{},hint:{},att:{},hb:{}};
const keysGet=()=>store.get("kh_apply_keys",{});
const apLname=lid=>{const l=findLesson(lid);return l?`${gName(l.g)} – Bài ${l.no}. ${l.name}`:""};
const apCtx=(lid,k)=>{const g=(typeof gdGet==="function"&&gdGet(lid))||{},ob=(g.obj||[]).join("; "),fb=(g.items||[]).map(i=>String(i.fb||"").trim()).filter(Boolean).slice(0,14).join(" | ");return((k&&k.ctx?"Ý cần vận dụng của câu này: "+k.ctx+"\n":"")+(ob?"Mục tiêu bài: "+ob+"\n":"")+(fb?"Chốt kiến thức trong bài: "+fb:"")).slice(0,3000)};
function applyList(lid){return(D.cfg.apply&&D.cfg.apply[lid])||[]}
function apply(l,el){const list=applyList(l.id),T=isTeacher(),lv={dat:["✅ Rất tốt","#dcfce7","#166534"],mot_phan:["🟡 Con làm được một phần","#fef9c3","#854d0e"],chua:["🔵 Con cần bổ sung thêm","#e0f2fe","#075985"]};
 let tools="";
 if(T)tools=`<div class="tool"><b style="width:100%">🛠 Giáo viên: câu hỏi VẬN DỤNG – Bài ${l.no}</b><button class="btn sm" onclick="SEC.apAdd()">➕ Thêm câu</button><button class="btn sm blue" onclick="$('apXls').click()">📥 Nhập từ Excel</button><button class="btn sm sec" onclick="SEC.apTpl()">⬇ Mẫu Excel</button><button class="btn sm warn" onclick="SEC.apSync()">☁ Đồng bộ đáp án lên máy chủ</button><button class="btn sm sec" onclick="SEC.apSubs()">👀 Xem bài làm của học sinh</button><button class="btn sm sec" onclick="SEC.apAiTest()">🤖 Kiểm tra AI</button><input type="file" id="apXls" accept=".xlsx" class="hidden" onchange="SEC.apXls(this.files[0]);this.value=''"><span class="muted" style="font-size:13px;width:100%">Câu hỏi hiện cho học sinh; <b>gợi ý đáp án và từ khóa chỉ lưu trên Google Sheet</b> để làm cơ sở phản hồi, học sinh không xem được.${netOn()?"":" <b>Chưa kết nối Google Sheets</b> nên chưa có phản hồi tự động."}</span></div>`;
 const keys=keysGet();
 el.innerHTML=tools+(list.length?`<div class="fb info">✍️ Hãy vận dụng kiến thức của bài vào thực tế. Con có thể <b>gõ câu trả lời</b> hoặc <b>viết ra giấy rồi chụp ảnh</b> tải lên. Chưa biết bắt đầu từ đâu? Bấm <b>💡 Gợi ý hướng trả lời</b>. Gửi bài xong con nhận phản hồi ngay và có thể <b>sửa lại rồi gửi lại</b>.</div>`+list.map((q,i)=>{const f=AP.fb[q.id],draft=LSget("kh_apd_"+q.id),img=AP.img[q.id];return `<div class="qbox" style="margin-bottom:14px" id="apq_${q.id}"><div class="qn">Câu vận dụng ${i+1}${T?` <span class="muted" style="font-weight:400">· ${keys[q.id]?.hint?"đã có gợi ý đáp án":"<b style='color:#b45309'>chưa có gợi ý đáp án</b>"}</span> <a href="#" style="font-weight:400" onclick="event.preventDefault();SEC.apAdd('${q.id}')">sửa</a> · <a href="#" style="color:#b91c1c;font-weight:400" onclick="event.preventDefault();SEC.apDel('${q.id}')">xóa</a>`:""}</div><div class="qt">${br(q.q)}</div>
  <div class="row" style="margin-top:6px"><button class="btn sm" style="background:#f59e0b" id="aph_${q.id}" onclick="SEC.apHint('${l.id}','${q.id}')">💡 Gợi ý hướng trả lời</button></div>${AP.hint[q.id]||q.dir?`<div class="fb info" style="margin-top:6px;background:#fffbeb;color:#78350f;border-color:#fcd34d">${q.dir?`<div>💡 <b>Gợi ý của thầy/cô:</b> ${br(q.dir)}</div>`:""}${AP.hint[q.id]?`<div style="${q.dir?"margin-top:6px;":""}">${br(AP.hint[q.id])}</div>`:""}</div>`:""}
  <textarea id="apt_${q.id}" rows="4" maxlength="3000" style="width:100%;margin-top:6px" placeholder="Con gõ câu trả lời ở đây…" oninput="SEC.apDraft('${q.id}',this.value)">${E(draft||"")}</textarea>
  <div class="row" style="margin-top:6px"><label class="btn sm blue" style="cursor:pointer">📷 Chụp ảnh<input type="file" accept="image/*" capture="environment" class="hidden" onchange="SEC.apImg('${q.id}',this.files[0]);this.value=''"></label><label class="btn sm sec" style="cursor:pointer">🖼 Chọn ảnh từ máy<input type="file" accept="image/*" class="hidden" onchange="SEC.apImg('${q.id}',this.files[0]);this.value=''"></label>${img?`<a href="#" onclick="event.preventDefault();SEC.apImg('${q.id}',null)" style="color:#b91c1c">✖ Bỏ ảnh</a>`:""}</div>
  ${img?`<img src="${img}" style="max-width:100%;max-height:220px;margin-top:6px;border-radius:10px;border:1px solid #cbd5e1">`:""}
  <div class="row" style="margin-top:8px"><button class="btn" id="apb_${q.id}" onclick="SEC.apSend('${l.id}','${q.id}')">${f?"✏️ Gửi lại bài đã sửa":"📨 Gửi bài & nhận phản hồi"}</button></div>
  ${f?`<div class="fb" style="margin-top:8px;background:${(lv[f.level]||["","#f1f5f9"])[1]};color:${(lv[f.level]||["","","#334155"])[2]}">${f.level&&lv[f.level]?`<b>${lv[f.level][0]}</b><br>`:""}${br(f.fb)}<div style="margin-top:6px;font-size:13px;opacity:.85">✏️ Con hãy chỉnh sửa câu trả lời ở khung phía trên theo gợi ý rồi bấm “Gửi lại bài đã sửa”.</div></div>`:""}</div>`}).join(""):`<div class="empty">${T?"Chưa có câu hỏi. Bấm “Thêm câu” hoặc nhập từ Excel.":"Bài này chưa có câu hỏi vận dụng."}</div>`)}
const LSget=k=>{try{return localStorage.getItem(k)||""}catch(e){return""}};
SEC.apDraft=(id,v)=>{try{localStorage.setItem("kh_apd_"+id,v)}catch(e){}};
SEC.apImg=async(id,f)=>{if(!f){delete AP.img[id];return secRender()}try{AP.img[id]=await shrinkImage(await readDataURL(f),1280,.78);const t=G("apt_"+id);if(t)SEC.apDraft(id,t.value);secRender();setTimeout(()=>G("apq_"+id)?.scrollIntoView({block:"center"}),50)}catch(e){toast("Không đọc được ảnh","err")}};
SEC.apSend=async(lid,qid)=>{const text=(G("apt_"+qid)?.value||"").trim(),img=AP.img[qid]||"";if(!text&&!img)return toast("Con hãy gõ câu trả lời hoặc chọn ảnh bài làm nhé","err");
 const me=who();if(!me||!me.name){toast("Con cần đăng nhập hoặc nhập họ tên trước khi gửi bài.","err");return stuForm()}
 if(!netOn()){toast("Chưa kết nối máy chủ nên chưa nhận xét được. Bài của con đã được lưu nháp trên máy.","err");return}
 const b=G("apb_"+qid);b.disabled=true;b.textContent="⏳ Thầy/cô AI đang đọc bài của con…";AP.att[qid]=(AP.att[qid]||0)+1;const qq=(applyList(lid).find(x=>x.id===qid)||{}).q||"";
 try{const r=await NET.post("apply_submit",{lesson:lid,qid,text,img,q:qq,attempt:AP.att[qid],lname:apLname(lid)});if(!r||!r.ok){toast(NET.errTxt(r&&r.error),"err");b.disabled=false;b.textContent="📨 Gửi bài & nhận phản hồi";return}
  AP.fb[qid]={fb:r.fb,level:r.level};delete AP.hb[qid];if(window.NET)NET.ev({ev:"apply",lesson:lid,sec:"apply",mode:"learn",info:JSON.stringify({q:qid,lv:r.level})});secRender();setTimeout(()=>G("apq_"+qid)?.scrollIntoView({block:"center"}),50)}
 catch(e){toast("Không gửi được, con kiểm tra mạng rồi gửi lại nhé","err");b.disabled=false;b.textContent="📨 Gửi bài & nhận phản hồi"}};
SEC.apHint=async(lid,qid)=>{const it=applyList(lid).find(x=>x.id===qid)||{},t=(G("apt_"+qid)?.value||"").trim(),b=G("aph_"+qid);
 if(t)SEC.apDraft(qid,t);
 if(!netOn()||!who()||!who().name){if(it.dir){AP.hint[qid]=AP.hint[qid]||"";secRender();return}toast("Con cần đăng nhập để nhận gợi ý từ trợ lý AI.","err");if(!who()||!who().name)stuForm();return}
 if(b){b.disabled=true;b.textContent="⏳ Đang nghĩ gợi ý…"}
 try{const r=await NET.post("apply_hint",{lesson:lid,qid,q:it.q||"",text:t,lname:apLname(lid)});if(r&&r.ok){AP.hint[qid]=r.hint;if(window.NET)NET.ev({ev:"apply_hint",lesson:lid,sec:"apply",mode:"learn",info:qid})}else if(it.dir){AP.hint[qid]=""}else{toast(NET.errTxt(r&&r.error),"err")}}
 catch(e){toast("Không kết nối được, con thử lại sau nhé","err")}
 secRender();setTimeout(()=>G("apq_"+qid)?.scrollIntoView({block:"center"}),50)};
SEC.apAiTest=async()=>{if(!netOn()||!NET.adminKey())return toast("Cần kết nối Google Sheets và nhập khóa quản trị.","err");toast("⏳ Đang kiểm tra AI…");
 try{const r=await NET.post("apply_ai",{},true);if(!r||!r.ok)return toast(NET.errTxt(r&&r.error),"err");
  modal(`<h3>🤖 Trạng thái AI phản hồi bài VẬN DỤNG</h3><div class="fb ${r.work?"good":"bad"}">${r.work?`✅ AI đang hoạt động (mô hình ${E(r.model)}). Học sinh nhận phản hồi và gợi ý do AI viết.`:r.key?`⚠️ Đã có khóa API nhưng gọi AI không thành công.<br><b>Lý do từ máy chủ AI:</b> <code>${E(r.err||"không rõ")}</code><br>${/401|authentication|invalid x-api-key/i.test(r.err||"")?"Khóa API sai hoặc dán thiếu ký tự: tạo khóa mới ở console.anthropic.com rồi dán lại.":/credit|balance|billing|402|429/i.test(r.err||"")?"Tài khoản API hết tiền hoặc vượt hạn mức: kiểm tra mục Billing/Limits.":/404|model/i.test(r.err||"")?"Tên mô hình không dùng được: báo thầy/cô kỹ thuật đổi AI_MODEL trong Code.gs.":/connect|Lỗi kết nối|permission|authoriz|UrlFetch/i.test(r.err||"")?"Apps Script chưa được cấp quyền kết nối ra ngoài: mở Code.gs, chạy thử hàm doGet hoặc setup một lần, bấm Cấp quyền, rồi triển khai phiên bản mới.":"Xem thêm ở Apps Script → Thực thi (Executions)."}`:"❌ Chưa cài khóa ANTHROPIC_API_KEY nên AI chưa hoạt động; hệ thống chỉ nhận xét theo từ khóa."}</div>${r.work?"":`<p>Cách bật: mở dự án Apps Script → ⚙ Cài đặt dự án → <b>Thuộc tính tập lệnh</b> → Thêm thuộc tính <code>ANTHROPIC_API_KEY</code> = khóa API (lấy tại console.anthropic.com). Không cần triển khai lại.</p>`}<div class="row"><button class="btn" onclick="closeModal()">Đóng</button></div>`)}catch(e){toast("Không kết nối được máy chủ","err")}};
/* --- giáo viên --- */
function applySet(lid,items){D.cfg.apply=D.cfg.apply||{};D.cfg.apply[lid]=items;saveD()}
SEC.apAdd=eid=>{const l0=findLesson(V.lesson),cur=eid?(applyList(l0.id).find(x=>x.id===eid)||{}):{},kk=eid?(keysGet()[eid]||{}):{};modal(`<h3>${eid?"✏️ Sửa":"➕ Thêm"} câu VẬN DỤNG</h3><input type="hidden" id="ap_id" value="${eid||""}"><div class="fg"><label>Câu hỏi (liên hệ kiến thức bài học với thực tế)</label><textarea id="ap_q" rows="3" style="width:100%" placeholder="Vì sao khi trồng cây trong nhà, em nên đặt cây gần cửa sổ?">${E(cur.q||"")}</textarea></div><div class="fg"><label>💡 Gợi ý hướng trả lời cho học sinh (HIỆN CÔNG KHAI khi con bấm “Gợi ý”; không phải đáp án) – tùy chọn</label><textarea id="ap_d" rows="3" style="width:100%" placeholder="Con hãy nghĩ: cây cần gì để tạo chất hữu cơ? Ánh sáng đi vào nhà từ đâu?">${E(cur.dir||"")}</textarea></div><div class="fg"><label>Đáp án / ý chính (chỉ giáo viên và hệ thống thấy) – AI dùng để nhận xét bài của con</label><textarea id="ap_h" rows="4" style="width:100%" placeholder="Cây cần ánh sáng để quang hợp; thiếu sáng cây vàng, yếu…">${E(kk.hint||"")}</textarea></div><div class="fg"><label>📘 Kiến thức trong bài mà câu này cần vận dụng (AI bám vào đây để nhận xét và định hướng) – tùy chọn</label><textarea id="ap_c" rows="3" style="width:100%" placeholder="Quang hợp: cây hấp thụ ánh sáng, nước, CO2 tạo chất hữu cơ và O2; thiếu ánh sáng quang hợp giảm…">${E(kk.ctx||"")}</textarea><div class="muted" style="font-size:12px">Hệ thống cũng tự lấy mục tiêu bài và các ô “chốt kiến thức” trong Phiếu hướng dẫn học của bài này.</div></div><div class="fg"><label>Từ khóa/ý chính (cách nhau dấu ;) – dùng để nhận xét tự động khi AI chưa bật</label><input type="text" id="ap_k" style="width:100%" placeholder="ánh sáng; quang hợp; chất hữu cơ" value="${E(kk.kw||"")}"></div><div class="row"><button class="btn" onclick="SEC.apAddDo()">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
SEC.apAddDo=()=>{const q=G("ap_q").value.trim();if(!q)return toast("Hãy nhập câu hỏi","err");const l=findLesson(V.lesson),eid=G("ap_id").value,id=eid||"a"+newId(),dir=G("ap_d").value.trim(),ls=applyList(l.id).slice(),item={id,q};if(dir)item.dir=dir;if(eid)ls[ls.findIndex(x=>x.id===eid)]=item;else ls.push(item);applySet(l.id,ls);const k=keysGet();k[id]={lesson:l.id,q,hint:G("ap_h").value.trim(),kw:G("ap_k").value.trim(),ctx:G("ap_c").value.trim()};store.set("kh_apply_keys",k);closeModal();secRender();toast(`✅ Đã ${eid?"sửa":"thêm"}. Nhớ bấm “Đồng bộ đáp án lên máy chủ”.`)};
SEC.apDel=id=>{if(!confirm("Xóa câu vận dụng này?"))return;const l=findLesson(V.lesson);applySet(l.id,applyList(l.id).filter(x=>x.id!==id));const k=keysGet();delete k[id];store.set("kh_apply_keys",k);secRender()};
SEC.apSync=async()=>{if(!netOn()||!NET.adminKey())return toast("Cần kết nối Google Sheets và nhập khóa quản trị (☁ Kết nối & HS).","err");const k=keysGet();
 const items=Object.entries(D.cfg.apply||{}).flatMap(([lid,ls])=>ls.map(x=>({lesson:lid,id:x.id,q:x.q,hint:(k[x.id]||{}).hint||"",kw:(k[x.id]||{}).kw||"",ctx:apCtx(lid,k[x.id])})));
 if(!items.length)return toast("Chưa có câu hỏi nào để đồng bộ","err");
 try{const r=await NET.post("apply_put",{items},true);if(r&&r.ok)toast(`✅ Đã đồng bộ ${r.n} câu (gợi ý đáp án) lên Google Sheet`);else toast(NET.errTxt(r&&r.error),"err")}catch(e){toast("Không kết nối được máy chủ","err")}};
SEC.apTpl=()=>download(buildWorkbook([{name:"VanDung",head:["Lesson (số bài)","Question (câu hỏi vận dụng)","Hint (gợi ý đáp án)","Keywords (từ khóa, cách nhau ;)","Direction (gợi ý hướng trả lời hiện cho học sinh – tùy chọn)","Knowledge (kiến thức trong bài mà câu cần vận dụng – AI bám vào đây)"],rows:[["","Vì sao nên đặt cây gần cửa sổ?","Cây cần ánh sáng để quang hợp, thiếu sáng cây vàng và yếu.","ánh sáng; quang hợp; chất hữu cơ","Cây cần gì để tạo chất hữu cơ? Ánh sáng vào nhà từ đâu?","Quang hợp: cây hấp thụ ánh sáng, nước, CO2 tạo chất hữu cơ và O2; thiếu sáng thì quang hợp giảm, cây vàng, yếu."],["","Giải thích vì sao khi chạy nhanh em thở gấp hơn.","Cơ thể cần nhiều năng lượng nên tăng hô hấp tế bào, cần nhiều O2 và thải CO2.","năng lượng; hô hấp; oxygen; carbon dioxide","Khi chạy, cơ cần thêm gì? Hô hấp tế bào lấy và thải khí nào?","Hô hấp tế bào: phân giải chất hữu cơ với O2 giải phóng năng lượng, tạo CO2 và hơi nước; vận động nhiều cần nhiều năng lượng."]],widths:[16,60,60,40,60,70]}],[["Hướng dẫn"],["Mỗi dòng là một câu vận dụng. Để trống cột Lesson thì câu thuộc bài đang mở; hoặc ghi số bài của lớp đang chọn."],["Hint là gợi ý đáp án (học sinh không thấy). Keywords dùng để nhận xét tự động khi chưa dùng AI. Direction hiện công khai khi học sinh bấm “Gợi ý hướng trả lời”. Knowledge là kiến thức của bài mà câu hỏi cần vận dụng: AI dựa vào đây để nhận xét thiếu sót và định hướng."],["Sau khi nhập nhớ bấm “Đồng bộ đáp án lên máy chủ”."]]),"Mau-VAN-DUNG.xlsx");
SEC.apXls=async f=>{if(!f)return;try{const sh=await xlsxSheets(await f.arrayBuffer()),s=sh.find(x=>!/hướng dẫn/i.test(x.name))||sh[0],rows=s.rows;if(rows.length<2)return toast("Tệp chưa có dữ liệu","err");
 const h=rows[0].map(nd),ci=(re,d)=>{const i=h.findIndex(x=>re.test(x));return i<0?d:i};const iL=ci(/lesson|bai/,0),iQ=ci(/question|cau hoi/,1),iH=ci(/hint|goi y/,2),iK=ci(/keyword|tu khoa/,3),iD=ci(/direction|huong/,4),iC=ci(/knowledge|kien thuc/,5);
 const cur=findLesson(V.lesson),g=cur.g,all=lessonsOf(g),k=keysGet();let n=0,bad=0;const by={};
 rows.slice(1).forEach(r=>{const q=String(r[iQ]||"").trim();if(!q)return;const raw=String(r[iL]||"").trim();let l=cur;if(raw){l=all.find(x=>String(x.no)===raw.replace(/^bai\s*/i,"")||nd(x.name)===nd(raw));if(!l){bad++;return}}
  const id="a"+newId();(by[l.id]=by[l.id]||[]).push(Object.assign({id,q},String(r[iD]||"").trim()?{dir:String(r[iD]).trim()}:{}));k[id]={lesson:l.id,q,hint:String(r[iH]||"").trim(),kw:String(r[iK]||"").trim(),ctx:String(r[iC]||"").trim()};n++});
 Object.entries(by).forEach(([lid,add])=>applySet(lid,applyList(lid).concat(add)));store.set("kh_apply_keys",k);secRender();toast(`✅ Đã nhập ${n} câu${bad?` (${bad} dòng không tìm thấy bài)`:""}. Bấm “Đồng bộ đáp án lên máy chủ”.`)}catch(e){toast("Không đọc được tệp Excel: "+e.message,"err")}};
SEC.apSubs=async()=>{if(!netOn()||!NET.adminKey())return toast("Cần kết nối Google Sheets và nhập khóa quản trị.","err");
 try{const r=await NET.post("apply_list",{},true);if(!r||!r.ok)return toast(NET.errTxt(r&&r.error),"err");const l=findLesson(V.lesson),L=r.items.filter(x=>x.lesson===l.id).reverse(),qs=Object.fromEntries(applyList(l.id).map((x,i)=>[x.id,i+1]));
  modal(`<h3>👀 Bài làm VẬN DỤNG – Bài ${l.no}</h3>${L.length?`<div style="max-height:60vh;overflow:auto">${L.map(x=>`<div class="qbox" style="margin-bottom:8px"><b>${E(x.name)}</b> · ${E(x.cls)} · <span class="muted">câu ${qs[x.qid]||"?"} · ${when(x.t)}</span><div>${br(x.text)}</div>${x.img?`<a href="${E(x.img)}" target="_blank" rel="noopener">🖼 Xem ảnh bài làm</a>`:""}<div class="fb info" style="margin-top:4px">${br(x.fb)}</div></div>`).join("")}</div>`:`<div class="empty">Chưa có bài làm nào.</div>`}<div class="row"><button class="btn" onclick="closeModal()">Đóng</button></div>`,true)}catch(e){toast("Không kết nối được máy chủ","err")}};
/* ===== BỘ LỌC TỪ NGỮ KHÔNG PHÙ HỢP (dùng chung web + máy chủ) ===== */
function khBad(text){
 var raw=String(text==null?"":text),low=raw.toLowerCase();try{low=low.normalize("NFC")}catch(e){}
 var HAS_DIA=/[ăâêôơưđàáạảãầấậẩẫằắặẳẵèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/.test(low);
 /* A: nhận dạng cả khi gõ không dấu */
 var A={dit:1,ditme:1,dume:1,duma:1,dumay:1,dcm:1,dkm:1,vcl:1,vkl:1,clgt:1,cmm:1,clm:1,cdm:1,dmm:1,dcmm:1,djt:1,fuck:1,fuk:1,fck:1,fucking:1,shit:1,bitch:1,asshole:1,cunt:1,motherfucker:1};
 var AP=[" con mm "," thang bm "," cai db "," mat lon "," cai lon "," me mm "," dit "," bo may "," dit me "," du ma "," dit con "," dit cu "," dit bo "," me may "," bo may "," con me may "," thang cho "," do cho "," con cho may "," suc vat "," oc cho "," cam mom "," im mom "," cut di "];
 /* B: chỉ khi có dấu (tránh nhầm chữ không dấu như buoi=buổi, ngu=ngủ, tao=tạo) */
 var B={"đéo":1,"đếch":1,"đụ":1,"địt":1,"đệt":1,"đệch":1,"lồn":1,"cặc":1,"buồi":1,"cứt":1,"đĩ":1,"đm":1,"đmm":1,"đcm":1,"đkm":1,"đcmm":1,"đjt":1,"ngu":1,"đần":1,"khùng":1,"mày":1,"tao":1,"thằng":1,"tụi":0,"mầy":1,"ngốc":1,"điếm":1,"đao":1,"đb":1,"bm":0,"chó":0,"súc":0};
 var BP=[" thằng bm "," cái đb "," cái lồn "," cái lon "," mặt lồn "," mặt lon "," bố mày "," mẹ mày "," đồ chó "," thằng chó "," chó chết "," chó má "," súc vật "," óc chó "," đồ ngu "," thằng ngu "," ngu ngốc "," đồ dốt "," câm mồm "," im mồm "," câm miệng "," cút đi "," mẹ mày "," bố mày "," tụi mày "," bọn mày "," ông đây "," bà đây "," đồ khốn "," khốn nạn "," mặt lồn "," đồ điên "," thằng điên "," con điên "," thằng khốn "," con khốn "];
 function strip(s){try{s=s.normalize("NFD").replace(/[̀-ͯ]/g,"")}catch(e){}return s.replace(/đ/g,"d")}
 function leet(s){return s.replace(/@/g,"a").replace(/0/g,"o").replace(/1/g,"i").replace(/3/g,"e").replace(/\$/g,"s").replace(/5/g,"s")}
 function coll(s){return s.replace(/(.)\1+/g,"$1")}

 function S(a){var o={};a.split(" ").forEach(function(x){o[x]=1});return o}
 var UNIT=S("vi do bang tinh doi quy sang ra va hoac la tu den cm dm km m mm duoc co chi");
 var CUE=S("cai thang mat dau cu oc khon dien suc cam im tao may ngu lon buoi dit cac cut");
 var U=S("ngu tao dan dao thang");
 var AMB={buoi:{p:S("mot hai ba bon nam sau moi cac nhieu may het tung hom ca moi"),n:S("sang chieu toi trua hoc nay ngoai thao sinh lam lop cuoi truoc sau do kia nao dau")},
  lon:{p:S("mot hai ba vo cai chiec to nho"),n:S("nuoc bia sua nhom thiec coca pepsi hon nhat the nhieu nua")},
  chan:{p:S("hai bon sau ba mot nhieu cac nhung ban doi chi mong"),n:S("truoc sau tay dong nuoi troi ech cua ga vit nhen doi cau bang")}};
 var toks=low.split(/[^a-zà-ỹđ0-9@$_]+/i).filter(Boolean),found=[];
 var sT=toks.map(function(t){return leet(strip(t))});
 toks.forEach(function(t,i){
  var s=sT[i],c=coll(s),o=coll(t),pv=sT[i-1]||"",nx2=sT[i+1]||"",rp=toks[i-1]||"",rn=toks[i+1]||"",isNum=function(x){return /^[0-9]+([.,][0-9]+)?$/.test(x)};
  if(s==="mm"||c==="mm"){if(!(isNum(rp)||isNum(rn)||UNIT[pv]))found.push(t);return}
  if(AMB[c]||AMB[s]){var w=AMB[c]||AMB[s];if(!(w.p[pv]||w.n[nx2]||isNum(rp)))found.push(t);return}
  if(!HAS_DIA&&U[c]){if(CUE[pv]||CUE[nx2]||toks.length<=1)found.push(t);return}
  if(A[s]||A[c])found.push(t);
  else if(HAS_DIA&&(B[t]===1||B[o]===1)){var nx=toks[i+1]||"";if(t==="mày"&&nx==="mò")return;if(t==="tao"&&/^(ra|nên|thành|dựng|lập|hình|nó|được|điều)$/.test(nx))return;found.push(t)}});
 /* cụm từ */
 var jS=" "+sT.join(" ")+" ",jT=" "+toks.join(" ")+" ",jC=" "+sT.map(coll).join(" ")+" ";
 AP.forEach(function(p){if(jS.indexOf(p)>=0||jC.indexOf(p)>=0){if(HAS_DIA&&/ (cho|may|cut|mom) /.test(p)&&jT.indexOf(p)<0&&jS.indexOf(p)>=0&&!/ (dit|du|suc|oc) /.test(p))return;found.push(p.trim())}});
 if(HAS_DIA)BP.forEach(function(p){if(jT.indexOf(p)>=0)found.push(p.trim())});
 /* tách chữ để né lọc: đ i t, d.i.t */
 var run="",rr="";toks.concat(["#"]).forEach(function(t){if(t.length===1&&/[a-zà-ỹđ]/.test(t)){run+=strip(t);rr+=t}else{if((run.length>=3&&(A[run]||A[coll(run)]))||(rr.length>=2&&rr.charAt(0)==="đ"&&B[rr]===1))found.push(rr.split("").join(" "));run="";rr=""}});
 var seen={},out=[];found.forEach(function(x){if(!seen[x]){seen[x]=1;out.push(x)}});return out}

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
   t: yn · ck · tf (items) · mc · multi · match (pairs) · kw (bank) · fill · ess; mỗi câu có hint (gợi ý) và fb (chốt kiến thức)             */
const GP=[["KHỞI ĐỘNG","Gợi mở, nhớ lại điều con đã biết","#16a34a","E2F5E7"],["KHÁM PHÁ","Khai thác nội dung bài từng bước: đọc, quan sát, phán đoán","#0284c7","DDF0FB"],["HIỂU VÀ GIẢI THÍCH","Rút ra kiến thức: vì sao, so sánh, ý nghĩa","#7c3aed","EAE3FB"],["VẬN DỤNG","Dùng kiến thức vào tình huống thực tế","#d97706","FDEBCB"]];
const GT={yn:"Đúng / Sai",ck:"Có / Không",tf:"Nhận định Đúng/Sai (nhiều ý)",mc:"Tích chọn 1 đáp án",multi:"Tích chọn nhiều đáp án",match:"Ghép cột",kw:"Chọn từ khóa điền chỗ trống",fill:"Điền ngắn",ess:"Tự viết (tự luận)"};
const gdGet=lid=>(D.cfg.guide&&D.cfg.guide[lid])||null;
function gdSet(lid,g){D.cfg.guide=D.cfg.guide||{};D.cfg.guide[lid]=g;saveD()}
const gdHas=l=>{const g=gdGet(l.id);return!!(g&&((g.obj||[]).length||(g.items||[]).length))};
SEC.first=l=>(isTeacher()||gdHas(l))?[["guide","HƯỚNG DẪN TỰ HỌC","🧭"]]:[];
SEC.hasGuide=gdHas;
const gdId=()=>"g"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const gdDraftKey=id=>"kh_gd_"+id;
const gdAns=id=>{try{return JSON.parse(localStorage.getItem(gdDraftKey(id))||"{}")}catch(e){return{}}};
const gdAnsSet=(id,o)=>{try{localStorage.setItem(gdDraftKey(id),JSON.stringify(o))}catch(e){}};
const AL="ABCDEF";
const gdRev={};
const gdNorm=s=>String(s==null?"":s).toLowerCase().normalize("NFC").replace(/\s+/g," ").replace(/[.,;:!?]+$/,"").trim();
function gdShuf(it){const n=(it.pairs||[]).length,a=[...Array(n).keys()];let h=0;for(const c of String(it.id))h=(h*31+c.charCodeAt(0))>>>0;const r=()=>(h=(h*1664525+1013904223)>>>0)/4294967296;for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const gdKwAns=it=>String(it.a||"").split(";").map(x=>x.trim());
function gdBank(it){const w=[...new Set([...gdKwAns(it),...String(it.bank||"").split(",").map(x=>x.trim())].filter(Boolean))];let h=0;for(const c of String(it.id))h=(h*17+c.charCodeAt(0))>>>0;return w.sort((x,y)=>((h^x.length*7919+x.charCodeAt(0))%97)-((h^y.length*7919+y.charCodeAt(0))%97)||x.localeCompare(y))}
function gdAnswerText(it){const t=it.t;
 if(t==="mc"){const i=+it.a;return isNaN(i)||!it.o?"":AL[i]+". "+(it.o[i]||"")}
 if(t==="multi")return(it.a||[]).map(i=>AL[i]+". "+((it.o||[])[i]||"")).join("; ");
 if(t==="tf")return(it.items||[]).map((m,i)=>"abcdef"[i]+") "+(m.answer?"Đúng":"Sai")).join("; ");
 if(t==="match"){const sh=gdShuf(it);return(it.pairs||[]).map((p,i)=>(i+1)+" – "+AL[sh.indexOf(i)]).join(";  ")}
 if(t==="kw")return gdKwAns(it).map((w,i)=>(i+1)+") "+w).join("  ");
 return String(it.a||"").split("|").join("  hoặc  ")}
function gdCheckItem(it,v){const t=it.t;
 if(t==="ess")return null;
 if(t==="mc")return v===undefined||v===null?false:+v===+it.a;
 if(t==="multi"){const a=[...(it.a||[])].sort().join(),b=[...(Array.isArray(v)?v:[])].sort().join();return a===b&&a!==""}
 if(t==="yn"||t==="ck")return it.a?v===it.a:null;
 if(t==="tf"){const n=(it.items||[]).length;return Array.isArray(v)&&n>0&&Array.from({length:n},(_,i)=>v[i]===it.items[i].answer).every(Boolean)}
 if(t==="fill"){if(!String(it.a||"").trim())return null;return String(it.a).split("|").map(gdNorm).includes(gdNorm(v))}
 if(t==="match"){const n=(it.pairs||[]).length;return Array.isArray(v)&&n>0&&Array.from({length:n},(_,i)=>v[i]===i).every(Boolean)}
 if(t==="kw"){const a=gdKwAns(it);return Array.isArray(v)&&a.every((w,i)=>gdNorm(v[i])===gdNorm(w))}
 return null}
function gdComplete(it,v){const t=it.t;
 if(t==="mc")return v!==undefined&&v!==null;
 if(t==="yn"||t==="ck")return!!v;
 if(t==="multi")return Array.isArray(v)&&v.length>0;
 if(t==="tf"){const n=(it.items||[]).length;return Array.isArray(v)&&Array.from({length:n},(_,i)=>typeof v[i]==="boolean").every(Boolean)}
 if(t==="match"){const n=(it.pairs||[]).length;return Array.isArray(v)&&Array.from({length:n},(_,i)=>typeof v[i]==="number"&&v[i]>=0).every(Boolean)}
 if(t==="kw"){const n=gdKwAns(it).length;return Array.isArray(v)&&Array.from({length:n},(_,i)=>!!v[i]).every(Boolean)}
 return String(v||"").trim()!==""}
const GC={},GS={},GA={},GH={};
function gdRedraw(id){const l=findLesson(V.lesson),g=gdGet(l.id)||{items:[]},y=scrollY,box=id&&!g.seq&&$("gdq_"+id);
 if(box){const it=g.items.find(x=>x.id===id),n=+box.dataset.n,t=document.createElement("div");t.innerHTML=gdItemHTML(l,g,it,n,gdAns(l.id),isTeacher());box.replaceWith(t.firstElementChild);
  const res=GC[l.id]||{},done=g.items.filter(x=>res[x.id]!==undefined).length,pg=document.querySelector("#sec .prog i");if(pg){pg.style.width=(g.items.length?done/g.items.length*100:0)+"%";if(pg.parentNode.previousElementSibling)pg.parentNode.previousElementSibling.textContent=`Đã qua ${done}/${g.items.length} bước`}}
 else guideView(l,$("sec"));
 SEC.init();scrollTo(0,y)}
/* ---- Sách giáo khoa theo bài (link Google Drive) ---- */
const bkId=u=>{const m=String(u||"").match(/(?:\/d\/|[?&]id=)([\w-]{15,})/);return m?m[1]:""};
const bkSrc=u=>/(drive|docs)\.google\.com/.test(u)&&bkId(u)?`https://drive.google.com/file/d/${bkId(u)}/preview`:u;
const bkOpen=u=>/(drive|docs)\.google\.com/.test(u)&&bkId(u)?`https://drive.google.com/file/d/${bkId(u)}/view`:u;
SEC.bookOpen=false;
function bookWrap(l,g,h){if(!g.book)return h;const op=SEC.bookOpen;
 return `<div class="gdsplit ${op?"open":""}" id="gd_split"><div class="gdmain"><div class="row gdbkrow" style="margin:8px 0;align-items:center">${!op&&!SEC.bookSeen?`<span class="gdhand" id="gd_hand">👉</span>`:""}<button class="btn gdbk ${!op&&!SEC.bookSeen?"pulse":""}" id="gd_bkbtn" onclick="SEC.gdBook()">📖 Mở / đóng sách giáo khoa – Bài ${l.no}</button><span class="muted" style="font-size:13px">Sách hiện ngay bên cạnh để con vừa đọc vừa trả lời.</span></div>${h}</div><aside class="gdbook" id="gd_book"><div class="gdbh"><b>📖 Sách giáo khoa – Bài ${l.no}</b><span class="sp"></span><a class="btn sm sec" href="${E(bkOpen(g.book))}" target="_blank" rel="noopener">↗ Tab mới</a><button class="btn sm red" onclick="SEC.gdBook(false)">✕ Đóng</button></div><div class="gdbf" id="gd_bf">${op?`<iframe src="${E(bkSrc(g.book))}" loading="lazy" allowfullscreen></iframe>`:""}</div></aside></div><button class="gdfab" onclick="SEC.gdBook(true)">📖 Mở sách</button>`}
SEC.gdBook=on=>{const l=findLesson(V.lesson),g=l&&gdGet(l.id),sp=$("gd_split");if(!g||!g.book||!sp)return;on=on===undefined?!sp.classList.contains("open"):!!on;SEC.bookOpen=on;if(on){SEC.bookSeen=true;const h=$("gd_hand");if(h)h.remove();const bb=$("gd_bkbtn");if(bb)bb.classList.remove("pulse")}sp.classList.toggle("open",on);const f=$("gd_bf");if(on&&f&&!f.querySelector("iframe")){f.innerHTML=`<iframe src="${E(bkSrc(g.book))}" allowfullscreen></iframe>`}
 if(on)setTimeout(()=>{const b=$("gd_book");if(b&&innerWidth<900)b.scrollIntoView({block:"end"})},50)};
SEC.gdBookLink=id=>{const l=findLesson(id||V.lesson),g=gdGet(l.id)||{obj:[],items:[]};
 modal(`<h3>📖 Link sách giáo khoa – Bài ${l.no}</h3><p class="muted">Dán link file PDF của bài này trên Google Drive. File cần để chế độ “Bất kỳ ai có đường liên kết đều xem được”; nên tắt tùy chọn cho người xem tải xuống, in và sao chép.</p><div class="fg"><input type="url" id="bk_u" style="width:100%" placeholder="https://drive.google.com/file/d/…/view" value="${E(g.book||"")}"></div><div class="row"><button class="btn" onclick="SEC.gdBookSave('${l.id}',$('bk_u').value)">💾 Lưu</button><button class="btn sec" onclick="window.open(bkOpenSafe($('bk_u').value),'_blank')">🔎 Thử mở</button><button class="btn sec" onclick="SEC.gdBookSave('${l.id}','')">🗑 Xóa link</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
window.bkOpenSafe=u=>bkOpen(String(u||"").trim());
SEC.gdBookSave2=(id,u,el)=>{u=String(u||"").trim();if(u&&!/^https?:\/\//i.test(u)){toast("Link phải bắt đầu bằng https://","err");return}const g=gdGet(id)||{obj:[],items:[]};g.book=u;gdSet(id,g);if(el)el.style.background=u?"#dcfce7":"";toast(u?"✅ Đã lưu link":"Đã xóa link")};
SEC.gdBookSave=(id,u)=>{u=String(u||"").trim();if(u&&!/^https?:\/\//i.test(u))return toast("Link phải bắt đầu bằng https://","err");const g=gdGet(id)||{obj:[],items:[]};g.book=u;gdSet(id,g);closeModal();toast(u?"✅ Đã lưu link sách giáo khoa":"Đã xóa link sách");if(V.lesson===id)secRender()};
function guideView(l,el){const g=gdGet(l.id)||{obj:[],items:[]},T=isTeacher(),ans=gdAns(l.id),res=GC[l.id]||{},items=g.items||[];
 let h="";
 if(T)h+=`<div class="tool"><b style="width:100%">🛠 Giáo viên: HƯỚNG DẪN TỰ HỌC – Bài ${l.no}</b><button class="btn sm" onclick="SEC.gdObj()">🎯 Sửa mục tiêu</button><button class="btn sm" style="background:#7c3aed" onclick="SEC.gdBookLink()">📖 Link sách giáo khoa${g.book?" ✓":""}</button><button class="btn sm blue" onclick="SEC.gdItem('')">➕ Thêm câu vào phiếu</button><button class="btn sm warn" onclick="SEC.gdAuto()">🧩 Chèn khung mẫu (gợi ý cách đặt câu)</button><button class="btn sm sec" onclick="SEC.gdExportChap()">📄 Xuất cả chương (.docx)</button><button class="btn sm" style="background:#0f766e" onclick="SEC.gaTpl()">⬇ Tải mẫu Excel</button><button class="btn sm blue" onclick="admGrade='${l.g}';$('gdXls').click()">⬆ Tải Excel lên (cả ${gName(l.g)})</button><button class="btn sm sec" onclick="admGrade='${l.g}';SEC.gaExport()">📤 Xuất Excel</button><input type="file" id="gdXls" accept=".xlsx" class="hidden" onchange="admGrade='${l.g}';SEC.gaImport(this.files[0]);this.value=''"><label class="muted" style="font-size:13px;display:flex;align-items:center;gap:6px"><input type="checkbox" ${g.seq?"checked":""} onchange="SEC.gdSeq(this.checked)"> Mở từng bước (làm xong câu trước mới hiện câu sau)</label><label class="muted" style="font-size:13px;display:flex;align-items:center;gap:6px"><input type="checkbox" ${g.show?"checked":""} onchange="SEC.gdShow(this.checked)"> Hiện luôn đáp án cho học sinh</label><span class="muted" style="font-size:13px;width:100%">Phiếu này để <b>khai thác nội dung bài từng bước</b> (không phải phiếu củng cố – phần ôn tập có mục riêng). Mỗi câu nên ngắn: Có/Không, Đúng/Sai, nhận định, ghép, chọn từ khóa… kèm <b>💡 gợi ý</b> (hiện khi học sinh làm sai) và <b>📌 chốt kiến thức</b> (hiện sau khi làm đúng).</span></div>`;
 if(!(g.obj||[]).length&&!items.length){el.innerHTML=h+`<div class="empty">${T?"Bài này chưa có phiếu. Bấm “Chèn khung mẫu” để có sườn các bước, hoặc tự thêm từng câu / nhập từ Excel (Quản trị → 🧭 Phiếu tự học).":"Phiếu hướng dẫn tự học của bài này đang được cập nhật."}</div>`;return}
 h+=`<div class="card" style="background:#f0fdf4;border:2px solid #86efac;margin:10px 0"><h3 style="margin:0 0 6px">🎯 Mục tiêu bài học</h3>${(g.obj||[]).length?`<ul style="margin:0;padding-left:22px;line-height:1.7">${g.obj.map(x=>`<li>${E(x)}</li>`).join("")}</ul>`:`<span class="muted">Chưa có mục tiêu.</span>`}</div>`;
 h+=`<div class="row" style="margin:8px 0">${T?`<button class="btn" onclick="SEC.gdDocx('${l.id}',false)">📄 Tải phiếu để in (.docx)</button><button class="btn sec" onclick="SEC.gdDocx('${l.id}',true)">📄 Bản có đáp án (.docx)</button><button class="btn sec" onclick="SEC.gdPick('${l.id}')">☑ Chọn câu để xuất Word</button>`:""}<button class="btn sec sm" onclick="SEC.gdClear('${l.id}')">🗑 Làm lại phiếu</button></div>`;
 const done=items.filter(it=>res[it.id]!==undefined).length;
 if(!T)h+=`<div class="fb info">🧭 Con đi <b>từng bước</b>: đọc/quan sát nội dung bài (chỗ có 👉 Xem), rồi trả lời. Làm chưa đúng thì có <b>💡 gợi ý</b>, con thử lại nhé. Có thể in phiếu ra giấy để vừa làm vừa tra cứu trên web.</div><div style="margin:8px 0"><div class="muted" style="font-size:13px">Đã qua ${done}/${items.length} bước</div><div class="prog"><i style="width:${items.length?done/items.length*100:0}%"></i></div></div>`;
 let n=0,locked=false,lastP=-1;
 items.forEach(it=>{n++;if(locked)return;
  if(it.p!==lastP){lastP=it.p;const p=GP[it.p];h+=`<div style="margin:14px 0 6px;padding:8px 12px;border-radius:10px;background:#${p[3]};border-left:6px solid ${p[2]}"><b style="color:${p[2]}">PHẦN ${it.p+1}. ${p[0]}</b> <span class="muted" style="font-size:13px">– ${p[1]}</span></div>`}
  h+=gdItemHTML(l,g,it,n,ans,T);
  if(g.seq&&!T&&res[it.id]===undefined)locked=true});
 if(locked)h+=`<div class="empty" style="margin:10px 0">🔒 Hoàn thành bước trên để mở bước tiếp theo.</div>`;
 const st=GS[l.id],pct=st&&st.tot?Math.round(st.ok/st.tot*100):0;
 h+=`<div class="card" id="gd_sum" style="margin-top:14px;background:#fffbeb;border:2px solid #fcd34d"><div class="row"><button class="btn" onclick="SEC.gdCheck('${l.id}')">✅ Hoàn thành &amp; nộp phiếu</button><span class="muted" style="font-size:13px">Nộp khi con đã đi hết các bước. Câu tự viết do thầy/cô xem.</span></div>${st?`<div style="margin-top:8px;font-size:16px"><b>Kết quả:</b> đúng <b>${st.ok}/${st.tot}</b> câu tự chấm (${pct}%) · đã trả lời ${st.done}/${st.n} bước${st.tot&&st.ok===st.tot?` · <span style="color:#166534">Tuyệt vời! 🎉</span>`:""}</div>`:""}</div>`;
 el.innerHTML=bookWrap(l,g,h)}
function gdItemHTML(l,g,it,n,ans,T){const v=ans[it.id],id=it.id,lid=l.id,res=(GC[lid]||{})[id],att=(GA[lid]||{})[id]||0,showHint=(GH[lid]||{})[id];let body="",auto="";
 const hole='<span style="display:inline-block;min-width:80px;border-bottom:2px dotted #64748b">&nbsp;</span>';
 let q=E(it.q).replace(/\n/g,"<br>");
 const rad=(o,k)=>`<label style="cursor:pointer;margin-right:16px"><input type="radio" name="gd_${id}" ${v===o?"checked":""} onchange="SEC.gdChgV('${lid}','${id}',${k})"> ${E(o)}</label>`;
 if(it.t==="kw"){let k=0;const bank=gdBank(it),cur=Array.isArray(v)?v:[];
  q=q.replace(/_{3,}/g,()=>{const i=k++;return `<select style="margin:0 3px;padding:3px 6px;border:2px solid #7c3aed;border-radius:8px;font-weight:700;color:#5b21b6;background:#faf5ff" onchange="SEC.gdChg('${lid}','${id}',${i},this.value)"><option value="">▼ chọn từ</option>${bank.map(w=>`<option ${cur[i]===w?"selected":""}>${E(w)}</option>`).join("")}</select>`});
  body=`<div class="muted" style="font-size:13px;margin-top:4px">Từ khóa gợi ý: ${bank.map(w=>`<span class="pill" style="background:#ede9fe;color:#5b21b6">${E(w)}</span>`).join(" ")}</div>`}
 else q=q.replace(/_{3,}/g,hole);
 if(it.t==="mc")body=`<div style="display:grid;gap:4px;margin-top:6px">${(it.o||[]).map((o,i)=>o?`<label style="cursor:pointer"><input type="radio" name="gd_${id}" ${v===i?"checked":""} onchange="SEC.gdChgV('${lid}','${id}',${i})"> <b>${AL[i]}.</b> ${E(o)}</label>`:"").join("")}</div>`;
 else if(it.t==="multi"){const cur=Array.isArray(v)?v:[];body=`<div style="display:grid;gap:4px;margin-top:6px">${(it.o||[]).map((o,i)=>o?`<label style="cursor:pointer"><input type="checkbox" ${cur.includes(i)?"checked":""} onchange="SEC.gdToggle('${lid}','${id}',${i},this.checked)"> <b>${AL[i]}.</b> ${E(o)}</label>`:"").join("")}</div>`;auto="btn"}
 else if(it.t==="yn")body=`<div class="row" style="margin-top:6px">${["Đúng","Sai"].map(o=>rad(o,`'${o}'`)).join("")}</div>`;
 else if(it.t==="ck")body=`<div class="row" style="margin-top:6px">${["Có","Không"].map(o=>rad(o,`'${o}'`)).join("")}</div>`;
 else if(it.t==="tf"){const cur=Array.isArray(v)?v:[];body=`<table class="tf" style="margin-top:6px"><tr><th>Nhận định</th><th class="c">Đúng</th><th class="c">Sai</th></tr>${(it.items||[]).map((m,i)=>`<tr><td>${"abcdef"[i]}) ${E(m.text)}</td><td class="c"><input type="radio" name="gd_${id}_${i}" ${cur[i]===true?"checked":""} onchange="SEC.gdChg('${lid}','${id}',${i},true)"></td><td class="c"><input type="radio" name="gd_${id}_${i}" ${cur[i]===false?"checked":""} onchange="SEC.gdChg('${lid}','${id}',${i},false)"></td></tr>`).join("")}</table>`}
 else if(it.t==="match"){const sh=gdShuf(it),cur=Array.isArray(v)?v:[];
  body=`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px 14px;margin-top:8px;align-items:center"><b class="muted" style="font-size:13px">Cột A</b><b class="muted" style="font-size:13px">Chọn ở cột B</b>${(it.pairs||[]).map((pr,i)=>`<div style="background:#f1f5f9;border-radius:8px;padding:6px 10px"><b>${i+1}.</b> ${E(pr[0])}</div><select style="padding:6px;border:2px solid #0284c7;border-radius:8px" onchange="SEC.gdChg('${lid}','${id}',${i},this.value===''?-1:+this.value)"><option value="">▼ ghép với…</option>${sh.map((j,pos)=>`<option value="${j}" ${cur[i]===j?"selected":""}>${AL[pos]}. ${E(it.pairs[j][1])}</option>`).join("")}</select>`).join("")}</div>`}
 else if(it.t==="fill"){body=`<input type="text" style="width:100%;margin-top:6px" placeholder="Con điền câu trả lời…" value="${E(v||"")}" oninput="SEC.gdSave('${lid}','${id}',this.value)" onkeydown="if(event.key==='Enter')SEC.gdItemCheck('${lid}','${id}')">`;auto="btn"}
 else{body=`<textarea rows="3" style="width:100%;margin-top:6px" placeholder="Con tự viết câu trả lời của mình…" oninput="SEC.gdSave('${lid}','${id}',this.value)">${E(v||"")}</textarea>`;auto="done"}
 const at=gdAnswerText(it),showA=T||g.show;
 let fb="";
 if(res!==undefined){
  if(res===true)fb=`<div class="fb good" style="margin-top:8px">✓ <b>Đúng rồi!</b>${it.fb?`<br>📌 <b>Chốt kiến thức:</b> ${br(it.fb)}`:""}</div>`;
  else if(res===false){fb=`<div class="fb bad" style="margin-top:8px">✗ <b>Chưa đúng.</b> ${it.hint?`<br>💡 <b>Gợi ý:</b> ${br(it.hint)}`:it.ref?`<br>💡 Con xem lại ở: ${E(it.ref)} rồi thử lại nhé.`:"Con xem lại nội dung bài rồi thử lại nhé."}</div>`;
   if(att>=2&&at&&!showA)fb+=`<div class="fb info" style="margin-top:6px"><b>Đáp án gợi ý:</b> ${br(at)}${it.fb?`<br>📌 <b>Chốt kiến thức:</b> ${br(it.fb)}`:""}</div>`}
  else fb=`<div class="fb good" style="margin-top:8px">✓ Đã ghi nhận câu trả lời của con.${it.fb?`<br>📌 <b>Chốt kiến thức:</b> ${br(it.fb)}`:""}</div>`}
 else if(showHint&&it.hint)fb=`<div class="fb info" style="margin-top:8px">💡 <b>Gợi ý:</b> ${br(it.hint)}</div>`;
 const btns=`<div class="row" style="margin-top:8px">${auto==="btn"?`<button class="btn sm" onclick="SEC.gdItemCheck('${lid}','${id}')">✔ Kiểm tra</button>`:auto==="done"?`<button class="btn sm" onclick="SEC.gdItemCheck('${lid}','${id}')">✔ Xong bước này</button>`:""}${it.hint&&res===undefined&&!T&&!showHint?`<a href="#" onclick="event.preventDefault();SEC.gdHint('${lid}','${id}')">💡 Xin gợi ý</a>`:""}</div>`;
 const tinfo=showA&&at?`<div class="fb info" style="margin-top:6px"><b>Đáp án gợi ý:</b> ${br(at)}</div>`:"";
 const tt=T?`<div class="muted" style="font-size:12px;margin-top:6px;border-top:1px dashed #cbd5e1;padding-top:4px">${it.hint?`💡 Gợi ý: ${E(it.hint)}<br>`:""}${it.fb?`📌 Chốt: ${E(it.fb)}`:""}</div>`:"";
 const ctl=T?`<span style="float:right;white-space:nowrap"><a href="#" onclick="event.preventDefault();SEC.gdMove('${it.id}',-1)" title="Lên">▲</a> <a href="#" onclick="event.preventDefault();SEC.gdMove('${it.id}',1)" title="Xuống">▼</a> <a href="#" style="margin-left:8px" onclick="event.preventDefault();SEC.gdItem('${it.id}')">✏ Sửa</a> <a href="#" style="margin-left:8px;color:#b91c1c" onclick="event.preventDefault();SEC.gdDel('${it.id}')">🗑 Xóa</a></span>`:"";
 const bd=res===true?"border:2px solid #86efac":res===false?"border:2px solid #fca5a5":"";
 const ims=(it.imgs||[]).map(id=>materials.find(m=>m.id===id)).filter(Boolean),imh=ims.length?`<div style="margin-top:6px"><div class="muted" style="font-size:13px">🖼 Quan sát hình dưới đây (dùng ＋ － hoặc hai ngón tay để phóng to, bấm ⛶ để xem toàn màn hình):</div>${ims.map(m=>SEC.zoomView(m)).join("")}</div>`:"";
 return `<div class="qbox" id="gdq_${id}" data-n="${n}" style="margin-bottom:10px;${bd}">${ctl}<div class="muted" style="font-size:12px">Bước ${n} · ${GT[it.t]}${ims.length?` · 🖼 ${ims.length} hình`:""}</div><div class="qt">${it.pg?(g.book?`<button type="button" class="gdpg" onclick="SEC.gdBook(true)">📖 SGK tr. ${E(it.pg)}</button> `:`<span class="gdpg off">📖 SGK tr. ${E(it.pg)}</span> `):""}${q}</div>${it.ref?`<div style="margin-top:4px;color:#0369a1;font-size:14px">👉 <b>Xem:</b> ${E(it.ref)}</div>`:""}${imh}${body}${tinfo}${btns}${fb}${tt}</div>`}
SEC.gdSaveAt=(lid,id,i,v)=>{const a=gdAns(lid),arr=Array.isArray(a[id])?a[id]:[];arr[i]=v;a[id]=arr;gdAnsSet(lid,a)};
SEC.gdToggle=(lid,id,i,on)=>{const a=gdAns(lid),arr=Array.isArray(a[id])?a[id]:[],s=new Set(arr);on?s.add(i):s.delete(i);a[id]=[...s].sort();gdAnsSet(lid,a)};
SEC.gdChg=(lid,id,i,v)=>{SEC.gdSaveAt(lid,id,i,v);const it=gdGet(lid).items.find(x=>x.id===id);if(gdComplete(it,gdAns(lid)[id]))SEC.gdItemCheck(lid,id)};
SEC.gdChgV=(lid,id,v)=>{SEC.gdSave(lid,id,v);SEC.gdItemCheck(lid,id)};
SEC.gdHint=(lid,id)=>{(GH[lid]=GH[lid]||{})[id]=true;gdRedraw(id)};
SEC.gdItemCheck=(lid,id)=>{const it=gdGet(lid).items.find(x=>x.id===id),v=gdAns(lid)[id];
 if(!gdComplete(it,v))return toast(it.t==="ess"||it.t==="fill"?"Con hãy viết câu trả lời trước nhé":"Con hãy trả lời đủ câu này rồi kiểm tra nhé","err");
 const r=gdCheckItem(it,v);(GC[lid]=GC[lid]||{})[id]=r;if(r===false)(GA[lid]=GA[lid]||{})[id]=((GA[lid]||{})[id]||0)+1;gdRedraw(id)};
SEC.gdCheck=lid=>{const l=findLesson(lid),g=gdGet(lid)||{items:[]},a=gdAns(lid),res=GC[lid]=GC[lid]||{};let ok=0,tot=0,done=0,essay=[],wrong=0;
 g.items.forEach(it=>{const v=a[it.id],has=gdComplete(it,v);if(has){const r=gdCheckItem(it,v);if(res[it.id]===undefined)res[it.id]=r;else res[it.id]=r;if(r!==null){tot++;if(r)ok++}else if((it.t==="ess"||it.t==="fill")&&String(v||"").trim())essay.push(String(it.q).slice(0,60)+" → "+String(v).slice(0,300));done++}else if(res[it.id]!==undefined)delete res[it.id]});
 wrong=Object.values(GA[lid]||{}).reduce((x,y)=>x+y,0);
 GS[lid]={ok,tot,done,n:g.items.length};
 if(window.NET&&NET.ev){NET.ev({ev:"guide",lesson:lid,sec:"guide",mode:"learn",score:ok,max:tot,info:JSON.stringify({done,n:g.items.length,wrong,essay:essay.slice(0,6)}).slice(0,1800)});NET.flush&&NET.flush()}
 gdRedraw();const sm=document.getElementById("gd_sum");if(sm)sm.scrollIntoView({block:"center",behavior:"smooth"})};
SEC.gdSave=(lid,id,v)=>{const a=gdAns(lid);a[id]=v;gdAnsSet(lid,a)};
SEC.gdClear=lid=>{if(!confirm("Xóa các câu trả lời con đã nhập trên phiếu này?"))return;try{localStorage.removeItem(gdDraftKey(lid))}catch(e){}delete GC[lid];delete GS[lid];delete GA[lid];delete GH[lid];gradeRender()};
SEC.gdSeq=on=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};g.seq=!!on;gdSet(l.id,g);gradeRender()};
SEC.gdShow=on=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};g.show=!!on;gdSet(l.id,g);gradeRender()};
SEC.gdObj=()=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};
 modal(`<h3>🎯 Mục tiêu bài học – Bài ${l.no}</h3><p class="muted">Mỗi dòng một mục tiêu, nên bắt đầu bằng động từ: Nêu được…, Trình bày được…, Giải thích được…, Vận dụng được…</p><textarea id="gd_obj" rows="7" style="width:100%">${E((g.obj||[]).join("\n"))}</textarea><div class="row" style="margin-top:8px"><button class="btn" onclick="SEC.gdObjDo()">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
SEC.gdObjDo=()=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};g.obj=$("gd_obj").value.split("\n").map(x=>x.trim()).filter(Boolean);gdSet(l.id,g);closeModal();gradeRender();toast("✅ Đã lưu mục tiêu")};
SEC.gdDel=id=>{if(!confirm("Xóa câu này khỏi phiếu?"))return;const l=findLesson(V.lesson),g=gdGet(l.id);const gone=g.items.find(x=>x.id===id);(gone&&gone.imgs||[]).forEach(gdImgDel);g.items=g.items.filter(x=>x.id!==id);gdSet(l.id,g);gradeRender()};
SEC.gdMove=(id,d)=>{const l=findLesson(V.lesson),g=gdGet(l.id),a=g.items,i=a.findIndex(x=>x.id===id);if(i<0)return;let j=i+d;while(j>=0&&j<a.length&&a[j].p!==a[i].p)j+=d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];gdSet(l.id,g);gradeRender()};
let GE=null;
SEC.gdItem=id=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]};GE=id?JSON.parse(JSON.stringify(g.items.find(x=>x.id===id))):{id:"",p:1,t:"mc",q:"",o:["","","",""],a:0,ref:""};GE.imgs=(GE.imgs||[]).map(i=>({id:i}));GE.rm=[];CR=null;
 if(GE.t==="kw"){let k=0;const w=gdKwAns(GE);GE.q=GE.q.replace(/_{3,}/g,()=>"["+(w[k++]||"")+"]")}
 modal(`<h3>${id?"✏ Sửa câu":"➕ Thêm câu"} – phiếu Bài ${l.no}</h3>
 <div class="row"><div class="fg"><label>Thuộc phần</label><select id="gd_p">${GP.map((p,i)=>`<option value="${i}" ${GE.p===i?"selected":""}>${i+1}. ${p[0]}</option>`).join("")}</select></div><div class="fg"><label>Dạng câu</label><select id="gd_t" onchange="SEC.gdType()">${Object.entries(GT).map(([k,v])=>`<option value="${k}" ${GE.t===k?"selected":""}>${v}</option>`).join("")}</select></div></div>
 <div class="fg"><label id="gd_ql">Câu hỏi</label><textarea id="gd_q" rows="3" style="width:100%">${E(GE.q)}</textarea></div>
 <div id="gd_ex"></div>
 <div class="fg"><label>👉 Xem ở đâu trên web? (không bắt buộc)</label><input type="text" id="gd_ref" style="width:100%" value="${E(GE.ref||"")}" placeholder="Ví dụ: mục HỌC BẰNG HÌNH ẢNH · Thí nghiệm ảo “Quan sát tế bào”"></div>
 <div class="fg"><label>📖 Trang sách giáo khoa (không bắt buộc) – hiện thành nút “SGK tr. …” ở đầu câu</label><input type="text" id="gd_pg" style="width:160px" value="${E(GE.pg||"")}" placeholder="Ví dụ: 12 hoặc 12–13"></div>
 <div class="fg"><label>🖼 Hình / thí nghiệm trong sách giáo khoa cho bước này (học sinh quan sát và phóng to ngay trong bước)</label>
  <div id="gd_imgbox" tabindex="0" ondragover="event.preventDefault()" ondrop="event.preventDefault();SEC.gdImgSrc(event.dataTransfer.files[0])"><div class="row"><b>📋 Mở sách/PDF → chụp vùng cần dùng (Windows: Win+Shift+S · Mac: Cmd+Shift+4) → bấm vào khung này → nhấn Ctrl+V</b></div><div class="row" style="margin-top:6px"><button class="btn sm blue" type="button" onclick="$('gd_imgf').click()">🖼 Chọn ảnh từ máy (trang sách, ảnh chụp…)</button><span class="muted" style="font-size:13px">hoặc kéo thả ảnh vào đây</span><input type="file" id="gd_imgf" accept="image/*" class="hidden" onchange="SEC.gdImgSrc(this.files[0]);this.value=''"></div><div id="gd_crop"></div><div id="gd_thumbs"></div></div></div>
 <div class="fg"><label>💡 Gợi ý (hiện khi học sinh làm sai hoặc xin gợi ý) – nên dẫn dắt, đừng nêu thẳng đáp án</label><textarea id="gd_hint" rows="2" style="width:100%">${E(GE.hint||"")}</textarea></div>
 <div class="fg"><label>📌 Chốt kiến thức (hiện sau khi học sinh làm đúng) – 1–2 câu ngắn</label><textarea id="gd_fb" rows="2" style="width:100%">${E(GE.fb||"")}</textarea></div>
 <div class="row"><button class="btn" onclick="SEC.gdItemDo()">💾 Lưu</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`,true);SEC.gdType();gdThumbs()};
SEC.gdType=()=>{const t=$("gd_t").value,box=$("gd_ex"),prev=GE;GE.t=t;const lab=$("gd_ql");
 lab.textContent=t==="kw"?"Câu có chỗ trống – đặt TỪ ĐÚNG trong dấu [ ]. Ví dụ: Tế bào gồm màng, [chất tế bào] và [nhân].":t==="fill"?"Câu hỏi (dùng ___ cho chỗ trống nếu cần)":t==="match"?"Yêu cầu (ví dụ: Ghép mỗi bộ phận ở cột A với chức năng ở cột B)":t==="tf"?"Yêu cầu / ngữ cảnh (ví dụ: Đọc mục 2 rồi xét các nhận định sau)":t==="yn"?"Nhận định (học sinh chọn Đúng hay Sai)":t==="ck"?"Câu hỏi có – không":"Câu hỏi";
 const sel=(id,opts,cur)=>`<select id="${id}">${opts.map(x=>`<option ${cur===x?"selected":""}>${x}</option>`).join("")}</select>`;
 if(t==="mc"||t==="multi"){const o=(prev.o&&prev.o.length?prev.o:["","","",""]),ar=Array.isArray(prev.a)?prev.a:[+prev.a||0];
  box.innerHTML=`<div class="fg"><label>4 đáp án – ${t==="mc"?"chọn ● đáp án đúng":"tích ☑ tất cả đáp án đúng"}</label>${[0,1,2,3].map(i=>`<div class="row" style="margin-bottom:4px"><input type="${t==="mc"?"radio":"checkbox"}" name="gd_ok" value="${i}" ${ar.includes(i)?"checked":""}> <b>${AL[i]}.</b> <input type="text" id="gd_o${i}" style="flex:1" value="${E(o[i]||"")}"></div>`).join("")}</div>`}
 else if(t==="yn")box.innerHTML=`<div class="fg"><label>Đáp án đúng</label>${sel("gd_a",["Đúng","Sai","(không chấm – chỉ ghi nhận)"],prev.a||"(không chấm – chỉ ghi nhận)")}</div>`;
 else if(t==="ck")box.innerHTML=`<div class="fg"><label>Đáp án đúng</label>${sel("gd_a",["Có","Không","(không chấm – chỉ ghi nhận)"],prev.a||"(không chấm – chỉ ghi nhận)")}</div>`;
 else if(t==="tf"){const it=prev.items&&prev.items.length?prev.items:[{text:"",answer:true},{text:"",answer:true},{text:"",answer:false}];
  box.innerHTML=`<div class="fg"><label>Các nhận định (tối đa 6) và đáp án đúng của từng nhận định</label>${[0,1,2,3,4,5].map(i=>`<div class="row" style="margin-bottom:4px"><b>${"abcdef"[i]})</b><input type="text" id="gd_s${i}" style="flex:1" value="${E((it[i]||{}).text||"")}">${sel("gd_v"+i,["Đúng","Sai"],it[i]&&it[i].answer===false?"Sai":"Đúng")}</div>`).join("")}</div>`}
 else if(t==="match"){const pr=prev.pairs&&prev.pairs.length?prev.pairs:[["",""],["",""],["",""]];
  box.innerHTML=`<div class="fg"><label>Các cặp ghép đúng (cột A ↔ cột B). Hệ thống tự xáo cột B cho học sinh. Tối đa 6 cặp.</label>${[0,1,2,3,4,5].map(i=>`<div class="row" style="margin-bottom:4px"><b>${i+1}.</b><input type="text" id="gd_l${i}" style="flex:1" placeholder="Cột A" value="${E((pr[i]||[])[0]||"")}"><span>↔</span><input type="text" id="gd_r${i}" style="flex:1" placeholder="Cột B (đúng)" value="${E((pr[i]||[])[1]||"")}"></div>`).join("")}</div>`}
 else if(t==="kw")box.innerHTML=`<div class="fg"><label>Từ nhiễu thêm vào danh sách từ khóa (cách nhau dấu phẩy, không bắt buộc)</label><input type="text" id="gd_bank" style="width:100%" value="${E(prev.bank||"")}" placeholder="ví dụ: lục lạp, thành tế bào"></div>`;
 else box.innerHTML=`<div class="fg"><label>${t==="fill"?"Đáp án đúng (nhiều cách viết thì cách nhau dấu | ; để trống = không tự chấm)":"Gợi ý đáp án cho giáo viên (học sinh chỉ xem nếu bạn bật “Hiện luôn đáp án”)"}</label><textarea id="gd_a" rows="2" style="width:100%">${E(typeof prev.a==="string"?prev.a:"")}</textarea></div>`};
SEC.gdItemDo=async()=>{const l=findLesson(V.lesson),g=gdGet(l.id)||{obj:[],items:[]},t=$("gd_t").value;let q=$("gd_q").value.trim();if(!q)return toast("Hãy nhập câu hỏi","err");
 const it={id:GE.id||gdId(),p:+$("gd_p").value,t,q,ref:$("gd_ref").value.trim(),pg:$("gd_pg").value.trim(),hint:$("gd_hint").value.trim(),fb:$("gd_fb").value.trim()};
 if(t==="mc"||t==="multi"){it.o=[0,1,2,3].map(i=>$("gd_o"+i).value.trim());if(it.o.filter(Boolean).length<2)return toast("Cần ít nhất 2 đáp án","err");const rs=[...document.querySelectorAll("input[name=gd_ok]:checked")].map(x=>+x.value).filter(i=>it.o[i]);
  if(t==="mc")it.a=rs.length?rs[0]:0;else{if(!rs.length)return toast("Hãy tích ít nhất 1 đáp án đúng","err");it.a=rs}}
 else if(t==="yn"||t==="ck"){const a=$("gd_a").value;it.a=a.startsWith("(")?"":a}
 else if(t==="tf"){it.items=[0,1,2,3,4,5].map(i=>({text:$("gd_s"+i).value.trim(),answer:$("gd_v"+i).value==="Đúng"})).filter(x=>x.text);if(it.items.length<1)return toast("Cần ít nhất 1 nhận định","err")}
 else if(t==="match"){it.pairs=[0,1,2,3,4,5].map(i=>[$("gd_l"+i).value.trim(),$("gd_r"+i).value.trim()]).filter(x=>x[0]&&x[1]);if(it.pairs.length<2)return toast("Cần ít nhất 2 cặp ghép","err")}
 else if(t==="kw"){const ws=[...q.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].trim());if(!ws.length)return toast("Hãy đặt từ đúng trong dấu [ ] (ví dụ: [nhân])","err");it.q=q.replace(/\[[^\]]+\]/g,"___");it.a=ws.join(";");it.bank=$("gd_bank").value.trim()}
 else it.a=$("gd_a").value.trim();
 try{for(const im of GE.imgs){if(im.isNew){const m={id:im.id,lesson:l.id,section:"gdimg",kind:"zoom",name:im.name||"Hình sách giáo khoa",mime:"image/jpeg",size:Math.round(im.data.length*.75),data:im.data,w:im.w,h:im.h,hot:[],order:nextOrder()};await idbPut(m);materials.push(m)}}
  for(const rid of GE.rm)await gdImgDel(rid)}catch(e){return toast("Không lưu được hình: "+e.message,"err")}
 it.imgs=GE.imgs.map(x=>x.id);
 g.items=g.items||[];const i=g.items.findIndex(x=>x.id===it.id);if(i>=0){if(g.items[i].p===it.p)g.items[i]=it;else{g.items.splice(i,1);g.items.push(it)}}else g.items.push(it);
 g.items.sort((a,b)=>a.p-b.p);gdSet(l.id,g);closeModal();gradeRender();toast("✅ Đã lưu câu")};

/* ---------- gắn hình từ sách: dán / chọn ảnh, kéo chọn vùng, cắt ---------- */
let CR=null;
function gdImgDel(id){const k=materials.findIndex(m=>m.id===id);if(k>=0)materials.splice(k,1);return idbDel(id).catch(()=>{})}
function gdThumbs(){const el=$("gd_thumbs");if(!el||!GE)return;el.innerHTML=(GE.imgs||[]).map((im,i)=>{const m=im.isNew?im:materials.find(x=>x.id===im.id);return m?`<span class="gdthumb"><img src="${m.data}"><button type="button" onclick="SEC.gdImgRm(${i})" title="Xóa hình">🗑</button></span>`:""}).join("")+((GE.imgs||[]).length?`<div class="muted" style="font-size:12px">${GE.imgs.length} hình sẽ hiện trong bước này. Sau khi lưu, bấm “📍 Thêm chú thích” trên hình để gắn nhãn hoặc dẫn dắt học sinh nhìn đúng chỗ.</div>`:"")}
SEC.gdImgRm=i=>{const im=GE.imgs[i];if(!im.isNew)GE.rm.push(im.id);GE.imgs.splice(i,1);gdThumbs()};
SEC.gdImgSrc=async f=>{if(!f||!/^image\//.test(f.type||"image/"))return toast("Hãy chọn một tệp ảnh (PNG, JPG)","err");
 try{const raw=await readDataURL(f),img=await loadImg(raw);CR={img,sel:null,name:(f.name||"Hình sách").replace(/\.\w+$/,"")};gdCropShow()}catch(e){toast("Không đọc được ảnh","err")}};
document.addEventListener("paste",e=>{if(!$("gd_imgbox"))return;const it=[...(e.clipboardData&&e.clipboardData.items||[])].find(x=>x.type&&x.type.startsWith("image/"));if(!it)return;e.preventDefault();SEC.gdImgSrc(it.getAsFile())});
function gdCropShow(){const box=$("gd_crop");if(!box||!CR)return;const W0=CR.img.naturalWidth,H0=CR.img.naturalHeight,dw=Math.min(W0,640),dh=Math.round(H0*dw/W0);CR.k=W0/dw;
 box.innerHTML=`<div class="muted" style="font-size:13px;margin:8px 0 4px"><b>✂ Kéo chuột (hoặc ngón tay) trên ảnh để chọn đúng vùng hình/thí nghiệm cần dùng</b>, rồi bấm “Cắt”. Có thể cắt nhiều vùng từ cùng một ảnh.</div><canvas id="gd_cv" width="${dw}" height="${dh}"></canvas><div class="row" style="margin-top:6px"><button class="btn sm" type="button" onclick="SEC.gdCropDo()">✂ Cắt vùng đã chọn → thêm vào bước</button><button class="btn sm sec" type="button" onclick="SEC.gdCropAll()">🖼 Dùng cả ảnh</button><button class="btn sm sec" type="button" onclick="SEC.gdCropClose()">✖ Xong / bỏ ảnh nguồn</button></div>`;
 const cv=$("gd_cv"),pos=ev=>{const r=cv.getBoundingClientRect();return{x:Math.max(0,Math.min(cv.width,(ev.clientX-r.left)*cv.width/r.width)),y:Math.max(0,Math.min(cv.height,(ev.clientY-r.top)*cv.height/r.height))}};let st=null;
 cv.onpointerdown=ev=>{cv.setPointerCapture(ev.pointerId);st=pos(ev);CR.sel={x:st.x,y:st.y,w:0,h:0};gdCropDraw()};
 cv.onpointermove=ev=>{if(!st)return;const p=pos(ev);CR.sel={x:Math.min(st.x,p.x),y:Math.min(st.y,p.y),w:Math.abs(p.x-st.x),h:Math.abs(p.y-st.y)};gdCropDraw()};
 cv.onpointerup=()=>{st=null};gdCropDraw()}
function gdCropDraw(){const cv=$("gd_cv");if(!cv||!CR)return;const c=cv.getContext("2d");c.clearRect(0,0,cv.width,cv.height);c.drawImage(CR.img,0,0,cv.width,cv.height);const s=CR.sel;
 if(s&&s.w>2&&s.h>2){c.fillStyle="rgba(15,23,42,.55)";c.fillRect(0,0,cv.width,s.y);c.fillRect(0,s.y+s.h,cv.width,cv.height-s.y-s.h);c.fillRect(0,s.y,s.x,s.h);c.fillRect(s.x+s.w,s.y,cv.width-s.x-s.w,s.h);c.strokeStyle="#f59e0b";c.lineWidth=2;c.setLineDash([6,4]);c.strokeRect(s.x,s.y,s.w,s.h)}}
function gdAddCrop(sx,sy,sw,sh){const mx=2600,k=Math.min(1,mx/Math.max(sw,sh)),w=Math.max(1,Math.round(sw*k)),h=Math.max(1,Math.round(sh*k)),cv=document.createElement("canvas");cv.width=w;cv.height=h;const c=cv.getContext("2d");c.fillStyle="#fff";c.fillRect(0,0,w,h);c.drawImage(CR.img,sx,sy,sw,sh,0,0,w,h);
 GE.imgs.push({id:newId(),isNew:true,data:cv.toDataURL("image/jpeg",.9),w,h,name:CR.name});gdThumbs()}
SEC.gdCropDo=()=>{const s=CR&&CR.sel;if(!s||s.w<8||s.h<8)return toast("Hãy kéo chuột trên ảnh để chọn vùng cần cắt","err");gdAddCrop(Math.round(s.x*CR.k),Math.round(s.y*CR.k),Math.round(s.w*CR.k),Math.round(s.h*CR.k));CR.sel=null;gdCropDraw();toast("✅ Đã thêm vùng cắt. Có thể cắt thêm vùng khác.")};
SEC.gdCropAll=()=>{if(!CR)return;gdAddCrop(0,0,CR.img.naturalWidth,CR.img.naturalHeight);toast("✅ Đã thêm cả ảnh")};
SEC.gdCropClose=()=>{CR=null;const b=$("gd_crop");if(b)b.innerHTML=""};

/* ---------- khung mẫu (không lấy từ ngân hàng ôn tập) ---------- */
SEC.gdAuto=()=>{const l=findLesson(V.lesson),g=gdGet(l.id);if(g&&(g.items||[]).length&&!confirm("Bài này đã có phiếu. Thay bằng khung mẫu? (các câu đã soạn sẽ mất)"))return;
 const mk=(p,t,q,x)=>({id:gdId(),p,t,q,ref:"",hint:"",fb:"",a:"",...x});
 gdSet(l.id,{obj:[`Nêu được [kiến thức 1 của bài “${l.name}”].`,"Trình bày/giải thích được [kiến thức 2].","Vận dụng được kiến thức của bài vào [tình huống thực tế]."],show:false,seq:true,items:[
  mk(0,"ck",`Con đã từng nghe hoặc gặp “${l.name}” trong cuộc sống chưa?`,{fb:"Hôm nay mình cùng khám phá bài học từng bước một."}),
  mk(1,"yn","[Nhận định 1 về nội dung thứ nhất của bài – học sinh đọc/quan sát rồi phán đoán Đúng hay Sai]",{a:"Đúng",ref:"[mục SGK / HỌC BẰNG HÌNH ẢNH / thí nghiệm ảo]",hint:"[Gợi ý: đọc đoạn … hoặc quan sát hình …]",fb:"[Chốt kiến thức 1]"}),
  mk(1,"ck","[Câu hỏi Có/Không dẫn học sinh tới khái niệm thứ nhất]",{a:"Có",hint:"[Gợi ý]",fb:"[Chốt kiến thức]"}),
  mk(1,"tf","[Đọc mục … rồi xét các nhận định sau]",{items:[{text:"[Nhận định a]",answer:true},{text:"[Nhận định b]",answer:false},{text:"[Nhận định c]",answer:true}],hint:"[Gợi ý]",fb:"[Chốt kiến thức]"}),
  mk(2,"ess","[Câu gợi mở: Vì sao …? / So sánh … với … ?]",{hint:"[Gợi ý: nhớ lại bước … ở trên]",a:"[Đáp án gợi ý cho giáo viên]"}),
  mk(3,"ess","[Tình huống thực tế để học sinh vận dụng]",{})]});
 gradeRender();toast("✅ Đã chèn khung mẫu. Hãy thay các nội dung trong [ ] bằng nội dung bài học.")};

/* ---------- xuất .docx ---------- */
const W=(t,o)=>{o=o||{};return `<w:r><w:rPr>${o.b?"<w:b/>":""}${o.i?"<w:i/>":""}${o.c?`<w:color w:val="${o.c}"/>`:""}<w:sz w:val="${o.sz||24}"/><w:szCs w:val="${o.sz||24}"/></w:rPr><w:t xml:space="preserve">${xesc(SEC.conFix?SEC.conFix(String(t)):t)}</w:t></w:r>`};
const WP=(inner,o)=>{o=o||{};return `<w:p><w:pPr>${o.keep?"<w:keepNext/>":""}${o.bd?`<w:pBdr><w:left w:val="single" w:sz="36" w:space="6" w:color="${o.bd}"/></w:pBdr>`:""}${o.shd?`<w:shd w:val="clear" w:color="auto" w:fill="${o.shd}"/>`:""}${o.tab?`<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="9900"/></w:tabs>`:o.t2?`<w:tabs><w:tab w:val="left" w:pos="${o.t2===1?5400:o.t2}"/></w:tabs>`:""}<w:spacing w:before="${o.bf||0}" w:after="${o.af==null?80:o.af}"${o.line?` w:line="${o.line}" w:lineRule="exact"`:""}/>${o.ind?`<w:ind w:left="${o.ind}"/>`:""}${o.jc?`<w:jc w:val="${o.jc}"/>`:""}</w:pPr>${inner}</w:p>`};
const dotLine=()=>WP(`<w:r><w:tab/></w:r>`,{tab:1,af:0,line:420});
const DOCIMG={list:[]};
function gdDocPic(mid){const m=materials.find(x=>x.id===mid);if(!m||!m.data)return"";const i=DOCIMG.list.length+1,b64=m.data.split(",")[1]||"",bin=atob(b64),u=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);
 const w0=m.w||1200,h0=m.h||900,mw=5400000,mh=3960000,k=Math.min(mw/(w0*9525),mh/(h0*9525),1.0),cx=Math.round(w0*9525*Math.min(k,mw/(w0*9525))),cy=Math.round(h0*cx/w0);
 const rid="rIdImg"+i,ext=/png/.test(m.mime||"")?"png":"jpeg";DOCIMG.list.push({rid,name:`media/img${i}.${ext}`,ext,u});
 return WP(`<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${i}" name="Hinh ${i}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${i}" name="img${i}.${ext}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`,{ind:300,af:60,keep:1})}
function gdDocItem(it,n,withAns){let x="";const q=String(it.q||"").replace(/_{3,}/g,"……………………");
 x+=WP(W(`Câu ${n}. `,{b:1})+W(q),{keep:1,af:40});
 if(it.ref)x+=WP(W("→ Xem: "+it.ref,{i:1,sz:21,c:"0369a1"}),{ind:300,af:40,keep:1});
 (it.imgs||[]).forEach(id=>{x+=gdDocPic(id)});
 if(it.t==="mc"||it.t==="multi"){const o=(it.o||[]).map((t,i)=>t?`${it.t==="multi"?"☐ ":""}${AL[i]}. ${t}`:"").filter(Boolean),long=it.t==="multi"||o.some(t=>t.length>30);
  if(it.t==="multi")x+=WP(W("(Tích vào tất cả đáp án đúng)",{i:1,sz:21,c:"475569"}),{ind:400,af:20,keep:1});
  if(long)o.forEach(t=>{x+=WP(W(t),{ind:400,af:20})});else x+=WP(W(o.join("          ")),{ind:400,af:60})}
 else if(it.t==="yn")x+=WP(W("☐ Đúng            ☐ Sai"),{ind:400,af:60});
 else if(it.t==="ck")x+=WP(W("☐ Có            ☐ Không"),{ind:400,af:60});
 else if(it.t==="tf")(it.items||[]).forEach((m,i)=>{x+=WP(W(`${"abcdef"[i]}) ${m.text}`)+`<w:r><w:tab/></w:r>`+W("☐ Đúng     ☐ Sai"),{t2:7300,ind:400,af:40})});
 else if(it.t==="match"){const sh=gdShuf(it);x+=WP(W("Cột A",{b:1,sz:22})+`<w:r><w:tab/></w:r>`+W("Cột B",{b:1,sz:22}),{t2:1,ind:300,af:20,keep:1});
  (it.pairs||[]).forEach((pr,i)=>{x+=WP(W(`${i+1}. ${pr[0]}`)+`<w:r><w:tab/></w:r>`+W(`${AL[i]}. ${it.pairs[sh[i]][1]}`),{t2:1,ind:300,af:40})});
  x+=WP(W("Ghép: "+(it.pairs||[]).map((_,i)=>`${i+1} – ____`).join("    ")),{ind:300,af:60})}
 else if(it.t==="kw"){x+=WP(W("Từ khóa gợi ý:  ",{b:1,sz:22,c:"5b21b6"})+W(gdBank(it).join("   |   "),{sz:22}),{shd:"EAE3FB",ind:300,af:60})}
 else if(it.t==="fill")x+=dotLine();
 else{x+=dotLine();x+=dotLine();x+=dotLine()}
 if(it.hint)x+=WP(W("Gợi ý: ",{b:1,i:1,sz:21,c:"92400e"})+W(it.hint,{i:1,sz:21,c:"92400e"}),{ind:300,af:40});
 if(withAns){const at=gdAnswerText(it);if(at)x+=WP(W("Đáp án: ",{b:1,c:"b91c1c",sz:21})+W(at,{c:"b91c1c",sz:21}),{ind:400,af:40});if(it.fb)x+=WP(W("Chốt kiến thức: ",{b:1,c:"b91c1c",sz:21})+W(it.fb,{c:"b91c1c",sz:21}),{ind:400,af:60})}
 return x}
/* groups: [{title, sub, c(hex không #), shd, items}] – đánh số câu liên tục */
function gdDocGen(l,o){let x="",n=0,t=o.title||"PHIẾU HƯỚNG DẪN TỰ HỌC";
 x+=WP(W(t,{b:1,sz:32,c:"166534"}),{jc:"center",af:40});
 x+=WP(W(`${gName(l.g)} · ${l.ch.name}`,{i:1,sz:22,c:"475569"}),{jc:"center",af:20});
 x+=WP(W(`Bài ${l.no}. ${l.name}`,{b:1,sz:28}),{jc:"center",af:120});
 if(o.withAns)x+=WP(W("BẢN DÀNH CHO GIÁO VIÊN (có đáp án gợi ý)",{b:1,sz:22,c:"b91c1c"}),{jc:"center",af:100});
 x+=WP(W("Họ và tên: ")+`<w:r><w:rPr><w:sz w:val="24"/></w:rPr><w:tab/></w:r>`+W("  Lớp: ___________"),{tab:1,af:160});
 if((o.obj||[]).length){x+=WP(W("MỤC TIÊU BÀI HỌC",{b:1,c:"166534"}),{shd:"E2F5E7",bf:60,keep:1});o.obj.forEach(y=>{x+=WP(W("•  "+y),{ind:300,af:40})})}
 x+=WP(W("Cách làm: in phiếu, vừa làm vừa khai thác nội dung trên web (www.nbk.edu.vn). Câu có ký hiệu → Xem: chỉ nơi cần tra cứu.",{i:1,sz:21,c:"475569"}),{bf:80,af:100});
 let k=0;(o.groups||[]).forEach(gp=>{if(!gp.items.length)return;k++;
  x+=WP(W(`PHẦN ${k}. ${gp.title}`,{b:1,c:gp.c})+(gp.sub?W(`  – ${gp.sub}`,{i:1,sz:21,c:"475569"}):""),{shd:gp.shd,bd:gp.c,bf:140,af:80,keep:1});
  gp.items.forEach(it=>{n++;x+=gdDocItem(it,n,o.withAns)})});
 x+=WP(W("Hết phiếu · Hệ thống tự học KHTN & Sinh học – www.nbk.edu.vn",{i:1,sz:20,c:"64748b"}),{jc:"center",bf:160});
 return x}
const gdParts=g=>GP.map((p,pi)=>({title:p[0],sub:p[1],c:p[2].slice(1),shd:p[3],items:(g.items||[]).filter(y=>y.p===pi)}));
function gdDocBody(l,withAns){const g=gdGet(l.id)||{obj:[],items:[]};return gdDocGen(l,{obj:g.obj,withAns,groups:gdParts(g)})}
const pageBreak=`<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
function gdBuildDocx(bodies){const imgs=DOCIMG.list;DOCIMG.list=[];
 const NS='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
 const F={
  "[Content_Types].xml":H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
  "_rels/.rels":H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  "word/_rels/document.xml.rels":H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'+imgs.map(m=>`<Relationship Id="${m.rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.name}"/>`).join("")+'</Relationships>',
  "word/styles.xml":H+`<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman" w:eastAsia="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`,
  "word/document.xml":H+`<w:document ${NS}><w:body>${bodies.join(pageBreak)}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="850" w:right="850" w:bottom="850" w:left="1134" w:header="400" w:footer="400" w:gutter="0"/></w:sectPr></w:body></w:document>`
 };imgs.forEach(m=>{F["word/"+m.name]=m.u});return zipBlob(F,"application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
const fname=l=>"Phieu-tu-hoc-"+gName(l.g).replace(/\s/g,"")+"-Bai"+l.no+".docx";
SEC.gdDocx=(lid,ans)=>{DOCIMG.list=[];const l=findLesson(lid);if(!gdHas(l))return toast("Bài này chưa có phiếu","err");download(gdBuildDocx([gdDocBody(l,!!ans)]),fname(l)+"");toast("✅ Đã tải phiếu (.docx). Mở bằng Word để in hoặc chỉnh sửa.")};
SEC.gdExportChap=()=>{DOCIMG.list=[];const l=findLesson(V.lesson),ls=l.ch.lessons.map(x=>findLesson(x.id)).filter(x=>x&&gdHas(x));if(!ls.length)return toast("Chương này chưa có phiếu nào","err");
 const ans=confirm("Xuất kèm đáp án (bản cho giáo viên)?\nOK = có đáp án · Hủy = bản cho học sinh");download(gdBuildDocx(ls.map(x=>gdDocBody(x,ans))),`Phieu-tu-hoc-${gName(l.g).replace(/\s/g,"")}-${l.ch.name.replace(/[^\p{L}\p{N}]+/gu,"-").slice(0,30)}${ans?"-DapAn":""}.docx`);toast(`✅ Đã xuất ${ls.length} phiếu của chương`)};

/* ================= CHỌN CÂU ĐỂ XUẤT WORD (hướng dẫn tự học + ôn tập + vận dụng) ================= */
const GX={};
const gxText=(s,n)=>{s=String(s||"").replace(/\s+/g," ");return s.length>n?s.slice(0,n)+"…":s};
SEC.gdPick=lid=>{const l=findLesson(lid),g=gdGet(lid)||{obj:[],items:[]},T=isTeacher(),rev=D.questions.filter(q=>q.lesson===lid),ap=applyList(lid);
 GX.lid=lid;GX.g=g.items||[];GX.r=rev;GX.a=ap;
 const row=(k,i,tag,txt,on)=>`<label style="display:flex;gap:8px;align-items:flex-start;padding:5px 4px;border-bottom:1px solid #e2e8f0;cursor:pointer"><input type="checkbox" class="gx_${k}" data-i="${i}" ${on?"checked":""} style="margin-top:4px"><span class="pill" style="background:#f1f5f9;flex:none;font-size:11px">${tag}</span><span style="font-size:14px">${E(txt)}</span></label>`;
 const grp=(k,title,list,on)=>`<details open style="margin:8px 0"><summary style="cursor:pointer;font-weight:700">${title} <span class="muted" style="font-weight:400">(${list.length} câu)</span> <a href="#" style="font-size:12px;margin-left:8px" onclick="event.preventDefault();SEC.gxAll('${k}',true)">chọn hết</a> · <a href="#" style="font-size:12px" onclick="event.preventDefault();SEC.gxAll('${k}',false)">bỏ chọn</a></summary><div style="max-height:220px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;margin-top:4px">${list.length?list.map((x,i)=>row(k,i,...x(i),on)).join(""):`<div class="muted" style="padding:8px">Chưa có câu nào trong mục này.</div>`}</div></details>`;
 const TG={ck:"CÓ/KHÔNG",tf:"NHẬN ĐỊNH",mc:"TN",multi:"NHIỀU",yn:"Đ/S",match:"GHÉP",kw:"TỪ KHÓA",fill:"ĐIỀN",ess:"VIẾT"},gi=i=>[TG[GX.g[i].t],`P${GX.g[i].p+1} · ${gxText(GX.g[i].q,110)}`];
 const ri=i=>[GX.r[i].type==="tf"?"Đ/S":"TN",gxText(GX.r[i].question,110)];
 const ai=i=>["VD",gxText(GX.a[i].q,110)];
 modal(`<h3>📄 Chọn câu để xuất Word – Bài ${l.no}</h3><p class="muted" style="margin-top:0">Tích chọn các câu muốn đưa vào phiếu từ ba mục: HƯỚNG DẪN TỰ HỌC, ÔN TẬP – CỦNG CỐ, VẬN DỤNG.</p>
 <div class="fg"><label>Tiêu đề phiếu</label><input type="text" id="gx_t" style="width:100%" value="PHIẾU HƯỚNG DẪN TỰ HỌC"></div>
 ${grp("g","🧭 HƯỚNG DẪN TỰ HỌC",GX.g.map((_,i)=>()=>gi(i)),true).replace(/x\(i\)/,"x(i)")}
 ${grp("r","🎯 ÔN TẬP – CỦNG CỐ (ngân hàng câu hỏi)",GX.r.map((_,i)=>()=>ri(i)),false)}
 ${grp("a","✍️ VẬN DỤNG",GX.a.map((_,i)=>()=>ai(i)),true)}
 <div class="row" style="margin:8px 0"><label><input type="checkbox" id="gx_o" checked> Có phần mục tiêu bài học</label>${T?`<label style="margin-left:14px"><input type="checkbox" id="gx_ans"> Bản có đáp án (cho giáo viên)</label>`:""}</div>
 <div class="row"><button class="btn" onclick="SEC.gxDo()">📄 Xuất file Word</button><button class="btn sec" onclick="closeModal()">Đóng</button></div>`,true)};
SEC.gxAll=(k,on)=>document.querySelectorAll(".gx_"+k).forEach(c=>c.checked=on);
SEC.gxDo=()=>{DOCIMG.list=[];const l=findLesson(GX.lid),g=gdGet(l.id)||{obj:[],items:[]},pick=k=>[...document.querySelectorAll(".gx_"+k)].filter(c=>c.checked).map(c=>+c.dataset.i),
 sg=new Set(pick("g")),sr=pick("r"),sa=pick("a"),T=isTeacher(),withAns=T&&$("gx_ans")&&$("gx_ans").checked;
 const parts=gdParts({items:GX.g.filter((_,i)=>sg.has(i))});
 const keys=T?keysGet():{};
 const gr=[...parts,
  {title:"ÔN TẬP – CỦNG CỐ",sub:"Câu hỏi luyện tập của bài",c:"0284c7",shd:"DDF0FB",items:sr.map(i=>{const q=GX.r[i];return q.type==="tf"?{t:"tf",q:q.question,items:q.items||[]}:{t:"mc",q:q.question,o:(q.options||[]).slice(0,6),a:q.answer||0}})},
  {title:"VẬN DỤNG",sub:"Dùng kiến thức giải quyết tình huống thực tế",c:"d97706",shd:"FDEBCB",items:sa.map(i=>{const x=GX.a[i];return{t:"ess",q:x.q,a:(keys[x.id]||{}).hint||""}})}];
 if(!gr.some(x=>x.items.length))return toast("Hãy chọn ít nhất một câu","err");
 const title=($("gx_t").value||"").trim()||"PHIẾU HƯỚNG DẪN TỰ HỌC";
 download(gdBuildDocx([gdDocGen(l,{title,obj:$("gx_o").checked?g.obj:[],withAns,groups:gr})]),fname(l).replace("Phieu-tu-hoc","Phieu-chon-cau")+(withAns?"":""));closeModal();toast("✅ Đã xuất file Word với các câu đã chọn")};

/* ================= QUẢN TRỊ: MẪU EXCEL + NHẬP/XUẤT PHIẾU TỰ HỌC ================= */
const XT={yn:"DS",ck:"CK",tf:"NHANDINH",mc:"MC",multi:"NHIEU",match:"GHEP",kw:"TUKHOA",fill:"DIEN",ess:"TULUAN"};
const XH=["Bài (số bài)","Phần (1–4)","Dạng câu","Câu hỏi","A / Cặp 1","B / Cặp 2","C / Cặp 3","D / Cặp 4","Cặp 5","Cặp 6","Đáp án","Từ nhiễu (dạng TUKHOA)","Xem ở đâu trên web","Gợi ý (hiện khi làm sai)","Chốt kiến thức (hiện khi làm đúng)","Trang SGK (tuỳ chọn, vd 12–13)"];
const XW=[11,11,12,60,30,30,30,30,30,30,22,26,34,40,40];
const XVAL='<dataValidations count="2"><dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Dạng câu" error="Chọn: DS, CK, NHANDINH, MC, NHIEU, GHEP, TUKHOA, DIEN hoặc TULUAN" sqref="C2:C1000"><formula1>"DS,CK,NHANDINH,MC,NHIEU,GHEP,TUKHOA,DIEN,TULUAN"</formula1></dataValidation><dataValidation type="list" allowBlank="1" showErrorMessage="1" errorTitle="Phần" error="Chọn 1, 2, 3 hoặc 4" sqref="B2:B1000"><formula1>"1,2,3,4"</formula1></dataValidation></dataValidations>';
const XGUIDE=[["HƯỚNG DẪN – TỆP MẪU PHIẾU HƯỚNG DẪN TỰ HỌC (KHAI THÁC NỘI DUNG BÀI HỌC TỪNG BƯỚC)"],[""],["Đây là phiếu để học sinh KHÁM PHÁ nội dung bài từng bước (không phải phiếu củng cố – phần ôn tập đã có mục riêng). Mỗi dòng là MỘT BƯỚC, nên ngắn gọn: câu Có/Không, nhận định Đúng/Sai, ghép, chọn từ khóa… kèm GỢI Ý dẫn dắt và CHỐT KIẾN THỨC."],["Tệp có 2 trang: “PhieuTuHoc” (các bước) và “MucTieu” (mục tiêu bài học). Dòng có chữ “Ví dụ” ở cột đầu chỉ để tham khảo, hệ thống bỏ qua."],["Cột Bài: SỐ BÀI của khối đang chọn ở trang quản trị. Cột Phần: 1 Khởi động · 2 Khám phá (khai thác nội dung, nhiều bước nhất) · 3 Hiểu và giải thích · 4 Vận dụng. Các dòng của một bài hiển thị theo thứ tự từ trên xuống."],[""],["CÁC DẠNG CÂU (cột Dạng câu):"],["DS – Nhận định Đúng/Sai: câu hỏi là một nhận định; cột Đáp án ghi Đúng hoặc Sai (để trống = chỉ ghi nhận ý kiến, không chấm)."],["CK – Có/Không: cột Đáp án ghi Có hoặc Không (để trống = không chấm)."],["NHANDINH – Nhiều nhận định cùng một câu: mỗi cột A…F (cột “A / Cặp 1” …“Cặp 6”) ghi một nhận định; cột Đáp án ghi Đ hoặc S cho từng nhận định, ví dụ  Đ,S,Đ"],["MC – Tích chọn 1 đáp án: điền A–D vào 4 cột lựa chọn; cột Đáp án ghi chữ cái đúng (ví dụ B)."],["NHIEU – Tích chọn nhiều đáp án: như MC, cột Đáp án ghi nhiều chữ, ví dụ A,B,D."],["GHEP – Ghép cột: mỗi cột “Cặp” ghi  Cột A = Cột B  (2–6 cặp). Hệ thống tự xáo cột B."],["TUKHOA – Chọn từ khóa điền chỗ trống: đặt TỪ ĐÚNG trong dấu [ ] ngay trong câu hỏi. Cột “Từ nhiễu” ghi thêm từ sai, cách nhau dấu phẩy."],["DIEN – Điền ngắn: cột Đáp án ghi đáp án đúng; nhiều cách viết cách nhau dấu |  (ví dụ 2|hai). Để trống = không chấm."],["TULUAN – Tự viết: cột Đáp án là gợi ý cho giáo viên."],[""],["Cột “Xem ở đâu trên web”: chỉ cho học sinh nơi cần đọc/quan sát (ví dụ: mục HỌC BẰNG HÌNH ẢNH · Thí nghiệm ảo Quan sát tế bào)."],["Cột “Gợi ý”: hiện khi học sinh làm sai (hoặc bấm Xin gợi ý) – dẫn dắt, đừng nêu thẳng đáp án.  Cột “Chốt kiến thức”: 1–2 câu hiện sau khi học sinh làm đúng."],["Tải lên: Quản trị → 🧭 Phiếu tự học → chọn đúng khối → “Tải dữ liệu từ Excel”."]];
const XEX=[["Ví dụ",1,"CK","Con đã từng nhìn thấy tế bào (qua kính hiển vi, hình ảnh) chưa?","","","","","","","","","","","Mọi sinh vật đều được cấu tạo từ tế bào – hôm nay ta cùng tìm hiểu."],["Ví dụ",2,"DS","Tế bào là đơn vị nhỏ nhất của cơ thể sống.","","","","","","","Đúng","","mục HỌC BẰNG HÌNH ẢNH – ảnh tế bào","Hãy quan sát xem cơ thể (hành, cá, người…) được tạo thành từ những “viên gạch” nào.","Tế bào là đơn vị cấu trúc và chức năng của cơ thể sống."],["Ví dụ",2,"CK","Tế bào có lớn lên được không?","","","","","","","Có","","Thí nghiệm ảo “Sự lớn lên của tế bào”","Xem sau 1 giờ, 2 giờ kích thước tế bào thay đổi thế nào?","Nhờ trao đổi chất, tế bào lấy chất dinh dưỡng và lớn lên."],["Ví dụ",2,"NHANDINH","Đọc mục 2 SGK rồi xét các nhận định sau:","Mọi tế bào đều có màng tế bào","Nhân điều khiển hoạt động của tế bào","Tế bào lớn lên mãi không dừng","","","","Đ,Đ,S","","SGK mục 2","Mỗi nhận định ứng với một câu trong mục 2.","Tế bào có màng, chất tế bào, nhân; lớn lên đến mức nhất định rồi phân chia."],["Ví dụ",2,"GHEP","Ghép bộ phận của tế bào với chức năng của nó.","Màng tế bào = Bao bọc, kiểm soát chất ra vào","Nhân = Điều khiển mọi hoạt động","Chất tế bào = Nơi diễn ra trao đổi chất","","","","","","Thí nghiệm ảo “Cấu tạo tế bào”","Nghĩ xem bộ phận nào giống “người quản lí”.",""],["Ví dụ",3,"TUKHOA","Tế bào lớn lên nhờ quá trình [trao đổi chất] và sinh sản bằng cách [phân chia].","","","","","","","","quang hợp, tiêu hóa","","Nhớ lại bước 3.","Lớn lên và sinh sản là hai đặc điểm của sự sống."],["Ví dụ",3,"TULUAN","Vì sao tế bào không thể lớn lên mãi? Nêu ý nghĩa của sự phân chia.","","","","","","","Tỉ lệ diện tích/thể tích giảm; phân chia giúp cơ thể lớn lên và thay thế tế bào già.","","","Nhớ lại bước 2 và bước 3.",""]];
const XOBJ=[["Ví dụ","Nêu được ba thành phần chính của tế bào."],["Ví dụ","Giải thích được vì sao tế bào phân chia."]];
function xlsxTemplate(){download(buildWorkbook([{name:"PhieuTuHoc",head:XH,rows:XEX,widths:XW,valid:XVAL,ansCols:[10]},{name:"MucTieu",head:["Bài (số bài)","Mục tiêu bài học (mỗi dòng một mục tiêu)"],rows:XOBJ,widths:[12,100]}],XGUIDE),"Mau-PHIEU-TU-HOC.xlsx");toast("✅ Đã tải tệp mẫu Excel")}
function gdItemRow(l,it){const r=[l.no,it.p+1,XT[it.t],it.q,"","","","","","","",it.bank||"",it.ref||"",it.hint||"",it.fb||"",it.pg||""];
 if(it.t==="mc"||it.t==="multi"){(it.o||[]).slice(0,4).forEach((o,i)=>r[4+i]=o);r[10]=it.t==="mc"?AL[+it.a||0]:(it.a||[]).map(i=>AL[i]).join(",")}
 else if(it.t==="tf"){(it.items||[]).slice(0,6).forEach((m,i)=>r[4+i]=m.text);r[10]=(it.items||[]).map(m=>m.answer?"Đ":"S").join(",")}
 else if(it.t==="match"){(it.pairs||[]).slice(0,6).forEach((p,i)=>r[4+i]=p[0]+" = "+p[1])}
 else if(it.t==="kw"){let k=0;const w=gdKwAns(it);r[3]=String(it.q).replace(/_{3,}/g,()=>"["+(w[k++]||"")+"]")}
 else r[10]=it.a||"";
 return r}
SEC.gaExport=()=>{const g=admGrade,rows=[],ob=[];lessonsOf(g).forEach(l=>{const d=gdGet(l.id);if(!d)return;(d.obj||[]).forEach(o=>ob.push([l.no,o]));(d.items||[]).forEach(it=>rows.push(gdItemRow(l,it)))});
 if(!rows.length&&!ob.length)return toast("Khối này chưa có dữ liệu phiếu để xuất","err");
 download(buildWorkbook([{name:"PhieuTuHoc",head:XH,rows,widths:XW,valid:XVAL,ansCols:[10]},{name:"MucTieu",head:["Bài (số bài)","Mục tiêu bài học (mỗi dòng một mục tiêu)"],rows:ob,widths:[12,100]}],XGUIDE),`Phieu-tu-hoc-${gName(g).replace(/\s/g,"")}-${new Date().toISOString().slice(0,10)}.xlsx`);toast(`✅ Đã xuất ${rows.length} câu`)};
const gaType=s=>{const t=nd(s).replace(/[^a-z0-9 ]/g,"");if(/nhieu|multi/.test(t))return"multi";if(/nhan ?dinh/.test(t))return"tf";if(/ghep|match/.test(t))return"match";if(/tu ?khoa|^kw|keyword/.test(t))return"kw";if(/^ck$|co ?khong/.test(t))return"ck";if(/^ds$|^yn$|dung|sai|truefalse/.test(t))return"yn";if(/dien|fill/.test(t))return"fill";if(/tu ?luan|tu ?viet|^ess/.test(t))return"ess";if(/^mc|^1|chon|tich|trac ?nghiem|mot/.test(t))return"mc";return""};
const gaPart=v=>{const t=nd(v);if(/^[1-4]$/.test(t))return+t-1;if(/khoi/.test(t))return 0;if(/kham/.test(t))return 1;if(/hieu|giai/.test(t))return 2;if(/van/.test(t))return 3;return t===""?1:-1};
const gaLessonIdx=(raw,all)=>{raw=String(raw||"").trim().replace(/^bai\s*/i,"");return all.find(x=>String(x.no)===raw||nd(x.name)===nd(raw))};
function gaParse(rows,all){const out={by:{},obj:{},err:[],n:0};
 rows.slice(1).forEach((r,ri)=>{const line=ri+2,c=i=>String(r[i]==null?"":r[i]).trim();if(!r.some(x=>String(x==null?"":x).trim()))return;if(/^v[ií] d[uụ]/i.test(c(0)))return;
  const q=c(3);if(!q&&!c(2))return;const l=gaLessonIdx(c(0),all);if(!l)return out.err.push(`Dòng ${line}: không tìm thấy bài “${c(0)}” trong khối này`);
  const p=gaPart(c(1)),t=gaType(c(2));if(p<0)return out.err.push(`Dòng ${line}: cột Phần phải là 1–4`);if(!t)return out.err.push(`Dòng ${line}: dạng câu “${c(2)}” không hợp lệ (DS, CK, NHANDINH, MC, NHIEU, GHEP, TUKHOA, DIEN, TULUAN)`);if(!q)return out.err.push(`Dòng ${line}: thiếu câu hỏi`);
  const it={id:gdId(),p,t,q,ref:c(12),hint:c(13),fb:c(14),pg:c(15)},ans=c(10);
  if(t==="mc"||t==="multi"){it.o=[4,5,6,7].map(c);if(it.o.filter(Boolean).length<2)return out.err.push(`Dòng ${line}: cần ít nhất 2 lựa chọn`);
   const idx=s=>{s=s.trim();if(/^[A-Fa-f]$/.test(s))return"ABCDEF".indexOf(s.toUpperCase());const k=it.o.findIndex(o=>o&&nd(o)===nd(s));return k};
   if(t==="mc"){const k=idx(ans);if(k<0||!it.o[k])return out.err.push(`Dòng ${line}: đáp án phải là A, B, C hoặc D`);it.a=k}
   else{const ks=[...new Set(ans.split(/[,;\s]+/).filter(Boolean).map(idx))].filter(k=>k>=0&&it.o[k]);if(!ks.length)return out.err.push(`Dòng ${line}: ghi các đáp án đúng, ví dụ A,C`);it.a=ks.sort()}}
  else if(t==="yn"){const a=nd(ans);if(a==="")it.a="";else if(/^(d|dung|true|1|x)$/.test(a))it.a="Đúng";else if(/^(s|sai|false|0)$/.test(a))it.a="Sai";else return out.err.push(`Dòng ${line}: đáp án phải là Đúng hoặc Sai (hoặc để trống)`)}
  else if(t==="ck"){const a=nd(ans);if(a==="")it.a="";else if(/^(co|c|yes|1)$/.test(a))it.a="Có";else if(/^(khong|k|no|0)$/.test(a))it.a="Không";else return out.err.push(`Dòng ${line}: đáp án phải là Có hoặc Không (hoặc để trống)`)}
  else if(t==="tf"){const st=[4,5,6,7,8,9].map(c).filter(Boolean),tk=ans.split(/[,;\s]+/).filter(Boolean).map(x=>{const a=nd(x);return/^(d|dung|true|1)$/.test(a)?true:/^(s|sai|false|0)$/.test(a)?false:null});if(!st.length)return out.err.push(`Dòng ${line}: ghi các nhận định vào cột A, B, C…`);if(tk.length!==st.length||tk.includes(null))return out.err.push(`Dòng ${line}: cột Đáp án cần ${st.length} giá trị Đ/S, ví dụ ${st.map((_,i)=>i%2?"S":"Đ").join(",")}`);it.items=st.map((x,i)=>({text:x,answer:tk[i]}))}
  else if(t==="match"){it.pairs=[4,5,6,7,8,9].map(c).filter(Boolean).map(x=>{const k=x.search(/\s=\s|=|↔|\|/);return k<0?null:[x.slice(0,k).trim(),x.slice(k).replace(/^\s*(=|↔|\|)\s*/,"").trim()]}).filter(x=>x&&x[0]&&x[1]);if(it.pairs.length<2)return out.err.push(`Dòng ${line}: ghép cột cần ít nhất 2 cặp dạng “A = B”`)}
  else if(t==="kw"){const ws=[...q.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1].trim());if(ws.length){it.q=q.replace(/\[[^\]]+\]/g,"___");it.a=ws.join(";")}else if(/_{3,}/.test(q)&&ans&&ans.split(";").length===(q.match(/_{3,}/g)||[]).length){it.a=ans}else return out.err.push(`Dòng ${line}: đặt từ đúng trong dấu [ ] ngay trong câu hỏi`);it.bank=c(11)}
  else it.a=ans;
  (out.by[l.id]=out.by[l.id]||[]).push(it);out.n++});
 return out}
SEC.gaImport=async f=>{if(!f)return;const all=lessonsOf(admGrade);let out;
 try{const sh=await xlsxSheets(await f.arrayBuffer()),sq=sh.find(x=>/phieu/i.test(nd(x.name)))||sh.find(x=>!/huong dan|muc tieu/.test(nd(x.name)))||sh[0],so=sh.find(x=>/muc ?tieu/.test(nd(x.name)));
  out=gaParse(sq.rows,all);
  if(so)so.rows.slice(1).forEach((r,i)=>{const o=String(r[1]==null?"":r[1]).trim(),raw=String(r[0]==null?"":r[0]).trim();if(!o||/^v[ií] d[uụ]/i.test(raw))return;const l=gaLessonIdx(raw,all);if(!l)return out.err.push(`MucTieu dòng ${i+2}: không tìm thấy bài “${raw}”`);(out.obj[l.id]=out.obj[l.id]||[]).push(o)})}
 catch(e){return toast("Không đọc được tệp Excel: "+e.message,"err")}
 GX.imp=out;const nl=new Set([...Object.keys(out.by),...Object.keys(out.obj)]).size,no=Object.values(out.obj).reduce((a,x)=>a+x.length,0);
 if(!out.n&&!no)return modal(`<h3>📥 Không có dữ liệu hợp lệ</h3>${out.err.length?`<div class="fb bad" style="max-height:240px;overflow:auto">${out.err.map(E).join("<br>")}</div>`:`<p>Tệp chưa có câu hỏi nào (các dòng “Ví dụ” được bỏ qua).</p>`}<div class="row"><button class="btn sec" onclick="closeModal()">Đóng</button></div>`);
 modal(`<h3>📥 Nhập phiếu tự học – ${gName(admGrade)}</h3><div class="fb good">Đọc được <b>${out.n}</b> câu và <b>${no}</b> mục tiêu cho <b>${nl}</b> bài.</div>${out.err.length?`<div class="fb bad" style="max-height:180px;overflow:auto;margin-top:8px"><b>${out.err.length} dòng bị bỏ qua:</b><br>${out.err.slice(0,40).map(E).join("<br>")}</div>`:""}
 <div class="fg" style="margin-top:10px"><label><input type="radio" name="ga_m" value="rep" checked> <b>Thay thế</b> phiếu của các bài có trong tệp (bài không có trong tệp giữ nguyên)</label><br><label><input type="radio" name="ga_m" value="add"> <b>Thêm vào</b> phiếu hiện có của các bài</label></div>
 <div class="row"><button class="btn" onclick="SEC.gaApply()">✅ Nhập vào hệ thống</button><button class="btn sec" onclick="closeModal()">Hủy</button></div>`)};
SEC.gaApply=()=>{const out=GX.imp,add=document.querySelector("input[name=ga_m]:checked").value==="add";D.cfg.guide=D.cfg.guide||{};
 const ids=new Set([...Object.keys(out.by),...Object.keys(out.obj)]);
 ids.forEach(id=>{const cur=D.cfg.guide[id]||{obj:[],items:[],show:false};let items=out.by[id]?(add?(cur.items||[]).concat(out.by[id]):out.by[id]):(cur.items||[]),obj=out.obj[id]?(add?(cur.obj||[]).concat(out.obj[id]):out.obj[id]):(cur.obj||[]);
  items=items.map((x,i)=>({x,i})).sort((a,b)=>a.x.p-b.x.p||a.i-b.i).map(o=>o.x);D.cfg.guide[id]={...cur,obj,items}});
 saveD();closeModal();if(V.name==="adm")SEC.admin();else gradeRender();toast(`✅ Đã nhập ${out.n} câu cho ${ids.size} bài`)};
window.gdAdmGrade=g=>{admGrade=g;SEC.admin()};
SEC.admin=()=>{const g=admGrade,ls=lessonsOf(g),done=ls.filter(gdHas).length,nq=ls.reduce((a,l)=>a+((gdGet(l.id)||{}).items||[]).length,0);
 $("main").innerHTML=`<div class="card"><h2>🧭 Phiếu hướng dẫn tự học – soạn bằng Excel</h2><div class="row" style="margin-bottom:10px">${gradeSeg(g,"gdAdmGrade")}</div>
 <div class="fb info"><b>Phiếu này để khai thác nội dung bài từng bước</b> (không phải phiếu củng cố – ôn tập có mục riêng). <b>Cách làm:</b> ① Tải tệp mẫu Excel → ② điền mục tiêu và các câu hỏi cho từng bài (9 dạng: Đúng/Sai, Có/Không, nhiều nhận định, tích 1 hoặc nhiều đáp án, ghép cột, chọn từ khóa, điền ngắn, tự viết – mỗi bước kèm gợi ý và chốt kiến thức) → ③ chọn đúng khối rồi tải tệp lên. Có thể xuất dữ liệu đang có ra Excel để sửa hàng loạt rồi tải lại.</div>
 <div class="row" style="margin:10px 0"><button class="btn" onclick="SEC.gaTpl()">⬇ Tải tệp mẫu Excel</button><button class="btn blue" onclick="$('gaFile').click()">⬆ Tải dữ liệu từ Excel (${gName(g)})</button><button class="btn sec" onclick="SEC.gaExport()">📤 Xuất dữ liệu hiện có (${gName(g)})</button><button class="btn" style="background:#7c3aed" onclick="SEC.blOpen()">📖 Nhập link SGK hàng loạt (${gName(g)})</button><input type="file" id="gaFile" accept=".xlsx" class="hidden" onchange="SEC.gaImport(this.files[0]);this.value=''"></div>
 <p><b>${gName(g)}:</b> ${done}/${ls.length} bài đã có phiếu · ${nq} câu. Muốn sửa từng câu hoặc xuất Word kèm chọn câu, bấm tên bài bên dưới rồi vào mục 🧭 HƯỚNG DẪN TỰ HỌC.</p>
 <div style="max-height:420px;overflow:auto;border:1px solid #e2e8f0;border-radius:10px"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="background:#f1f5f9"><th style="text-align:left;padding:6px">Bài</th><th style="text-align:left">Tên bài</th><th>Mục tiêu</th><th>Số câu</th><th style="min-width:240px">📖 Link SGK (Drive)</th><th></th></tr>${ls.map(l=>{const d=gdGet(l.id)||{obj:[],items:[]};return `<tr style="border-top:1px solid #e2e8f0"><td style="padding:5px 6px">${l.no}</td><td>${E(l.name)}</td><td style="text-align:center">${(d.obj||[]).length||"–"}</td><td style="text-align:center">${(d.items||[]).length||"–"}</td><td><input type="url" value="${E(d.book||"")}" placeholder="dán link PDF của bài" style="width:100%;padding:4px 6px;font-size:13px" onchange="SEC.gdBookSave2('${l.id}',this.value,this)"></td><td style="text-align:right;padding-right:6px"><a href="#" onclick="event.preventDefault();SEC.gaOpen('${l.id}')">mở bài ›</a></td></tr>`}).join("")}</table></div></div>${SEC.conCard()}`};

/* ---- Nhập link SGK hàng loạt (dán 2 cột: tên file | link) ---- */
let BLP=null,BLK="book";
const blNum=n=>{n=String(n||"");let m=n.match(/(?:b[àaÀA]i|bai)[\s_\-.:]*0*(\d{1,2})(?!\d)/i)||n.match(/(?:^|[\s_\-.])b[\s_\-.]*0*(\d{1,2})(?!\d)/i)||n.match(/^\W*0*(\d{1,2})(?!\d)/)||n.match(/0*(\d{1,2})(?!\d)/);return m?+m[1]:0};
SEC.blOpen=k=>{BLK=k==="map"?"map":"book";const MAP=BLK==="map";modal(`<h3>${MAP?"🧠 Nhập link sơ đồ tư duy hàng loạt":"📖 Nhập link sách giáo khoa hàng loạt"} – ${gName(admGrade)}</h3><div class="fb info">Tải lên hoặc dán bảng <b>2 cột: Tên bài (tên file) | Link</b> (copy từ Google Sheet hoặc Excel). Mỗi dòng một file${MAP?" (một bài có nhiều ảnh thì mỗi ảnh một dòng, cùng số bài)":""}. Hệ thống tìm <b>số bài trong tên file</b> (ví dụ “Bài 5”, “Bai05”, “05_…”) để gắn đúng bài của <b>${gName(admGrade)}</b>.</div><textarea id="bl_t" rows="10" style="width:100%;font-size:13px" placeholder="KHTN6_Bai01_Gioi thieu khoa hoc tu nhien.pdf&#9;https://drive.google.com/file/d/…/view"></textarea><div class="row" style="margin:8px 0"><button class="btn blue" onclick="$('bl_f').click()">⬆ Tải lên file Excel / CSV (2 cột: tên bài | link)</button>${MAP?`<button class="btn sec" onclick="SEC.mmTpl(admGrade)">⬇ Tải mẫu Excel</button>`:""}<span class="muted" style="font-size:13px">hoặc dán trực tiếp vào khung bên dưới</span><input type="file" id="bl_f" accept=".xlsx,.csv,.txt" class="hidden" onchange="SEC.blFile(this.files[0]);this.value=''"></div><div class="row" style="margin-top:8px"><button class="btn" onclick="SEC.blPrev()">🔍 Xem trước</button><button class="btn sec" onclick="closeModal()">Hủy</button></div><div id="bl_p"></div>`,"wide")};
SEC.blFile=async f=>{if(!f)return;let lines=[];try{if(/\.xlsx$/i.test(f.name)){const sh=await xlsxSheets(await f.arrayBuffer());sh.forEach(w=>w.rows.forEach(r=>{const c=r.map(x=>String(x==null?"":x).trim());const u=c.find(x=>/^https?:\/\//i.test(x));if(!u)return;const nm=c.find(x=>x&&!/^https?:\/\//i.test(x))||"";lines.push(nm+"\t"+u)}))}
  else lines=(await f.text()).split(/\r?\n/).map(L=>{const u=(L.match(/https?:\/\/[^\s"',;\t]+/)||[])[0];if(!u)return"";const nm=L.slice(0,L.indexOf(u)).replace(/[\t"',;]+$/g,"").trim();return nm+"\t"+u}).filter(Boolean)}
 catch(e){return toast("Không đọc được tệp: "+e.message,"err")}
 if(!lines.length)return toast("Không thấy dòng nào có link trong tệp","err");$("bl_t").value=lines.join("\n");toast(`Đã đọc ${lines.length} dòng có link`);SEC.blPrev()};
SEC.blPrev=()=>{const ls=lessonsOf(admGrade),by={},extra=[],bad=[];
 String($("bl_t").value).split(/\r?\n/).forEach(L=>{const u=(L.match(/https?:\/\/[^\s"',;\t]+/)||[])[0];if(!u)return;const name=L.slice(0,L.indexOf(u)).replace(/[\t"',;]+$/g,"").trim()||u,n=blNum(name);if(!n)return bad.push(name);if(by[n]){if(BLK==="map"){by[n].us.push(u);by[n].name+=" + "+name;return}return extra.push(`Bài ${n}: “${name}” (trùng, bỏ qua)`)}by[n]={name,u,us:[u]}});
 BLP={by,ls};const rows=ls.map(l=>{const x=by[l.no],had=BLK==="map"?(mmGet(l.id)[0]||""):(gdGet(l.id)||{}).book;return `<tr style="border-top:1px solid #e2e8f0"><td style="padding:4px">${l.no}</td><td>${E(l.name)}</td><td style="font-size:12px">${x?E(x.name):'<span style="color:#b91c1c">— chưa có file —</span>'}</td><td>${x?(had&&had!==x.u?"🔄 thay link cũ":"✓ mới"):""}</td></tr>`}).join(""),n=ls.filter(l=>by[l.no]).length;
 const unk=Object.keys(by).filter(k=>!ls.some(l=>String(l.no)===k));
 $("bl_p").innerHTML=`<div style="margin-top:10px"><b>Khớp ${n}/${ls.length} bài</b>${unk.length?` · <span style="color:#b45309">Số bài không có trong ${gName(admGrade)}: ${unk.join(", ")}</span>`:""}${bad.length?` · <span style="color:#b91c1c">${bad.length} dòng không nhận ra số bài: ${E(bad.slice(0,5).join("; "))}</span>`:""}${extra.length?`<div class="muted" style="font-size:13px">${E(extra.join(" · "))}</div>`:""}</div><div style="max-height:260px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px;margin:8px 0"><table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:#f1f5f9"><th>Bài</th><th style="text-align:left">Tên bài</th><th style="text-align:left">File tìm được</th><th></th></tr>${rows}</table></div><div class="row"><button class="btn" ${n?"":"disabled"} onclick="SEC.blApply()">✅ Gắn ${n} link vào các bài</button></div>`};
SEC.blApply=()=>{if(!BLP)return;let n=0;BLP.ls.forEach(l=>{const x=BLP.by[l.no];if(!x)return;if(BLK==="map")mmSet(l.id,x.us);else{const g=gdGet(l.id)||{obj:[],items:[]};g.book=x.u;gdSet(l.id,g)}n++});closeModal();toast(`✅ Đã gắn link ${BLK==="map"?"sơ đồ tư duy":"sách"} cho ${n} bài`);if(BLK==="map"&&V.name==="grade"&&V.lesson)secRender();else SEC.admin()};
SEC.gaTpl=xlsxTemplate;
SEC.gaOpen=id=>{const l=findLesson(id);go({name:"grade",g:l.g,lesson:null});pickLesson(id)};

/* ================= XƯNG HÔ: tự đổi “em” → “con” khi nói với học sinh =================
   Chỉ đổi từ “em” đứng riêng (không đụng xem, kem, 1em…) và bỏ qua các cụm chỉ người/việc khác:
   trẻ em, em bé, anh em, chị em, em gái, em trai, em ruột, em họ, em út, em nhỏ. Không đổi chữ in hoa “EM” (sóng EM…). */
const CON_RX=/(?<![\p{L}\p{N}_])(?<![Tt]rẻ )(?<![Aa]nh )(?<![Cc]hị )([Ee])m(?![\p{L}\p{N}_])(?! (?:bé|gái|trai|ruột|họ|út|nhỏ)(?![\p{L}\p{N}_]))/gu;
const conFix=s=>{if(typeof s!=="string"||s.length<2||!/[Ee]m/.test(s))return s;let t=s;try{t=s.normalize("NFC")}catch(e){}
 const r=t.replace(CON_RX,(m,c)=>c==="E"?"Con":"con");return r===t?s:r};
SEC.conFix=conFix;
const conOn=()=>!(typeof D!=="undefined"&&D&&D.cfg&&D.cfg.conFix===false);
const CON_SKIP=new Set(["SCRIPT","STYLE","NOSCRIPT","TEXTAREA","INPUT","SELECT","OPTION","CODE","PRE","CANVAS","SVG"]);
function conWalk(root){if(!root||!conOn())return;
 if(root.nodeType===3){const p=root.parentElement;if(p&&!conSkipEl(p)){const v=root.nodeValue,n=conFix(v);if(n!==v)root.nodeValue=n}return}
 if(root.nodeType!==1||conSkipEl(root))return;
 const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode(n){if(n.nodeType===1)return conSkipEl(n)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_SKIP;return NodeFilter.FILTER_ACCEPT}});
 let n;while(n=w.nextNode()){const v=n.nodeValue,t=conFix(v);if(t!==v)n.nodeValue=t}
 const els=root.matches&&root.matches("[placeholder],[title]")?[root]:[];root.querySelectorAll&&root.querySelectorAll("[placeholder],[title]").forEach(e=>els.push(e));
 els.forEach(e=>["placeholder","title"].forEach(a=>{const v=e.getAttribute(a);if(v){const t=conFix(v);if(t!==v)e.setAttribute(a,t)}}))}
function conSkipEl(e){if(CON_SKIP.has(e.tagName)||e.isContentEditable||e.closest&&e.closest("[data-nocon],[lang=en],.noconfix"))return true;return false}
function conStart(){conWalk(document.body);new MutationObserver(ms=>{if(!conOn())return;for(const m of ms){if(m.type==="characterData")conWalk(m.target);else m.addedNodes.forEach(conWalk)}}).observe(document.body,{childList:true,subtree:true,characterData:true})}
if(document.body)conStart();else document.addEventListener("DOMContentLoaded",conStart);

/* ---------- quét & sửa vĩnh viễn trong dữ liệu (ngân hàng câu hỏi, phiếu tự học, vận dụng, ghi chú) ---------- */
const CON_SKIPK=new Set(["id","lesson","lesNo","type","data","mime","url","thumb","kind","section","size","order","w","h","level","a","answer","ans"]);
function conTargets(){const t=[["Ngân hàng câu hỏi",D.questions],["Phiếu hướng dẫn tự học",D.cfg.guide],["Câu vận dụng",D.cfg.apply]];return t}
function conScan(doIt){const out={n:0,samples:[],mats:new Set()};
 const fixStr=(s,k)=>{const t=conFix(s);if(t!==s){out.n++;if(out.samples.length<8){const m=s.search(/[Ee]m(?![\p{L}\p{N}_])/u);out.samples.push("…"+s.slice(Math.max(0,m-18),m+22).replace(/\s+/g," ")+"…")}}return t};
 const walk=(o,tag)=>{if(Array.isArray(o)){o.forEach((x,i)=>{if(typeof x==="string")o[i]=doIt?fixStr(x):(fixStr(x),x);else walk(x,tag)});return}
  if(o&&typeof o==="object"){for(const k of Object.keys(o)){const v=o[k];if(CON_SKIPK.has(k)&&k!=="a")continue;if(typeof v==="string"){if(/^(data:|https?:)/.test(v))continue;const t=fixStr(v,k);if(doIt)o[k]=t}else walk(v,tag)}}};
 conTargets().forEach(([n,o])=>walk(o,n));
 (typeof materials!=="undefined"?materials:[]).forEach(m=>{if(m.kind==="zoom")return;["name","text","note","desc"].forEach(k=>{if(typeof m[k]==="string"){const t=fixStr(m[k]);if(t!==m[k]&&doIt){m[k]=t;out.mats.add(m)}}});(m.hot||[]).forEach(h=>["title","text","label"].forEach(k=>{if(typeof h[k]==="string"){const t=fixStr(h[k]);if(doIt&&t!==h[k]){h[k]=t;out.mats.add(m)}}}))});
 return out}
SEC.conCard=()=>`<div class="card" style="margin-top:12px"><h3 style="margin-top:0">✏️ Chuẩn hóa xưng hô: “em” → “con”</h3><p class="muted" style="margin-top:0">Khi nói với học sinh, hệ thống dùng “con”. Chỉ đổi từ <b>em</b> đứng riêng (không đụng xem, kem, 1em…) và giữ nguyên các cụm khác như <i>trẻ em, em bé, anh em, chị em, em gái, em trai</i>.</p>
 <label style="display:flex;gap:8px;align-items:center;margin:6px 0"><input type="checkbox" ${conOn()?"checked":""} onchange="SEC.conToggle(this.checked)"> <b>Tự động đổi khi hiển thị trên web</b> (kể cả nội dung AI trả lời hoặc nội dung nhập từ Word/Excel)</label>
 <div class="row"><button class="btn sm" onclick="SEC.conRun(false)">🔍 Quét dữ liệu xem còn chỗ nào “em”</button><button class="btn sm warn" onclick="SEC.conRun(true)">✅ Sửa vĩnh viễn trong dữ liệu</button></div><div id="conOut" class="muted" style="margin-top:6px"></div></div>`;
SEC.conToggle=on=>{D.cfg.conFix=!!on;saveD();toast(on?"✅ Đã bật tự động đổi “em” → “con”":"Đã tắt tự động đổi (chữ “em” hiển thị nguyên)");if(on)conWalk(document.body)};
SEC.conRun=async fix=>{if(fix&&!confirm("Đổi “em” → “con” trong toàn bộ ngân hàng câu hỏi, phiếu tự học, câu vận dụng và ghi chú? (nên xuất bản sao lưu trước)"))return;
 const r=conScan(fix);if(fix){saveD();for(const m of r.mats)await idbPut(m)}
 $("conOut").innerHTML=r.n?`${fix?"✅ Đã sửa":"Tìm thấy"} <b>${r.n}</b> chỗ.${r.samples.length?"<br>Ví dụ: "+r.samples.map(s=>"<code>"+E(s)+"</code>").join(" · "):""}`:"✅ Không còn chỗ nào cần sửa."};
/* ===== CHUÔNG BÁO THẢO LUẬN (chỉ giáo viên) ===== */
const BK="kh_disc_seen",BELL={items:[],t:0,err:"",tab:"p",timer:0,last:-1};
const seenGet=()=>{try{return JSON.parse(localStorage.getItem(BK)||"{}")}catch(e){return{}}};
const seenSet=o=>{try{localStorage.setItem(BK,JSON.stringify(o))}catch(e){}};
const bPend=x=>x.last.role==="HS"&&(seenGet()[x.id]||0)<x.last.t;
const bCount=()=>BELL.items.filter(bPend).length;
function bellEnsure(){const on=isTeacher()&&netOn()&&NET.adminKey();let b=G("bellBtn");
 if(!on){if(b)b.remove();document.title=document.title.replace(/^\(\d+\) /,"");BELL.items=[];BELL.last=-1;return false}
 if(!b){const hb=document.querySelector(".hb");if(!hb)return false;b=document.createElement("button");b.id="bellBtn";b.type="button";b.className="btn g";b.title="Câu hỏi thảo luận của học sinh";b.onclick=()=>SEC.bellOpen();b.innerHTML=`<span class="bellic">🔔</span><span class="bellnum hidden" id="bellNum">0</span>`;hb.insertBefore(b,hb.firstChild);bellPaint()}
 return true}
function bellPaint(){const n=bCount(),el=G("bellNum"),b=G("bellBtn");if(!el||!b)return;el.textContent=n>99?"99+":n;el.classList.toggle("hidden",!n);if(n>BELL.last&&BELL.last>=0)b.classList.add("ring");setTimeout(()=>b&&b.classList.remove("ring"),2500);BELL.last=n;
 document.title=(n?`(${n}) `:"")+document.title.replace(/^\(\d+\) /,"")}
async function bellPoll(){if(!bellEnsure())return;try{const r=await NET.post("disc_inbox",{},true);if(!r||!r.ok){BELL.err=NET.errTxt(r&&r.error);return}BELL.err="";BELL.items=r.items||[];BELL.t=Date.now();bellPaint();if(G("bellList"))bellDraw()}catch(e){BELL.err="Không kết nối được máy chủ"}}
SEC.bellPoll=bellPoll;
const lessonLabel=id=>{const l=findLesson(id);return l?`${gName(l.g)} · Bài ${l.no}. ${l.name}`:id};
function bellDraw(){const box=G("bellList");if(!box)return;const S=seenGet(),all=BELL.items,pend=all.filter(bPend),list=BELL.tab==="p"?pend:all;
 G("bellTabs").innerHTML=`<button class="btn sm ${BELL.tab==="p"?"":"sec"}" onclick="SEC.bellTab('p')">⏳ Chờ trả lời (${pend.length})</button><button class="btn sm ${BELL.tab==="a"?"":"sec"}" onclick="SEC.bellTab('a')">Tất cả (${all.length})</button><button class="btn sm sec" onclick="SEC.bellPoll()">🔄 Làm mới</button>${pend.length?`<button class="btn sm sec" onclick="SEC.bellSeenAll()">✓ Đánh dấu tất cả đã xem</button>`:""}`;
 box.innerHTML=list.length?list.map(x=>{const p=bPend(x),L=x.last;return `<div class="qbox" style="margin-bottom:8px;${p?"border:2px solid #fca5a5;background:#fff7f7":""}"><div style="font-size:12px" class="muted">${E(lessonLabel(x.lesson))}</div><div style="font-size:14px;margin-top:2px"><b>${E(x.name)}</b>${x.cls?` <span class="muted">· ${E(x.cls)}</span>`:""} <span class="muted">· ${when(x.t)}</span>${p?` <span class="pill" style="background:#fee2e2;color:#b91c1c">cần trả lời</span>`:L.role==="GV"?` <span class="pill" style="background:#dcfce7;color:#166534">đã trả lời</span>`:""}</div><div style="margin:4px 0" data-nocon>❓ ${E(x.text)}</div>${x.n>1?`<div class="muted" data-nocon style="font-size:13px">${L.role==="GV"?"👩‍🏫":"🧑‍🎓"} <b>${E(L.name)}</b> (${when(L.t)}): ${E(L.text)}</div>`:""}<div class="row" style="margin-top:6px"><button class="btn sm" onclick="SEC.bellGo('${x.lesson}')">💬 Mở & trả lời</button>${p?`<button class="btn sm sec" onclick="SEC.bellSeen('${x.id}')">✓ Đã xem</button>`:""}</div></div>`}).join(""):`<div class="empty">${BELL.tab==="p"?"🎉 Không còn câu hỏi nào đang chờ trả lời.":"Chưa có câu hỏi thảo luận nào."}</div>`}
SEC.bellOpen=()=>{modal(`<h3>🔔 Câu hỏi thảo luận của học sinh</h3>${BELL.err?`<div class="fb bad">${E(BELL.err)}</div>`:""}<div class="row" id="bellTabs" style="margin-bottom:8px;flex-wrap:wrap"></div><div id="bellList" style="max-height:60vh;overflow:auto"></div><div class="row" style="margin-top:8px"><button class="btn sec" onclick="closeModal()">Đóng</button></div>`);bellDraw();bellPoll()};
SEC.bellTab=t=>{BELL.tab=t;bellDraw()};
SEC.bellSeen=id=>{const S=seenGet(),x=BELL.items.find(i=>i.id===id);S[id]=x?x.last.t:Date.now();seenSet(S);bellPaint();bellDraw()};
SEC.bellSeenAll=()=>{const S=seenGet();BELL.items.forEach(x=>{S[x.id]=x.last.t});seenSet(S);bellPaint();bellDraw()};
SEC.bellGo=lid=>{const l=findLesson(lid);if(!l)return toast("Không tìm thấy bài","err");closeModal();go({name:"grade",g:l.g,lesson:null});pickLesson(lid);setSec("disc");const x=BELL.items.find(i=>i.lesson===lid&&bPend(i));if(x)SEC.bellSeen(x.id)};
setInterval(()=>{if(bellEnsure()&&!document.hidden&&Date.now()-BELL.t>55000)bellPoll()},5000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&bellEnsure()&&Date.now()-BELL.t>15000)bellPoll()});
/* ===== SƠ ĐỒ TƯ DUY bằng link Google Drive (nhẹ hệ thống) =====
   D.cfg.mm[lessonId] = [url,...]  – ảnh hiện cố định ở mục SƠ ĐỒ TƯ DUY, HS chỉ xem + phóng to, không có nút tải */
const mmGet=lid=>((D.cfg.mm&&D.cfg.mm[lid])||[]).filter(Boolean);
const mmSet=(lid,a)=>{D.cfg.mm=D.cfg.mm||{};a=(a||[]).filter(Boolean);if(a.length)D.cfg.mm[lid]=a;else delete D.cfg.mm[lid];saveD()};
const mmUrls=u=>{const id=bkId(u);return /(drive|docs)\.google\.com/.test(u)&&id?[`https://drive.google.com/thumbnail?id=${id}&sz=w2400`,`https://lh3.googleusercontent.com/d/${id}=w2400`]:[u]};
const mmParse=t=>String(t||"").split(/[\s,;]+/).map(x=>x.trim()).filter(x=>/^https?:\/\//i.test(x));
SEC.mmHas=lid=>mmGet(lid).length>0;
SEC.mmSlot=l=>{const a=mmGet(l.id),T=isTeacher();let h="";
 if(a.length)h+=a.map((u,i)=>`<div class="mat mmbox"><h4>🧠 Sơ đồ tư duy${a.length>1?` (${i+1}/${a.length})`:""} – Bài ${l.no}</h4><div class="mmwrap"><canvas class="zi mmc" data-u="${E(u)}" data-l="${l.id}" data-i="${i}"></canvas><div class="mmload muted">⏳ Đang tải sơ đồ…</div></div><div class="row" style="margin-top:8px"><button class="btn" onclick="SEC.mmZoom('${l.id}',${i})">🔍 Phóng to / thu nhỏ</button><span class="muted" style="font-size:13px">Bấm vào hình để xem toàn màn hình, chụm hai ngón hoặc cuộn chuột để phóng to.</span></div></div>`).join("");
 else h+=`<div class="mat mmbox"><h4>🧠 Sơ đồ tư duy – Bài ${l.no}</h4><div class="mmempty">${T?"Chưa có link sơ đồ cho bài này. Dán link Google Drive vào ô bên dưới.":"Sơ đồ tư duy của bài này đang được cập nhật. Con quay lại sau nhé!"}</div></div>`;
 if(T)h+=`<div class="tool"><b style="width:100%">🔗 Giáo viên: link sơ đồ tư duy – Bài ${l.no}</b><textarea id="mm_t" rows="2" style="flex:1;min-width:260px" placeholder="Dán link ảnh Google Drive (chế độ chia sẻ “Bất kỳ ai có đường liên kết”). Nhiều ảnh: mỗi link một dòng.">${E(a.join("\n"))}</textarea><button class="btn sm" onclick="SEC.mmSave('${l.id}')">💾 Lưu link</button><span style="width:100%;border-top:1px dashed #cbd5e1;margin:4px 0"></span><b>📚 Cả khối ${gName(l.g)}:</b><button class="btn sm" style="background:#0d9488" onclick="SEC.mmBulk('${l.g}')">📥 Nhập link hàng loạt</button><button class="btn sm sec" onclick="SEC.mmTpl('${l.g}')">⬇ Tải mẫu Excel</button><button class="btn sm sec" onclick="SEC.mmTable('${l.g}')">📋 Bảng link cả khối</button><span class="muted" style="font-size:13px">Mẫu có sẵn danh sách bài; điền link vào cột 2 rồi tải lên.</span></div>`;
 return h};
SEC.mmSave=lid=>{const t=$("mm_t").value,a=mmParse(t);if(t.trim()&&!a.length)return toast("Link phải bắt đầu bằng https://","err");mmSet(lid,a);toast(a.length?`✅ Đã lưu ${a.length} link`:"Đã xóa link");secRender()};
SEC.mmSave2=(lid,t,el)=>{const a=mmParse(t);if(String(t).trim()&&!a.length){toast("Link phải bắt đầu bằng https://","err");return}mmSet(lid,a);if(el)el.style.background=a.length?"#dcfce7":"";toast(a.length?"✅ Đã lưu link":"Đã xóa link")};
function mmInit(){document.querySelectorAll("canvas.mmc:not([data-ready])").forEach(cv=>{cv.dataset.ready="1";const c=mmUrls(cv.dataset.u);let k=0;const box=cv.parentElement,ld=box.querySelector(".mmload");
 const img=new Image();img.referrerPolicy="no-referrer";
 img.onload=()=>{cv._img=img;if(ld)ld.remove();drawInline(cv)};
 img.onerror=()=>{if(++k<c.length){img.src=c[k];return}
  const id=bkId(cv.dataset.u);if(ld)ld.remove();cv.remove();
  box.insertAdjacentHTML("afterbegin",id?`<iframe class="pdf" src="https://drive.google.com/file/d/${id}/preview" loading="lazy" style="width:100%;min-height:60vh;border:0"></iframe>`:`<div class="mmempty">Không tải được ảnh. Kiểm tra lại link và chế độ chia sẻ.</div>`)};
 img.src=c[0];cv.onclick=()=>SEC.mmZoom(cv.dataset.l,+cv.dataset.i);cv.oncontextmenu=e=>{e.preventDefault();return false}})}
SEC.mmZoom=(lid,i)=>{const u=mmGet(lid)[i];if(!u)return;const c=mmUrls(u);openZoom("mm",c)};
const _mmInit=SEC.init;SEC.init=()=>{_mmInit&&_mmInit();mmInit()};

SEC.mmBulk=g=>{admGrade=g;SEC.blOpen("map")};
SEC.mmTpl=g=>{g=g||admGrade;const ls=lessonsOf(g);
 download(buildWorkbook([{name:"SoDoTuDuy",head:["Tên bài (giữ nguyên số bài: Bài 1, Bài 2…)","Link sơ đồ tư duy (Google Drive)"],rows:ls.map(l=>[`Bài ${l.no}. ${l.name}`,""]),widths:[70,80]}],
  [["HƯỚNG DẪN – TỆP MẪU LINK SƠ ĐỒ TƯ DUY – "+gName(g)],[""],["1. Ở trang SoDoTuDuy, cột 1 là tên bài (đã điền sẵn), cột 2 dán link ảnh trên Google Drive (chế độ chia sẻ: Bất kỳ ai có đường liên kết)."],["2. Một bài có nhiều ảnh: thêm dòng mới, ghi lại cùng số bài ở cột 1 và dán link ảnh tiếp theo ở cột 2."],["3. Có thể đổi cột 1 thành tên file (ví dụ KHTN6_Bai05_SoDo.png), hệ thống nhận số bài trong tên."],["4. Lưu tệp rồi vào Sơ đồ tư duy hoặc Quản trị → Nhập link sơ đồ tư duy hàng loạt → Tải lên file Excel."],["5. Dòng không có link sẽ bị bỏ qua, link cũ của bài đó chỉ bị thay khi dòng có link mới."]]),
  `Mau-link-so-do-tu-duy-${gName(g).replace(/\s/g,"")}.xlsx`);toast("✅ Đã tải tệp mẫu")};

SEC.mmTable=g=>{const ls=lessonsOf(g);modal(`<h3>🧠 Link sơ đồ tư duy – ${gName(g)}</h3><p class="muted">Sửa trực tiếp từng bài (nhiều ảnh: cách nhau bằng dấu cách hoặc xuống dòng). Tự lưu khi rời ô.</p><div style="max-height:60vh;overflow:auto;border:1px solid #e2e8f0;border-radius:8px"><table style="width:100%;border-collapse:collapse;font-size:14px"><tr style="background:#f1f5f9"><th style="padding:6px">Bài</th><th style="text-align:left">Tên bài</th><th style="min-width:300px;text-align:left">Link ảnh</th></tr>${ls.map(l=>`<tr style="border-top:1px solid #e2e8f0"><td style="padding:5px 6px;text-align:center">${l.no}</td><td>${E(l.name)}</td><td><input type="text" value="${E(mmGet(l.id).join(" "))}" placeholder="dán link ảnh sơ đồ" style="width:100%;padding:4px 6px;font-size:13px;background:${mmGet(l.id).length?"#dcfce7":""}" onchange="SEC.mmSave2('${l.id}',this.value,this)"></td></tr>`).join("")}</table></div><div class="row" style="margin-top:8px"><button class="btn" onclick="closeModal();secRender()">Xong</button></div>`,"wide")};
})();
