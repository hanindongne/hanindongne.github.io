// 한인동네: 휴대폰 푸시 알림 켜기·끄기, 새 채팅·알림 보내기
(function(){const s=document.createElement('style');s.textContent=`
.pushcard{display:flex;gap:12px;align-items:center;width:calc(100% - 32px);margin:12px 16px 0;padding:14px 16px;border-radius:16px;border:1px solid var(--line);background:var(--bg)}
.pushcard .ic{font-size:24px}
.pushcard .tx{flex:1;min-width:0}.pushcard b{display:block;font-size:15.5px}.pushcard small{display:block;color:var(--sub);font-size:13px;margin-top:2px;line-height:1.4}
.pushcard .btn.sm{height:36px;padding:0 14px;font-size:14px;flex:none}
.pushsheet .big{font-size:44px;text-align:center;margin:6px 0 4px}
.pushsheet h3{text-align:center}
.pushsheet p{color:var(--sub);text-align:center;line-height:1.55;margin:6px 8px 16px;font-size:15px}
.pushcard{flex-wrap:wrap}.pushcard .npt{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:2px 0 0 36px;padding-top:10px;border-top:1px solid var(--line);font-size:14px;font-weight:600}.pushcard .npt input{width:18px;height:18px;accent-color:var(--jade)}.pushcard .npt span{flex-basis:100%;font-weight:400;color:var(--faint);font-size:12.5px;margin-left:24px}
.pushsheet .later{display:block;margin:10px auto 0;font-size:14px;color:var(--faint)}
`;document.head.appendChild(s)})();

const PUSH_ASK_KEY='hd_push_ask';
function pushSupported(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function pushNeedsInstall(){return typeof platform==='function'&&platform()==='ios'&&!(typeof isInstalled==='function'&&isInstalled())}
function b64uToBytes(s){const p='='.repeat((4-s.length%4)%4);const b=atob((s+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}

async function pushSub(){if(!pushSupported())return null;const reg=await navigator.serviceWorker.getRegistration();return reg?await reg.pushManager.getSubscription():null}
async function pushState(){
  if(pushNeedsInstall())return 'install';
  if(!pushSupported())return 'unsupported';
  if(Notification.permission==='denied')return 'denied';
  return (Notification.permission==='granted'&&await pushSub())?'on':'off';
}

async function saveSub(sub){
  const j=sub.toJSON();
  const row={user_id:me.id,endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,ua:navigator.userAgent.slice(0,200)};
  let {error}=await sb.from('push_subscriptions').upsert(row,{onConflict:'endpoint'});
  if(error){ // 이 기기를 다른 계정이 쓰던 경우: 새로 구독
    await sub.unsubscribe().catch(()=>{});return false}
  return true;
}

async function enablePush(){
  if(pushNeedsInstall()){toast('아이폰은 홈 화면에 설치한 앱에서만 알림을 받을 수 있어요');if(typeof installSheet==='function')setTimeout(installSheet,400);return false}
  if(!pushSupported()){toast('이 브라우저는 알림을 지원하지 않아요. 크롬이나 사파리로 열어 주세요');return false}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast(perm==='denied'?'알림이 차단돼 있어요. 휴대폰 설정에서 알림을 허용해 주세요':'알림을 켜지 않았어요');return false}
  try{
    const {data,error}=await sb.functions.invoke('push',{body:{action:'key'}});
    if(error||!data?.key)throw error||new Error('no key');
    const reg=await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(data.key)});
    if(!await saveSub(sub)){sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64uToBytes(data.key)});if(!await saveSub(sub))throw new Error('save')}
    try{localStorage.setItem(PUSH_ASK_KEY,'done')}catch(e){}
    toast('알림을 켰어요. 새 채팅이 오면 알려드릴게요');
    sb.functions.invoke('push',{body:{action:'test'}}).catch(()=>{});
    return true;
  }catch(e){console.error(e);toast('알림을 켜지 못했어요. 잠시 후 다시 해주세요');return false}
}

async function disablePush(){
  const sub=await pushSub();
  if(sub){await sb.from('push_subscriptions').delete().eq('endpoint',sub.endpoint);await sub.unsubscribe().catch(()=>{})}
  toast('알림을 껐어요');
}

// 새 채팅·댓글·가격 제안·글이 생기면 서버에 "보낼 알림 있으면 보내줘" 요청
let flushT=null;
function flushPush(){sb.functions.invoke('push',{body:{action:'flush'}}).catch(()=>{})}
function flushSoon(){clearTimeout(flushT);flushT=setTimeout(()=>{flushPush();setTimeout(flushPush,5000)},1500)}
(function(){
  try{const qb=Object.getPrototypeOf(sb.from('messages'));const _ins=qb.insert;
    qb.insert=function(){const t=String(this.url||'');if(/\/(messages|comments|posts|group_joins)\b/.test(t))flushSoon();return _ins.apply(this,arguments)}}catch(e){console.error(e)}
  const _rpc=sb.rpc.bind(sb);
  sb.rpc=function(fn){if(['make_offer','respond_offer','start_chat'].includes(fn))flushSoon();return _rpc.apply(null,arguments)};
  // 로그아웃하면 이 기기로는 알림이 안 가게
  if(sb.auth.signOut){const _out=sb.auth.signOut.bind(sb.auth);
  sb.auth.signOut=async function(){try{const sub=await pushSub();if(sub)await sb.from('push_subscriptions').delete().eq('endpoint',sub.endpoint)}catch(e){}return _out.apply(null,arguments)}}
})();
setInterval(()=>{if(me&&document.visibilityState==='visible')flushPush()},120000);

// 내 정보: 알림 켜기 카드
const _renderMeP=renderMe;
renderMe=async function(){
  await _renderMeP.apply(this,arguments);
  const foot=$('#view .mefoot');if(!foot||$('#view .pushcard'))return;
  const st=await pushState();if(st==='unsupported')return;
  const card=document.createElement('div');card.className='pushcard';
  const txt={on:['알림 켜짐','새 채팅·가격 제안·댓글이 오면 알려드려요'],off:['휴대폰 알림 받기','새 채팅이 와도 앱을 열어야만 알 수 있어요'],
    denied:['알림이 차단돼 있어요','휴대폰 설정 → 알림에서 이 앱(또는 브라우저)을 허용해 주세요'],install:['휴대폰 알림 받기','아이폰은 홈 화면에 설치하면 알림을 받을 수 있어요']}[st];
  const btn=st==='on'?'<button class="btn sm ghost" data-a="test">시험 알림</button>':st==='denied'?'':`<button class="btn sm" data-a="${st==='install'?'install':'on'}">${st==='install'?'설치하기':'켜기'}</button>`;
  card.innerHTML=`<div class="ic">${st==='on'?'🔔':'🔕'}</div><div class="tx"><b>${txt[0]}</b><small>${txt[1]}${st==='on'?' · <u data-a="off" style="cursor:pointer">끄기</u>':''}</small></div>${btn}`;
  if(st==='on'){const tx=card;tx.insertAdjacentHTML('beforeend',`<label class="npt"><input type="checkbox" id="npToggle" ${me.new_post_push!==false?'checked':''}> 새 물건·나눔 올라오면 알림 <span>(하루 최대 3번, 밤엔 안 보내요)</span></label>`);
    tx.querySelector('#npToggle').onchange=async e=>{const v=e.target.checked;const {error}=await sb.from('profiles').update({new_post_push:v}).eq('id',me.id);
      if(error){e.target.checked=!v;return toast('바꾸지 못했어요')}me.new_post_push=v;toast(v?'새 글 알림을 켰어요':'새 글 알림을 껐어요. 채팅 알림은 그대로 와요')}}
  foot.before(card);
  card.onclick=async e=>{const a=e.target.closest('[data-a]')?.dataset.a;if(!a)return;
    if(a==='on'){if(await enablePush())renderMe()}
    else if(a==='install'){if(typeof installSheet==='function')installSheet()}
    else if(a==='test'){const {data}=await sb.functions.invoke('push',{body:{action:'test'}});toast(data?.sent?'시험 알림을 보냈어요':'이 기기 알림 등록이 없어요. 꺼다가 다시 켜 주세요')}
    else if(a==='off'){await disablePush();renderMe()}};
};

// 처음 한 번: "알림 받을까요?" 물어보기 (홈 화면 앱이거나 안드로이드일 때)
function pushAskSheet(){
  openSheet(`<div class="pushsheet"><div class="big">🔔</div><h3>새 채팅이 오면 알려드릴까요?</h3>
    <p>앱을 닫아 둬도 채팅, 가격 제안, 내 글의 댓글,<br>새로 올라온 물건·나눔 소식을 휴대폰으로 받아요.</p>
    <button class="btn block" id="pushGo">알림 켜기</button><button class="later" id="pushLater">나중에 할게요</button></div>`);
  $('#pushGo').onclick=async()=>{closeSheet();await enablePush()};
  $('#pushLater').onclick=()=>{try{localStorage.setItem(PUSH_ASK_KEY,String(Date.now()))}catch(e){}closeSheet()};
}
async function maybeAskPush(){
  if(!me||!pushSupported()||pushNeedsInstall())return;
  if(Notification.permission!=='default'){if(Notification.permission==='granted'&&!(await pushSub()))enablePush();return}
  let v=null;try{v=localStorage.getItem(PUSH_ASK_KEY)}catch(e){}
  if(v==='done'||(v&&Date.now()-+v<3*864e5))return;
  let installAsk=false;try{installAsk=localStorage.getItem('hd_install_after_join')==='1'}catch(e){}
  setTimeout(()=>{if(!$('#sheet').classList.contains('on')&&!$('#sheet').classList.contains('open'))pushAskSheet()},installAsk?20000:2500);
}
const _shellP=shell;
shell=function(){_shellP.apply(this,arguments);maybeAskPush();flushPush()};

// 알림을 눌러 들어오면(?chat=) 그 채팅방을 바로 열어요
const CHAT_LINK=new URLSearchParams(location.search).get('chat');let chatLinkDone=false;
const _loadP=load;
load=async function(){
  await _loadP.apply(this,arguments);
  if(CHAT_LINK&&!chatLinkDone){chatLinkDone=true;history.replaceState(null,'',SITE);
    const {data}=await sb.from('conversations').select('*, post:posts(id,title,images,image_url,price,category,status), buyer:profiles!conversations_buyer_id_fkey(id,nickname), seller:profiles!conversations_seller_id_fkey(id,nickname)').eq('id',CHAT_LINK).maybeSingle();
    if(data)openRoom(data);else toast('채팅방을 찾을 수 없어요');
  }
};
