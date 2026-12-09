// 한인동네: 거래 상대 프로필 (지역·거래 횟수·후기·신뢰 정보)
(function(){const s=document.createElement('style');s.textContent=`
.author.tap{cursor:pointer;-webkit-tap-highlight-color:transparent}
.author.tap .ar::after{content:' · 프로필 보기 ›';color:var(--faint)}
.room .topbar h2.tap{cursor:pointer}
.pf .hd{display:flex;gap:14px;align-items:center;margin:2px 2px 14px}
.pf .hd .av{width:56px;height:56px;font-size:22px;flex:none}
.pf .hd .nm{font-size:19px;font-weight:800;display:flex;flex-wrap:wrap;align-items:center;gap:2px}
.pf .hd .sub{font-size:14px;color:var(--sub);margin-top:3px}
.pf .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}
.pf .stats div{background:var(--surface);border-radius:12px;padding:10px 4px;text-align:center}
.pf .stats b{display:block;font-size:18px}
.pf .stats small{font-size:12px;color:var(--sub)}
.pf .trust{border:1px solid var(--line);border-radius:14px;padding:4px 14px;margin-bottom:14px}
.pf .trust div{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);font-size:14.5px;line-height:1.45}
.pf .trust div:first-child{border-top:0}
.pf .trust i{font-style:normal;width:20px;text-align:center;flex:none}
.pf .trust .warn{color:var(--coral)}
.pf h4{font-size:15px;margin:16px 2px 6px}
.pf .rv{padding:10px 2px;border-bottom:1px solid var(--line)}
.pf .rv .st{color:var(--amber);font-size:13px;letter-spacing:1px}
.pf .rv .t{font-size:14.5px;margin-top:3px;line-height:1.45}
.pf .rv small{color:var(--faint);font-size:12px}
.pf .ps{display:flex;gap:10px;align-items:center;padding:8px 2px;border-bottom:1px solid var(--line);width:100%;text-align:left}
.pf .ps .th{width:44px;height:44px;border-radius:10px;background:var(--surface);overflow:hidden;flex:none;display:grid;place-items:center}
.pf .ps .th img{width:100%;height:100%;object-fit:cover}
.pf .ps .tt{flex:1;min-width:0;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pf .ps .pr{font-weight:700;font-size:14px}
.pf .none{color:var(--sub);font-size:14px;padding:6px 2px}
`;document.head.appendChild(s)})();

async function profileSheet(uid,fallbackName){
  if(!uid)return;
  openSheet(`<div class="pf"><div class="none" style="padding:30px 0;text-align:center">불러오는 중…</div></div>`);
  const [pr,rv,ps]=await Promise.all([
    sb.from('profiles').select('id,nickname,area,created_at,verified_area,verified_at').eq('id',uid).maybeSingle(),
    sb.from('reviews').select('rating,comment,created_at,reviewer:profiles!reviews_reviewer_id_fkey(nickname)').eq('target_id',uid).order('created_at',{ascending:false}).limit(30),
    sb.from('posts').select('id,title,category,status,price,images,image_url,created_at').eq('user_id',uid).in('status',['active','reserved','done']).order('created_at',{ascending:false}).limit(40)
  ]);
  const u=pr.data||{id:uid,nickname:fallbackName};
  const reviews=rv.data||[];const plist=ps.data||[];
  const lv=levels[uid]||{level:1,done_n:0,review_n:0,avg_rating:0};
  const done=plist.filter(x=>x.status==='done').length||lv.done_n||0;
  const selling=plist.filter(x=>x.status==='active');
  const avg=reviews.length?reviews.reduce((a,r)=>a+r.rating,0)/reviews.length:0;
  const days=u.created_at?Math.max(0,Math.floor((Date.now()-new Date(u.created_at))/864e5)):null;
  const joined=u.created_at?new Date(u.created_at).toLocaleDateString('ko-KR',{year:'numeric',month:'long'}):'';
  const town=typeof townValid==='function'&&townValid(u);

  // 신뢰 체크 항목
  const t=[];
  t.push(town?`<div><i>📍</i><span><b>${esc(u.verified_area)}</b> 동네 인증을 받은 이웃이에요</span></div>`
    :`<div><i>⚪</i><span>동네 인증은 아직 안 했어요${u.area?` (활동 지역: ${esc(u.area)})`:''}</span></div>`);
  if(days!=null)t.push(days<7?`<div class="warn"><i>🆕</i><span>가입한 지 ${days===0?'하루도 안 된':days+'일 된'} 새 회원이에요. 처음 거래라면 더 조심해 주세요</span></div>`
    :`<div><i>🗓️</i><span>${joined} 가입 · ${days}일째 활동 중</span></div>`);
  if(done)t.push(`<div><i>🤝</i><span>거래·나눔·품앗이를 <b>${done}번</b> 완료했어요</span></div>`);
  if(reviews.length){const low=reviews.filter(r=>r.rating<=2).length;
    t.push(low?`<div class="warn"><i>⚠️</i><span>후기 ${reviews.length}개 중 낮은 평점(2점 이하)이 ${low}개 있어요</span></div>`
      :`<div><i>⭐</i><span>후기 ${reviews.length}개, 평균 <b>${avg.toFixed(1)}점</b>이에요</span></div>`)}
  else t.push(`<div><i>💬</i><span>아직 받은 후기가 없어요</span></div>`);

  const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
  const thumb=p=>{const im=imgs(p);return im.length?`<img src="${esc(thumbUrl(im[0]))}" alt="">`:(I[CATS[p.category]?.i||'bag']||'')};
  const isMe=uid===me.id;

  $('#sheetPanel').innerHTML=`<div class="pf">
    <div class="hd">${avatar(u.nickname,uid)}<div style="min-width:0"><div class="nm">${esc(u.nickname||'')}${lvBadge(uid)}${town?townBadge(uid)||` <span class="tag town">📍 ${esc(u.verified_area)}</span>`:''}</div>
      <div class="sub">${esc(u.area||'지역 미설정')}${joined?` · ${joined} 가입`:''}</div></div></div>
    <div class="stats"><div><b>${done}</b><small>거래 완료</small></div><div><b>${reviews.length}</b><small>후기</small></div>
      <div><b>${reviews.length?avg.toFixed(1):'-'}</b><small>평점</small></div><div><b>${selling.length}</b><small>판매·모집중</small></div></div>
    <div class="trust">${t.join('')}</div>
    <h4>받은 후기</h4>
    ${reviews.length?reviews.slice(0,5).map(r=>`<div class="rv"><span class="st">${stars(r.rating)}</span> <small>${esc(r.reviewer?.nickname||'이웃')} · ${ago(r.created_at)}</small>${r.comment?`<div class="t">${esc(r.comment)}</div>`:''}</div>`).join('')
      +(reviews.length>5?`<div class="none">외 ${reviews.length-5}개</div>`:''):'<div class="none">거래를 마치면 서로 후기를 남길 수 있어요.</div>'}
    <h4>${isMe?'내가 올린 글':'이 이웃의 다른 글'}</h4>
    ${selling.length?selling.slice(0,6).map(p=>`<button class="ps" data-pid="${p.id}"><div class="th">${thumb(p)}</div><div class="tt">${esc(p.title)}</div><div class="pr">${p.category==='sale'?(p.price!=null?money(p.price):''):p.category==='free'?'나눔':esc(CATS[p.category]?.n||'')}</div></button>`).join('')
      :'<div class="none">지금 올라와 있는 글이 없어요.</div>'}
    ${isMe?'':`<p class="m" style="margin:14px 2px 0;line-height:1.55">처음 만나는 이웃과는 밝은 공공장소에서 거래하고, 물건을 보기 전에 먼저 돈을 보내지 마세요.</p>`}
  </div>`;
  $$('#sheetPanel .ps').forEach(b=>b.onclick=async()=>{const id=b.dataset.pid;closeSheet();
    if(!posts.find(x=>x.id===id)){const {data}=await sb.from('posts').select('*, profiles!posts_user_id_fkey(nickname,role)').eq('id',id).maybeSingle();if(!data)return toast('볼 수 없는 글이에요');posts.push(data)}
    setTimeout(()=>detail(id),150)});
}

// 글 화면: 작성자 줄을 누르면 프로필
const _detailP=detail;
detail=function(id){
  const r=_detailP(id);const p=posts.find(x=>x.id===id);const el=stack.length?stack[stack.length-1].el:null;
  const a=el&&el.querySelector('.author');
  if(p&&a&&!a.classList.contains('tap')){a.classList.add('tap');a.onclick=()=>profileSheet(p.user_id,p.profiles?.nickname)}
  return r;
};

// 채팅방: 상대 이름을 누르면 프로필
if(typeof openRoom==='function'){const _openRoomP=openRoom;openRoom=async function(c){
  const r=await _openRoomP.apply(this,arguments);
  try{const other=c.buyer_id===me.id?c.seller:c.buyer;const el=stack.length?stack[stack.length-1].el:null;const h=el&&el.querySelector('.room .topbar h2');
    if(h&&other){h.classList.add('tap');h.onclick=()=>profileSheet(other.id,other.nickname)}}catch(e){}
  return r}}

// 운영자 표시는 다른 회원에게 보이지 않게 해요 (운영 메뉴는 그대로)
staffBadge=function(){return ''};
