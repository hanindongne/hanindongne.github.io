// 한인동네: 홈 화면에 앱 설치 안내 팝업
// 가입·로그인 직후 한 번 보여주고, "나중에"를 누르면 7일 뒤에 다시 물어봐요.

const INSTALL_KEY='hd_install_later';
const INSTALL_AFTER_JOIN='hd_install_after_join';
let installEvt=null;

(function(){const s=document.createElement('style');s.textContent=`
.inst .hd{display:flex;gap:14px;align-items:center;margin:4px 4px 14px}
.inst .ic{flex:none;width:56px;height:56px;border-radius:15px;background:var(--jade);color:#fff;display:grid;place-items:center}
.inst .ic svg{width:30px;height:30px}
.inst h3{margin:0 0 2px}
.inst .sub{font-size:14px;color:var(--sub);line-height:1.5}
.inst ol{margin:0 4px 16px;padding:0;list-style:none;counter-reset:s}
.inst li{counter-increment:s;display:flex;gap:12px;align-items:center;padding:11px 0;border-bottom:1px solid var(--line);font-size:15px;line-height:1.45}
.inst li:last-child{border-bottom:0}
.inst li::before{content:counter(s);flex:none;width:26px;height:26px;border-radius:13px;background:var(--jade-soft);color:var(--jade);font-weight:800;font-size:13.5px;display:grid;place-items:center}
.inst .key{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:8px;background:var(--surface);font-weight:700;white-space:nowrap}
.inst .key svg{width:17px;height:17px}
.inst .later{display:block;margin:10px auto 0;font-size:14px;color:var(--faint)}
.mefoot #instBtn{color:var(--jade);font-weight:700}
`;document.head.appendChild(s)})();

const ICON_SHARE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
const ICON_PLUS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
const ICON_DOTS='<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';

function isInstalled(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function platform(){
  const ua=navigator.userAgent;
  if(/KAKAOTALK/i.test(ua))return 'kakao';
  if(/Instagram|FBAN|FBAV|Line\/|NAVER|DaumApps|Snapchat/i.test(ua))return 'inapp';
  if(/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))return 'ios';
  if(/Android/i.test(ua))return 'android';
  return 'desktop';
}

// 안드로이드 크롬: 설치 창을 잡아 두었다가 버튼으로 열어요
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e});
window.addEventListener('appinstalled',()=>{installEvt=null;try{localStorage.removeItem(INSTALL_KEY)}catch(e){}});

if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}

function openInBrowser(){
  const url=SITE;
  if(platform()==='kakao'){location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(url);return}
  try{navigator.clipboard.writeText(url);toast('링크를 복사했어요. 사파리나 크롬에 붙여넣어 열어 주세요')}catch(e){prompt('이 링크를 사파리나 크롬에서 열어 주세요',url)}
}

function installSheet(){
  const p=platform();
  const head=`<div class="hd"><div class="ic">${I.mark}</div><div><h3>홈 화면에 한인동네 설치</h3><div class="sub">앱처럼 아이콘을 눌러 바로 열 수 있어요. 앱스토어 없이 10초면 돼요.</div></div></div>`;
  let body='',btn='';
  if(p==='kakao'||p==='inapp'){
    body=`<ol><li>${p==='kakao'?'카톡 안에서는 설치가 안 돼요. 아래 버튼으로':'이 앱 안에서는 설치가 안 돼요. 아래 버튼으로'} 사파리나 크롬에서 열어 주세요.</li><li>열린 화면에서 아이디로 로그인한 뒤, 다시 이 안내를 따라 설치하면 돼요.</li></ol>`;
    btn=`<button class="btn block" id="instGo">${p==='kakao'?'사파리·크롬으로 열기':'링크 복사하기'}</button>`;
  }else if(p==='ios'){
    body=`<ol><li><span>화면 아래(또는 위)의 <span class="key">${ICON_SHARE}공유</span> 버튼을 눌러요.</span></li><li><span>목록을 내려서 <span class="key">${ICON_PLUS}홈 화면에 추가</span>를 눌러요.</span></li><li><span>오른쪽 위 <span class="key">추가</span>를 누르면 끝이에요.</span></li></ol>`;
  }else if(p==='android'&&installEvt){
    body=`<ol><li>아래 <b>설치하기</b>를 누르고, 뜨는 창에서 <span class="key">설치</span>를 눌러요.</li><li>홈 화면에 생긴 한인동네 아이콘으로 들어오면 돼요.</li></ol>`;
    btn='<button class="btn block" id="instGo">설치하기</button>';
  }else if(p==='android'){
    body=`<ol><li><span>브라우저 오른쪽 위 <span class="key">${ICON_DOTS}메뉴</span>를 눌러요.</span></li><li><span><span class="key">홈 화면에 추가</span> 또는 <span class="key">앱 설치</span>를 눌러요.</span></li><li><span><span class="key">설치</span>(또는 추가)를 누르면 끝이에요.</span></li></ol>`;
  }else{
    body=`<ol><li>휴대폰으로 이 링크를 열면 홈 화면에 설치할 수 있어요.</li><li>컴퓨터 크롬이라면 주소창 오른쪽의 설치 아이콘을 눌러도 돼요.</li></ol>`;
    if(installEvt)btn='<button class="btn block" id="instGo">설치하기</button>';
  }
  openSheet(`<div class="inst">${head}${body}${btn}<button class="later" id="instLater">나중에 할게요</button></div>`);
  const go=$('#instGo');
  if(go)go.onclick=async()=>{
    if(p==='kakao'||p==='inapp')return openInBrowser();
    if(installEvt){installEvt.prompt();const r=await installEvt.userChoice.catch(()=>null);installEvt=null;closeSheet();
      if(r&&r.outcome==='accepted')toast('홈 화면에 설치했어요')}
  };
  $('#instLater').onclick=()=>{try{localStorage.setItem(INSTALL_KEY,String(Date.now()))}catch(e){}closeSheet()};
}

function maybeAskInstall(force){
  if(isInstalled())return;
  let later=0,after=false;
  try{later=+localStorage.getItem(INSTALL_KEY)||0;after=localStorage.getItem(INSTALL_AFTER_JOIN)==='1';localStorage.removeItem(INSTALL_AFTER_JOIN)}catch(e){}
  if(!force&&!after&&Date.now()-later<7*864e5)return;
  if(!force&&!after&&!later)return; // 처음 한 번은 가입·로그인 직후에만 물어봐요
  setTimeout(installSheet,1200);
}

// 가입·로그인 직후에 설치 안내를 띄우도록 표시해 둬요
if(typeof signUp==='function'){const _su=signUp;signUp=async function(){try{localStorage.setItem(INSTALL_AFTER_JOIN,'1')}catch(e){}return _su.apply(this,arguments)}}
if(typeof loginScreen==='function'){const _ls=loginScreen;loginScreen=function(){try{localStorage.setItem(INSTALL_AFTER_JOIN,'1')}catch(e){}return _ls.apply(this,arguments)}}

const _shellI=shell;
shell=function(){_shellI.apply(this,arguments);maybeAskInstall(false)};

// 내 정보에 "홈 화면에 앱 설치" 버튼
const _renderMeI=renderMe;
renderMe=async function(){
  await _renderMeI();
  const foot=$('#view .mefoot');if(!foot||isInstalled()||foot.querySelector('#instBtn'))return;
  foot.insertAdjacentHTML('afterbegin','<button id="instBtn">📲 홈 화면에 앱 설치하기</button>');
  foot.querySelector('#instBtn').onclick=installSheet;
};
