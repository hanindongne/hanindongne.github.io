// 한인동네: "오늘의 한 가지" 참여 안내 (하루 최대 1번)
(function(){const s=document.createElement('style');s.textContent=`
.nudgesheet .big{font-size:44px;text-align:center;margin:4px 0 2px}
.nudgesheet h3{text-align:center;margin:4px 8px}
.nudgesheet p{color:var(--sub);text-align:center;line-height:1.55;margin:6px 10px 16px;font-size:15px}
.nudgesheet .chips{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:0 0 12px}
.nudgesheet .chips button{height:32px;padding:0 12px;border-radius:16px;background:var(--surface);font-size:14px;font-weight:600}
.nudgesheet .kwrow{display:flex;gap:8px;margin-bottom:6px}
.nudgesheet .kwrow .in{flex:1}
.nudgesheet .later{display:block;margin:10px auto 0;font-size:14px;color:var(--faint)}
`;document.head.appendChild(s)})();

const NUDGE_DAY='hd_nudge_day';
const nget=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const nset=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const todayKey=()=>new Date().toLocaleDateString('en-CA');
const snoozed=t=>{const v=+nget('hd_nudge_x_'+t)||0;return Date.now()-v<7*864e5};

const QUESTIONS=['둘루스·스와니에서 아이랑 가기 좋은 곳 하나만 추천해 주세요!','한국어 되는 병원이나 치과, 다녀와 보신 곳 있으세요?','요즘 애틀랜타 한인 맛집 중에 제일 맛있었던 곳은?','이사 오고 제일 도움이 됐던 동네 정보가 있다면?','주말에 가볍게 산책하기 좋은 공원 추천해 주세요!'];

function nudgeSheet(n){
  openSheet(`<div class="nudgesheet"><div class="big">${n.icon}</div><h3>${n.title}</h3><p>${n.text}</p>${n.extra||''}
    <button class="btn block" id="ndGo">${n.btn}</button><button class="later" id="ndLater">괜찮아요</button></div>`);
  $('#ndLater').onclick=()=>{nset('hd_nudge_x_'+n.type,String(Date.now()));closeSheet()};
  $('#ndGo').onclick=()=>n.go();
  if(n.bind)n.bind();
}

async function pickNudge(){
  // 1) 아직 글을 한 번도 안 올렸으면: 첫 나눔 권유
  if(!snoozed('first')){
    const {count}=await sb.from('posts').select('id',{count:'exact',head:true}).eq('user_id',me.id);
    if(count===0)return {type:'first',icon:'🎁',title:'안 쓰는 물건 하나, 이웃에게 나눔해 볼까요?',
      text:'사진 한 장만 찍으면 AI가 제목과 설명을 대신 써 줘요.<br>첫 나눔이 동네를 따뜻하게 만들어요.',btn:'나눔 올리기',
      go:()=>{closeSheet();setTimeout(()=>writePage('free'),200)}};
  }
  // 2) 키워드 알림이 없으면: 찾는 물건 등록 권유
  if(!snoozed('keyword')){
    const {count}=await sb.from('keyword_alerts').select('id',{count:'exact',head:true}).eq('user_id',me.id);
    if(count===0)return {type:'keyword',icon:'🔍',title:'찾는 물건 있으세요?',
      text:'키워드를 등록해 두면 그 물건이 올라오자마자 알려드려요.',btn:'등록하기',
      extra:`<div class="kwrow"><input class="in" id="ndKw" placeholder="예: 카시트" maxlength="20"></div>
        <div class="chips">${['카시트','유모차','전기장판','김치냉장고','책상','자전거'].map(k=>`<button type="button" data-k="${k}">${k}</button>`).join('')}</div>`,
      bind:()=>{$$('#sheetPanel [data-k]').forEach(b=>b.onclick=()=>{$('#ndKw').value=b.dataset.k})},
      go:async()=>{const v=($('#ndKw').value||'').trim();if(v.length<2)return toast('두 글자 이상 적어 주세요');
        const {error}=await sb.from('keyword_alerts').insert({keyword:v});
        if(error)return toast(error.message.includes('duplicate')?'이미 등록한 키워드예요':'등록하지 못했어요');
        closeSheet();toast(`'${v}' 새 글이 올라오면 알려드릴게요`)}};
  }
  // 3) 동네 인증을 안 했으면
  if(!snoozed('town')&&typeof verifyTown==='function'&&typeof townValid==='function'&&!townValid((typeof verified!=='undefined'&&verified[me.id])||me)){
    return {type:'town',icon:'📍',title:'동네 인증을 해 볼까요?',
      text:'인증하면 이름 옆에 동네 표시가 붙어서<br>거래할 때 이웃들이 더 믿고 연락해요. 10초면 돼요.',btn:'동네 인증하기',
      go:()=>{closeSheet();setTimeout(verifyTown,200)}};
  }
  // 4) 다 해 본 이웃: 이번 주 동네 질문
  if(!snoozed('question')){
    const wk=Math.floor(Date.now()/(7*864e5));const q=QUESTIONS[wk%QUESTIONS.length];
    return {type:'question',icon:'💬',title:'이번 주 동네 질문',text:q+'<br>짧게 한 줄만 남겨도 이웃에게 큰 도움이 돼요.',btn:'동네소식에 남기기',
      go:()=>{closeSheet();setTimeout(()=>{writePage('info');const t=W&&W.querySelector('#t');if(t)t.value=q.replace(/[!?]$/,'')},200)}};
  }
  return null;
}

async function maybeNudge(){
  if(!me||nget(NUDGE_DAY)===todayKey())return;
  if(me.created_at&&new Date(me.created_at).toLocaleDateString('en-CA')===todayKey())return; // 가입 첫날은 둘러볼 시간
  if(!nget('hd_setup_seen'))return;                                                          // 시작 설정 안내가 먼저
  setTimeout(async()=>{
    if($('#sheet').classList.contains('on')||stack.length)return;                            // 다른 창이 떠 있으면 다음에
    let n=null;try{n=await pickNudge()}catch(e){console.error(e)}
    if(!n||$('#sheet').classList.contains('on')||stack.length)return;
    nset(NUDGE_DAY,todayKey());nudgeSheet(n);
  },6000);
}
const _shellN=shell;
shell=function(){_shellN.apply(this,arguments);maybeNudge()};
