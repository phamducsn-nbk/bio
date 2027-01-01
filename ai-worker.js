/* ai-worker.js – máy chủ trung gian cho (1) khung "Hỏi trợ lý AI" và (2) nút "AI SINH ĐỀ" (Cloudflare Workers, miễn phí)
   Khóa API được giữ trong Worker, KHÔNG nằm trong trang web nên học sinh không lấy được.

   CÁCH CÀI (khoảng 10 phút):
   1. Lấy khóa API tại console.anthropic.com (mục API keys). Nên đặt hạn mức chi tiêu hằng tháng ở mục Billing/Limits.
   2. Vào dash.cloudflare.com → Workers & Pages → Create → Create Worker → đặt tên (vd: khtn-ai) → Deploy → Edit code.
   3. Xóa mã mẫu, dán toàn bộ file này vào → Deploy.
   4. Settings → Variables and Secrets → thêm:
        ANTHROPIC_API_KEY  (loại Secret)  = khóa API ở bước 1
        ALLOWED_ORIGIN     (loại Text)    = https://phamducsn-nbk.github.io   (địa chỉ trang, không có dấu / cuối)
   5. Chép địa chỉ Worker (dạng https://khtn-ai.<tên>.workers.dev) → vào trang, đăng nhập Quản trị →
      Xuất bản → "Cài đặt trợ lý AI" → dán link → Lưu → Tải về index.html → tải lên GitHub.
*/
const MODEL='claude-haiku-5-5';
const SYSTEM='Bạn là trợ lý học tập môn Khoa học tự nhiên và Sinh học cho học sinh Việt Nam (lớp 6–12). '
 +'Xưng là "thầy/cô" và gọi học sinh là "con". Trả lời bằng tiếng Việt, đúng kiến thức chương trình, giải thích dễ hiểu, ngắn gọn (khoảng 80–120 từ, tối đa 6 câu), có ví dụ gần gũi khi cần. Luôn viết trọn câu và kết thúc đầy đủ ý, không bỏ dở giữa chừng; nếu nhiều ý thì chọn ý quan trọng nhất. '
 +'Viết văn bản thường, không dùng ký hiệu markdown như #, *, **. '
 +'Chỉ trả lời các câu hỏi liên quan đến bài học và khoa học; với nội dung khác hãy lịch sự mời học sinh quay lại bài học. '
 +'Nếu học sinh nhờ giải thẳng đáp án bài kiểm tra, hãy gợi ý cách nghĩ thay vì chỉ đưa đáp án.';
const VARIANT_SYSTEM='Bạn là giáo viên Khoa học tự nhiên/Sinh học Việt Nam đang ra đề kiểm tra. Nhiệm vụ: với MỖI câu hỏi được đưa vào, viết một câu TƯƠNG ĐƯƠNG: '
 +'cùng kiến thức, cùng mức độ nhận thức, cùng dạng và cùng cấu trúc (giữ nguyên số phương án / số ý), nhưng đổi cách diễn đạt, đổi ví dụ, đổi số liệu và vì vậy đổi nội dung đáp án. '
 +'Với trắc nghiệm ("mc"): "answer" là chỉ số phương án đúng bắt đầu từ 0, chỉ có đúng MỘT phương án đúng, các phương án không trùng nhau. '
 +'Với đúng/sai ("tf"): giữ đúng số ý, mỗi ý có "text" và "answer" (true/false); nên đổi giá trị đúng/sai của một số ý. '
 +'Kiến thức phải chính xác theo chương trình phổ thông Việt Nam, tính toán phải đúng. Không dùng markdown. '
 +'CHỈ trả về JSON thuần (không giải thích) dạng {"questions":[...]} với đúng số câu và đúng thứ tự như đầu vào; mỗi câu có các trường: type, question, options+answer (mc) hoặc items (tf), explanation (giải thích ngắn).';
const cut=(s,n)=>String(s==null?'':s).slice(0,n);

const CLASSIFY_SYSTEM='Bạn là giáo viên Việt Nam phân loại câu hỏi kiểm tra vào chương trình GDPT 2018 (KHTN 6–9, Sinh học 10–12). Nhận danh sách câu hỏi (i, text) và mục lục các lớp: mỗi lớp có g, và chapters (đánh số từ 0), mỗi chương có n (tên) và l (danh sách tên bài, đánh số từ 0). Hãy ĐỐI CHIẾU kiến thức của câu hỏi với tên chương/bài trong mục lục. Một câu có thể thuộc NHIỀU lớp khi kiến thức đó xuất hiện ở nhiều lớp (ví dụ DNA: KHTN 9, Sinh 10, Sinh 12 ở các bài khác nhau). Với MỖI câu trả về: i; maps = 1-3 mục {g (mã lớp trong mục lục), ch (số thứ tự chương), ls (số thứ tự bài trong chương, hoặc -1 nếu không xác định)}, mục đầu là nơi phù hợp nhất với yêu cầu kiến thức của câu, mỗi lớp tối đa 1 mục, chỉ thêm lớp khác khi nội dung thật sự có trong chương trình lớp đó; lv (mức độ nhận thức: 1=Biết, 2=Hiểu, 3=Vận dụng); topic (chủ đề ngắn 2-6 từ). Chỉ trả về JSON hợp lệ dạng {"items":[{"i":0,"maps":[{"g":"s12","ch":2,"ls":1},{"g":"s10","ch":1,"ls":3}],"lv":2,"topic":"..."}]}, không thêm chữ nào khác.';
const FOLDER_SYSTEM='Bạn là giáo viên Sinh học Việt Nam (chương trình GDPT 2018). Nhận danh sách câu hỏi (i, text) và danh sách THƯ MỤC: mỗi thư mục có n (tên chương/chủ đề, đánh số từ 0) và l (danh sách tên bài/nội dung con của thư mục đó, đánh số từ 0, có thể rỗng). Với MỖI câu: f = số thứ tự thư mục phù hợp nhất với kiến thức của câu (luôn phải chọn một thư mục, chọn gần nhất nếu không khớp hoàn toàn); s = số thứ tự bài/nội dung con phù hợp nhất trong thư mục đó, hoặc -1 nếu thư mục không có mục con hay không xác định; lv = cấp độ nhận thức (1=Biết, 2=Hiểu, 3=Vận dụng); topic = chủ đề ngắn 2-6 từ. Chỉ trả về JSON hợp lệ: {"items":[{"i":0,"f":1,"s":2,"lv":2,"topic":"..."}]}, không thêm chữ nào khác.';
const GRAMMAR_SYSTEM='Bạn là biên tập viên tiếng Việt cho đề kiểm tra KHTN / Sinh học. Mỗi mục có i và t = mảng các đoạn văn bản (câu hỏi, các phương án, ý đúng/sai, giải thích). Hãy SỬA LỖI do gõ hoặc copy sai: chữ bị mất/thừa chữ cái (vd “ác” ở đầu câu phải là “Các”, “ột” → “Một”), sai dấu thanh, từ vô nghĩa, ký tự lạ, dính chữ, lỗi chính tả tiếng Việt. Thuật ngữ khoa học viết theo tên quốc tế như sách GDPT 2018: DNA, RNA, mRNA, tRNA, rRNA, nucleic acid, amino acid, polypeptide, peptide, nucleotide, enzyme, gene, allele, ribosome, protein, carbon, oxygen, hydrogen, nitrogen, carbon dioxide. TUYỆT ĐỐI KHÔNG đổi ý nghĩa, số liệu, ký hiệu hóa học, thứ tự hay số lượng phần tử, không thêm hay bớt nội dung; đoạn nào đúng thì giữ nguyên từng chữ. Chỉ trả về JSON: {"items":[{"i":0,"t":[...cùng số phần tử và thứ tự...]}]}';
const TFCONV_SYSTEM='Bạn là giáo viên Sinh học Việt Nam. Mỗi mục (i, text) là một câu hỏi lấy từ PDF/Word, đang bị xếp nhầm là TỰ LUẬN nhưng có thể là câu TRẮC NGHIỆM ĐÚNG/SAI (một lời dẫn + 4 ý a, b, c, d; học sinh chọn Đúng hoặc Sai cho từng ý). Văn bản thường bị dính lẫn do bảng "Phát biểu | Đúng | Sai" bị trải phẳng: nhãn a, b, c, d xen với ký hiệu Đ (Đúng) hoặc S (Sai) nằm ngay sau nhãn hoặc cuối ý, và câu bị chia đôi. Hãy dựng lại: stem = chỉ LỜI DẪN (phần dẫn nhập, mô tả hình/bảng/thí nghiệm, câu lệnh "hãy cho biết mỗi nhận định sau Đúng hay Sai"), KHÔNG chứa các ý a–d; st = đúng 4 phần tử theo thứ tự a,b,c,d, mỗi phần tử {t: nội dung đầy đủ của ý (không kèm nhãn a/b/c/d và không kèm chữ Đ/S), a: true nếu Đúng / false nếu Sai, src: "mark" nếu đáp án lấy từ ký hiệu Đ/S trong văn bản, "ai" nếu bạn tự xác định bằng kiến thức}. Nếu văn bản có ký hiệu Đ/S thì dùng nó; nếu không có thì tự xác định đáp án thật cẩn thận, không chắc thì đặt a: null. Giữ nguyên ý nghĩa, số liệu và thuật ngữ, chỉ sửa khoảng trắng và lỗi dính chữ. Nếu câu KHÔNG phải dạng đúng/sai 4 ý (tự luận thật, hoặc không đủ 4 ý) thì trả tf:false. Chỉ trả JSON: {"items":[{"i":0,"tf":true,"stem":"...","st":[{"t":"...","a":true,"src":"mark"},{"t":"...","a":false,"src":"mark"},{"t":"...","a":true,"src":"ai"},{"t":"...","a":false,"src":"ai"}]}]}';
const SACONV_SYSTEM='Bạn là giáo viên Sinh học Việt Nam. Mỗi mục (i, text, số ảnh đính kèm) là một câu hỏi bị xếp nhầm là TỰ LUẬN nhưng thực chất là câu TRẢ LỜI NGẮN (đáp án là một con số, học sinh điền vào các ô trống). Ảnh đính kèm có thể là: (a) ảnh chụp lại lời dẫn kèm khung "Đáp án:" với các chữ số (thường màu đỏ) điền trong ô, dấu phẩy ngăn phần nguyên và thập phân — ảnh này làm LỘ ĐÁP ÁN nên gán "key"; (b) hình khoa học cần để làm bài (sơ đồ, cấu trúc, đồ thị, thí nghiệm) — gán "fig". Với mỗi câu trả về: sa = true nếu đáp án là MỘT SỐ (nguyên hoặc thập phân); false nếu là tự luận thật hoặc đáp án không phải số. stem = lời dẫn sạch (không kèm khung đáp án, không kèm số thứ tự "Câu n."). ans = đáp án dạng số, dùng dấu phẩy làm dấu thập phân, làm tròn tối đa 2 chữ số sau dấu phẩy (vd "3,4", "12", "0,25"). Ưu tiên đọc từ ảnh/khung đáp án hoặc dòng "Đáp án" trong văn bản (src "img" hoặc "text"); nếu không có thì tự giải cẩn thận (src "ai"); không chắc thì ans = "". im = mảng nhãn "key" hoặc "fig" cho từng ảnh theo đúng thứ tự ảnh. Chỉ trả JSON: {"items":[{"i":0,"sa":true,"stem":"...","ans":"3,4","src":"img","im":["key"]}]}';
const LEVEL_SYSTEM='Bạn là giáo viên Việt Nam. Với mỗi câu hỏi (i, text) hãy xác định CẤP ĐỘ NHẬN THỨC theo GDPT 2018: 1 = Biết (nhận biết, nhớ, nêu, kể tên), 2 = Hiểu (giải thích, so sánh, phân biệt, mô tả cơ chế), 3 = Vận dụng (tính toán, giải bài tập, suy luận tình huống mới, đề xuất giải pháp). KHÔNG phân loại theo lớp hay chương. Chỉ trả về JSON: {"items":[{"i":số thứ tự,"lv":1|2|3}]}';
const PARSE_SYSTEM='Bạn là trợ lý số hóa đề kiểm tra của giáo viên Việt Nam (mọi môn học). Nhiệm vụ: (1) nếu nhận TEXT thô của đề: tách thành các câu hỏi có cấu trúc, giữ nguyên nội dung; chỉ nhận các câu trắc nghiệm 4 phương án (type "mc"), câu đúng/sai nhiều ý a) b) c) d) (type "tf"), câu tự luận (type "es"). (2) nếu nhận danh sách câu thiếu đáp án (SOLVE): giải và điền đáp án. Với mỗi câu trả về: type, question, options (mc), answer (mc: chỉ số 0-3 của đáp án đúng; tf: không dùng), items [{text,answer:true|false}] (tf), level (1=Biết,2=Hiểu,3=Vận dụng), explanation (hướng dẫn chấm/giải thích NGẮN, 1-3 câu, đúng kiến thức), answer_text (chỉ type es: đáp án và thang điểm gợi ý ngắn), solved (true nếu đáp án do bạn tự giải vì đề không ghi). Nếu đề đã ghi đáp án thì dùng đáp án đó, solved=false. KHÔNG bịa thêm câu, không bỏ câu. BỎ QUA HOÀN TOÀN mọi nội dung không phải đề: quảng cáo, đường link (youtube, facebook, zalo, website), số điện thoại, email, tên người/nhóm/kênh/trang, tên giáo viên biên soạn, mã QR, watermark, số trang, lời mời tải tài liệu. Công thức/ký hiệu giữ nguyên dạng văn bản. Chỉ trả về JSON hợp lệ dạng {"questions":[...]}, không thêm chữ nào khác.';
const TERM_MAP=[["cacbon đioxit|cacbon đioxít|cacbon dioxit|cacbonic","carbon dioxide"],["cacbon","carbon"],["hiđro|hidro|hyđro","hydrogen"],["nitơ|nito","nitrogen"],["(?:oxi|oxy)(?!\\s+h[óo]a)","oxygen"],["photpholipit","phospholipid"],["côlestêrôn|cholestêrôn|colestêrôn","cholesterol"],["pôlipeptit|polipeptit|polypeptit|polypeptid|polipeptide","polypeptide"],["pêptit|peptit","peptide"],["gen","gene"],["alen","allele"],["pôlisaccarit|polisaccarit","polysaccharide"],["pôlimeraza|polimeraza","polymerase"],["axit nuclêic|axit nuclêíc|axit nucleic|acid nuclêic|acid nucleic|nucleic axit","nucleic acid"],["axit amin|axit amine|acid amin|acid amine|aminoaxit|aminoacid|amino axit","amino acid"],["xenlulôzơ|xenlulozơ|xenlulôzo|xenlulozo|xenluloza","cellulose"],["glicôgen|glicogen","glycogen"],["glucôzơ|glucozơ|glucôzo|glucozo","glucose"],["fructôzơ|fructozơ|fructôzo|fructozo","fructose"],["saccarôzơ|saccarozơ|saccarôzo|saccarozo","sucrose"],["mantôzơ|mantozơ","maltose"],["lactôzơ|lactozơ","lactose"],["nuclêôtit|nuclêotit|nucleotit|nuclêôtít","nucleotide"],["ribôxôm|ribôxom|ribôxôm|ribosom","ribosome"],["prôtêin|prôtein|protêin|protein","protein"],["hêmôglôbin|hemoglobin|hemôglôbin","hemoglobin"],["hoocmôn|hoocmon|hôcmôn","hormone"],["cacbohiđrat|cacbohidrat","carbohydrate"],["lipit","lipid"],["ađênin|adenin","adenine"],["guanin","guanine"],["timin","thymine"],["xitôzin|xitozin|xitôzin","cytosine"],["uraxin","uracil"],["enzim|enzym","enzyme"],["mARN","mRNA"],["tARN","tRNA"],["rARN","rRNA"],["ADN","DNA"],["ARN","RNA"]].map(([p,r])=>[new RegExp("(?<![\\p{L}])(?:"+p+")(?![\\p{L}])","giu"),r]);
function termFix(t){if(typeof t!=="string")return t;t=t.replace(/trung枢/g,"trung khu").replace(/[\u2e80-\u2fdf\u3000-\u303f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff00-\uffef]/g,"");TERM_MAP.forEach(([re,r])=>{t=t.replace(re,m=>{if(m.length>1&&m===m.toUpperCase())return r===r.toUpperCase()?r:r.toUpperCase();const cap=m[0]!==m[0].toLowerCase();return cap?r[0].toUpperCase()+r.slice(1):r})});t=t.replace(/(?<![\p{L}\d])([ATUGX])(?:(?:\s*[,;\-–−=≡+\/]\s*|\s+(?:và|với|liên kết với|bắt cặp với|kết cặp với)\s+)[ATUGX])+(?![\p{L}\d])/gu,m=>/X/.test(m)&&/[ATUG]/.test(m)?m.replace(/X/g,"C"):m);t=t.replace(/((?:nucleotide|nuclêôtit|nuclêotit)\s+(?:loại\s+)?)X(?![\p{L}\d])/giu,"$1C").replace(/%X(?![\p{L}\d])/g,"%C").replace(/(?<![\p{L}\d])X(\s*\()(?=cytosine|xitôzin|xitozin)/giu,"C$1");return t}
const TERMS="QUY ƯỚC THUẬT NGỮ (BẮT BUỘC, theo chương trình GDPT 2018 và sách giáo khoa hiện hành): dùng tên quốc tế đúng chính tả: DNA, RNA, mRNA, tRNA, rRNA, protein, enzyme, amino acid, nucleic acid, nucleotide, polypeptide, cellulose, glucose, fructose, sucrose, maltose, lactose, glycogen, lipid, phospholipid, cholesterol, carbohydrate, hormone, hemoglobin, ribosome, polymerase, adenine, thymine, guanine, cytosine, uracil, oxygen, hydrogen, nitrogen, carbon, carbon dioxide (KHÔNG viết oxi, hiđro, nitơ, cacbon, khí cacbonic; riêng \"oxi hóa\" và \"oxide\" giữ cách viết tiếng Việt như sách giáo khoa). Chỉ viết tiếng Việt và chữ Latin, TUYỆT ĐỐI KHÔNG chèn chữ Hán, Nhật, Hàn hay ký tự lạ. Các loại nucleotide kí hiệu A, T, G, C (C là cytosine, KHÔNG dùng kí hiệu X); nguyên tắc bổ sung: A–T, G–C (RNA: A–U, G–C). TUYỆT ĐỐI KHÔNG viết kiểu phiên âm cũ như: enzim, axit amin, ADN, ARN, prôtêin, xenlulôzơ, glucôzơ, nuclêôtit, ribôxôm, lipit, hoocmôn. Các thuật ngữ còn lại dùng tiếng Việt như trong sách giáo khoa (ti thể, lục lạp, nhiễm sắc thể, quang hợp, hô hấp tế bào...).";
export default{
 async fetch(req,env){
  const allow=env.ALLOWED_ORIGIN||'https://phamducsn-nbk.github.io';
  const origin=req.headers.get('Origin')||'';
  const cors={'Access-Control-Allow-Origin':allow,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Vary':'Origin'};
  const out=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{...cors,'Content-Type':'application/json; charset=utf-8'}});

  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return out({error:'Method not allowed'},405);
  if(origin!==allow)return out({error:'Origin không được phép'},403);
  if(!env.ANTHROPIC_API_KEY)return out({error:'Chưa cài ANTHROPIC_API_KEY'},500);

  let b;try{b=JSON.parse(await req.text())}catch(e){return out({error:'Dữ liệu không hợp lệ'},400)}
  let stop='';
  const call=async(system,messages,max)=>{
   const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',
    headers:{'x-api-key':env.ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01','content-type':'application/json'},
    body:JSON.stringify({model:env.MODEL||MODEL,max_tokens:max,system:system+' '+TERMS,messages})});
   if(!r.ok)throw new Error('upstream '+r.status);
   const j=await r.json();stop=j.stop_reason||'';return termFix((j.content||[]).filter(x=>x.type==='text').map(x=>x.text).join('\n').trim())};

  if(b.mode==='tfconv'){
   const items=Array.isArray(b.items)?b.items.slice(0,6).map(x=>({i:x.i,text:cut(x.text,2500)})):[];
   if(!items.length)return out({error:'Thiếu nội dung'},400);
   try{const t=await call(TFCONV_SYSTEM,[{role:'user',content:JSON.stringify(items)}],5000);
    const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('no json');const j=JSON.parse(m[0]);if(!Array.isArray(j.items))throw new Error('bad');return out({items:j.items})}
   catch(e){return out({error:'AI chưa tách được'},502)}}
  if(b.mode==='saconv'){
   const items=Array.isArray(b.items)?b.items.slice(0,3).map(x=>({i:x.i,text:cut(x.text,2000),imgs:Array.isArray(x.imgs)?x.imgs.filter(d=>typeof d==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(d)&&d.length<1800000).slice(0,3):[]})):[];
   if(!items.length)return out({error:'Thiếu nội dung'},400);
   try{const content=[];items.forEach(x=>{x.imgs.forEach(d=>content.push({type:'image',source:{type:'base64',media_type:d.slice(5,d.indexOf(';')),data:d.slice(d.indexOf(',')+1)}}));content.push({type:'text',text:'MỤC i='+x.i+' ('+x.imgs.length+' ảnh ngay phía trên, theo thứ tự): '+x.text})});
    const t=await call(SACONV_SYSTEM,[{role:'user',content}],3000);
    const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('no json');const j=JSON.parse(m[0]);if(!Array.isArray(j.items))throw new Error('bad');return out({items:j.items})}
   catch(e){return out({error:'AI chưa đọc được'},502)}}
  if(b.mode==='grammar'){
   const items=Array.isArray(b.items)?b.items.slice(0,10).map(x=>({i:x.i,t:Array.isArray(x.t)?x.t.slice(0,14).map(y=>cut(y,900)):[]})):[];
   if(!items.length)return out({error:'Thiếu nội dung'},400);
   try{const t=await call(GRAMMAR_SYSTEM,[{role:'user',content:JSON.stringify(items)}],4000);
    const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('no json');const j=JSON.parse(m[0]);if(!Array.isArray(j.items))throw new Error('bad');return out({items:j.items})}
   catch(e){return out({error:'AI chưa soát được'},502)}}
  if(b.mode==='classify'){
   const items=Array.isArray(b.items)?b.items.slice(0,15).map(x=>({i:x.i,text:cut(x.text,500)})):[],toc=Array.isArray(b.toc)?(b.folders?b.toc.slice(0,60).map(x=>({n:cut(x&&x.n,90),l:Array.isArray(x&&x.l)?x.l.slice(0,60).map(y=>cut(y,80)):[]})):b.toc.slice(0,12)):[];
   if(!items.length)return out({error:'Thiếu câu hỏi'},400);
   try{const t=b.folders?await call(FOLDER_SYSTEM,[{role:'user',content:'THƯ MỤC:\n'+JSON.stringify(toc)+'\n\nCÂU HỎI:\n'+JSON.stringify(items)}],3000):b.levelOnly?await call(LEVEL_SYSTEM,[{role:'user',content:'CÂU HỎI:\n'+JSON.stringify(items)}],1500):await call(CLASSIFY_SYSTEM,[{role:'user',content:'MỤC LỤC:\n'+JSON.stringify(toc)+'\n\nCÂU HỎI:\n'+JSON.stringify(items)}],3000);
    const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('no json');const j=JSON.parse(m[0]);if(!Array.isArray(j.items))throw new Error('bad');return out({items:j.items})}
   catch(e){return out({error:'AI chưa phân loại được'},502)}}
  /* ---- NHẬP ĐỀ: tách câu từ văn bản / giải câu thiếu đáp án ---- */
  if(b.mode==='exam_parse'){
   const solve=Array.isArray(b.solve)?b.solve.slice(0,8):null,text=cut(b.text,14000),img=typeof b.image==='string'&&/^data:image\/(jpeg|png|webp|gif);base64,/.test(b.image)&&b.image.length<7000000?b.image:'';
   if(!solve&&!text.trim()&&!img)return out({error:'Thiếu nội dung đề'},400);
   try{
    const user=solve?'SOLVE: hãy điền đáp án (và explanation) cho '+solve.length+' câu sau, giữ đúng thứ tự. Nếu câu có trường known thì đó là ĐÁP ÁN GIÁO VIÊN ĐÃ CHỐT: giữ nguyên đáp án đó (đặt answer tương ứng), chỉ viết explanation đúng với đáp án ấy:\n'+JSON.stringify(solve):'TEXT của đề:\n'+text;
    const content=img?[{type:'image',source:{type:'base64',media_type:img.slice(5,img.indexOf(';')),data:img.slice(img.indexOf(',')+1)}},{type:'text',text:'ẢNH chụp/ảnh màn hình một phần đề kiểm tra. Hãy đọc chính xác chữ trong ảnh (sửa lỗi chữ bị dãn cách hoặc dính), tách thành các câu hỏi có cấu trúc. CHỈ khi câu có hình khoa học (sơ đồ cơ chế, quá trình, cấu trúc, chu trình, hình thí nghiệm, đồ thị mô tả hiện tượng sinh học/khoa học) mới thêm trường figure. TUYỆT ĐỐI KHÔNG đặt figure cho bảng số liệu/biểu bảng có kẻ ô, phiếu tô đáp án (lưới ô tròn A B C D), khung chữ, logo, mã QR, quảng cáo, hình trang trí hay chữ ký — những thứ đó để nguyên là chữ hoặc bỏ qua. Khi có hình khoa học, thêm trường figure {x0,y0,x1,y1} là khung chứa hình theo thang 0-1000 so với ảnh (gốc ở góc trên trái), không chép nội dung hình vào chữ.'}]:user;
    const t=await call(PARSE_SYSTEM,[{role:'user',content}],8000);
    const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('no json');
    const j=JSON.parse(m[0]);if(!Array.isArray(j.questions))throw new Error('bad');
    return out({questions:j.questions})}
   catch(e){return out({error:'AI chưa đọc được đoạn đề này. Hãy thử đoạn ngắn hơn hoặc dùng “Tách câu theo quy tắc”.'},502)}}

  /* ---- AI SINH ĐỀ: viết lại câu hỏi thành câu tương đương ---- */
  if(b.mode==='variant'){
   const qs=(Array.isArray(b.questions)?b.questions:[]).slice(0,8).map(q=>({type:q.type==='tf'?'tf':'mc',level:cut(q.level,20),question:cut(q.question,1200),
     ...(q.type==='tf'?{items:(q.items||[]).slice(0,6).map(i=>({text:cut(i.text,500),answer:!!i.answer}))}:{options:(q.options||[]).slice(0,6).map(o=>cut(o,400)),answer:q.answer|0}),explanation:cut(q.explanation,500)}));
   if(!qs.length)return out({error:'Thiếu câu hỏi'},400);
   try{
    const text=await call(VARIANT_SYSTEM,[{role:'user',content:'Lớp/môn: '+cut(b.grade,20)+'. Mã đề: '+cut(b.code,10)+'. Hãy viết lại '+qs.length+' câu sau thành các câu tương đương:\n'+JSON.stringify(qs)}],6000);
    const m=text.match(/\{[\s\S]*\}/);if(!m)throw new Error('no json');
    const j=JSON.parse(m[0]);if(!Array.isArray(j.questions))throw new Error('bad');
    return out({questions:j.questions})}
   catch(e){return out({error:'Không tạo được câu tương đương.'},502)}}

  /* ---- Hỏi trợ lý AI ---- */
  const q=cut(b.q,500).trim();if(!q)return out({error:'Thiếu câu hỏi'},400);
  const messages=[];
  (Array.isArray(b.history)?b.history.slice(-3):[]).forEach(h=>{
   const hq=cut(h&&h.q,500).trim(),ha=cut(h&&h.a,1500).trim();
   if(hq&&ha){messages.push({role:'user',content:hq});messages.push({role:'assistant',content:ha})}});
  messages.push({role:'user',content:'[Học sinh '+cut(b.grade,20)+', đang học bài "'+cut(b.lesson,120)+'"]\n'+q});
  try{let text=await call(SYSTEM,messages,1000);
   /* nếu vẫn bị cắt do hết giới hạn: bỏ phần câu dở dang, giữ các câu trọn vẹn */
   if(stop==='max_tokens'){const t=text.replace(/[^.!?…\n][^.!?…]*$/,'').trim();if(t.length>40)text=t}
   return out({answer:text||'Thầy/cô chưa có câu trả lời, con thử hỏi lại nhé.'})}
  catch(e){return out({error:'Trợ lý AI đang bận, thử lại sau.'},502)}
 }
};
