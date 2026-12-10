// 한인동네: 시작 설정 가이드 (① 홈 화면 설치 ② 알림 켜기)
(function(){const s=document.createElement('style');s.textContent=`
.setup h3{margin:2px 4px 2px}
.setup .lead{color:var(--sub);font-size:14.5px;margin:0 4px 14px;line-height:1.5}
.setup .step{display:flex;gap:12px;align-items:flex-start;padding:14px;border:1px solid var(--line);border-radius:16px;margin-bottom:10px}
.setup .step.done{background:var(--jade-soft);border-color:transparent}
.setup .num{flex:none;width:28px;height:28px;border-radius:14px;background:var(--jade);color:#fff;font-weight:800;display:grid;place-items:center;font-size:14px}
.setup .step.done .num{background:var(--jade)}
.setup .step.wait .num{background:var(--faint)}
.setup .tx{flex:1;min-width:0}
.setup .tx b{display:block;font-size:16px}
.setup .tx small{display:block;color:var(--sub);font-size:13.5px;margin-top:3px;line-height:1.5}
.setup .tx .how{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--surface);font-size:13.5px;line-height:1.6;color:var(--ink,inherit)}
.setup .ok{flex:none;color:var(--jade);font-weight:800;font-size:14px;padding-top:4px}
.setup .btn.sm{flex:none;height:36px;padding:0 14px;font-size:14px}
.setup .how b{display:inline;font-size:inherit}
.setup .foot{display:block;margin:12px auto 0;font-size:14px;color:var(--faint)}
`;document.head.appendChild(s)})();

function denyHelp(){
  const p=platform(),inst=isInstalled();
  if(p==='ios')return '아이폰 <b>설정</b> → <b>알림</b> → <b>한인동네</b> → <b>알림 허용</b>을 켜 주세요.';
  if(p==='android'&&inst)return '홈 화면의 한인동네 아이콘을 <b>길게 누르기</b> → <b>앱 정보</b> → <b>알림</b> → <b>허용</b>으로 바꿔 주세요.';
  if(p==='android')return '주소창 왼쪽 <b>ⓘ(또는 자물쇠)</b> → <b>권한</b> → <b>알림</b> → <b>허용</b>. 안 되면 휴대폰 <b>설정 → 앱 → 크롬 → 알림</b>을 켜 주세요.';
  return '브라우저 주소창 왼쪽 자물쇠 아이콘 → 알림 → 허용으로 바꿔 주세요.';
}

async function setupSheet(){
  try{localStorage.setItem('hd_setup_seen','1')}catch(e){}
  const p=platform(),inst=isInstalled(),st=await pushState();
  const inapp=p==='kakao'||p==='inapp';
  const s1=inst?'done':'todo';
  // 알림 단계
  let s2='todo',s2txt='앱을 닫아 둬도 새 채팅·가격 제안·댓글, 새로 올라온 물건·나눔 소식을 휴대폰으로 받아요.',s2btn='<button class="btn sm" data-a="push">켜기</button>',s2how='';
  if(st==='on'){s2='done';s2btn='<span class="ok">✓ 완료</span>'}
  else if(st==='install'){s2='wait';s2btn='';s2how='아이폰은 <b>1번을 먼저</b> 하고, 홈 화면의 한인동네 아이콘으로 열어서 로그인하면 여기서 켤 수 있어요.'}
  else if(inapp||st==='unsupported'){s2='wait';s2btn='';s2how=inapp?'카톡 안에서는 알림을 켤 수 없어요. 1번에서 <b>사파리·크롬으로 열기</b>를 먼저 해 주세요.':'이 브라우저는 알림을 지원하지 않아요. 크롬이나 사파리로 열어 주세요.'}
  else if(st==='denied'){s2btn='';s2how='알림이 차단돼 있어요. '+denyHelp()}
  else if(p==='android'||p==='desktop')s2how='<b>켜기</b>를 누르고 위에 뜨는 창에서 <b>허용</b>을 눌러 주세요.';
  else if(p==='ios')s2how='<b>켜기</b>를 누르고 <b>허용</b>을 눌러 주세요.';

  const s1how=inst?'':p==='ios'?'사파리 아래 <b>공유</b> 버튼 → <b>홈 화면에 추가</b> → <b>추가</b>':p==='android'?'크롬 오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b>(또는 앱 설치)':inapp?'카톡 안에서는 설치가 안 돼요. 사파리·크롬으로 먼저 열어 주세요.':'휴대폰으로 열면 홈 화면에 설치할 수 있어요.';
  const all=s1==='done'&&s2==='done';
  openSheet(`<div class="setup"><h3>${all?'설정을 모두 마쳤어요 🎉':'한인동네 시작 설정'}</h3>
    <p class="lead">${all?'이제 앱을 닫아 둬도 새 채팅이 오면 알려드려요.':'두 가지만 하면 카톡처럼 편하게 쓸 수 있어요. 1분이면 돼요.'}</p>
    <div class="step ${s1==='done'?'done':''}"><div class="num">1</div><div class="tx"><b>홈 화면에 설치</b><small>앱처럼 아이콘을 눌러 바로 열려요.</small>${s1how?`<div class="how">${s1how}</div>`:''}</div>
      ${s1==='done'?'<span class="ok">✓ 완료</span>':`<button class="btn sm ${inapp?'':'ghost'}" data-a="install">${inapp?'브라우저로 열기':'방법 보기'}</button>`}</div>
    <div class="step ${s2==='done'?'done':s2==='wait'?'wait':''}"><div class="num">2</div><div class="tx"><b>알림 켜기</b><small>${s2txt}</small>${s2how?`<div class="how">${s2how}</div>`:''}</div>${s2btn}</div>
    <button class="foot" data-a="later">${all?'닫기':'나중에 할게요'}</button></div>`);
  $('#sheetPanel .setup').onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
    if(a==='install'){installSheet()}
    else if(a==='push'){const ok=await enablePush();if(ok)setTimeout(setupSheet,600);else setupSheet()}
    else if(a==='later'){try{if(!all){localStorage.setItem('hd_install_later',String(Date.now()));localStorage.setItem(PUSH_ASK_KEY,String(Date.now()))}}catch(e){}closeSheet()}};
}

// 가입·로그인 직후, 그리고 설치한 앱을 처음 열었을 때 한 번 안내해요
maybeAskInstall=function(){};
maybeAskPush=async function(){
  if(!me)return;
  const inst=isInstalled();const st=await pushState();
  if(st==='off'&&Notification.permission==='granted'){enablePush();return}
  if(st==='on'||(inst&&(st==='denied'||st==='unsupported')))return; // 설정을 마쳤으면 다시 안 띄워요
  let after=false,laterI=0,laterP=null;
  try{after=localStorage.getItem('hd_install_after_join')==='1';localStorage.removeItem('hd_install_after_join');laterI=+localStorage.getItem('hd_install_later')||0;laterP=localStorage.getItem(PUSH_ASK_KEY)}catch(e){}
  if(!inst&&st==='on'&&!after&&(!laterI||Date.now()-laterI<7*864e5))return;
  let show=false;
  if(after)show=true;                                                     // 가입·로그인 직후
  else if(inst&&st==='off'&&laterP!=='done'&&!(laterP&&Date.now()-+laterP<3*864e5))show=true; // 설치한 앱 첫 실행
  else if(!inst&&laterI&&Date.now()-laterI>=7*864e5)show=true;           // 나중에 → 7일 뒤 다시
  else{let seen=null;try{seen=localStorage.getItem('hd_setup_seen')}catch(e){}if(!seen&&!laterI&&!laterP)show=true} // 기존 회원: 한 번은 안내
  if(show)setTimeout(()=>{if(!$('#sheet').classList.contains('on'))setupSheet()},1200);
};

// 내 정보: 설정 가이드 다시 보기
const _renderMeS=renderMe;
renderMe=async function(){
  await _renderMeS.apply(this,arguments);
  const foot=$('#view .mefoot');if(!foot||foot.querySelector('#setupBtn'))return;
  const ib=foot.querySelector('#instBtn');if(ib)ib.remove();
  const b=document.createElement('button');b.id='setupBtn';b.style.cssText='color:var(--jade);font-weight:700';b.textContent='📲 홈 화면 설치·알림 설정 가이드';b.onclick=setupSheet;
  foot.insertAdjacentElement('afterbegin',b);
};
