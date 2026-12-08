// 한인동네: 글 수정 + 가격 제안
(function(){const s=document.createElement('style');s.textContent=`
.offerbox{margin:6px 16px 4px;padding:14px;border-radius:16px;background:var(--surface)}
.offerbox h4{font-size:15px;margin:0 0 8px;display:flex;justify-content:space-between;align-items:center}
.offer{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
.offer:first-of-type{border-top:0}
.offer .who{flex:1;min-width:0}.offer .who b{font-size:17px}.offer .who small{display:block;color:var(--sub);font-size:13px;margin-top:2px}
.offer.old{opacity:.55}
.offer .btn.sm{height:36px;padding:0 12px;font-size:14px}
.mystate{margin:6px 16px 4px;padding:12px 14px;border-radius:14px;background:var(--jade-soft);font-size:15px;line-height:1.45}
.mystate.no{background:var(--surface)}
.nudge{margin:6px 16px 4px;padding:14px;border-radius:16px;border:1px dashed var(--line);font-size:15px;line-height:1.5}
.nudge .row{display:flex;gap:8px;margin-top:10px}
.ofsheet .cur{color:var(--sub);font-size:14px;margin:2px 0 14px}
.ofsheet .quick{display:flex;gap:8px;margin:10px 0 16px;flex-wrap:wrap}
.ofsheet .quick button{height:34px;padding:0 12px;border-radius:17px;background:var(--surface);font-weight:700;font-size:14px}
.edited{color:var(--faint)}
`;document.head.appendChild(s)})();

const OFFER_LABEL={pending:'답변 기다리는 중',accepted:'수락됨',declined:'가격 유지',cancelled:'다시 제안함'};

// ---------- 글 화면 ----------
const _detailO=detail;
detail=function(id){
  const r=_detailO(id);const p=posts.find(x=>x.id===id);const el=stack.length?stack[stack.length-1].el:null;
  if(p&&el){try{enhanceOffer(el,p)}catch(e){console.error(e)}}
  return r;
};

function enhanceOffer(el,p){
  const mine=p.user_id===me.id;
  if(p.edited_at){const m=el.querySelector('.content > .m');if(m&&!m.querySelector('.edited'))m.insertAdjacentHTML('beforeend',' <span class="edited">· 수정됨</span>')}
  if(mine){
    const bar=el.querySelector('.bottombar');const del=bar&&bar.querySelector('#delBtn');
    if(del&&!bar.querySelector('#editBtn')){const b=document.createElement('button');b.className='btn ghost';b.id='editBtn';b.textContent='수정';b.onclick=()=>editPage(p);del.before(b)}
    if(p.category==='sale'){loadOffersSeller(el,p);priceNudge(el,p)}
    return;
  }
  if(p.category==='sale'&&p.negotiable&&p.status==='active'){
    const bar=el.querySelector('.bottombar');
    if(bar&&!bar.querySelector('#offerBtn')){const b=document.createElement('button');b.className='btn ghost';b.id='offerBtn';b.textContent='가격 제안';b.onclick=()=>offerSheet(p,el);
      const price=bar.querySelector('.price');if(price){const sm=price.querySelector('small');if(sm)sm.remove();price.after(b)}else bar.prepend(b)}
  }
  if(p.category==='sale')loadMyOffer(el,p);
}

function insertAfterContent(el,node){const c=el.querySelector('.content');(c||el.firstElementChild).after(node)}

// 구매자: 제안 시트
function offerSheet(p,el){
  const base=p.price||0;
  const opts=base?[0.9,0.8,0.7].map(r=>Math.max(1,Math.round(base*r))):[];
  openSheet(`<div class="ofsheet"><h3>가격 제안하기</h3><div class="cur">${p.price!=null?'판매 가격 '+money(p.price):'가격이 정해지지 않은 물건이에요'}</div>
    <div class="prefix"><span>$</span><input class="in" id="ofAmt" type="number" min="1" inputmode="numeric" placeholder="제안할 금액"></div>
    ${opts.length?`<div class="quick">${opts.map(v=>`<button type="button" data-v="${v}">${money(v)}</button>`).join('')}</div>`:'<div style="height:16px"></div>'}
    <button class="btn block" id="ofGo">제안 보내기</button>
    <p class="m" style="margin-top:10px">판매자가 수락하면 예약중으로 바뀌고 채팅으로 알려드려요.</p></div>`);
  const inp=$('#ofAmt');setTimeout(()=>inp.focus(),250);
  $$('#sheetPanel .quick [data-v]').forEach(b=>b.onclick=()=>{inp.value=b.dataset.v});
  $('#ofGo').onclick=async()=>{const v=parseInt(inp.value);
    if(!(v>0))return toast('금액을 입력해 주세요');
    if(p.price!=null&&v>=p.price)return toast('판매 가격보다 낮은 금액을 제안해 주세요');
    const b=$('#ofGo');b.disabled=true;const {data:conv,error}=await sb.rpc('make_offer',{p_post:p.id,p_amount:v});b.disabled=false;
    if(error){const m=error.message||'';return toast(m.includes('blocked')?'차단 관계라 제안할 수 없어요':m.includes('not_active')?'이미 예약됐거나 거래가 끝난 물건이에요':m.includes('rate_limit')?'오늘은 제안을 너무 많이 보냈어요':'제안을 보내지 못했어요')}
    closeSheet();toast('가격을 제안했어요. 판매자가 답하면 알려드려요');loadMyOffer(el,p);if(window.refreshChatBadge)refreshChatBadge()};
}

// 구매자: 내 제안 상태
async function loadMyOffer(el,p){
  const {data}=await sb.from('price_offers').select('id,amount,status,created_at').eq('post_id',p.id).eq('buyer_id',me.id).order('created_at',{ascending:false}).limit(1);
  const o=data&&data[0];let box=el.querySelector('.mystate');
  if(!o){if(box)box.remove();return}
  if(!box){box=document.createElement('div');insertAfterContent(el,box)}
  box.className='mystate'+(o.status==='declined'?' no':'');
  box.innerHTML=o.status==='accepted'?`✅ <b>${money(o.amount)}</b> 제안이 수락됐어요. 채팅으로 만날 시간을 정하세요.`
    :o.status==='declined'?`판매자가 가격을 유지하기로 했어요. (내 제안 ${money(o.amount)})`
    :`내 제안 <b>${money(o.amount)}</b> · 판매자 답변을 기다리는 중이에요`;
}

// 판매자: 받은 제안 목록
async function loadOffersSeller(el,p){
  const {data}=await sb.from('price_offers').select('id,amount,status,created_at,buyer:profiles!price_offers_buyer_id_fkey(id,nickname)').eq('post_id',p.id).neq('status','cancelled').order('created_at',{ascending:false}).limit(30);
  const list=data||[];let box=el.querySelector('.offerbox');
  if(!list.length){if(box)box.remove();return}
  if(!box){box=document.createElement('div');box.className='offerbox';insertAfterContent(el,box)}
  const pend=list.filter(o=>o.status==='pending');
  box.innerHTML=`<h4><span>받은 가격 제안 ${pend.length?`<span style="color:var(--coral)">${pend.length}</span>`:''}</span><small class="m" style="margin:0">판매가 ${p.price!=null?money(p.price):'미정'}</small></h4>`+
    list.map(o=>`<div class="offer ${o.status==='pending'?'':'old'}" data-id="${o.id}"><div class="who"><b>${money(o.amount)}</b><small>${esc(o.buyer?.nickname||'')} · ${ago(o.created_at)}${o.status!=='pending'?' · '+OFFER_LABEL[o.status]:''}</small></div>
      ${o.status==='pending'&&p.status==='active'?'<button class="btn sm ghost" data-no>가격 유지</button><button class="btn sm" data-yes>수락</button>':''}</div>`).join('');
  box.querySelectorAll('.offer').forEach(r=>{const o=list.find(x=>x.id===r.dataset.id);
    const go=async yes=>{if(yes&&!confirm(`${money(o.amount)}에 ${o.buyer?.nickname||''}님께 팔까요?\n글이 예약중으로 바뀌어요.`))return;
      const {error}=await sb.rpc('respond_offer',{p_offer:o.id,p_accept:yes});if(error)return toast('처리하지 못했어요. 새로고침 후 다시 해주세요');
      if(yes){p.status='reserved';const s=el.querySelector('#stSel');if(s)s.value='reserved';renderList()}
      toast(yes?'제안을 수락했어요. 채팅으로 약속을 잡으세요':'가격을 유지한다고 알렸어요');loadOffersSeller(el,p)};
    const y=r.querySelector('[data-yes]');if(y)y.onclick=()=>go(true);
    const n=r.querySelector('[data-no]');if(n)n.onclick=()=>go(false);
  });
}

// 판매자: 오래 안 팔리면 가격 내리기 제안
function priceNudge(el,p){
  if(p.status!=='active'||p.price==null||p.price<5)return;
  const since=new Date(p.edited_at||p.created_at);const days=Math.floor((Date.now()-since)/864e5);if(days<7)return;
  let key='hd_nudge_'+p.id;try{if(localStorage.getItem(key)&&Date.now()-+localStorage.getItem(key)<7*864e5)return}catch(e){}
  const sug=Math.max(1,Math.round(p.price*0.9/5)*5||Math.round(p.price*0.9));if(sug>=p.price)return;
  const box=document.createElement('div');box.className='nudge';
  box.innerHTML=`📉 올린 지 <b>${days}일</b>이 지났어요. 가격을 <b>${money(sug)}</b>로 내려 보면 더 빨리 팔릴 수 있어요.
    <div class="row"><button class="btn sm ghost" data-keep style="flex:1">지금 가격 유지</button><button class="btn sm" data-drop style="flex:1">${money(sug)}로 내리기</button></div>`;
  insertAfterContent(el,box);
  box.querySelector('[data-keep]').onclick=()=>{try{localStorage.setItem(key,String(Date.now()))}catch(e){}box.remove()};
  box.querySelector('[data-drop]').onclick=async()=>{const {error}=await sb.from('posts').update({price:sug,negotiable:true,edited_at:new Date().toISOString()}).eq('id',p.id);
    if(error)return toast('가격을 바꾸지 못했어요');p.price=sug;p.edited_at=new Date().toISOString();box.remove();renderList();toast(`가격을 ${money(sug)}로 내렸어요`);
    const pb=el.querySelector('.bottombar .price b');if(pb)pb.textContent=money(sug)};
}

// ---------- 글 수정 ----------
function editPage(p){
  const cat=p.category;aiRan=true;
  photos=imgs(p).map(u=>({url:u,remote:true}));
  W=openPage(`<div class="topbar"><button class="icon-btn" data-back aria-label="닫기">${I.close}</button><h2>글 수정</h2><div style="width:40px"></div></div>
    <div class="form">${formFor(cat)}</div>
    <div class="submitbar"><button class="btn block" id="save">수정 완료</button></div>`,()=>{W=null});
  W.querySelector('[data-back]').onclick=back;
  renderPhotos();
  $('#camIn').onchange=e=>addFiles(e.target.files,cat);
  $('#albIn').onchange=e=>addFiles(e.target.files,cat);
  const ab=W.querySelector('#aiBtn');if(ab)ab.onclick=()=>runAI(cat);
  const tx=W.querySelector('#aiTx');if(tx)tx.innerHTML='사진을 바꾸고 <b>다시 분석</b>을 누르면 AI가 내용을 새로 채워요.';
  bindPick('cond');bindPick('pickup');bindPick('hf',{toggle:true});bindPick('it');
  bindPick('rw',{cb:v=>{const a=W.querySelector('#amtBox');if(a)a.style.display=v==='paid'?'block':'none'}});
  const ht=W.querySelector('#ht');if(ht)ht.onclick=e=>{const b=e.target.closest('[data-v]');if(!b)return;ht.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
    W.querySelector('#rwL').textContent=b.dataset.v==='offer'?'받고 싶은 사례':'드리는 사례'};
  const ct=W.querySelector('#ct');if(ct)ct.onchange=()=>{const cv=W.querySelector('#cv');cv.placeholder=ct.value==='kakao'?'https://open.kakao.com/o/…':'전화번호';cv.inputMode=ct.value==='kakao'?'url':'tel'};
  // 이사정리 물건 목록은 글 화면에서 관리해요
  const mi=W.querySelector('#mItems');if(mi)mi.closest('.field').innerHTML='<div class="lb">물건 목록</div><p class="m">물건별 판매 상태는 글 화면의 물건 목록에서 바꿀 수 있어요.</p>';
  // 기존 값 채우기
  const set=(id,v)=>{const e=W.querySelector('#'+id);if(e&&v!=null)e.value=v};
  const pick=(id,v)=>{if(v==null)return;W.querySelectorAll('#'+id+' button').forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)))};
  set('t',p.title);set('d',p.description);set('ar',p.area);set('pr',p.price);set('pnote',p.price_note);
  set('dl',cat==='moving'?p.move_date:p.deadline);set('wh',p.when_text);set('du',p.duration_text);set('amt',p.reward_amount);
  set('pl',p.place);set('lk',p.link);set('up',p.unit_price);set('gc',p.goal_count);set('z',p.safe_zone_id);
  if(p.contact_value){set('ct',p.contact_type||'sms');set('cv',p.contact_value);ct&&ct.onchange()}
  const neg=W.querySelector('#neg');if(neg)neg.checked=!!p.negotiable;
  pick('cond',p.condition);pick('pickup',p.pickup);pick('hf',p.help_field);pick('it',p.info_topic);pick('rw',p.reward_type);
  if(p.reward_type==='paid'){const a=W.querySelector('#amtBox');if(a)a.style.display='block'}
  if(ht&&p.help_type){ht.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.v===p.help_type));W.querySelector('#rwL').textContent=p.help_type==='offer'?'받고 싶은 사례':'드리는 사례'}
  W.querySelector('#save').onclick=()=>saveEdit(p);
}

async function saveEdit(p){
  const cat=p.category;const title=fv('t');
  if(!title)return toast('제목을 입력해 주세요');
  if(cat==='help'&&!fv('d'))return toast('자세한 내용을 적어주세요');
  if(cat==='group'){const gc=parseInt(fv('gc'));if(!(gc>=2&&gc<=200))return toast('모집 인원은 2~200명으로 정해주세요')}
  const ct=fv('ct'),cv=fv('cv');
  if(ct==='kakao'&&cv&&!/^https:\/\/open\.kakao\.com\//.test(cv))return toast('오픈채팅 링크는 https://open.kakao.com/ 으로 시작해요');
  const lk=fv('lk');if(lk&&!/^https?:\/\//.test(lk))return toast('링크는 https:// 로 시작해요');
  const b=W.querySelector('#save');b.disabled=true;const reset=()=>{b.disabled=false;b.textContent='수정 완료'};
  const urls=[];
  try{
    const fresh=photos.filter(x=>x.blob);let k=0;
    const up=fresh.length?await uploadBlobs(fresh.map(x=>x.blob),b):[];
    photos.forEach(x=>urls.push(x.blob?up[k++]:x.url));
  }catch(e){reset();return toast('사진을 올리지 못했어요. 다시 시도해 주세요')}
  b.textContent='저장하는 중';
  const row={title,description:fv('d')||null,area:fv('ar')||null,images:urls,image_url:urls[0]||null,edited_at:new Date().toISOString()};
  if(W.querySelector('#cv'))Object.assign(row,{contact_type:cv?ct:null,contact_value:cv||null});
  if(W.querySelector('#z'))row.safe_zone_id=fv('z')?+fv('z'):null;
  if(cat==='sale')Object.assign(row,{price:fv('pr')!==''?parseInt(fv('pr')):null,negotiable:W.querySelector('#neg').checked,condition:pickVal('cond'),price_note:fv('pnote')||null});
  if(cat==='free')Object.assign(row,{condition:pickVal('cond'),pickup:pickVal('pickup'),deadline:fv('dl')||null});
  if(cat==='help'){const rw=pickVal('rw');Object.assign(row,{help_type:W.querySelector('#ht .on').dataset.v,help_field:pickVal('hf'),when_text:fv('wh')||null,duration_text:fv('du')||null,
    reward_type:rw,reward_amount:rw==='paid'&&fv('amt')!==''?parseInt(fv('amt')):null})}
  if(cat==='info')Object.assign(row,{info_topic:pickVal('it'),place:fv('pl')||null,link:lk||null});
  if(cat==='moving')Object.assign(row,{move_date:fv('dl')||null,deadline:fv('dl')||null});
  if(cat==='group')Object.assign(row,{unit_price:fv('up')!==''?parseInt(fv('up')):null,goal_count:parseInt(fv('gc')),place:fv('pl')||null,deadline:fv('dl')||null});
  const {data:upd,error}=await sb.from('posts').update(row).eq('id',p.id).select('status').single();
  if(error){reset();return toast('수정하지 못했어요: '+error.message)}
  Object.assign(p,row);if(upd&&upd.status)p.status=upd.status;
  const id=p.id;back();
  setTimeout(()=>{back();setTimeout(async()=>{await load();detail(id);toast(p.status==='held'?'광고로 의심되는 단어가 있어 운영자 확인 후 다시 보여요':'글을 수정했어요')},120)},120);
}

// 새 판매 글은 기본으로 가격 제안 받기를 켜 둬요
const _writePageO=writePage;
writePage=function(cat){_writePageO(cat);const n=W&&W.querySelector('#neg');if(n)n.checked=true};
