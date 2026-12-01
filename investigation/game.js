/* ============================================================
   鬼故有跡 · GAME ENGINE v1.0
   - v2.5.1：連線提示改「短原因（來源代號），因此應連到 X」；只為原本沒有 ctx 的事件／鬼故節點做延伸上下文。
   - v2.5.0：教程改十步；新增 source（來源判斷）與 connect（連線）兩個等待動作，
     第 4 步要「先開報告、再按下一步」；第 8 步點房間、第 9 步按結界。
   - 只有標準／無鬼兩模式；教程與無鬼模式不扣電，無鬼模式不自動過夜
   - 新遊戲可選由第 1／2／3 夜開始（跳過教程以外的前幾夜）
   - 死亡畫面只有「調查中斷」＋重來／回首頁；本夜研究進度保留
   - 不向玩家顯示鬼的類型；只見剪影、聽聲音
   - 報告完成後鬼加速的既有規則維持不變（依設計要求不修改）
   - 基本耗電 15%/小時、結界 -2%；一設備 ×1.1、兩設備 ×1.2；每晚全數來源判斷回 15%、每題網絡 +10%（最多 +45%）
   - 一晚 360 秒（6 小時 × 60 秒）；波次計時修復；防住數目以「隻」計，不再波/隻混用
   - 桌上結界維持 10 秒，期間擋下所有到達保安室的鬼；監控只顯示位置，不令鬼停住
   - 正規夜晚鬼速 ×0.4，教程 ×1；鬼到保安室沒有預警，8 秒後攻擊
   - 地形圖直接用玩家原圖 + 透明按鈕；鬼只沿相鄰編號移動（04 → 03/05），偶爾退一步
   ============================================================ */
const $ = id => document.getElementById(id);
const SAVE_KEY = 'ghostArchivePrototype_v10';
const NIGHT_SECONDS = 360;   // 12am–6am，每個遊戲小時 60 秒
const WARN_SECONDS = 8, RESP_SECONDS = 10;
const WARD_DURATION = 10, WARD_COST = 2;
const SOURCE_CLASS_BONUS = 15;  // 一晚全部來源判斷完成：+15%
const NETWORK_BONUS = 10;       // 每題網絡問題完成：+10%；每晚 3 題，合計最多 +45%
const DEVICE_MULT_SINGLE = 1.1, DEVICE_MULT_BOTH = 1.2;
const DOOR_WINDOW = 8;
const TUTORIAL_ARRIVAL_SECONDS = 1.5;   // 教程 v2.5.0：第 8 步點房間後，1.5 秒內走到保安室（第 9 步可立即按界）
const GHOST_SPEED_SCALE = 0.4;   // 正規夜晚整體速度再減半至 ×0.4；教程保持 ×1
const BASE_DRAIN = 10 / 60;       // 每遊戲小時 10%（60 秒 = 1 小時）

/* v2.5.8：題目與節點標題的最終文字。
   作者通道可能仍有較舊的 localStorage 存檔；這些覆蓋規則確保玩家與作者
   看到的都是目前版本，但不會改到任何節點 id 或連線。 */
const NETWORK_TITLE_OVERRIDES = {
  n1n1:'不同時期的美利樓和美利大廈分別有甚麼傳聞？這些傳聞有甚麼相同之處？',
  n3n3:'華富邨居民有甚麼社區記憶？'
};
const AUTHOR_NODE_LABEL_OVERRIDES = {
  'highstreet-time-3':'2001後'
};

/* 地形圖：直接使用玩家提供的原圖裁切版，不重繪、不另加房間文字。
   cells 是原圖上各灰格（以及橙色 YOU）的百分比位置，用來放透明可點擊按鈕。
   最後一格永遠是保安室，不可點擊。 */
const TUTORIAL_ROOMS = ['房間1','房間2'];
const TUTORIAL_FLOORPLAN = { img:'assets/floorplan-tutorial.png',
  cells:[
    {x:.0632,y:.0357,w:.5842,h:.2557},
    {x:.0632,y:.4086,w:.5842,h:.2557},
    {x:.0632,y:.7829,w:.5842,h:.1886} ] };
const FLOORPLANS = {
  1:{ img:'assets/floorplan-murray.png',
    cells:[
      {x:.0198,y:.0608,w:.1010,h:.1765},
      {x:.2344,y:.2922,w:.1010,h:.1765},
      {x:.4500,y:.2373,w:.1000,h:.1765},
      {x:.8760,y:.0588,w:.1010,h:.1765},
      {x:.6625,y:.5451,w:.1000,h:.1765},
      {x:.3427,y:.7412,w:.3125,h:.2196} ]},
  2:{ img:'assets/floorplan-highstreet.png',
    cells:[
      {x:.0230,y:.2050,w:.0858,h:.1500},
      {x:.2858,y:.5617,w:.0858,h:.1500},
      {x:.4097,y:.0400,w:.0858,h:.1500},
      {x:.8903,y:.0400,w:.0850,h:.1500},
      {x:.4487,y:.4517,w:.0858,h:.1500},
      {x:.6354,y:.0867,w:.0858,h:.1500},
      {x:.6991,y:.5533,w:.0858,h:.1500},
      {x:.0230,y:.7617,w:.0858,h:.1500},
      {x:.8655,y:.7150,w:.1124,h:.1867} ]},
  3:{ img:'assets/floorplan-wahfu.png',
    cells:[
      {x:.0209,y:.4341,w:.0640,h:.1047},
      {x:.7345,y:.1318,w:.0647,h:.1059},
      {x:.3432,y:.3224,w:.0655,h:.1035},
      {x:.5050,y:.7459,w:.0640,h:.0941},
      {x:.4576,y:.0376,w:.0655,h:.1024},
      {x:.6540,y:.4353,w:.0698,h:.0953},
      {x:.2683,y:.7706,w:.0698,h:.0976},
      {x:.6820,y:.8565,w:.0655,h:.1059},
      {x:.8036,y:.6847,w:.0662,h:.1012},
      {x:.2741,y:.1047,w:.1007,h:.1329} ]}
};
/* 相鄰圖：只容許走到編號相鄰的房間。例如 04 只能去 03 或 05；03 只能去 02 或 04。
   最後一格是保安室，只能由其前一格進入，不會再跳到其他房間。 */
function layout(){ return S && S.tutorial ? TUTORIAL_FLOORPLAN : (FLOORPLANS[S.night] || FLOORPLANS[1]); }
function securityIndex(){ return layout().cells.length - 1; }
function roomGraph(){
  const n=layout().cells.length, g={};
  for(let i=0;i<n;i++) g[i]=[i-1,i+1].filter(x=>x>=0&&x<n);
  return g;
}
function roomsNow(){ return S && S.tutorial ? TUTORIAL_ROOMS : (NIGHTS[S.night-1] ? NIGHTS[S.night-1].rooms : []); }

let S = null, rafId = null, lastTick = 0;
let soundCtx = null, ambient = null, SOUND_SCALE = 1, ghostSfxTimer = 0, ghostSfxRef = null;
let callTimer = null, callSeconds = 0;
let homeBgm = null, nightSampleIdx = 0, generalSampleTimer = 0, moveSampleTimer = 0;
/* v2.5.7：首頁 BGM 在按「新遊戲」後延續，過場開始後 4 秒線性淡出。 */
const HOME_BGM_FADE_SEC = 4;
let homeBgmCarry = false, homeBgmFadeToken = 0, homeBgmFadeTimer = null;
const activeSamples = new Set();
/* v2.5.4：被瀏覽器 autoplay 政策擋下、等待第一次手勢補播的 <audio> */
const pendingAudio = new Set();
/* v2.5.5：外部瀏覽器（Chrome／Safari）不一定放行未經手勢的 HTMLMediaElement.play()。
   用一段極短的靜音 WAV 在「真實手勢內」播放，替整個頁面取得媒體播放許可；
   首頁 BGM 先以靜音自動播放（各瀏覽器都允許），第一次手勢再解除靜音。 */
const SILENT_WAV='data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let mediaPrimed=false, audioHintShown=true;
const audioErrors=[];
function freePower(){ return !!S && (S.tutorial || S.difficulty === 'noghost'); }
function startCall(){
  callSeconds=0; clearInterval(callTimer);
  const paint=()=>{ const el=$('call-timer'); if(el) el.textContent=`通話中 ${String(Math.floor(callSeconds/60)).padStart(2,'0')}:${String(callSeconds%60).padStart(2,'0')}`; };
  paint(); callTimer=setInterval(()=>{ callSeconds++; paint(); },1000);
}
function stopCall(){ clearInterval(callTimer); callTimer=null; }

/* ============ state ============ */
function freshState(difficulty, audio, resumed) {
  const s = {
    difficulty: difficulty === 'noghost' ? 'noghost' : 'standard', audio,
    night: resumed ? resumed.night : 1,
    startNightAt: 1,                    // 新遊戲可選擇由第 1／2／3 夜開始
    gameSeconds: 0,
    battery: 100,
    monitorOn: false, computerOn: false,
    view: 'room',                       // 'room' | 'work'
    ward: null,                         // { timer } — 桌上唯一結界，護住整間保安室
    ghosts: [],                         // 同時可有多隻
    ghostSeq: 0,
    selectedRoom: -1,
    completed: new Set(resumed ? resumed.completed : []),
    unlockedDocs: new Set(resumed ? resumed.unlockedDocs : []),
    blocked: 0, threatsTotal: 0, intrusionsSpawned: 0, intrusionsTotal: 0,
    fakeTimer: 0, fakeAlarms: 0, surpriseAt: 0, surpriseDone: false,
    phase: 'calm', phaseTimer: 0, phaseDur: 25,
    netEdges: new Set(), netEdgesByQ: {}, netQuestion: null, netSel: null,
    netContextId: null, netContextHTML: null,
    // v2.4.8：第三夜第 2 題是「亂葬崗範圍」疊圖任務（放在網絡分頁）
    mapLayers: { 1949:{on:true,op:50}, 1963:{on:true,op:50}, 2021:{on:true,op:50} },
    mapPicked: new Set(resumed ? resumed.mapPicked : []), mapHintOpen: false,
    sortDone: new Set(resumed ? resumed.sortDone : []), sortSel: null,
    docClassified: new Set(resumed ? resumed.docClassified : []),
    sourceBonusNights: new Set(resumed ? resumed.sourceBonusNights : []),
    interferenceTimer: 4,
    textBonuses: 0, reportDoneNights: new Set(resumed ? resumed.reportDoneNights : []),
    currentTab: 'report', activeDoc: null, pendingEvidence: null, docFilter: '全部', dbFilter: '全部',
    mapLayer: 0, selectedRegion: null,
    paused: false, nightFinished: false, boostNotified: false,
    tutorial: false, tutorialStep: 0, tutorialLocs: new Set(), tutorialReportSeen: false,
    ghostMapSel: null, ghostMapStory: 0,
    deaths: 0, endingSeen: null, dawnPlayed: false
  };
  const night = NIGHTS[s.night-1];
  s.intrusionsTotal = night ? night.intrusions : 8;
  return s;
}
function loadSave() { try { const r = localStorage.getItem(SAVE_KEY); return r ? JSON.parse(r) : null; } catch(e){ return null; } }
function persist(extra) {
  const data = Object.assign({
    night: S.night, completed: [...S.completed], unlockedDocs: [...S.unlockedDocs],
    reportDoneNights: [...S.reportDoneNights], sortDone: [...S.sortDone],
    docClassified: [...S.docClassified], sourceBonusNights: [...S.sourceBonusNights],
    mapPicked: S.mapPicked ? [...S.mapPicked] : [],
    difficulty: S.difficulty, audio: S.audio,
    endingSeen: S.endingSeen, deaths: S.deaths
  }, extra || {});
  localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  refreshContinue();
}
function refreshContinue() {
  const btn = $('btn-continue'), sv = loadSave();
  btn.disabled = !sv;
  btn.querySelector('span').textContent = sv ? `從第 ${['一','二','三'][Math.min((sv.night||1)-1,2)]} 夜開始` : '沒有存檔';
}
function show(id) {
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $(id).classList.add('active');
  if(id==='screen-home'){ cancelHomeBgmFade(); homeBgmCarry=false; startHomeBgm(); }
  else if(!homeBgmCarry) stopHomeBgm();
  /* homeBgmCarry=true（新遊戲 → 設定 → 過場 → 遊戲）時，BGM 由
     fadeOutHomeBgm() 自己收尾，任何 show() 都不要硬切。 */
}
function toast(msg, type) {
  const t = $('toast');
  if ($('screen-intro') && $('screen-intro').classList.contains('active')) { t.classList.remove('show'); return; }
  t.textContent = msg; t.className = 'toast show' + (type ? ' '+type : '');
  clearTimeout(t._t); t._t = setTimeout(()=>t.classList.remove('show'), 2600);
}

/* ============ 每晚開始前 CRT 打字過場（約 5 秒，可略過） ============ */
const INTRO_SCRIPTS = {
  tutorial: [
    {text:'港島鬼故檔案室 Hong Kong Island Ghost Story Archive', cls:'crt-title'},
    {text:'三夜調查', cls:'crt-sub'},
    {text:'00:00', cls:'crt-time'}
  ],
  1: [
    {text:'美利樓 Murray House', cls:'crt-title'},
    {text:'從中環到赤柱：辦公室怪談背後的歷史變遷', cls:'crt-sub'},
    {text:'00:00', cls:'crt-time'}
  ],
  2: [
    {text:'舊精神病院（高街鬼屋） Old Mental Hospital (High Street Haunted House)', cls:'crt-title'},
    {text:'同一座樓的多重敘事', cls:'crt-sub'},
    {text:'00:00', cls:'crt-time'}
  ],
  3: [
    {text:'華富邨及附近區域 Wah Fu Estate & surrounding area', cls:'crt-title'},
    {text:'地方記憶備份與重建', cls:'crt-sub'},
    {text:'00:00', cls:'crt-time'}
  ]
};
const INTRO_MS = 5000, INTRO_HOLD = 500, INTRO_GAP = 90;   // 整段過場共 5 秒
let introTimers = [], introToken = 0, introNext = null;
function clearIntroTimers(){ introTimers.forEach(clearTimeout); introTimers = []; }
function playIntro(key, next) {
  resumeAudio();
  /* v2.5.7：首頁 BGM 若從「新遊戲」延續下來，過場一開始就用 4 秒淡出，
     和過場音樂交疊；過場音樂原檔 15 秒，讓它自然播完，不再 5 秒截斷＋1.5 秒淡出。 */
  if(homeBgmCarry && homeBgm) fadeOutHomeBgm(HOME_BGM_FADE_SEC);
  playSample(SCENE_AUDIO.intro,{duration:0,fadeOut:0});
  if(key==='tutorial') playSample(SCENE_AUDIO.tutorialPhone);
  introNext = next;
  const token = ++introToken;
  clearIntroTimers();
  const lines = INTRO_SCRIPTS[key] || INTRO_SCRIPTS[1];
  const host = $('intro-lines'); if(!host) { if(next) next(); return; }
  host.innerHTML = '';
  const chars = lines.reduce((n,l)=>n+l.text.length, 0);
  const typeBudget = INTRO_MS - INTRO_HOLD - INTRO_GAP*(lines.length-1);
  const perChar = Math.max(24, typeBudget/Math.max(1, chars));
  let cursor = 0;
  lines.forEach((line, li) => {
    const div = document.createElement('div');
    div.className = 'crt-line ' + line.cls;
    const typed = document.createTextNode('');
    div.appendChild(typed);
    if (li === lines.length-1) {
      const caret = document.createElement('span');
      caret.className = 'crt-caret'; caret.textContent = '█';
      div.appendChild(caret);
    }
    host.appendChild(div);
    for (let i=0; i<line.text.length; i++) {
      introTimers.push(setTimeout(()=>{
        if (token!==introToken) return;
        typed.textContent += line.text[i];
        if (i%3===0 && S && S.audio && soundCtx) tone(760+Math.random()*140, 0.012, 'square', 0.004);
      }, cursor));
      cursor += perChar;
    }
    cursor += INTRO_GAP;
  });
  show('screen-intro');
  $('toast').classList.remove('show');
  introTimers.push(setTimeout(()=>{ if(token===introToken) finishIntro(); }, INTRO_MS));
}
function finishIntro() {
  introToken++; clearIntroTimers();
  const next = introNext; introNext = null;
  if (next) next();
}
function skipIntro(){ if($('screen-intro').classList.contains('active')) finishIntro(); }
function calmDuration() {
  // 把整晚 360 秒平均分給所有波次，避免進攻集中在前半段。
  const total=Math.max(1,S.intrusionsTotal||5);
  const target=NIGHT_SECONDS/total-(WARN_SECONDS+RESP_SECONDS);
  const raw=target+(Math.random()-0.5)*8;   // 目標上下浮動 4 秒
  const left=Math.max(0, NIGHT_SECONDS-S.gameSeconds);
  const wavesLeft=Math.max(1, S.intrusionsTotal-S.intrusionsSpawned);
  const budget=left/wavesLeft-(WARN_SECONDS+RESP_SECONDS);
  return Math.max(8, Math.min(raw, budget));
}

/* ============ AUDIO ============ */
function ensureAudio() {
  /* 即使 S 還是 null（首頁按鈕）也先建立／喚醒 WebAudio，合成音才不會漏掉第一次點擊。 */
  if (!soundCtx) { try { soundCtx = new (window.AudioContext||window.webkitAudioContext)(); } catch(e){} }
  if (soundCtx && soundCtx.state === 'suspended') soundCtx.resume();
}
let SFX_PAN = 0;   // 只有窗外威脅，聲音保持居中有輕微偏移
function audioOut(){
  if(!soundCtx) return null;
  if(SFX_PAN && soundCtx.createStereoPanner){
    const p=soundCtx.createStereoPanner(); p.pan.value=SFX_PAN; p.connect(soundCtx.destination); return p;
  }
  return soundCtx.destination;
}
function tone(freq, dur, type, vol, when) {
  if (!soundCtx || !S.audio) return;
  const t = when || soundCtx.currentTime;
  const o = soundCtx.createOscillator(), g = soundCtx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(Math.max(0.0001,vol*SOUND_SCALE), t+0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g).connect(audioOut() || soundCtx.destination); o.start(t); o.stop(t+dur+0.02);
}
function noise(dur, vol, filterFreq, when) {
  if (!soundCtx || !S.audio) return;
  const t = when || soundCtx.currentTime, n = Math.floor(soundCtx.sampleRate*dur);
  const buf = soundCtx.createBuffer(1, n, soundCtx.sampleRate), d = buf.getChannelData(0);
  for(let i=0;i<n;i++) d[i] = Math.random()*2-1;
  const src = soundCtx.createBufferSource(); src.buffer = buf;
  const f = soundCtx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=filterFreq||900; f.Q.value=0.8;
  const g = soundCtx.createGain(); g.gain.setValueAtTime(Math.max(0.0001,vol*SOUND_SCALE), t); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  src.connect(f).connect(g).connect(audioOut() || soundCtx.destination); src.start(t);
}
function loopNoise(filterFreq) {
  const len = soundCtx.sampleRate*2;
  const buf = soundCtx.createBuffer(1, len, soundCtx.sampleRate), d = buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
  const src = soundCtx.createBufferSource(); src.buffer=buf; src.loop=true;
  const f = soundCtx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=filterFreq; f.Q.value=1.2;
  src.connect(f); return {src, f};
}
const SFX = {
  war(strong){ const v=strong?0.10:0.05,t=soundCtx?soundCtx.currentTime:0;
    for(let i=0;i<(strong?4:2);i++){ tone(70,v,'sine',v,t+i*0.28); noise(0.06,v*0.15,180,t+i*0.28); }
    if(strong) noise(0.4,0.015,2600,t+0.9); },
  plague(strong){ const v=strong?0.08:0.04,t=soundCtx?soundCtx.currentTime:0;
    for(let i=0;i<2;i++){ tone(880,0.12,'sine',v,t+i*0.45); tone(440,0.18,'sine',v*0.6,t+i*0.45+0.02); }
    if(strong) noise(0.25,0.015,600,t+0.8); },
  institution(strong){ const v=strong?0.06:0.03,t=soundCtx?soundCtx.currentTime:0;
    for(let i=0;i<(strong?7:4);i++) noise(0.03,v*0.3,1800,t+i*0.15);
    noise(0.3,v*0.21,1200,t+0.9); tone(160,0.15,'square',v*0.5,t+1.1); },
  unclaimed(strong){ const v=strong?0.04:0.02,t=soundCtx?soundCtx.currentTime:0;
    noise(1.4,v*0.3,320,t); noise(0.5,v*0.24,2200,t+0.3); },
  /* 四種貼身聲音：腳步、翻紙、打字、嘆息。遠時稀疏細碎，近時密集大聲。 */
  step(strong){ const v=strong?0.10:0.045,t=soundCtx?soundCtx.currentTime:0;
    for(let i=0;i<2;i++){ tone(62+i*11,0.10,'sine',v,t+i*0.17); noise(0.05,v*0.6,240,t+i*0.17); } },
  paper(strong){ const v=strong?0.085:0.04,t=soundCtx?soundCtx.currentTime:0;
    noise(0.16,v,3200,t); noise(0.11,v*0.75,2500,t+0.13); noise(0.07,v*0.5,3900,t+0.26); },
  type(strong){ const v=strong?0.07:0.035,t=soundCtx?soundCtx.currentTime:0;
    for(let i=0;i<(strong?7:4);i++){ noise(0.022,v,2600,t+i*(0.11+Math.random()*0.06)); tone(1150,0.015,'square',v*0.35,t+i*0.13); } },
  sigh(strong){ const v=strong?0.075:0.032,t=soundCtx?soundCtx.currentTime:0;
    noise(0.75,v,520,t); tone(205,0.6,'sine',v*0.45,t+0.05); tone(168,0.45,'sine',v*0.3,t+0.3); },
  ward(){ const t=soundCtx?soundCtx.currentTime:0; tone(520,0.10,'triangle',0.07,t); tone(780,0.16,'sine',0.05,t+0.06); noise(0.14,0.04,2400,t); },
  block(){ const t=soundCtx?soundCtx.currentTime:0; tone(520,0.09,'triangle',0.09,t); noise(0.12,0.05,3000,t); tone(780,0.14,'sine',0.05,t+0.05); },
  good(){ const t=soundCtx?soundCtx.currentTime:0; tone(660,0.16,'sine',0.06,t); tone(990,0.22,'sine',0.05,t+0.1); },
  bad(){ const t=soundCtx?soundCtx.currentTime:0; tone(180,0.4,'sawtooth',0.09,t); },
  startle(){ const t=soundCtx?soundCtx.currentTime:0; noise(0.5,0.11,4200,t); tone(1400,0.35,'sawtooth',0.1,t); tone(190,0.5,'square',0.07,t+0.05); },
  // 突然靜音 0.18 秒，再爆音
  death(){ const t=soundCtx?soundCtx.currentTime:0, b=t+0.18;
    tone(1600,0.5,'sawtooth',0.15,b); tone(220,0.9,'square',0.11,b); noise(0.7,0.13,3400,b);
    tone(90,1.1,'sine',0.08,b+0.05); }
};
/* 所有聲音路徑、音量、trim 與鬼種對應集中在 audio-data.js。 */
function playSample(key, o){
  if(!(o&&o.force) && (!S || !S.audio)) return null;
  const c=AUDIO_SAMPLES[key]; if(!c) return null;
  const a=new Audio(c.src);
  a.preload='auto';
  /* 靜音自動播放是所有瀏覽器都允許的；取得許可後於第一次手勢解除靜音。 */
  if(o&&o.muted) a.muted=true;
  a.volume=Math.max(0,Math.min(1,(o&&o.vol!=null?o.vol:c.vol)));
  if((o&&o.loop)||c.loop) a.loop=true;
  a.addEventListener('error',()=>{
    const err=a.error ? a.error.code : -1;
    audioErrors.push(key+':'+err);
    console.warn('[鬼故有跡] 音效檔讀取失敗：'+key+'（'+c.src+'）');
  },{once:true});
  const offset=(o&&o.offset!=null?o.offset:c.offset)||0;
  if(offset) a.addEventListener('loadedmetadata',()=>{ try{a.currentTime=offset;}catch(e){} },{once:true});
  const p=a.play(); if(p&&p.catch) p.catch(()=>{
    pendingAudio.add(a);
    /* 首頁 BGM 退化成「靜音自動播放」：各家瀏覽器都放行，載入時就開始跑，
       第一次手勢只要解除靜音，不必重新 play()。 */
    if((o&&o.loop)||c.loop){
      try{ a.muted=true; const q=a.play(); if(q&&q.catch) q.catch(()=>{}); }catch(e){}
    }
    if(!window.__gmAudioWarned){ window.__gmAudioWarned=true;
      console.warn('[鬼故有跡] 瀏覽器擋下自動播放（autoplay）；第一次點擊／按鍵後會自動補播音效。'); }
  });
  activeSamples.add(a);
  a.addEventListener('ended',()=>activeSamples.delete(a),{once:true});
  if(!a.loop){
    const d=(o&&o.duration!=null?o.duration:c.duration);
    const fade=(o&&o.fadeOut!=null?o.fadeOut:c.fadeOut)||0;
    if(d){
      const stop=()=>{ try{a.pause();a.currentTime=0;}catch(e){} activeSamples.delete(a); };
      if(fade>0 && fade<d){
        setTimeout(()=>{
          const startVol=a.volume, t0=performance.now(), ms=fade*1000;
          const step=()=>{
            const p=Math.min(1,(performance.now()-t0)/ms);
            a.volume=Math.max(0,startVol*(1-p));
            if(p<1) setTimeout(step,60); else stop();
          };
          step();
        },(d-fade)*1000);
      } else setTimeout(stop,d*1000);
    }
  }
  return a;
}
function stopAllSamples(){
  homeBgmFadeToken++; if(homeBgmFadeTimer){ clearTimeout(homeBgmFadeTimer); homeBgmFadeTimer=null; }
  homeBgmCarry=false;
  activeSamples.forEach(a=>{ try{a.pause();a.currentTime=0;}catch(e){} });
  activeSamples.clear(); pendingAudio.clear(); homeBgm=null;
}
function homeAudioOn(){
  const sv=loadSave();
  return S ? S.audio!==false : (sv ? sv.audio!==false : true);
}
function homeScreenActive(){
  const h=$('screen-home'); return !!h && h.classList.contains('active');
}
function startHomeBgm(){
  if(!homeAudioOn()) return;
  if(homeBgm){
    /* 玩家沒有動作、停留在首頁時也要一直 loop：只補播同一個 Audio，不另開第二個，避免疊音。 */
    homeBgm.loop=true;
    if(mediaPrimed && homeBgm.muted) homeBgm.muted=false;
    if(homeBgm.paused){ const p=homeBgm.play(); if(p&&p.catch) p.catch(()=>{}); }
    return;
  }
  /* 先試正常播放：WorkBuddy 內嵌預覽（Electron）會直接出聲；
     外部 Chrome／Safari 若擋下，playSample 會自動退化成靜音播放，等第一次手勢解除靜音。 */
  const a=playSample(SCENE_AUDIO.home,{force:true});
  homeBgm=a;
  if(!a) return;
  a.loop=true;   // 即使 audio-data 的 loop 被快取或覆寫，首頁仍明確循環
  /* 防呆：少數瀏覽器不理 loop 時， ended 後從頭再播；只在首頁且未開始過場時生效。 */
  a.addEventListener('ended',()=>{
    if(homeBgm!==a || !homeAudioOn() || !homeScreenActive() || homeBgmCarry) return;
    try{ a.currentTime=0; }catch(e){}
    const p=a.play(); if(p&&p.catch) p.catch(()=>{});
    activeSamples.add(a);
  });
}
/* v2.5.5：外部瀏覽器沒有音效的真正原因不是檔案不見，而是
   (1) 舊存檔 audio:false／undefined 會連合成音一起關掉；
   (2) 外部 Chrome／Safari 不允許未經手勢的有聲播放，舊版只在「被擋的那一瞬間」補播；
   (3) 首頁 BGM 原本只在 show('screen-home') 時才建立，直接開頁根本沒聲音。
   修正：載入即靜音播放 BGM；第一次手勢時在同一個事件內播放靜音 WAV 取得媒體許可、
   resume WebAudio、解除 BGM 靜音、補播所有被擋樣本；監聽永久保留，之後任何被擋的
   樣本都會在下一次手勢再補播一次。 */
let audioUnlocked=false;
function primeMedia(){
  if(mediaPrimed) return;
  try{
    const probe=new Audio(SILENT_WAV);
    probe.volume=0;
    const p=probe.play();
    if(p&&p.then) p.then(()=>{ probe.pause(); }).catch(()=>{});
    mediaPrimed=true;
  }catch(e){}
}
function unmuteHomeBgm(){
  if(!homeBgm) return;
  try{ homeBgm.muted=false; if(homeBgm.paused){ const p=homeBgm.play(); if(p&&p.catch) p.catch(()=>{}); } }catch(e){}
}
function hideAudioHint(){
  const h=$('audio-hint'); if(h) h.classList.add('off');
  audioHintShown=false;
}
function unlockAudio(){
  if(audioUnlocked && !pendingAudio.size && (!homeBgm || !homeBgm.muted)) return;
  primeMedia();                       // 必須在真實手勢的同一個事件迴圈內呼叫
  if(!S || S.audio!==false){
    if(!soundCtx){ try{ soundCtx=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
    if(soundCtx && soundCtx.state==='suspended') soundCtx.resume();
  }
  const home=$('screen-home');
  if(home && home.classList.contains('active') && homeAudioOn()) startHomeBgm();
  unmuteHomeBgm();
  /* pendingAudio 裡可能是首頁 BGM（v2.5.4 舊路徑），交給 unmuteHomeBgm 處理。 */
  pendingAudio.forEach(a=>{
    try{ if(a && a!==homeBgm && a.paused && activeSamples.has(a)){ const p=a.play(); if(p&&p.catch) p.catch(()=>{}); } }catch(e){}
  });
  pendingAudio.clear();
  audioUnlocked=true;
  hideAudioHint();
}
function cancelHomeBgmFade(){
  homeBgmFadeToken++;
  if(homeBgmFadeTimer){ clearTimeout(homeBgmFadeTimer); homeBgmFadeTimer=null; }
  if(homeBgm){ try{ homeBgm.volume=AUDIO_SAMPLES[SCENE_AUDIO.home].vol; }catch(e){} }
}
/* 4 秒線性淡出，結束後才真正暫停並清掉 homeBgm；中途回首頁會取消淡出並還原音量。 */
function fadeOutHomeBgm(sec){
  if(!homeBgm) return;
  const a=homeBgm;
  const base=AUDIO_SAMPLES[SCENE_AUDIO.home].vol;
  const startVol=a.volume>0?a.volume:base;
  const ms=Math.max(0.1,sec||HOME_BGM_FADE_SEC)*1000;
  const t0=performance.now();
  const token=++homeBgmFadeToken;
  const step=()=>{
    if(token!==homeBgmFadeToken || homeBgm!==a) return;
    const p=Math.min(1,(performance.now()-t0)/ms);
    try{ a.volume=Math.max(0,startVol*(1-p)); }catch(e){}
    if(p<1){ homeBgmFadeTimer=setTimeout(step,50); return; }
    homeBgmFadeTimer=null;
    try{ a.pause(); a.currentTime=0; }catch(e){}
    activeSamples.delete(a);
    if(homeBgm===a) homeBgm=null;
    homeBgmCarry=false;
  };
  step();
}
function stopHomeBgm(){
  homeBgmFadeToken++;
  if(homeBgmFadeTimer){ clearTimeout(homeBgmFadeTimer); homeBgmFadeTimer=null; }
  if(!homeBgm) return;
  try{ homeBgm.pause(); homeBgm.currentTime=0; }catch(e){}
  activeSamples.delete(homeBgm); homeBgm=null;
}
function playNightGhostSample(){
  const list=NIGHT_GHOST_SAMPLES[S.night]||[];
  if(list.length) playSample(list[nightSampleIdx++ % list.length]);
}
function playGeneralGhostSample(){
  playSample(GENERAL_GHOST_SAMPLES[Math.floor(Math.random()*GENERAL_GHOST_SAMPLES.length)]);
}
function playGhostAudio(g){
  if(!g) return false;
  const id=GHOST_TYPE_AUDIO_ID[g.type] || g.type;
  const map=GHOST_AUDIO[id] || GHOST_AUDIO[g.type];
  if(!map) return false;
  // 同一隻鬼每次只播一段；samples 是候選清單，不疊加。尚未提供的 key 自動略過。
  const keys=(map.samples || (map.sample ? [map.sample] : [])).filter(k => k && AUDIO_SAMPLES[k]);
  if(!keys.length) return false;
  playSample(keys[Math.floor(Math.random()*keys.length)]);
  return true;
}
function playGhost(type, strong){ if(SFX[type]) SFX[type](strong); }
function playNarrationCue(){
  if(!S || !S.audio || !soundCtx) return;
  const t=soundCtx.currentTime;
  noise(0.06,0.03,1100,t); tone(320,0.09,'sine',0.012,t+0.03);
  noise(0.05,0.02,750,t+0.15); tone(260,0.08,'sine',0.01,t+0.18);
}
function startGhostAmbient() {
  if (!soundCtx || !S.audio) return;
  stopGhostAmbient();
  const t = soundCtx.currentTime;
  const g = soundCtx.createGain(); g.gain.setValueAtTime(0.0001, t); g.connect(soundCtx.destination);
  const nodes = [];
  const o = soundCtx.createOscillator(); o.type='sine';
  o.frequency.setValueAtTime(72, t); o.connect(g); o.start(t); nodes.push(o);
  const ln = loopNoise(900);
  const ng = soundCtx.createGain(); ng.gain.value = 0.3;   // 鬼出現的沙沙聲調低 70%
  ln.src.connect(ng).connect(g); ln.src.start(t); nodes.push(ln.src);
  ambient = {g, nodes};
}
function updateGhostAmbient(level) {
  if (!ambient || !soundCtx) return;
  ambient.g.gain.setTargetAtTime(0.004 + level*0.075, soundCtx.currentTime, 0.12);
}
function stopGhostAmbient() {
  if (!ambient || !soundCtx) return;
  const t = soundCtx.currentTime, nodes = ambient.nodes;
  ambient.g.gain.setTargetAtTime(0.0001, t, 0.06);
  setTimeout(()=>nodes.forEach(n=>{ try{n.stop()}catch(e){} }), 350);
  ambient = null;
}
/* 暫停／回首頁／結算時必須真正靜音：停止環境低鳴並 suspends AudioContext，
   否則已排程的單次音效與拖尾會在死亡畫面、首頁繼續響。 */
function silenceAudio() {
  stopGhostAmbient(); stopAllSamples(); ghostSfxTimer = 0; ghostSfxRef = null;
  if (soundCtx && soundCtx.state === 'running') { try { soundCtx.suspend(); } catch(e){} }
}
function resumeAudio() { ensureAudio(); }

/* ============ left/right panels over the room ============ */
function syncDeviceUI() {
  $('btn-cam-toggle').textContent = S.monitorOn ? '關' : '開';
  $('btn-comp-toggle').textContent = S.computerOn ? '關' : '開';
  $('btn-cam-toggle').classList.toggle('on', S.monitorOn);
  $('btn-comp-toggle').classList.toggle('on', S.computerOn);
  $('monitor-panel').classList.toggle('collapsed', !S.monitorOn);
  $('computer-panel').classList.toggle('collapsed', !S.computerOn);
  $('monitor-panel').classList.toggle('on', S.monitorOn);
  $('cf-cam-status').textContent = !S.monitorOn
    ? '監控關閉 · 面板收起，主場景左邊露出 · 不耗電'
    : (freePower() ? '監控開啟 · 此模式不耗電' : `監控開啟 · 耗電 ×${DEVICE_MULT_SINGLE}／兩側同開 ×${DEVICE_MULT_BOTH}`);
  $('cf-cam-status').classList.toggle('on', S.monitorOn);
}
function syncModeUI(){
  const manualNight = S.difficulty === 'noghost' && !S.tutorial;
  const btn = $('btn-next-night'); if (btn) btn.classList.toggle('hidden', !manualNight);
  const bnum = $('battery-num'); if (bnum) bnum.title = freePower() ? '此模式不扣電量' : '';
}
function setView() {
  S.view = 'room';
  $('room-view').classList.add('active');
  syncDeviceUI(); renderViewport(); refreshAlerts(); renderRoomThreat();
}
function openMonitor() {
  if (!S.monitorOn) {
    S.monitorOn = true;
    if (S.tutorial) spawnTutorialGhost();
    syncDeviceUI(); renderFloorplan(); renderViewport(); renderMonitor();
    SFX.good(); toast(S.tutorial ? '左側監控已展開 · 紅點是教學用影' : '左側監控面板已展開');
  }
  tutorialAction('cam-on');
}
function openComputer() {
  if (!S.computerOn) {
    S.computerOn = true; syncDeviceUI(); renderMonitor();
    SFX.good(); toast('右側電腦面板已展開');
  }
  tutorialAction('comp-on');
}
function goNewGame(){ ensureAudio(); homeBgmCarry=true; show('screen-setup'); }
function clearNightState() {
  S.ghosts = []; S.ward = null; ghostSfxRef = null;
  stopGhostAmbient(); SOUND_SCALE = 1; ghostSfxTimer = 0;
  generalSampleTimer = 8; moveSampleTimer = 6; nightSampleIdx = 0; S.dawnPlayed = false;
  const sc=$('room-scene'); if(sc) sc.classList.remove('startle');
  const wf=$('ward-field'); if(wf) wf.setAttribute('opacity','0');
  renderWardUI();
}
function beginTutorial() {
  S.tutorial = true; S.tutorialStep = 0;
  S.night = 1; S.gameSeconds = 0; S.battery = 100;
  S.monitorOn = false; S.computerOn = false; S.view='room';
  clearNightState(); S.selectedRoom = -1;
  S.tutorialLocs = new Set(); S.tutorialReportSeen = false;
  S.phase = 'calm';
  S.currentTab = 'report'; S.activeDoc = null; S.pendingEvidence = null;
  S.mapLayer = 0; S.selectedRegion = null; S.boostNotified = false;
  S.netEdges = new Set(); S.netEdgesByQ = {}; S.netQuestion = null; S.netSel = null;
  S.netContextId = null; S.netContextHTML = null;
  S.mapLayers = { 1949:{on:true,op:50}, 1963:{on:true,op:50}, 2021:{on:true,op:50} };
  S.mapPicked = new Set(); S.mapHintOpen = false;
  NIGHTS[0].docs.forEach(d=>S.unlockedDocs.add(d.id));
  const tp=$('tut-panel'); tp.style.left=''; tp.style.top=''; tp.style.bottom=''; tp.style.transform='';
  $('hud-night').textContent = '教程夜 · 港島總覽';
  setView('room'); renderAll(); renderTutorialStep();
  show('screen-game');
  $('screen-tutorial').classList.add('active');
  startCall(); startLoop();
}
function skipTutorial() {
  stopCall();
  $('screen-tutorial').classList.remove('active');
  S.tutorial = false; S.tutorialStep = 0; clearNightState();
  const n=S.startNightAt||1;
  SFX.good(); toast(`已跳過教程 · 直接開始第${['一','二','三'][n-1]}夜`,'ok');
  startNight(n);
}
function beginNight(n) {
  S.tutorial = false; stopCall();
  $('screen-tutorial').classList.remove('active');
  S.night = n;
  const night = NIGHTS[n-1];
  S.gameSeconds = 0; S.battery = 100;
  S.monitorOn = false; S.computerOn = false; S.view='room';
  clearNightState(); S.selectedRoom = -1;
  S.blocked = 0; S.threatsTotal = 0; S.intrusionsTotal = night.intrusions; S.intrusionsSpawned = 0;
  S.fakeTimer = 32 + Math.random()*28; S.fakeAlarms = 0;
  S.surpriseAt = NIGHT_SECONDS*(0.48+Math.random()*0.18); S.surpriseDone = false;
  S.phase = 'calm'; S.phaseTimer = 0; S.phaseDur = calmDuration();
  S.netEdges = new Set(); S.netEdgesByQ = {}; S.netQuestion = null; S.netSel = null;
  S.netContextId = null; S.netContextHTML = null;
  S.mapLayers = { 1949:{on:true,op:50}, 1963:{on:true,op:50}, 2021:{on:true,op:50} };
  S.mapPicked = new Set(); S.mapHintOpen = false;
  S.currentTab = 'report'; S.activeDoc = null; S.pendingEvidence = null;
  S.mapLayer = 0; S.selectedRegion = null; S.boostNotified = false;
  S.paused = false; S.nightFinished = false;
  night.docs.forEach(d=>S.unlockedDocs.add(d.id));
  persist();
  $('hud-night').textContent = `第${['一','二','三'][n-1]}夜 · ${night.name}`;
  setView('room'); renderAll();
  show('screen-game'); startLoop();
}
/* 對外入口：先播過場，再進入教程／該夜；略過時直接執行同一個 next */
function startTutorial(){ playIntro('tutorial', beginTutorial); }
function startNight(n){ playIntro(n, ()=>beginNight(n)); }
function renderAll(){ syncWindowView(); renderTabs(); renderMonitor(); renderWardUI(); renderFloorplan(); renderViewport(); renderRoomThreat(); syncDeviceUI(); syncModeUI(); updateHUD(); }
function startLoop(){ cancelAnimationFrame(rafId); lastTick = performance.now(); rafId = requestAnimationFrame(tick); }
function stopLoop(){ cancelAnimationFrame(rafId); rafId = null; }

/* ============ main loop — always reschedules (fixes frozen timer) ============ */
function tick(now) {
  if (!rafId) return;                       // stopLoop() 明確停止
  const active = S && !S.paused && $('screen-game').classList.contains('active');
  if (!active) { lastTick = now; rafId = requestAnimationFrame(tick); return; }
  const dt = Math.min((now-lastTick)/1000, 0.1); lastTick = now;

  if (!S.tutorial) {
    if (S.difficulty === 'noghost') {
      // 無鬼模式：時鐘只作參考，6:00 AM 後不強制結算，何時過夜由玩家決定
      S.gameSeconds = Math.min(NIGHT_SECONDS, S.gameSeconds + dt);
    } else {
      S.gameSeconds += dt;
      if (S.gameSeconds >= NIGHT_SECONDS) { stopLoop(); endNight(); return; }
    }
    // 天亮倒數：最後 10 秒播一次；沒有提供音效時靜靜略過
    if (!S.dawnPlayed && S.gameSeconds >= NIGHT_SECONDS-10) {
      S.dawnPlayed = true;
      if (AUDIO_SAMPLES[SCENE_AUDIO.dawn]) playSample(SCENE_AUDIO.dawn);
    }
  }

  S.phaseTimer += dt;
  if (!S.tutorial && S.difficulty !== 'noghost') {
    if (S.phase==='calm' && S.phaseTimer >= S.phaseDur) {
      if (S.intrusionsSpawned < S.intrusionsTotal) spawnWave();   // spawnWave 會 setPhase('warning')
      else S.phaseTimer = 0;                                     // 波次已全部出完
    }
    else if (S.phase==='warning' && S.phaseTimer >= WARN_SECONDS) setPhase('response');
    else if (S.phase==='response' && S.phaseTimer >= RESP_SECONDS) { setPhase('calm'); S.phaseDur = calmDuration(); }
  }

  if (!S.tutorial && S.difficulty !== 'noghost') {
    // 假警報：只有聲音，沒有鬼
    S.fakeTimer -= dt;
    if (S.fakeTimer <= 0 && S.fakeAlarms < 2 && S.phase === 'calm' && !S.ghosts.length) {
      S.fakeAlarms++; S.fakeTimer = 95 + Math.random()*70;
      fakeAlarm();
    }
    // 每夜一次突發：燈光閃一下、訊號短暫乾擾，不進波次也不嚇人
    if (!S.surpriseDone && S.gameSeconds >= S.surpriseAt) {
      S.surpriseDone = true; surpriseEvent();
    }
  }

  updateGhosts(dt);
  updateSound(dt);
  updateSceneLights();

  if (S.ward) {
    S.ward.timer = Math.max(0, S.ward.timer - dt);
    if (S.ward.timer === 0) { S.ward = null; toast('結界消散了'); }
    renderWardUI();
  }

  const mult = (S.monitorOn && S.computerOn) ? DEVICE_MULT_BOTH : ((S.monitorOn || S.computerOn) ? DEVICE_MULT_SINGLE : 1);
  const powerFree = freePower();
  // 鬼不再干擾閱讀檔案：只按設備數量耗電，沒有畫面雜訊或額外扣電
  if (powerFree) {
    // 教程與無鬼模式不扣電量，電量條保持滿格
    S.battery = 100;
  } else {
    const drain = BASE_DRAIN * mult;
    if (S.battery > 0) S.battery = Math.max(0, S.battery - dt*drain);
    else S.battery = Math.min(100, S.battery + dt*0.5);
  }

  updateHUD();
  rafId = requestAnimationFrame(tick);
}

/* ============ ghost waves ============ */
function setPhase(p) {
  S.phase = p; S.phaseTimer = 0;
  const gh = $('hud-ghosts');
  const counts = ghostCounts();
  gh.textContent = `鬼 ${S.ghosts.length}${counts.atdoor?` · ${counts.atdoor} 在窗外`:counts.invade?` · ${counts.invade} 接近`:''}`;
  gh.style.display = S.ghosts.length ? '' : 'none';
  refreshAlerts();
}
function ghostCounts(){
  const c={wander:0,invade:0,atdoor:0};
  S.ghosts.forEach(g=>c[g.mode]++);
  return c;
}
function makePath(start){
  // 只沿相鄰編號前進；偶爾退一步，但全程最多退兩次，避免亂竄或來回震盪
  const sec=securityIndex(), rooms=roomsNow();
  let cur=start, path=[cur], backtracks=0, guard=0;
  while(cur!==sec && guard++<24){
    let next=Math.min(sec,cur+1);
    if(cur>0 && backtracks<2 && Math.random()<0.14) next=cur-1;
    if(next===cur) break;
    if(next<cur) backtracks++;
    path.push(next); cur=next;
  }
  if(cur!==sec) path.push(sec);
  return path.map(i=>i===sec?'保安室':rooms[i]);
}
function isWatched(g){
  // 只表示鏡頭正對著該房間。盯住不再令鬼停下；到保安室的鬼也不受鏡頭影響。
  const room=ghostRoom(g);
  return !!S.monitorOn && room!==securityIndex() && S.selectedRoom===room;
}
function spawnGhost(mode, forcedType) {
  const types=NIGHTS[S.night-1].ghosts;
  const type=forcedType || types[Math.floor(Math.random()*types.length)];
  const rooms=roomsNow();
  const start=Math.floor(Math.random()*rooms.length);
  const boosted=S.reportDoneNights.has(S.night);
  const g={
    id:++S.ghostSeq, type, mode,
    path: mode==='invade'?makePath(start):[rooms[start]],
    roomIdx:0, progress:0,
    speed:GHOSTS[type].speed*(boosted?1.4:1), boosted,
    pace:1, jitterTimer:1.2+Math.random()*1.2,   // 速度輕微起伏，不再急行或倒退
    hopTimer:2+Math.random()*4,                  // 遊蕩鬼換房間
    wanderTimer: 9 + Math.random()*14,
    spot: 'window',                          // 主場景已無門，所有入侵都從窗外出現
    doorTimer: DOOR_WINDOW, startled:false
  };
  S.ghosts.push(g);
  if (boosted && !S.boostNotified){ S.boostNotified=true; toast('報告完成——仍有入侵來源，繼續防守','warn'); }
  return g;
}
function spawnTutorialGhost(){
  if(!S.tutorial || S.ghosts.some(g=>g.tutorial)) return;
  const rooms=TUTORIAL_ROOMS;
  const g=spawnGhost('invade','institution');
  g.tutorial=true;
  g.path=[rooms[0],rooms[1],'保安室'];
  g.roomIdx=0; g.progress=0;
  // v2.5.0 第 8 步點房間後解除暫停，1.5 秒內走完整條路抵達保安室（第 9 步馬上可按界）
  g.speed=RESP_SECONDS/TUTORIAL_ARRIVAL_SECONDS; g.pace=1; g.jitterTimer=Infinity;
  g.hopTimer=Infinity; g.wanderTimer=Infinity;
  g.tutorialHold=true;                 // 到第 6 步點房間才開始逐步走向保安室
  g.startled=true;                     // 教程不需要額外預警
  renderFloorplan(); renderViewport(); renderRoomThreat();
  toast('紅點係教學用影——點佢所在房間，觀察佢嘅行蹤。','ok');
  return g;
}
function spawnWave() {
  S.intrusionsSpawned++;
  const n=1 + Math.floor(Math.random()*(S.night>=2?3:2));   // 第一夜 1–2；第二、三夜 1–3 隻同時
  for(let i=0;i<n;i++) spawnGhost(i===0 ? 'invade' : (Math.random()<0.65?'wander':'invade'));
  S.threatsTotal += n;
  setPhase('warning');
  const inv=S.ghosts.find(g=>g.mode==='invade');
  if (inv) { startGhostAmbient(); SFX.step(false); }
  if(!playGhostAudio(inv)) playNightGhostSample();
  renderFloorplan(); renderViewport(); renderRoomThreat();
  toast(`偵測到 ${n} 個入侵來源`,'warn');
}
function updateGhosts(dt) {
  if (!S.ghosts.length) return;
  let changed=false, most=null;
  const rooms=roomsNow();
  for (const g of S.ghosts) {
    const watched=isWatched(g);          // 只作鏡頭狀態顯示，不再令鬼停住
    if(g.watched!==watched) changed=true;
    g.watched=watched;
    if (!most || threatLevel(g)>threatLevel(most)) most=g;
    if (g.tutorialHold) continue;        // 教程等到第 6 步才開始移動
    if (g.mode==='wander') {
      g.progress = 0.25 + Math.sin(performance.now()/900 + g.id)*0.15;
      // 飄忽：遊蕩鬼會突然換房間，不只留在原格
      g.hopTimer -= dt;
      if (g.hopTimer<=0) {
        g.hopTimer = 2.5+Math.random()*4.5;
        if (Math.random()<0.6 && rooms.length>1) {
          const graph=roomGraph();
          const cur=Math.max(0,rooms.indexOf(g.path[0]));
          const opts=(graph[cur]||[]).filter(i=>i<rooms.length);
          const next=opts.length?opts[Math.floor(Math.random()*opts.length)]:Math.floor(Math.random()*rooms.length);
          g.path=[rooms[next]]; changed=true;
        }
      }
      g.wanderTimer -= dt;
      if (g.wanderTimer<=0) {
        g.mode='invade';
        const ri=Math.max(0,rooms.indexOf(g.path[0]));
        g.path=makePath(ri); g.roomIdx=0; g.progress=0; changed=true;
      }
    } else if (g.mode==='invade') {
      // 步伐只有輕微快慢，沒有急行、停滯或倒退；路線本身才會偶爾退一步
      g.jitterTimer -= dt;
      if (g.jitterTimer<=0) {
        g.jitterTimer = 1.2+Math.random()*1.2;
        g.pace = Math.random()<0.18 ? 0.45+Math.random()*0.2 : 0.85+Math.random()*0.3;
      }
      const speedScale = S.tutorial ? 1 : GHOST_SPEED_SCALE;
      const step = dt/RESP_SECONDS * g.speed * g.pace * speedScale
        * Math.max(0.55,1-S.textBonuses*0.12);
      g.progress = Math.max(0, Math.min(1, g.progress+step));
      const ni=Math.min(g.path.length-1, Math.floor(g.progress*(g.path.length-1)+0.0001));
      if (ni!==g.roomIdx) { g.roomIdx=ni; changed=true; }
      // 接近窗邊時刮窗／拍窗一次；未提供音效時略過
      if (!g.scratchPlayed && !S.tutorial && g.progress>=0.72) {
        const list=(SCENE_SAMPLE_SETS.windowScratch||[]).filter(k => AUDIO_SAMPLES[k]);
        if(list.length){
          g.scratchPlayed = true;
          playSample(list[Math.floor(Math.random()*list.length)]);
        }
      }
      if (g.progress>=1) {
        g.mode='atdoor'; g.roomIdx=g.path.length-1; g.progress=1;
        g.doorTimer=S.tutorial?Infinity:DOOR_WINDOW; changed=true;
        if(!g.warnPlayed && !S.tutorial){ g.warnPlayed=true; playSample(SCENE_AUDIO.warning); }
      }
    } else if (g.mode==='atdoor') {
      if (S.ward) { blockGhost(g); changed=true; continue; }
      // 教程不計算死亡倒數；正式夜晚到達保安室後停留 8 秒才攻擊，沒有預警
      if (!S.tutorial) g.doorTimer -= dt;
      if (g.doorTimer<=0) { die(g); return; }
    }
  }
  S.ghosts=S.ghosts.filter(g=>g.mode!=='blocked');
  if (changed) { renderFloorplan(); renderViewport(); renderRoomThreat(); }
  if (most) ghostSfxRef=most; else ghostSfxRef=null;
  if (!S.ghosts.length) { stopGhostAmbient(); SOUND_SCALE=1; }
  // 不再呼叫 setPhase(S.phase)：那會把 phaseTimer 歸零，波次永遠走不完
}
function threatLevel(g){
  if (g.mode==='wander') return 0.08;
  if (g.mode==='atdoor') return 1;
  return 0.15 + Math.min(1,g.progress)*0.7;
}
function updateSound(dt) {
  if (!S.ghosts.length) { SOUND_SCALE=1; return; }
  const g=ghostSfxRef && S.ghosts.includes(ghostSfxRef) ? ghostSfxRef : S.ghosts[0];
  const lv=threatLevel(g);
  // 遠時近乎聽不見，近時明顯大聲
  SOUND_SCALE=0.22 + lv*1.3;
  updateGhostAmbient(lv);
  generalSampleTimer -= dt;
  if(generalSampleTimer<=0){
    generalSampleTimer = 14+Math.random()*10;
    if(Math.random()<0.35) playGeneralGhostSample();
  }
  // 移動中（未到保安室）也會偶爾播該夜的場景聲音，約 8–15 秒一次
  moveSampleTimer -= dt;
  if(!S.tutorial && g.mode!=='atdoor' && moveSampleTimer<=0){
    moveSampleTimer = 8+Math.random()*7;
    if(Math.random()<0.65){ if(!playGhostAudio(g)) playNightGhostSample(); }
  }
  ghostSfxTimer += dt;
  // 稀疏 → 密集：間隔由約 2.6 秒縮到 0.45 秒，窗外更密
  const interval = g.mode==='wander' ? 2.4+Math.random()*1.4
                 : g.mode==='atdoor' ? 0.35+Math.random()*0.3
                 : Math.max(0.45, 2.6-lv*2.2)*(0.8+Math.random()*0.5);
  if (ghostSfxTimer>=interval) {
    ghostSfxTimer=0;
    const mix=(GHOSTS[g.type] && GHOSTS[g.type].mix) || ['step','paper','type','sigh','step'];
    const texture=mix[Math.floor(Math.random()*mix.length)];
    // 只有窗外威脅：聲音居中，輕微偏移只作空間感，不再指示門／窗
    SFX_PAN = 0.12 * Math.sin(performance.now()/900 + g.id);
    if (SFX[texture]) SFX[texture](g.mode!=='wander' && lv>0.55);
    SFX_PAN = 0;
  }
}
/* ============ scene lighting ============ */
let lightSurgeUntil = 0;
function updateSceneLights(){
  const bulb=$('bulb-glow'), win=$('window-light'); if(!bulb||!win) return;
  const t=performance.now()/1000;
  const stress=S.phase==='response' || S.ghosts.some(g=>g.mode==='atdoor');
  const surge=performance.now()<lightSurgeUntil;
  // 吊燈：慢速強弱為主，應對期才加一點短促抖動；幅度刻意壓低
  const bulbBase=0.80+0.06*Math.sin(t*0.31)+0.025*Math.sin(t*0.87+1.2);
  const bulbJitter=stress?0.035*Math.sin(t*3.2)+0.015*Math.sin(t*7.4):0;
  bulb.style.opacity=String(Math.max(0.65,Math.min(0.97,bulbBase-bulbJitter+(surge?0.12:0))));
  // 窗外：長週期呼吸，接近 6am 時略為轉亮；同樣不加誇張閃爍
  const dawn=S.tutorial?0:Math.min(1,S.gameSeconds/NIGHT_SECONDS);
  const winBase=0.60+0.10*Math.sin(t*0.19+2.1)+0.035*Math.sin(t*0.61)+dawn*0.10;
  const winJitter=stress?0.025*Math.sin(t*2.6):0;
  win.style.opacity=String(Math.max(0.45,Math.min(0.92,winBase+winJitter+(surge?0.08:0))));
}
function fakeAlarm(){
  SFX.step(false);
  setTimeout(()=>{ if(S && S.phase==='calm') SFX.paper(false); }, 900);
  toast('聽到腳步聲……但影像沒有異動。','warn');
}
function surpriseEvent(){
  lightSurgeUntil=performance.now()+450;
  const sc=$('room-scene');
  if(sc){ sc.classList.remove('startle'); void sc.offsetWidth; sc.classList.add('startle'); }
  noise(0.35,0.09,2600); tone(150,0.3,'square',0.05);
  if(S.computerOn) glitchMonitor();
  toast('燈光閃了一下——短暫乾擾，沒有入侵。','warn');
}
function blockGhost(g) {
  g.mode='blocked'; S.blocked++; SFX.block();
  toast('結界擋下了入侵','ok');
}
function die(g) {
  stopLoop(); clearNightState(); S.deaths++; persist();
  SFX.death(); playSample(SCENE_AUDIO.death);
  const face=$('jumpscare-face');
  if(face){
    const shape=(GHOSTS[g&&g.type]||GHOSTS.institution).shape;
    face.className=`jumpscare-face shape-${shape}`;
    face.style.background=`radial-gradient(circle at 50% 38%, ${(GHOSTS[g&&g.type]||GHOSTS.institution).color}, rgba(30,34,42,.96) 58%, #05070a 78%)`;
  }
  $('jumpscare-word').textContent = '調查中斷';
  if (S.difficulty === 'standard') {
    // 先顯示死亡畫面的容器，但暫時隱藏文字面板，讓圓形 jumpscare 真正看得見
    $('screen-death').classList.add('scaring');
    show('screen-death');
    $('jumpscare').classList.remove('hide');
    setTimeout(()=>{
      $('jumpscare').classList.add('hide');
      $('screen-death').classList.remove('scaring');
    }, 950);
  } else {
    $('jumpscare').classList.add('hide');
    $('screen-death').classList.remove('scaring');
    setTimeout(()=>show('screen-death'), 400);
  }
}
function refreshAlerts() {
  // 鬼抵達保安室不再有預警：只靠窗外剪影和聲音判斷
  const ra=$('room-alert'); if(!ra) return;
  ra.classList.add('hidden');
}

/* ============ ward — one desk button, protects the whole security room ============ */
function placeWard() {
  const noCost=freePower();
  // 教程：鬼未到保安室前按界——提示且不作任何消耗，也不推進教程
  if (S.tutorial) {
    const tg=S.ghosts.find(g=>g.tutorial && g.mode!=='blocked');
    if (tg && tg.mode!=='atdoor') {
      toast('鬼未到達保安室 —— 只能在鬼到達保安室時使用','warn');
      SFX.bad(); return;
    }
  }
  if (!noCost && S.battery < WARD_COST) { toast('電量不足，無法生成結界','warn'); return; }
  if (S.ward) { toast('結界仍在生效中','warn'); return; }
  if (!noCost) S.battery = Math.max(0, S.battery - WARD_COST);
  S.ward = { timer: WARD_DURATION };
  let blockedTutorial=false;
  if (S.tutorial) {
    const tg=S.ghosts.find(g=>g.tutorial && g.mode!=='blocked');
    if(tg){ tg.mode='blocked'; S.ghosts=S.ghosts.filter(g=>g.mode!=='blocked'); blockedTutorial=true; }
  }
  SFX.ward(); renderWardUI(); renderFloorplan(); renderViewport(); renderRoomThreat(); updateHUD();
  toast(blockedTutorial ? '教學用影被「界」擋下了'
    : (noCost ? `桌上結界已生成 · ${WARD_DURATION} 秒 · 不扣電`
              : `桌上結界已生成 · 護住整間保安室 · -${WARD_COST}% 電 · ${WARD_DURATION} 秒`),'ok');
  tutorialAction('ward');
}
function renderWardUI() {
  const on=!!S.ward;
  $('cf-defense-info').textContent = on
    ? `結界生效中 · 剩 ${Math.ceil(S.ward.timer)} 秒${freePower()?' · 不扣電':''}`
    : `桌上「界」= 唯一結界 · 護住整室 · ${freePower()?'不扣電':`-${WARD_COST}% 電`} · 消散後可立即再用`;
  renderRoomThreat();
}
function renderRoomThreat() {
  const btn=$('desk-ward-button'); if(!btn) return;
  const threat=S.ghosts.find(g=>g.mode==='atdoor' && g.mode!=='blocked');
  btn.classList.toggle('threat',!!threat && !S.ward);
  btn.classList.toggle('warded',!!S.ward);
  const wg=$('window-ghost'), wf=$('ward-field');
  const ghostWin=threat ? ghostWindowImage(threat,'close') : null;
  if(wg){
    // 有合成窗景時直接換掉底圖，避免與舊剪影重疊；沒有才退回剪影。
    wg.classList.toggle('show',!!threat && !ghostWin);
    const core=wg.querySelector('.wg-shape');
    if(core){
      core.style.display=ghostWin?'none':'';
      if(core.style.display!=='none' && threat){
        const profile=GHOSTS[threat.type]||GHOSTS.institution;
        core.className=`wg-shape shape-${profile.shape}`;
        core.style.background=`radial-gradient(ellipse at 50% 35%, ${profile.color}cc, rgba(92,108,124,.34) 55%, transparent 76%)`;
      }
    }
  }
  syncWindowView();
  if(wf) wf.setAttribute('opacity', S.ward?'.8':'0');
}

/* ============ camera / floorplan ============ */
/* 我早前生成的鬼影圖仍保留在 assets（包括猙獰貼鏡頭那張），但沒有接入遊戲。
   CCTV 有鬼時用 Ghost Expansion 的調色合成圖；無鬼時用作者原圖。 */
const CCTV_FEEDS = {
  empty: 'assets/cctv-empty.jpg'
};
function ghostImageId(g){
  return (GHOST_TYPE_AUDIO_ID[g && g.type] || (g && g.type));
}
function ghostCctvImage(g, roomIndex){
  if(!g || roomIndex==null) return null;
  const room=((GHOST_CCTV_IMAGES[cctvKey()]||{})[roomIndex]) || {};
  const id=ghostImageId(g);
  const candidates=[id,'wanderer-01','wanderer-02','wanderer-03','japanese-soldier',
    'murray-washroom-ghost','highstreet-former-patient','highstreet-footless-priest','wahfu-child','wahfu-water-ghost'];
  for(const c of candidates){ if(room[c]) return room[c]; }
  return null;
}
function ghostWindowImage(g, pose){
  if(!g) return null;
  const nightMap=GHOST_WINDOW_IMAGES[cctvKey()]||{};
  const id=ghostImageId(g);
  const candidates=[id,'wanderer-01','wanderer-02','wanderer-03','japanese-soldier',
    'murray-washroom-ghost','highstreet-former-patient','highstreet-footless-priest','wahfu-child','wahfu-water-ghost'];
  for(const c of candidates){
    const map=nightMap[c];
    if(map) return map[pose] || map.close || map.standing || null;
  }
  return null;
}
/* 無鬼版：作者提供的原圖，按樓宇／房間一一對應 */
const CCTV_ROOM_FEEDS = {
  murray:     ['01-washroom.png','02-office-1.png','03-elevator.png','04-office-2.png','05-veranda.png'],
  highstreet: ['01-bedroom.png','02-arcade.png','03-living-room.png','04-staff-room.png','05-dining-room.png','06-bathroom.png','07-office.png','08-stairs.png'],
  wahfu:      ['01-waterfall-bay.png','02-wah-ching.png','03-wah-shun.png','04-bus-stop.png','05-wah-tsui.png','06-wah-king.png','07-wah-tai.png','08-wah-cheong.png','09-wah-on.png'],
  tutorial:   ['01-room-1.png','02-room-2.png']
};
const WINDOW_VIEWS = {
  1:'assets/window-view-murray.png',
  2:'assets/window-view-highstreet.png',
  3:'assets/window-view-wahfu.png'
};
function cctvKey(){ return S && S.tutorial ? 'tutorial' : (({1:'murray',2:'highstreet',3:'wahfu'})[S&&S.night] || 'murray'); }
function cctvRoomFeed(i){
  const key=cctvKey(), file=CCTV_ROOM_FEEDS[key][i];
  return file ? `assets/cctv/${key}/${file}` : CCTV_FEEDS.empty;
}
function cctvSecurityFeed(){
  return S && S.tutorial ? 'assets/cctv/tutorial/security.png' : CCTV_FEEDS.empty;
}
function syncWindowView(){
  const el=$('scene-window'); if(!el) return;
  const threat=S && S.ghosts.find(g=>g.mode==='atdoor' && g.mode!=='blocked');
  const ghostSrc=threat ? ghostWindowImage(threat,'close') : null;
  const src=ghostSrc || WINDOW_VIEWS[S&&S.night] || WINDOW_VIEWS[1];
  if(el.dataset.key!==src){ el.dataset.key=src; el.src=src; }
}
function cctvFeedFor(g, roomIndex){
  if(g && roomIndex!=null){
    const ghostImg=ghostCctvImage(g, roomIndex);
    if(ghostImg) return ghostImg;
  }
  return roomIndex==null ? CCTV_FEEDS.empty : cctvRoomFeed(roomIndex);
}
function toggleMonitor() {
  S.monitorOn = !S.monitorOn;
  if (S.monitorOn && S.tutorial) spawnTutorialGhost();
  syncDeviceUI(); renderFloorplan(); renderViewport(); renderMonitor();
  toast(S.monitorOn
    ? (freePower() ? '左側監控展開 · 不扣電' : '左側監控展開 · 電量下降中')
    : '左側監控收起 · 主場景左邊露出 · 不耗電', S.monitorOn && !freePower() ? 'warn' : '');
  tutorialAction(S.monitorOn ? 'cam-on' : 'cam-off');
}
function toggleComputer() {
  S.computerOn = !S.computerOn;
  syncDeviceUI(); renderMonitor();
  const mult=(S.monitorOn&&S.computerOn)?`×${DEVICE_MULT_BOTH}`:(S.computerOn?`×${DEVICE_MULT_SINGLE}`:'');
  toast(S.computerOn
    ? (freePower() ? '右側電腦展開 · 不扣電' : `右側電腦展開 · 耗電 ${mult}`)
    : '右側電腦收起 · 主場景右邊露出 · 監控不受影響');
  tutorialAction(S.computerOn ? 'comp-on' : 'comp-off');
}
function ghostRoom(g){
  const name=g.path[Math.min(g.roomIdx,g.path.length-1)];
  return name==='保安室'?securityIndex():Math.max(0,roomsNow().indexOf(name));
}
function renderFloorplan() {
  const host=$('floorplan'); if(!host) return;
  const img=$('floorplan-img'), hot=$('fp-hotspots'); if(!img||!hot) return;
  const L=layout(), sec=securityIndex();
  if(img.dataset.key!==L.img){ img.dataset.key=L.img; img.src=L.img; }
  const paint=()=>{
    const hr=host.getBoundingClientRect(), ir=img.getBoundingClientRect();
    if(!ir.width||!ir.height||!img.naturalWidth||!img.naturalHeight) return;
    // object-fit:contain 的 img 元素框不等於實際繪出的影像範圍，熱區要對齊實際影像
    const imgAR=img.naturalWidth/img.naturalHeight, boxAR=ir.width/ir.height;
    let w=ir.width, h=ir.height, ox=0, oy=0;
    if(boxAR>imgAR){ h=ir.height; w=h*imgAR; ox=(ir.width-w)/2; }
    else { w=ir.width; h=w/imgAR; oy=(ir.height-h)/2; }
    hot.style.left=(ir.left-hr.left+ox)+'px';
    hot.style.top=(ir.top-hr.top+oy)+'px';
    hot.style.width=w+'px';
    hot.style.height=h+'px';
    const live=S.ghosts.filter(g=>g.mode!=='blocked');
    const dot=(i)=>{
      const here=live.filter(g=>ghostRoom(g)===i);
      if(!here.length) return '';
      const danger=here.some(g=>g.mode==='atdoor');
      return `<span class="fp-dot${danger?' danger':''}"${here.length>1?` data-n="${here.length}"`:''}></span>`;
    };
    let html='';
    L.cells.forEach((c,i)=>{
      if(i===sec){
        html+=`<div class="fp-security" style="left:${c.x*100}%;top:${c.y*100}%;width:${c.w*100}%;height:${c.h*100}%">${dot(i)}</div>`;
        return;
      }
      const cls=['fp-hot',S.selectedRoom===i?'selected':'',S.monitorOn?'on':''].filter(Boolean).join(' ');
      html+=`<button type="button" class="${cls}" data-room="${i}" aria-label="監控 ${i+1} · ${roomsNow()[i]||''}" style="left:${c.x*100}%;top:${c.y*100}%;width:${c.w*100}%;height:${c.h*100}%"><span class="fp-num">${i+1}</span>${dot(i)}</button>`;
    });
    hot.innerHTML=html;
    hot.querySelectorAll('.fp-hot').forEach(el=>el.addEventListener('click',()=>selectRoom(+el.dataset.room)));
  };
  if(img.complete && img.naturalWidth) paint(); else img.onload=paint;
}
function renderViewport() {
  const label=$('cv-label'), fig=$('cv-figure'), feed=$('cv-feed'), rec=$('cv-rec');
  if(!label||!fig) return;
  const setFeed=src=>{ if(feed) feed.style.setProperty('--feed-img',`url("${src}")`); };
  const hideFig=()=>{ fig.style.opacity='0'; fig.style.transform='scale(0)'; fig.className='cv-figure'; };
  if(rec){ rec.classList.remove('alert'); rec.textContent='● REC'; }
  if(!S.monitorOn){ label.textContent='監控關閉 · 點右上「開 / 關」才會看到影像'; label.className='cv-label'; setFeed(cctvRoomFeed(0)); hideFig(); return; }
  if(S.selectedRoom<0){ label.textContent='點平面圖上的房間 · 才會出現該房間的影像'; label.className='cv-label'; setFeed(cctvRoomFeed(0)); hideFig(); return; }
  const atSecurity=S.selectedRoom===securityIndex();
  const room=atSecurity?'保安室':roomsNow()[S.selectedRoom];
  const here=S.ghosts.filter(g=>g.mode!=='blocked'&&ghostRoom(g)===S.selectedRoom);
  const lead=here.sort((a,b)=>threatLevel(b)-threatLevel(a))[0];
  const status=!lead?'':atSecurity?' · 已到保安室'
    :(isWatched(lead)?' · 鏡頭正對著，但牠仍會移動':` · ⚠ 異動（${here.length}）`);
  label.textContent=`CAM ${S.selectedRoom+1} · ${room}`+status;
  label.className='cv-label'+(lead?' live':'');
  setFeed(atSecurity ? cctvSecurityFeed() : cctvFeedFor(lead, S.selectedRoom));
  hideFig();
}
function selectRoom(i) {
  if(i===securityIndex()) return;   // 保安室不是監控鏡頭，不可點擊
  S.selectedRoom=i;
  if(S.monitorOn && !freePower()) S.battery=Math.max(0,S.battery-0.4);
  renderFloorplan(); renderViewport(); updateHUD();
  tutorialAction('room');
}
function glitchMonitor(){ const b=$('monitor-body'); if(!b) return; b.classList.remove('glitch'); void b.offsetWidth; b.classList.add('glitch'); }
function showInterference(){
  const body=$('monitor-body'); if(!body) return;
  const old=$('interference-banner'); if(old) old.remove();
  const b=document.createElement('div'); b.id='interference-banner'; b.className='interference-banner';
  b.innerHTML='<span>▚ 訊號干擾</span> 文字可能失真 · 電量異常流失';
  body.prepend(b);
  setTimeout(()=>{ const x=$('interference-banner'); if(x) x.remove(); }, 1300);
}

/* ============ HUD ============ */
function updateHUD() {
  // 360 秒 = 12am → 6am，即每個遊戲小時 60 秒
  const gh = 12 + Math.floor(S.gameSeconds/60);
  const mins = Math.floor(S.gameSeconds%60);
  const disp = gh===12?'12':String(gh-12);
  $('hud-time').textContent = S.tutorial ? '教程' : `${disp}:${String(mins).padStart(2,'0')} AM`;
  $('battery-fill').style.width = S.battery+'%';
  $('battery-fill').classList.toggle('low', S.battery<25);
  $('battery-num').textContent = Math.round(S.battery)+'%';
  $('battery-num').style.color = S.battery<25?'var(--red)':'var(--green)';
  $('room-power-fill').style.width = S.battery+'%';
  $('room-power-fill').classList.toggle('low', S.battery<25);
  $('room-power-num').textContent = Math.round(S.battery)+'%';
  const mult = (S.monitorOn && S.computerOn) ? DEVICE_MULT_BOTH : ((S.monitorOn || S.computerOn) ? DEVICE_MULT_SINGLE : 1);
  const drains=[]; if(S.monitorOn)drains.push('監控'); if(S.computerOn)drains.push('電腦');
  $('room-usage').textContent = freePower()
    ? (drains.length ? drains.join('+')+' · 不扣電' : '— · 不扣電')
    : (drains.length ? drains.join('+')+' ×'+mult : '— ×1.0');
  $('hud-progress').textContent = `報告 ${completedThisNight().length}/${nightTaskTotal()}`;
  const c=ghostCounts(), ghEl=$('hud-ghosts');
  ghEl.textContent=`鬼 ${S.ghosts.length}${c.atdoor?` · ${c.atdoor} 在窗外`:c.invade?` · ${c.invade} 接近`:''}`;
  ghEl.style.display=S.ghosts.length?'':'none';
}
/* 任務總數＝該夜每一份檔案的來源判斷＋三個報告結論的網絡連線 */
function nightTaskTotal(n){
  const night=NIGHTS[(n||S.night)-1]; if(!night) return 0;
  return night.docs.length + night.report.length;
}
function allTaskTotal(){ return NIGHTS.reduce((a,n)=>a+nightTaskTotal(n.id),0); }
function validCompletedTotal(){
  const valid=new Set();
  NIGHTS.forEach(n=>{ n.docs.forEach(d=>valid.add(d.id+':classify')); n.report.forEach(c=>c.steps.forEach(s=>valid.add(s.id))); });
  return [...S.completed].filter(id=>valid.has(id)).length;
}
function completedThisNight(){
  const night=NIGHTS[S.night-1]; if(!night) return [];
  const ids=night.docs.map(d=>d.id+':classify');
  night.report.forEach(col=>col.steps.forEach(st=>ids.push(st.id)));
  return ids.filter(id=>S.completed.has(id));
}

/* ============ research rendering ============ */
/* v2.4.8：地圖任務搬進「網絡」分頁，所以除了教程夜之外不再有獨立的地圖分頁。
   文字分頁保留（作者要求「先不要刪除文字分頁」）。 */
function renderTabs(){
  const keepMap=!!S.tutorial;
  if(!keepMap && S.currentTab==='map') S.currentTab='network';
  document.querySelectorAll('.tab').forEach(t=>{
    const isMap=t.dataset.tab==='map';
    t.classList.toggle('hidden', isMap && !keepMap);
    t.classList.toggle('active', t.dataset.tab===S.currentTab);
  });
}
function renderMonitor() {
  const body=$('monitor-body'); if(!body) return;
  if(!S.tutorial && S.currentTab==='map') S.currentTab='network';
  if (!S.computerOn) { body.innerHTML='<div class="mb-h">電腦已關閉</div><p>點右上「開 / 關」重新開啟。關閉時不耗電。</p>'; return; }
  if (S.battery<=0) { body.innerHTML='<div class="mb-h">電量不足</div><p>畫面關閉。等待電量回復。</p>'; return; }
  const night=NIGHTS[S.night-1]; if(!night){ body.innerHTML='<p>無資料。</p>'; return; }
  switch(S.currentTab){
    case 'report': renderReport(body,night); break;
    case 'files': renderFiles(body,night); break;
    case 'map': renderMap(body,night); break;
    case 'text': renderText(body,night); break;
    case 'network': renderNetwork(body,night); break;
  }
  setStatus(`系統就緒 · ${S.currentTab} · 已完成 ${completedThisNight().length}/${nightTaskTotal()}`);
}
function setStatus(t){ $('monitor-status').textContent=t; }

function docLinks(doc){
  if(!doc.links || !doc.links.length) return '';
  return `<div class="doc-links"><span>回查出處</span>${doc.links.map(([label,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')}</div>`;
}
function clippingHTML(c){
  if(!c) return '';
  let inner='';
  if(c.kind==='image') inner=`<img class="clip-img" src="${c.src}" alt="${c.paper} ${c.date} 剪報影像" loading="lazy">`;
  else inner=`<div class="clip-lines">${(c.lines||[]).map(l=>`<p>${l}</p>`).join('')}</div>`;
  return `<figure class="clipping ${c.kind==='image'?'clip-photo':'clip-transcript'}">
    <div class="clip-mast">${c.paper}<span>${c.date}</span></div>
    <h5 class="clip-headline">${c.headline}</h5>
    ${inner}
    <figcaption>${c.caption||''}</figcaption>
  </figure>`;
}
/* H02 影片轉錄：按時間軸分段，可摺疊全文；關鍵詞可直接點作答 */
function transcriptHTML(doc){
  if(!doc.transcript || !doc.transcript.length) return '';
  const rows=doc.transcript.map((s,i)=>`<div class="tr-seg${i>2?' tr-extra':''}">
    <div class="tr-time"><span class="tr-tag">${s.tag}</span><b>${s.t}</b></div><p>${s.text}</p></div>`).join('');
  return `<section class="transcript-box"><h5 class="tr-title">影片文字轉錄 · H02</h5>
    <div class="tr-scroll">${rows}</div>
    ${doc.transcript.length>3?'<button class="tr-more" id="tr-more">＋ 展開全部段落（'+doc.transcript.length+' 段）</button>':''}</section>`;
}
function docHeaderHTML(doc){
  return `<div class="doc-brief">${doc.brief||''}</div>
    ${doc.view?`<div class="doc-view">${doc.view}</div>`:''}`;
}
/* 標黃字句可直接點：按文本分析詞表找出最長相符詞，接到對應的文本步驟 */
function keywordFromText(txt){
  const words=new Set();
  NIGHTS.forEach(n=>{
    n.textAnalysis.words.forEach(w=>words.add(w.w));
    n.docs.forEach(d=>(d.keywords||[]).forEach(k=>words.add(k)));
  });
  let best='';
  words.forEach(w=>{ if(w && txt.includes(w) && w.length>best.length) best=w; });
  if(!best && txt.includes('超度') && words.has('超渡')) best='超渡';
  const clean=txt.replace(/\s+/g,'');
  return best || (clean.length>18 ? clean.slice(0,18)+'…' : clean);
}
function markHighlights(html){
  return String(html||'').replace(/<span class="hl">([\s\S]*?)<\/span>/g,(_,inner)=>{
    const txt=inner.replace(/<[^>]*>/g,'').trim();
    const kw=keywordFromText(txt).replace(/"/g,'&quot;');
    return `<span class="hl" role="button" tabindex="0" data-kw="${kw}">${inner}</span>`;
  });
}
/* 原件節錄：標題、內文、標黃重點、剪報圖版、論壇／群組留言 */
function articleSectionHTML(a,index){
  const clips=(a.clips||[]).map(c=>`<figure class="art-clip"><img src="${c.src}" alt="${c.caption}" loading="lazy"><figcaption>${c.caption}</figcaption></figure>`).join('');
  const paras=(a.paras||[]).map(p=>`<p>${markHighlights(p)}</p>`).join('');
  const thread=(a.thread||[]).map(t=>`<div class="forum-post${t.replyTo?' forum-reply':''}">
    <div class="fp-avatar">${t.user.charAt(0)}</div>
    <div class="fp-main"><div class="fp-meta"><b>${t.user}</b>${t.role?`<span class="fp-role">${t.role}</span>`:''}<span class="fp-time">${t.time}</span></div>
    ${t.replyTo?`<div class="fp-quote">↳ 回覆 ${t.replyTo}</div>`:''}
    <div class="fp-text">${markHighlights(t.text)}</div></div></div>`).join('');
  return `<section class="doc-article art-${a.kind||'text'}${index?' art-report-part':''}">
    <div class="art-label">${a.label||'原件節錄'}${a.date?' · '+a.date:''}</div>
    ${a.translation?'<div class="art-trans">語譯版本 · 原文請參考出處連結</div>':''}
    <div class="art-grid${clips?'':' art-grid-full'}"><div class="art-main">
      <h5 class="art-headline">${markHighlights((a.headline||[]).join('<br>'))}</h5>
      ${a.lead?`<p class="art-lead">${markHighlights(a.lead)}</p>`:''}
      <div class="art-paras">${paras}</div>
      ${a.key?`<div class="art-key"><span class="art-key-label">重點節錄 · 已標黃</span><p>${markHighlights(a.key)}</p></div>`:''}
      ${thread?`<div class="forum-thread"><div class="ft-title">留言節錄 · ${a.thread.length} 條</div>${thread}</div>`:''}
      ${a.note?`<div class="art-note">${markHighlights(a.note)}</div>`:''}
    </div>${clips?`<aside class="art-side">${clips}</aside>`:''}</div>
  </section>`;
}
function articleHTML(doc){
  const a=(typeof ARTICLES!=='undefined') ? ARTICLES[doc.id] : null;
  if(!a) return '';
  if((a.reports||[]).length) return a.reports.map((r,i)=>articleSectionHTML(r,i)).join('');
  return articleSectionHTML(a,0);
}
/* 檔案內即時分類：取代獨立的「分類」分頁 */
function acceptedSources(doc){
  const raw=(doc.source||'').split(/[／、,]/).map(s=>s.trim()).filter(Boolean);
  const alias={'保障':'報章','官方':'官方論述','口述':'個人回憶','倡議':'團體倡議','學術':'考證研究'};
  const out=[];
  raw.forEach(s=>{ const v=alias[s]||s; if(SOURCE_TYPES.includes(v)&&!out.includes(v)) out.push(v); });
  return out.length?out:['官方論述'];
}
function classifyBlock(doc){
  const done=S.docClassified.has(doc.id);
  const total=NIGHTS.reduce((n,x)=>n+x.docs.length,0);
  return `<div class="doc-classify" id="doc-classify">
    <div class="dc-h">來源判斷 <small>已分類 ${S.docClassified.size}/${total}</small></div>
    <div class="dc-opts">${SOURCE_TYPES.map(t=>`<button type="button" class="dc-opt ${done?'done':''}" data-type="${t}">${t}</button>`).join('')}</div>
    <div class="dc-fb" id="dc-fb">${done?`✓ 已歸類：${acceptedSources(doc).join('／')}`:''}</div>
  </div>`;
}
function bindClassify(scope,doc){
  scope.querySelectorAll('.dc-opt').forEach(b=>b.onclick=()=>judgeSource(doc,b.dataset.type,scope));
}
/* 把檔案內的互動（轉錄展開、標黃字句、關鍵詞、分類）接到同一行為 */
function bindDocInteractions(scope, doc, onBack, allowClassify){
  const back=scope.querySelector('#doc-back'); if(back) back.onclick=onBack;
  const trMore=scope.querySelector('#tr-more'); if(trMore) trMore.onclick=()=>{
    scope.querySelectorAll('.tr-extra').forEach(x=>x.classList.add('show')); trMore.remove();
  };
  scope.querySelectorAll('.kw').forEach(k=>k.onclick=()=>onKeyword(k.dataset.kw));
  scope.querySelectorAll('.hl').forEach(k=>{
    const fire=()=>{ if(allowClassify) onKeyword(k.dataset.kw); else toast(`已標記「${k.dataset.kw}」· 檔案庫唯讀`); };
    k.onclick=fire;
    k.onkeydown=e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fire(); } };
  });
  if(allowClassify && doc) bindClassify(scope,doc);
}
function renderFiles(body,night) {
  if (S.activeDoc && S.activeDoc.startsWith('src:')) {
    const src=night.sourceIndex.find(x=>x.id===S.activeDoc.slice(4));
    const urls=[src.url,src.url2,src.url3].filter(Boolean);
    body.innerHTML=`<div class="back-link" id="doc-back">‹ 返回來源索引</div>
      <div class="source-card"><div class="source-code">${src.id}</div><h4>${src.title}</h4>
      <div class="source-tier">${src.tier}</div><p>這是一條可回查的來源。開啟原連結核對報名／日期／版次，不要把轉述當成原刊。</p>
      ${src.note?`<p class="src-note">${src.note}</p>`:''}
      ${urls.map((u,i)=>`<a href="${u}" target="_blank" rel="noopener noreferrer">開啟原始資料${urls.length>1?`（${i+1}）`:''} ↗</a>`).join('')}</div>`;
    $('doc-back').onclick=()=>{ S.activeDoc=null; renderMonitor(); };
    return;
  }
  if (S.activeDoc) {
    const doc=night.docs.find(d=>d.id===S.activeDoc);
    body.innerHTML=`<div class="back-link" id="doc-back">‹ 返回檔案列表</div>
      <div class="doc-reader"><h4>${doc.title}</h4><div class="docdate">${doc.date} · 來源類型：${doc.source} · 證據狀態：${doc.status}</div>
      ${docHeaderHTML(doc)}
      ${articleHTML(doc)}
      ${classifyBlock(doc)}
      <div class="tag-row">${docTagHTML(doc.id)}</div>
      ${clippingHTML(doc.clipping)}${transcriptHTML(doc)}${doc.body}${docLinks(doc)}</div>`;
    bindDocInteractions(body,doc,()=>{ S.activeDoc=null; renderMonitor(); },true);
    return;
  }
  const shown=night.docs.filter(d=>S.docFilter==='全部'||docTags(d.id)[0]===S.docFilter);
  body.innerHTML=`<div class="mb-h">檔案列表 · 第${['一','二','三'][S.night-1]}夜</div>
    <div class="mb-sub">${night.objective}</div>
    <div class="list-label">依來源性質篩選 · ${night.docs.length} 份</div>
    <div class="doc-filters">${DOC_CATEGORIES.map(c=>`<button class="doc-filter ${S.docFilter===c?'active':''}" data-cat="${c}">${c}</button>`).join('')}</div>
    <div class="doc-list">${shown.map(d=>`<div class="doc-item${S.docClassified.has(d.id)?' classified':''}" data-id="${d.id}"><span class="status">${d.status}</span><div class="dt">${S.docClassified.has(d.id)?'<span class="doc-done">✓ 已完成來源判斷</span>':''}${d.clipping||d.transcript?'▤ ':''}${d.title}</div><div class="dp">${d.brief||''}</div><div class="dm">${d.date} · ${d.source}</div>${docTagHTML(d.id)}</div>`).join('')}</div>
    <div class="list-label">來源索引 · ${night.sourceIndex.length} 條</div>
    <div class="src-index">${night.sourceIndex.map(x=>`<div class="src-chip" data-src="${x.id}"><b>${x.id}</b><span>${x.title}</span><small>${x.tier}</small></div>`).join('')}</div>`;
  body.querySelectorAll('.doc-filter').forEach(b=>b.onclick=()=>{ S.docFilter=b.dataset.cat; renderMonitor(); });
  body.querySelectorAll('.doc-item').forEach(it=>it.onclick=()=>{
    S.activeDoc=it.dataset.id; renderMonitor(); tutorialAction('doc');
  });
  body.querySelectorAll('.src-chip').forEach(it=>it.onclick=()=>{ S.activeDoc='src:'+it.dataset.src; renderMonitor(); });
}
function docTags(id){ return DOC_TAGS[id] || ['其他','—']; }
function docTagHTML(id){
  const [cat,theme]=docTags(id);
  return `<div class="tag-row"><span class="tag cat">${cat}</span><span class="tag theme">${theme}</span></div>`;
}
function onKeyword(kw) {
  [...document.querySelectorAll('.hl')].filter(k=>k.dataset.kw===kw).forEach(k=>k.classList.add('found'));
  const w=S && NIGHTS[S.night-1] ? NIGHTS[S.night-1].textAnalysis.words.find(x=>x.w===kw) : null;
  toast(w?`已標記「${kw}」：詞頻 ${w.n} 次`:`已標記「${kw}」`);
}
/* 來源判斷：固定在每份檔案底部，不需任何東西觸發 */
function judgeSource(doc,type,scope){
  const ok=acceptedSources(doc).includes(type);
  const fb=scope.querySelector('#dc-fb'); if(!fb) return;
  if(ok){
    const first=!S.docClassified.has(doc.id);
    if(first) S.docClassified.add(doc.id); else persist();
    SFX.good(); fb.className='dc-fb ok';
    fb.textContent=`✓ 正確：${doc.title.split('｜')[0]} 屬 ${type}。`;
    scope.querySelectorAll('.dc-opt').forEach(x=>x.classList.add('done'));
    if(first){
      setTimeout(()=>completeTask(doc.id+':classify','來源判斷正確'),850);
      // v2.5.0 教程第 5 步：完成第一份檔案的來源判斷才前進
      tutorialAction('source');
    }
  } else {
    SFX.bad(); fb.className='dc-fb err';
    fb.textContent=`✕ 再看「回查出處」：這份比較接近 ${acceptedSources(doc).join('／')}。`;
  }
}
function renderReport(body,night) {
  const done=completedThisNight().length;
  let html=`<div class="mb-h">調查報告 · 第${['一','二','三'][S.night-1]}夜</div>
    <div class="report-obj"><strong>調查目標：</strong>${night.objective}<br><strong>恐懼：</strong>${night.fear||night.learning}</div>
    <div class="report-grid">`;
  night.report.forEach((col,ci)=>{
    html+=`<div class="report-col"><h4>結論 ${ci+1}<br>${col.title}</h4>`;
    if(col.note) html+=`<div class="report-note">${col.note}</div>`;
    col.steps.forEach(st=>{
      const ok=S.completed.has(st.id);
      html+=`<div class="step ${ok?'done':''}"><div class="step-type network">網絡步驟</div>
        <div class="step-desc">${st.desc}</div><div class="step-status">${ok?'✓ 已完成':'○ 待完成 — 到「網絡」分頁連線'}</div></div>`;
    });
    html+='</div>';
  });
  html+=`</div><div class="mb-sub" style="margin-top:14px">進度 ${done}/${nightTaskTotal()} · ${freePower()?'此模式不扣電量，亦不回電。':`來源判斷全數完成 +${SOURCE_CLASS_BONUS}%，每題網絡 +${NETWORK_BONUS}%（每晚最多 +${SOURCE_CLASS_BONUS+NETWORK_BONUS*3}%）；一到 6am 就結算。`}</div>`;
  body.innerHTML=html;
}
/* ============ 教程夜 · 港島鬼故事地圖 ============
   只取 ANTH3323 的「鬼故事地圖」與四種標記符號：美利樓／高街／華富邨／其他鬼故地點。
   v2.5.4：底圖改用 ANTH3323 網站的 HKMS 深色底圖「單張靜態圖片」
   （assets/ghost-map/hkms-basemap.png，1600×800），不再手繪島形。
   下面的經緯度是該截圖當時 map.fitBounds 後的可視範圍（WGS84），
   直接把座標線性換算成百分比疊 pin；遊戲本身不載入任何外部地圖服務、圖磚或 API key。 */
const GM_W=1000, GM_H=500;
const GM_LON0=114.04769897460939, GM_LON1=114.32235717773439;
const GM_LAT0=22.191378697035706, GM_LAT1=22.318477834947377;
const GM_LEGEND=[['murray','美利樓'],['high','高街'],['wahfu','華富邨'],['skull','其他鬼故地點']];
const GM_TASKS=['murray','high','wahfu'];
function gmEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function gmPlaces(){ return (typeof GHOST_MAP_PLACES!=='undefined') ? GHOST_MAP_PLACES : []; }
function gmTargetHint(){
  const t=TUTORIAL_LOCATIONS.filter(r=>r.target);
  const got=t.filter(r=>S.tutorialLocs.has(r.id)).length;
  return `接下來三晚的任務目標：<strong>${t.map(r=>r.name).join(' · ')}</strong><br>已認 ${got} / 3（點地圖上的大圓點）`;
}
/* 標記密集時用等距螺旋找最近的空位，並在原本座標留下細引線 */
function gmLayout(){
  const offs=[[0,0]];
  for(let r=1;r<=7;r++) for(let k=0;k<16;k++){
    const a=k/16*Math.PI*2;
    offs.push([Math.round(Math.cos(a)*r*21),Math.round(Math.sin(a)*r*15)]);
  }
  const pts=gmPlaces().map(p=>({ p,
    ax:(p.lon-GM_LON0)/(GM_LON1-GM_LON0)*GM_W,
    ay:(GM_LAT1-p.lat)/(GM_LAT1-GM_LAT0)*GM_H }));
  const placed=[];
  pts.slice().sort((a,b)=>((b.p.task?1:0)-(a.p.task?1:0))||(a.ax-b.ax)).forEach(o=>{
    let x=o.ax,y=o.ay;
    for(const [dx,dy] of offs){
      const nx=o.ax+dx, ny=o.ay+dy;
      if(nx<20||nx>GM_W-20||ny<20||ny>GM_H-10) continue;
      if(!placed.some(q=>Math.abs(q[0]-nx)<27 && Math.abs(q[1]-ny)<29)){ x=nx;y=ny;break; }
    }
    placed.push([x,y]); o.x=x; o.y=y;
  });
  return pts;
}
/* 底圖：單張 HKMS 靜態圖片；SVG 只剩「原座標 → 避讓後 pin」的細引線，沒有任何手繪地形。 */
function gmBaseHTML(pts){
  const leaders=pts.filter(o=>Math.hypot(o.x-o.ax,o.y-o.ay)>8).map(o=>
    `<line class="gm-leader" x1="${o.ax.toFixed(1)}" y1="${o.ay.toFixed(1)}" x2="${o.x.toFixed(1)}" y2="${o.y.toFixed(1)}"/>`+
    `<circle class="gm-anchor" cx="${o.ax.toFixed(1)}" cy="${o.ay.toFixed(1)}" r="2.1"/>`).join('');
  return `<img class="gm-photo" src="assets/ghost-map/hkms-basemap.png" alt="港島 HKMS 底圖" draggable="false">`+
    `<svg class="gm-base" viewBox="0 0 ${GM_W} ${GM_H}" preserveAspectRatio="none" aria-hidden="true"><g class="gm-leaders">${leaders}</g></svg>`+
    `<div class="gm-credit">WGS84 ${GM_LAT0.toFixed(3)}–${GM_LAT1.toFixed(3)}°N · ${GM_LON0.toFixed(3)}–${GM_LON1.toFixed(3)}°E　｜　底圖：香港地政總署 HKMS · ANTH3323 提供</div>`;
}
function gmPinsHTML(pts){
  return `<div class="gm-pins">${pts.map(o=>{
    const p=o.p, done=!!(p.task && S.tutorialLocs.has(p.task));
    return `<button type="button" class="gm-pin gm-pin-${p.icon} ${p.task?'is-target':''} ${done?'is-done':''} ${S.ghostMapSel===p.id?'is-selected':''}"
      style="left:${(o.x/GM_W*100).toFixed(3)}%;top:${(o.y/GM_H*100).toFixed(3)}%"
      data-gm="${p.id}" title="${gmEsc(p.name)}" aria-label="${gmEsc(p.name)}"><img src="assets/ghost-map/${p.icon}.png" alt="" draggable="false">${done?'<span class="gm-tick">✓</span>':''}</button>`;
  }).join('')}</div>`;
}
/* 資訊卡：中文名／英文名／地區 · 地點／分類／故事簡介；同地點多則故事可翻頁 */
function gmCardHTML(){
  const p=gmPlaces().find(x=>x.id===S.ghostMapSel);
  if(!p) return '';
  const i=Math.max(0,Math.min(S.ghostMapStory||0,p.stories.length-1)), st=p.stories[i];
  const col=GHOST_MAP_THEME_COLORS[p.theme]||'#8c9189';
  return `<div class="gm-card" style="--gm-accent:${col}">
    <div class="gm-card-top"><span class="gm-theme"><i></i>${gmEsc(p.theme)}</span><button type="button" class="gm-close" data-gm-close="1" aria-label="關閉">✕</button></div>
    <div class="gm-name">${gmEsc(p.name)}</div>
    <div class="gm-en">${gmEsc(p.en)}</div>
    <div class="gm-place">${gmEsc(p.district)} · ${gmEsc(p.area)}</div>
    <div class="gm-coord">${p.lat.toFixed(4)}°N · ${p.lon.toFixed(4)}°E</div>
    <p class="gm-brief">${gmEsc(st.brief)}</p>
    ${p.stories.length>1?`<div class="gm-pager"><button type="button" data-gm-step="-1" ${i===0?'disabled':''}>‹</button><span>${i+1} / ${p.stories.length} 則</span><button type="button" data-gm-step="1" ${i===p.stories.length-1?'disabled':''}>›</button></div>`:''}
  </div>`;
}
function gmPlaceCard(card,o,mapEl){
  const w=mapEl.clientWidth, h=mapEl.clientHeight;
  const px=o.x/GM_W*w, py=o.y/GM_H*h;
  const cw=card.offsetWidth||290, ch=card.offsetHeight||210;
  let left=px+18; if(left+cw>w-8) left=px-cw-18; if(left<8) left=8;
  let top=py-ch-14; if(top<8) top=py+18; if(top+ch>h-8) top=Math.max(8,h-ch-8);
  card.style.left=left+'px'; card.style.top=top+'px';
}
function gmRefreshCard(body){
  const slot=body.querySelector('#gm-card-slot'), mapEl=body.querySelector('.ghost-map');
  if(!slot||!mapEl) return;
  slot.innerHTML=gmCardHTML();
  const card=slot.querySelector('.gm-card');
  if(card && S.ghostMapSel){
    const o=gmLayout().find(q=>q.p.id===S.ghostMapSel);
    if(o) gmPlaceCard(card,o,mapEl);
  }
  slot.querySelectorAll('[data-gm-step]').forEach(b=>b.onclick=()=>{
    S.ghostMapStory=(S.ghostMapStory||0)+(+b.dataset.gmStep); gmRefreshCard(body);
  });
  const c=slot.querySelector('[data-gm-close]');
  if(c) c.onclick=()=>{
    S.ghostMapSel=null; S.ghostMapStory=0; gmRefreshCard(body);
    body.querySelectorAll('.gm-pin.is-selected').forEach(x=>x.classList.remove('is-selected'));
  };
}
function renderMap(body,night) {
  if (S.tutorial && !night.map) {
    const pts=gmLayout();
    let html=`<div class="mb-h">港島鬼故事地圖 · 教程夜：港島總覽</div>
      <div class="tut-target-hint">${gmTargetHint()}</div>
      <div class="ghost-map" id="gm-map">${gmBaseHTML(pts)}${gmPinsHTML(pts)}<div class="gm-legend">${GM_LEGEND.map(([ic,label])=>`<span class="gm-legend-item"><img src="assets/ghost-map/${ic}.png" alt="">${label}</span>`).join('')}</div><div class="gm-card-slot" id="gm-card-slot"></div></div>
      <div class="map-hint">任務地圖：先點三個目標。其他地點是港島鬼故例子，點了可看檔案卡。</div>`;
    body.innerHTML=html;
    body.querySelectorAll('.gm-pin').forEach(b=>b.onclick=()=>{
      const p=gmPlaces().find(x=>x.id===b.dataset.gm); if(!p) return;
      S.ghostMapSel=p.id; S.ghostMapStory=0;
      body.querySelectorAll('.gm-pin.is-selected').forEach(x=>x.classList.remove('is-selected'));
      b.classList.add('is-selected');
      if(p.task && !S.tutorialLocs.has(p.task)){
        S.tutorialLocs.add(p.task); b.classList.add('is-done');
        if(!b.querySelector('.gm-tick')) b.insertAdjacentHTML('beforeend','<span class="gm-tick">✓</span>');
        const h=body.querySelector('.tut-target-hint'); if(h) h.innerHTML=gmTargetHint();
      }
      SFX.good(); gmRefreshCard(body);
      if(GM_TASKS.every(k=>S.tutorialLocs.has(k))) tutorialAction('maploc');
    });
    gmRefreshCard(body);
    return;
  }
  if(!night.map){ body.innerHTML=`<div class="mb-h">地圖</div><p>本夜沒有地圖任務。第三夜的地圖資料可在檔案庫查閱。</p>`; return; }
  const mapCfg = night.map;
  const layers=mapCfg.layers;
  let html=`<div class="mb-h">QGIS 示意的圖 · ${night.name}</div>
    <div class="layer-switch">${layers.map((l,i)=>`<button class="layer-btn ${i===S.mapLayer?'active':''}" data-li="${i}">${l}</button>`).join('')}</div>
    <div class="map-canvas"><svg viewBox="0 0 600 380" preserveAspectRatio="xMidYMid meet"><rect width="600" height="380" fill="#08120d"/>`;
  if(S.mapLayer===0) html+=`<path d="M60 60 Q200 20 340 80 T560 120 L540 300 Q360 350 180 320 T60 240 Z" fill="#12221c" stroke="#2c5642"/><text x="300" y="200" fill="#3f6b55" font-size="14" text-anchor="middle">歷史地形（原型示意）</text>`;
  else if(S.mapLayer===1) html+=`<path d="M60 60 Q200 20 340 80 T560 120 L540 300 Q360 350 180 320 T60 240 Z" fill="#101d18" stroke="#2c5642"/><text x="300" y="200" fill="#3f6b55" font-size="14" text-anchor="middle">今日屋邨（原型示意）</text>`;
  else html+=`<path d="M60 60 Q200 20 340 80 T560 120 L540 300 Q360 350 180 320 T60 240 Z" fill="#0d1c22" stroke="#2c4b56"/><text x="300" y="200" fill="#3a5c6a" font-size="14" text-anchor="middle">資料支持範圍（原型示意）</text>`;
  mapCfg.regions.forEach(r=>{
    const x=r.x*560+20, y=r.y*340+20;
    html+=`<g class="map-region ${S.selectedRegion===r.id?'selected':''}" data-rid="${r.id}"><rect x="${x-52}" y="${y-20}" width="104" height="40" rx="3"/><text x="${x}" y="${y+4}">${r.label}</text></g>`;
  });
  html+='</svg></div>';
  html+=`<div class="map-hint">提示：先切換圖層，再點選地塊。這是原型示意圖，非正式 QGIS 輸出；範圍按 W02 剪報與 W05 考證判斷。</div>`;
  body.innerHTML=html;
  body.querySelectorAll('.layer-btn[data-li]').forEach(b=>b.onclick=()=>{ S.mapLayer=+b.dataset.li; renderMonitor(); });
  body.querySelectorAll('.map-region').forEach(g=>g.onclick=()=>{
    S.selectedRegion=g.dataset.rid; renderMonitor();
    toast('地圖只作參考，不計任務；任務只計來源判斷與網絡連線。');
  });
}
function renderText(body,night) {
  const ta=night.textAnalysis, max=Math.max(...ta.words.map(w=>w.n));
  let html=`<div class="mb-h">文本分析 · 詞頻與上下文</div>
    <div class="mb-sub">Voyant 式詞頻／VOSviewer 式聚類（原型示意）· 電腦開著就耗電</div>
    <div class="freq-list">${ta.words.map(w=>`<div class="freq-row" data-w="${w.w}"><span class="fw">${w.w}</span><div class="freq-bar" style="width:${Math.max(7,Math.round((w.n/max)*100))}%"></div><span class="fc">${w.n}</span></div>`).join('')}</div>
    <div class="cluster-view">${ta.clusters.map(c=>`<div class="cluster-bubble" style="width:${Math.round(Math.sqrt(c.size)*13)}px;height:${Math.round(Math.sqrt(c.size)*13)}px" data-ct="${c.target}"><div>${c.name}<br><small>${c.words}</small></div></div>`).join('')}</div>
    <div id="ctx-area"></div>`;
  body.innerHTML=html;
  body.querySelectorAll('.freq-row').forEach(r=>r.onclick=()=>{
    const w=ta.words.find(x=>x.w===r.dataset.w), area=$('ctx-area');
    area.innerHTML=`<div class="context-box"><div class="ctx-h">「${w.w}」的上下文 · ${w.n} 次</div>${w.ctx.map(c=>`<p>· ${c}</p>`).join('')}</div>`;
    area.querySelectorAll('.kw').forEach(k=>k.onclick=()=>onKeyword(k.dataset.kw));
    tutorialAction('word');
  });
  body.querySelectorAll('.cluster-bubble').forEach(b=>b.onclick=()=>{
    const w=ta.words.find(x=>x.w===b.dataset.ct); if(!w) return;
    const area=$('ctx-area');
    area.innerHTML=`<div class="context-box"><div class="ctx-h">詞群聚焦 ·「${w.w}」 · 詞頻 ${w.n}</div>${w.ctx.map(c=>`<p>· ${c}</p>`).join('')}</div>`;
    area.querySelectorAll('.kw').forEach(k=>k.onclick=()=>onKeyword(k.dataset.kw));
    tutorialAction('word');
  });
}
/* 作者答案：本機保存（localStorage）與內建 author-data.js 之間取「較新」者。
   比較的是 savedAt；若檔案有時間而本機沒有，視為本機資料已過時。
   這樣改完 author-data.js 之後，瀏覽器裡的舊副本不會再默默蓋過新資料
   （例如第三題仍顯示惠柳新）。 */
function authorAnswerForNight(night){
  const key=({1:'murray',2:'highstreet',3:'wahfu'})[night.id]; if(!key) return null;
  const filed=(typeof AUTHOR_NETWORK_ANSWERS!=='undefined' && AUTHOR_NETWORK_ANSWERS[key]) || null;
  let stored=null;
  try{
    const raw=localStorage.getItem('ghostAuthorNetworkAnswers_v2');
    if(raw){ const all=JSON.parse(raw); if(all[key]) stored=all[key]; }
  }catch(e){}
  if(!stored) return filed;
  if(!filed) return stored;
  const a=Date.parse(stored.savedAt||'')||0, b=Date.parse(filed.savedAt||'')||0;
  if(a&&b) return a>=b ? stored : filed;
  if(b&&!a) return filed;
  return stored;
}
/* 作者在作者通道「新增」的節點（author-data.js 的 extraNodes／extraQuestions）：
   這些節點不在 data.js 的 network.nodes 裡，要併進來才畫得出、才連得到。
   只併該題有連到的，避免總圖新增的節點污染每一題。 */
function authorExtraNodesFor(night, answer, qid, includeUnlinked){
  if(!answer) return [];
  const pool=[].concat(answer.extraNodes||[], (answer.extraQuestions&&answer.extraQuestions[qid])||[]);
  if(!pool.length) return [];
  const q=(answer.questions&&answer.questions[qid])||null;
  const linked=new Set();
  if(q) (q.edges||[]).forEach(e=>{ linked.add(e[0]); linked.add(e[1]); });
  const out=[];
  pool.forEach(n=>{ if(n && n.id && (includeUnlinked || !q || linked.has(n.id))) out.push({...n}); });
  return out;
}
function networkQuestionIds(night){
  return night.report.flatMap(c=>c.steps.map(s=>s.id));
}
function networkQuestionTitle(night,qid,answer){
  if(NETWORK_TITLE_OVERRIDES[qid]) return NETWORK_TITLE_OVERRIDES[qid];
  const q=answer && answer.questions && answer.questions[qid];
  if(q && q.title) return q.title;
  const col=night.report.find(c=>c.steps.some(s=>s.id===qid));
  return col ? col.title : '網絡問題';
}
function netEdgesFor(qid){
  if(!S.netEdgesByQ) S.netEdgesByQ={};
  if(!S.netEdgesByQ[qid]) S.netEdgesByQ[qid]=new Set();
  return S.netEdgesByQ[qid];
}
// 網絡圖 viewBox 尺寸：與作者通道畫布（AUTHOR_CANVAS_W／H）完全相同，
// 所以作者通道裡排好的座標可以 1:1 搬到遊戲裡，不需要再換算或重排。
const NET_W=1360, NET_H=760;   // v2.5.5：與 AUTHOR_CANVAS_H 同步加高，框架上移且不再是上下留白
/* v2.4.8 題目圖排版：'cluster' = 直線・聚簇・核心放大（作者參考圖）。
   'radial'／'proximity' 兩個舊函式仍留在 author.js，必要時可一行切回。
   三個模式都走 author.js 的共用函式，作者通道與遊戲座標 1:1。 */
const AUTHOR_QUESTION_LAYOUT='cluster';
function hashSeed(str){
  let h=2166136261;
  for(let i=0;i<str.length;i++){ h^=str.charCodeAt(i); h=Math.imul(h,16777619); }
  return h>>>0;
}
function seededRandom(seed){
  return function(){
    seed=(seed+0x6D2B79F5)|0;
    let t=Math.imul(seed^(seed>>>15),1|seed);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
// 節點半徑：與 drawNetwork、作者通道共用，排版要用它算最小間距。
function netNodeRadius(n){
  const sc=(typeof NET_LAYOUT_SCALE!=='undefined')?NET_LAYOUT_SCALE:1;
  return (14+Math.sqrt((n&&n.n)||1)*2.4)*1.25*sc;
}
/* 節點位置一律沿用作者通道的排版（authorSolveLayout／AUTHOR_CANVAS）：
   遊戲不自行計算分佈，作者通道裡排成怎樣，這裡就顯示成怎樣。 */
function layoutQuestionNodes(nodes, edges){
  const gm={place:'地點',person:'人物機構',time:'時間',event:'事件',ghost:'鬼故'};
  if(!nodes.length) return [];
  const ids=nodes.map(n=>n.id);
  const byId={}; nodes.forEach(n=>{byId[n.id]=n;});
  // 把節點自己的 group 交給排版器，讓 data.js 裡 id 不帶格式的節點
  // （hospital / use / official…）也能正確分欄，而不是全部塞進「事件」欄。
  const NAME_COL={ '地點':0,'地方':0,'place':0,'人物機構':1,'人物／機構':1,'機構／人物':1,
    '人物':1,'機構':1,'person':1,'時間':2,'time':2,'事件':3,'event':3,'鬼故':4,'鬼':4,'ghost':4 };
  const groupOf=id=>{
    const g=byId[id]&&byId[id].group;
    if(!g) return null;
    if(NAME_COL[g]!==undefined) return NAME_COL[g];
    return gm[g] ? g : null;
  };
  const keepEdges=(edges||[]).filter(([a,b])=>ids.includes(a)&&ids.includes(b));
  const labelOf=id=>{ const n=byId[id]; return n?n.label:''; };
  /* v2.4.8：題目圖用「核心放大・相關聚簇・直線」排版，與作者通道問題分頁
     共用同一個函式，兩邊位置才會一致；group 也要傳進去，地點才比年份大。 */
  const groupNameOf=id=>byId[id]?(byId[id].group||''):'';
  const mode=AUTHOR_QUESTION_LAYOUT;
  const pos=(mode==='radial' && typeof authorSolveRadial!=='undefined')
    ? authorSolveRadial(ids,keepEdges,labelOf,groupNameOf)
    : ((mode==='proximity' && typeof authorSolveProximity!=='undefined')
        ? authorSolveProximity(ids,keepEdges,labelOf,groupNameOf)
        : ((typeof authorSolveCluster!=='undefined')
            ? authorSolveCluster(ids,keepEdges,labelOf,groupNameOf)
            : authorSolveLayout(ids,keepEdges,()=>24,groupOf,labelOf)));
  const radii=pos.radii||{};
  return nodes.map(n=>{
    // 作者在作者通道親手拖過並保存的節點，直接用其座標；其餘仍走共用排版。
    const p=(n.pinned && n.x!=null && n.y!=null)
      ? {x:n.x*AUTHOR_CANVAS_W,y:n.y*AUTHOR_CANVAS_H}
      : (pos.get(n.id)||{x:AUTHOR_CANVAS_W/2,y:AUTHOR_CANVAS_H/2});
    return {
      ...n,
      group:gm[n.group]||n.group,
      n:n.n||0,
      r:radii[n.id]||24,
      ctx:n.ctx||(n.groupLabel||n.group)+" · "+n.label,
      x:p.x/AUTHOR_CANVAS_W,
      y:p.y/AUTHOR_CANVAS_H
    };
  });
}
function effectiveNetwork(night,qid){
  const a=authorAnswerForNight(night), qids=networkQuestionIds(night);
  const id=qid && qids.includes(qid) ? qid : (qids[0]||'legacy');
  /* 逐題判斷：作者只做好部分題目時，其餘題目要沿用 data.js 原本的題組，
     不可以拿別題的關係圖頂替，也不能讓空白答案把遊戲題目變成空畫面。 */
  const q=a && a.questions && a.questions[id];
  const authored=!!(q && (q.edges||[]).length && (q.nodes||[]).length);
  let net;
  if(!authored){
    const targets=night.network.targets[id] ? {[id]:night.network.targets[id]} : night.network.targets;
    const edgeList=targets[id]||[];
    const used=new Set(); edgeList.forEach(([x,y])=>{used.add(x);used.add(y);});
    const picked=night.network.nodes.filter(n=>used.has(n.id));
    const extra=authorExtraNodesFor(night,a,id).filter(n=>used.has(n.id));
    net={nodes:layoutQuestionNodes(picked.concat(extra).map(n=>({...n})),edgeList),
      targets,qid:id,author:false,title:networkQuestionTitle(night,id,null),qids,questionIndex:Math.max(1,qids.indexOf(id)+1)};
  } else {
    /* 遊戲只出現「有被連線」的節點。
       作者在作者通道可以先把節點放進某一題、還沒連線；那些節點留在作者通道，
       不該帶進遊戲題目（否則玩家會看到一堆連不到、也用不著的孤立圓點）。
       但排版要用「作者通道看到的完整節點集」先算一次，再把沒連線的藏起來：
       版面是依整組節點分配欄位與插槽，若遊戲只用子集合去重算，
       同一個節點在兩邊會落到不同位置。先排後濾，兩邊才會 1:1 一致。 */
    const linked=new Set();
    (q.edges||[]).forEach(([x,y])=>{ linked.add(x); linked.add(y); });
    const qNodeIds=new Set((q.nodes||[]).map(n=>n.id));
    const extraAll=authorExtraNodesFor(night,a,id,true).filter(n=>!qNodeIds.has(n.id));
    const fullPool=(q.nodes||[]).concat(extraAll).map(n=>({...n}));
    net={nodes:layoutQuestionNodes(fullPool,q.edges||[]).filter(n=>linked.has(n.id)),
      targets:{[id]:(q.edges||[])},qid:id,author:true,
      title:q.title||networkQuestionTitle(night,id,a),qids,questionIndex:Math.max(1,qids.indexOf(id)+1),savedAt:a.savedAt};
  }
  /* v2.4.8c：作者再次確認「該節點在該題沒有連過，就不該出現在遊戲裡」。
     不論作者答案、data.js 題組還是教程題，離開本函式前一律用「本題正式連線」
     再濾一次，確保沒有任何零連線節點流進玩家畫面；作者通道仍可看到並編輯全部節點。 */
  const official=net.targets[net.qid]||[];
  const inOfficial=new Set();
  official.forEach(([x,y])=>{ inOfficial.add(x); inOfficial.add(y); });
  net.nodes=net.nodes.filter(n=>inOfficial.has(n.id));
  /* 只改顯示名稱；id、x/y、連線全部保留，避免舊 localStorage 把「2001後」帶回「2001」。 */
  net.nodes.forEach(n=>{ if(AUTHOR_NODE_LABEL_OVERRIDES[n.id]) n.label=AUTHOR_NODE_LABEL_OVERRIDES[n.id]; });
  return net;
}
/* 三題分頁共用的標題列。第 2 題（華富邨）已改成地圖任務，標題要跟著換。 */
function netQuestionTabsHTML(night,net){
  const netAnswer=authorAnswerForNight(night);
  return `<div class="net-questions">${net.qids.map((qid,i)=>{
    const col=night.report.find(c=>c.steps.some(s=>s.id===qid));
    const done=S.completed.has(qid);
    const authored=netAnswer && netAnswer.questions && netAnswer.questions[qid];
    const isMap=night.id===3 && qid==='n3n2';
    const title=isMap ? '亂葬崗範圍 · 疊圖考證'
      : (NETWORK_TITLE_OVERRIDES[qid] || (authored && authored.title) || (col&&col.title) || `問題 ${i+1}`);
    return `<button class="net-q${qid===net.qid?' active':''}${done?' done':''}${isMap?' is-map':''}" data-qid="${qid}"><b>問題 ${i+1}${done?' ✓':''}</b><span>${isMap?'◧ ':''}${title}</span></button>`;
  }).join('')}</div>`;
}
function bindNetQuestionTabs(body){
  body.querySelectorAll('.net-q').forEach(b=>b.onclick=()=>{
    S.netQuestion=b.dataset.qid; S.netSel=null;
    S.netContextId=null; S.netContextHTML=null;   // 換題就回到空白引導
    renderMonitor();
  });
}

function renderNetwork(body,night) {
  const net=effectiveNetwork(night,S.netQuestion); S.netQuestion=net.qid;
  /* v2.4.8：華富邨第 2 題不再是連線網絡，改在這個分頁裡做疊圖地圖任務。 */
  if(night.id===3 && net.qid==='n3n2'){ renderMapTask(body,night,net); return; }
  const pairs=net.targets[net.qid]||[];
  const edges=netEdgesFor(net.qid);
  const donePairs=pairs.filter(p=>edges.has([p[0],p[1]].sort().join('|'))).length;
  const sub=net.author
    ? `第 ${net.questionIndex}／${net.qids.length} 題：${net.title}<br>這題只顯示相關節點；連線越多、越核心的圓越大，相關的節點聚在一起。粗綠線＝已完成的正式連線；畫出全部 ${pairs.length} 條正式連線即完成本題。進度 ${donePairs}/${pairs.length}。`
    : `節點大小按文本分析詞頻；點節點可看詞頻、上下文與詞群聚焦。粗綠線＝報告所需連線，細灰線＝你另外畫的關係，不算錯、不阻擋完成。`;
  const qhtml=net.qids.length>1 ? netQuestionTabsHTML(night,net) : '';
  let html=`<div class="mb-h">關係網絡 · 分題連線</div>
    <div class="mb-sub">${sub}</div>
    ${qhtml}
    <div class="net-legend"><span><i class="lg-place"></i>地點</span><span><i class="lg-person"></i>人物／機構</span><span><i class="lg-time"></i>時間</span><span><i class="lg-event"></i>事件</span><span><i class="lg-ghost"></i>鬼故</span></div>
    <div class="net-toolbar"><button class="layer-btn" id="net-clear">清除本題連線</button><span class="nt-hint">按兩個節點連線 · 直線、相關聚簇、核心節點較大 · 切換問題不會清除其他題目的連線</span></div>
    <div class="net-workspace">
      <div id="net-context" class="net-context nc-empty">◈ 按一個節點，查看它的詞頻、上下文、詞群聚焦，以及應連結的提示。</div>
      <div class="net-canvas"><svg id="net-svg" viewBox="0 0 ${NET_W} ${NET_H}" preserveAspectRatio="xMidYMid meet"><g id="net-edges"></g><g id="net-nodes"></g></svg></div>
    </div>`;
  body.innerHTML=html; drawNetwork(net,night);
  // 完成任務會整頁重繪；把剛才的節點提示還原，避免脈絡／引用忽然消失
  if(S.netContextHTML && S.netContextId && net.nodes.some(n=>n.id===S.netContextId)){
    const el=$('net-context');
    if(el){ el.classList.remove('nc-empty'); el.innerHTML=S.netContextHTML; }
  }
  bindNetQuestionTabs(body);
  $('net-clear').onclick=()=>{ netEdgesFor(net.qid).clear(); S.netSel=null; drawNetwork(net,night); toast('已清除本題連線'); };
}

/* ============================================================
   v2.4.8 · 第三夜第 2 題：亂葬崗／雞籠灣墳場範圍（georeference 疊圖）
   底圖：2026 數碼地形圖（11-SW-C，HK80 方格網）
   疊加：1949、1963、2021 三張航拍，各自三點仿射配準（見 MAP_LAYERS.matrix）
   配準來源：11-SW-C.tfw → 每像素 0.42329834 m（E）／0.42331029 m（N），
             左上 E 830000.21165／N 814999.78834；
             再用邊緣相關把作者提供的 2026 截圖對回 TIF：
             TIF_px = 1.405 × 截圖_px + (3580, 4592)。
             因此疊圖畫布 1 px ≈ 1.18946 m，左上角 E 831515.6／N 813056.0。
   1949／1963 是文章內的局部放大航拍，按梯田地形與道路走勢近似對位。
   ============================================================ */
const MAP_STAGE_W=912, MAP_STAGE_H=674;
const MAP_GEO={ e0:831515.62, n0:813055.95, mpp:1.18946 };
const MAP_LAYERS=[
  { id:'1949', name:'1949 年航空照片', file:'assets/maps/wahfu-1949.png', w:1028, h:1026,
    matrix:'matrix(0.359922,0,0,0.428850,330,180)', note:'戰前梯級地貌，可見疑似墳丘' },
  { id:'1963', name:'1963 年航空照片', file:'assets/maps/wahfu-1963.png', w:1224, h:706,
    matrix:'matrix(0.318627,0,0,0.481586,330,220)', note:'墳場停用後；北面仍是農地' },
  { id:'2021', name:'2021 年航空照片', file:'assets/maps/wahfu-2021.png', w:960, h:737,
    matrix:'matrix(0.479167,0,0,0.658073,300,175)', note:'綠＝農地、橙＝疑似墳地' }
];
const MAP_QUOTE='這樣看，現在的華景樓、華翠樓、培英中學、莊月明中學、華建樓、華清樓，一路到華明樓，以前都該是農地來的。至於華安樓、華樂樓、華富中心，以及華富一邨的其他樓宇，所處位置很有可能就是以前的雞籠灣墳場。';
/* 底圖上的樓宇名稱。ok=true 屬於雞籠灣墳場／亂葬崗範圍（華富一邨一帶）。
   其餘是農地範圍或屋邨以外的干擾項。座標是疊圖畫布（912×674）上的位置。 */
const MAP_BUILDINGS=[
  {id:'b01',name:'華景樓',   x:492,y:248,ok:false},
  {id:'b02',name:'華翠樓',   x:442,y:222,ok:false},
  {id:'b03',name:'培英中學', x:330,y:300,ok:false},
  {id:'b04',name:'莊月明中學',x:352,y:272,ok:false},
  {id:'b05',name:'華建樓',   x:360,y:344,ok:false},
  {id:'b06',name:'華清樓',   x:366,y:392,ok:false},
  {id:'b07',name:'華明樓',   x:340,y:432,ok:false},
  {id:'b08',name:'華安樓',   x:404,y:452,ok:true },
  {id:'b09',name:'華樂樓',   x:458,y:472,ok:true },
  {id:'b10',name:'華富中心', x:508,y:428,ok:true },
  {id:'b11',name:'華裕樓',   x:382,y:505,ok:true },
  {id:'b12',name:'華珍樓',   x:444,y:528,ok:true },
  {id:'b13',name:'華康樓',   x:420,y:568,ok:true },
  {id:'b14',name:'華貴邨',   x:722,y:540,ok:false},
  {id:'b15',name:'貝沙灣',   x:174,y:236,ok:false}
];
const MAP_CORRECT=new Set(MAP_BUILDINGS.filter(b=>b.ok).map(b=>b.id));
function mapTaskWin(){ return S.mapPicked.size===MAP_CORRECT.size && [...S.mapPicked].every(id=>MAP_CORRECT.has(id)); }
function renderMapTask(body,night,net){
  if(!S.mapLayers) S.mapLayers={1949:{on:true,op:50},1963:{on:true,op:50},2021:{on:true,op:50}};
  if(!S.mapPicked) S.mapPicked=new Set();
  const picked=[...S.mapPicked];
  const hit=picked.filter(id=>MAP_CORRECT.has(id)).length;
  const miss=picked.length-hit;
  const done=S.completed.has('n3n2');
  const grid=[];
  for(let x=100;x<MAP_STAGE_W;x+=100) grid.push(`<line x1="${x}" y1="0" x2="${x}" y2="${MAP_STAGE_H}"/><text x="${x+4}" y="14">E${Math.round(MAP_GEO.e0+MAP_GEO.mpp*x)}</text>`);
  for(let y=100;y<MAP_STAGE_H;y+=100) grid.push(`<line x1="0" y1="${y}" x2="${MAP_STAGE_W}" y2="${y}"/><text x="4" y="${y-5}">N${Math.round(MAP_GEO.n0-MAP_GEO.mpp*y)}</text>`);
  const layerRows=MAP_LAYERS.map(l=>{
    const st=S.mapLayers[l.id]||{on:true,op:50};
    return `<div class="mt-layer" data-layer="${l.id}">
      <label class="mt-layer-top"><input type="checkbox" ${st.on?'checked':''} data-visible="${l.id}"><span><b>${l.name}</b><small>${l.note}</small></span></label>
      <div class="mt-op"><span>透明度</span><input type="range" min="0" max="100" value="${st.op}" data-op="${l.id}"><output data-out="${l.id}">${st.op}%</output></div>
    </div>`;
  }).join('');
  const layerImgs=MAP_LAYERS.map(l=>{
    const st=S.mapLayers[l.id]||{on:true,op:50};
    return `<image id="mt-img-${l.id}" href="${l.file}" width="${l.w}" height="${l.h}" transform="${l.matrix}" opacity="${st.op/100}" style="display:${st.on?'inline':'none'}" preserveAspectRatio="none"/>`;
  }).join('');
  const chips=MAP_BUILDINGS.map(b=>{
    const sel=S.mapPicked.has(b.id);
    return `<button class="mt-chip${sel?' picked':''}" data-bid="${b.id}" style="left:${(b.x/MAP_STAGE_W*100).toFixed(2)}%;top:${(b.y/MAP_STAGE_H*100).toFixed(2)}%" title="${b.name}">${b.name}</button>`;
  }).join('');
  body.innerHTML=`<div class="mb-h">關係網絡 · 第 ${net.questionIndex} 題：亂葬崗範圍（疊圖考證）</div>
    <div class="mb-sub">第 ${net.questionIndex}／${net.qids.length} 題：${net.title}<br>三張歷史航拍已按 <b>HK80 方格網座標</b>配準對齊，疊在 2026 數碼地形圖上。開關／調較每層透明度，對照農地（綠）與疑似墳地（橙），再點選底圖上<b>屬於雞籠灣墳場範圍的樓宇名稱</b>。</div>
    ${netQuestionTabsHTML(night,net)}
    <div class="mt-wrap">
      <div class="mt-stage">
        <svg viewBox="0 0 ${MAP_STAGE_W} ${MAP_STAGE_H}" preserveAspectRatio="xMidYMid meet" aria-label="華富邨疊圖">
          <rect width="${MAP_STAGE_W}" height="${MAP_STAGE_H}" fill="#cfeff0"/>
          <image href="assets/maps/wahfu-2026.jpg" width="${MAP_STAGE_W}" height="${MAP_STAGE_H}" preserveAspectRatio="none"/>
          <g class="mt-overlays">${layerImgs}</g>
          <g class="mt-grid">${grid.join('')}</g>
        </svg>
        ${chips}
        <div class="mt-corner tl">E ${Math.round(MAP_GEO.e0)} · N ${Math.round(MAP_GEO.n0)}</div>
        <div class="mt-corner br">11-SW-C · HK80 · 1 px ≈ ${MAP_GEO.mpp.toFixed(3)} m</div>
      </div>
      <aside class="mt-side">
        <div class="mt-side-h">歷史圖層 · 可見／透明度</div>
        ${layerRows}
        <div class="mt-side-h" style="margin-top:14px">引文提示</div>
        <button class="layer-btn" id="mt-hint-toggle">${S.mapHintOpen?'收起引文':'顯示梁啟智考證引文'}</button>
        ${S.mapHintOpen?`<blockquote class="mt-quote">「${MAP_QUOTE}」<small>—— 梁啟智〈華富邨以前真的是亂葬崗嗎？〉，獨立媒體，2021-10-19</small></blockquote>`:'<p class="mt-quiet">需要時才開提示；先試著自己對照三張航拍。</p>'}
        <div class="mt-side-h" style="margin-top:14px">範圍選擇</div>
        <div class="mt-progress" id="mt-progress">已選 ${picked.length} · 命中 ${hit}/${MAP_CORRECT.size}${miss?` · <b class="bad">誤選 ${miss}</b>`:''}</div>
        <div class="mt-picked" id="mt-picked">${picked.length?picked.map(id=>{const b=MAP_BUILDINGS.find(x=>x.id===id);return `<span class="mt-tag${b&&b.ok?'':' bad'}">${b?b.name:id}</span>`;}).join(''):'<span class="mt-quiet">尚未點選任何樓宇</span>'}</div>
        <div class="mt-actions"><button class="layer-btn" id="mt-check">核對範圍</button><button class="layer-btn" id="mt-reset">清除選擇</button></div>
        ${done?'<div class="mt-done">✓ 本題已完成：南面華富一邨一帶很可能就是昔日雞籠灣墳場。</div>':''}
      </aside>
    </div>`;
  bindNetQuestionTabs(body);
  // 圖層開關／透明度：直接改 SVG 屬性，不整頁重繪，滑桿才不會卡
  body.querySelectorAll('[data-visible]').forEach(c=>c.onchange=()=>{
    S.mapLayers[c.dataset.visible].on=c.checked;
    const img=document.getElementById('mt-img-'+c.dataset.visible);
    if(img) img.style.display=c.checked?'inline':'none';
  });
  body.querySelectorAll('[data-op]').forEach(r=>r.oninput=()=>{
    const id=r.dataset.op, v=+r.value;
    S.mapLayers[id].op=v;
    const img=document.getElementById('mt-img-'+id);
    if(img) img.setAttribute('opacity',v/100);
    const out=body.querySelector(`[data-out="${id}"]`); if(out) out.textContent=v+'%';
  });
  body.querySelectorAll('.mt-chip').forEach(btn=>btn.onclick=()=>{
    const id=btn.dataset.bid;
    if(S.mapPicked.has(id)) S.mapPicked.delete(id); else S.mapPicked.add(id);
    persist(); renderMonitor();
    if(mapTaskWin() && !S.completed.has('n3n2'))
      completeTask('n3n2','亂葬崗範圍考證完成');
  });
  $('mt-hint-toggle').onclick=()=>{ S.mapHintOpen=!S.mapHintOpen; renderMonitor(); };
  $('mt-reset').onclick=()=>{ S.mapPicked.clear(); persist(); renderMonitor(); toast('已清除樓宇選擇'); };
  $('mt-check').onclick=()=>{
    if(mapTaskWin()){ if(!S.completed.has('n3n2')) completeTask('n3n2','亂葬崗範圍考證完成'); else toast('範圍正確 ✓'); }
    else if(miss) toast(`有 ${miss} 個不在墳場範圍內；北面一向是農地`,'warn');
    else toast(`尚未湊齊範圍：還差 ${MAP_CORRECT.size-hit} 個（留意華富一邨其他樓宇）`,'warn');
  };
}
/* ============================================================
   連線分派（把一條線指派到問題 1／2／3）只存在於「作者通道」。
   遊戲端不出現這組按鈕：它屬於作者工具，不是玩家會看到的介面。
   作者通道的總圖與各題分頁都各有這一組（見 author.js）。
   ============================================================ */
/* 節點背景知識：說清楚它在檔案裡出現在哪、上下文是甚麼，
   讓玩家按節點時不只知道「這是甚麼」，還知道「為甚麼它在這裡」。 */
const NET_NODE_BRIEF={
  // 地點
  '美利樓':'原址在中環現時中銀大廈位置，1846 年建成，1982 年拆卸、1998 年在赤柱重組。1963 年的鬧鬼傳聞發生在<b>原址</b>，今日遊客去的赤柱是<b>現址</b>——兩者常被混為一談。',
  '美利大廈':'中環美利大廈，1974 年運輸署總部所在。打字機凌空飛起、職員中邪暈倒一類傳聞屬於這裡，不屬於美利樓。',
  '運輸署':'1974 年進駐美利大廈的部門。當年鬧鬼報道的主角是運輸署的職員，不是差餉估價署。',
  // 人物機構
  '差餉估價署':'1963 年使用美利樓的政府部門，亦是鬧鬼傳聞的當事機構：職員與拆卸工人報稱見到鬼影、聽到鬼聲，並由高層向華民政務司報告。',
  '香港佛教聯會':'1963 年由差餉估價署接觸、商議辦法的宗教團體，最後安排 5 月 19 日在樓內做法事。',
  '日軍憲兵總部':'日佔時期（1941–1945）設於美利樓的日軍憲兵總部，是「酷刑」傳聞的背景來源。',
  '惠柳新':'Brian D. Wilson，1971–74 年任運輸署署長。1974 年美利大廈運輸署總部鬧鬼時，他聯絡佛教聯合會低調舉行驅邪儀式——屬<b>美利大廈</b>那一組，不是美利樓。',
  '謝順佳':'在拆卸重建過程中出現的關鍵人物，與「拆卸重建」這一步直接相關。',
  '成嘉士':'1963 年<b>差餉估價署署長</b>。5 月 19 日法事由他主持，剪報記他親在靈前焚香跪拜——他是 1963 年事件的當事人，不是 1974 年那位。',
  // 時間
  '1963':'美利樓原址鬧鬼傳聞與法事發生的年份。同年報章以「高僧禮懺超度亡魂」報道，屬<b>報章用詞</b>，不是官方紀錄。',
  '1974':'美利大廈運輸署總部的鬧鬼年份。與 1963 年的事件要分開存檔。',
  '1982後':'美利樓拆卸（1982）及其後的年份。拆卸組件編號後於 1998 年在赤柱重組。',
  '日佔時期':'1941–1945 年日軍佔領香港的時期，美利樓曾被日軍憲兵總部使用。',
  // 事件
  '法事':'1963 年 5 月 19 日由香港佛教聯會安排的儀式。「做法事」在檔案中有多個版本（1963 超薦法會、1974 運輸署法事），要看清是哪一次。',
  '拆卸重建':'1982 年拆卸、1998 年赤柱重組的一整組過程，中間牽涉組件遺失與補配。',
  // 鬼故
  '酷刑':'日佔時期日軍憲兵總部在美利樓內施刑的傳聞，屬戰時記憶，不是 1963 年的鬧鬼事件。',
  '官員無故被掌摑':'1963 年美利樓內流傳的靈異遭遇之一：官員在樓內無故被打了一巴掌。',
  '打字機不翼而飛':'打字機會自行消失的傳聞。注意：打字機一類傳聞多指向<b>美利大廈</b>，不是美利樓。',
  '打字機發出「卡嗒」聲':'無人使用卻傳出打字聲的傳聞，同樣屬美利大廈（1974）一組。',
  '門被打開或關上':'美利樓的招牌傳聞：門無故被外力開合，與中邪員工暈倒同屬 1963 年原址的一組。',
  '洗手間的鬼':'1974 年美利大廈洗手間鬧鬼的傳聞。',
  '無故消失的客人':'赤柱美利樓餐廳的傳聞：有「人」聲稱訂了檯，之後客人憑空消失。'
};
/* ============================================================
   v2.5.1：節點提示與「文字分頁」的文字分析融合。
   連線提示改為「短原因（來源代號），因此應連到 X」。
   只有原本沒有說明的節點（鬼故 · xxx／事件 · xxx）才做延伸：
   用 NET_NODE_BRIEF 展開、短原因對照表，以及同檔案／相近段落的節錄；
   已有 H01：… 之類 ctx 的節點維持原本行為。詞頻仍按 ARTICLES 即時計算。
   ============================================================ */
const stripHTML=s=>String(s||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
/* v2.5.1：作者把部分事件／鬼故節點縮短了（例如「無故消失的客人」），原文不會逐字出現。
   這裡只存「短原因＋來源代號」；上下文對事件／鬼故可取同檔案的相近段落，
   不要求逐字對應。terms 用來在同檔案裡找延伸節錄。 */
const NET_LABEL_EXPANSIONS = {
  '無故消失的客人':     { reason:'論壇提及赤柱美利樓發生的事件（M02）', terms:['訂左檯','無端消失','赤柱美利樓'] },
  '洗手間的鬼':         { reason:'1974 報道寫女職員在洗手間聽到鬼聲（M04）', terms:['洗手間內聽鬼聲'] },
  '官員無故被掌摑':     { reason:'1982 回顧引 1963 官員在辦公室被掌摑（M05）', terms:['無原無故被掌摑'] },
  '打字機不翼而飛':     { reason:'1982 回顧引 1963 打字機不翼而飛（M05）', terms:['打字機又不翼而飛'] },
  '打字機發出「卡嗒」聲':{ reason:'謝順佳稱職員聽過打字機卡嗒聲（M05）', terms:['卡嗒'] },
  '門被打開或關上':     { reason:'謝順佳稱門被不明力量開關（M05）', terms:['不明力量'] },
  '拆卸重建':           { reason:'1982 報道記美利樓逐件拆卸異地重建（M05）', terms:['逐件逐塊拆卸'] },
  '法事':               { reason:'1963 與 1974 報道均記佛聯會作法事（M03／M04）', terms:['佛聯會','法事'] },
  '石棺':               { reason:'1960 年代地基工程挖出石棺的傳聞（W02）', terms:['石棺','泥釘'] },
  '半夜步操聲':         { reason:'街坊夜間聽到步操聲的鬧鬼傳聞（W03）', terms:['步操聲'] },
  '升降機內軍服屍體':   { reason:'街坊說在升降機內見到軍服屍體（W03）', terms:['升降機內','軍服'] },
  '頭骨':               { reason:'舊街坊回想爛地拾到小頭骨（W03）', terms:['頭骨'] },
  '市鎮式':             { reason:'《大學線》稱華富邨以市鎮式概念建成（W06）', terms:['市鎮式'] },
  '迷你社區':           { reason:'《大學線》形容華富邨有如迷你社區（W06）', terms:['迷你社區'] },
  '天井':               { reason:'雙塔式設計中央設巨型天井（W06）', terms:['天井'] },
  '華富盂蘭勝會':       { reason:'盂蘭節超度孤魂的社區習俗（W01）', terms:['盂蘭'] },
  '泥釘':               { reason:'工程界稱石棺其實是保護泥釘的結構（W02）', terms:['泥釘'] },
  '守衛':               { reason:'舊街坊說從前鄰居就是彼此的守衛（W06）', terms:['守衛'] },
  '水鬼':               { reason:'瀑布灣溺斃傳聞衍生水鬼之說（W03）', terms:['水鬼','瀑布灣'] },
  '打麻雀多一雙手':     { reason:'《大學線》記街坊打麻將時多了一雙手（W06）', terms:['打麻將時多了一雙手'] },
  '推手臂':             { reason:'討論區網民稱在神像山被推了一下手臂（W04）', terms:['推咗一吓手臂'] }
};
/* v2.5.8 · 閱讀理解／text mining 層
   core    = 節點縮短後仍可在原文找到的核心字眼，用來補回詞頻為 0 的問題
   meaning = 這個節點在檔案裡實際代表甚麼
   reason  = 為什麼作者會把相關節點放在同一題（短原因＋來源代號）
   NET_EDGE_ANALYSIS 則逐條解釋「為什麼這兩點相連」，不是只列伙伴名稱。 */
const NET_NODE_ANALYSIS={
  // ── 第一夜：美利樓／美利大廈 ──
  '美利樓':{core:'美利樓',meaning:'1846 年建於中環，1982 年拆卸、1998 年在赤柱重組；1963 年的鬧鬼傳聞屬原址，今日遊客所見是現址（M01）。',reason:'M01 的沿革同時給出 1963 原址與 1982後 重組，所以美利樓要接上這兩個時間點。',terms:['原址','拆卸','赤柱']},
  '美利大廈':{core:'美利大廈',meaning:'1974 年運輸署總部所在。打字機凌空飛起一類傳聞屬美利大廈，不是美利樓（M02／M04）。',reason:'M02 明言網上資料常把美利樓與美利大廈混為一事，因此 1974 要獨立成另一組。',terms:['1974年美利大廈','運輸署總部']},
  '運輸署':{core:'運輸署',meaning:'1974 年進駐美利大廈的部門；當年剪報的當事人是運輸署職員，不是差餉估價署（M04）。',reason:'M04 把 1974 事件主體寫成運輸署，因此它只接美利大廈與 1974。'},
  '差餉估價署':{core:'差估署',meaning:'1963 年使用美利樓的政府部門，職員與工人報稱見到異象，高層再向華民政務司報告（M02／M03）。',reason:'M02／M03 都把 1963 年的報告鏈起點放在差估署，所以它是美利樓與 1963 之間的行動者。',terms:['差餉物業估價署','高級人員']},
  '香港佛教聯會':{core:'香港佛教聯會',meaning:'1963 年由差估署接觸、商議辦法的宗教團體，安排法事；1974 年惠柳新亦曾低調聯絡佛聯會（M02／M05／M07）。',reason:'佛聯會是「求助—作法」鏈的中間人，把政府部門、人物與法事串起來。'},
  '日軍憲兵總部':{core:'憲兵',meaning:'日佔時期設於美利樓的軍事機關，是「酷刑」傳聞的歷史背景，不是 1963 年鬧鬼事件本身（M07／M02）。',reason:'它把日佔時期的空間使用與戰時記憶接上，解釋美利樓為何累積了不同年代的傳聞。'},
  '惠柳新':{core:'Wilson',meaning:'Brian D. Wilson，1971–74 年任運輸署署長；曾低調聯絡佛聯會作法，屬美利大廈那一組（M07）。',reason:'M07 把他的記憶放在 1974 美利大廈，因此他接美利大廈、佛聯會與法事。',terms:['Brian D. Wilson','署長']},
  '成嘉士':{core:'成嘉士',meaning:'1963 年差餉估價署署長，剪報記他親在靈前焚香跪拜，是 1963 法事的當事人（M03）。',reason:'M03 把成嘉士寫成主持者，因此他同時接差估署、佛聯會與 1963。'},
  '1963':{core:'1963',meaning:'美利樓原址鬧鬼與法事發生的年份；同年《工商日報》以「高僧禮懺超度亡魂」報道（M03）。',reason:'1963 是原址事件的時間錨點，差估署、官員掌摑與打字機異聞都圍繞它。'},
  '1974':{core:'1974',meaning:'美利大廈運輸署總部的鬧鬼年份；M04 明言不是同一地點。',reason:'1974 是美利大廈一組的時間錨點，用來與 1963 原址分開存檔。'},
  '1982後':{core:'1982年',meaning:'美利樓拆卸（1982）及其後的年份；組件編號後於 1998 年在赤柱重組（M01）。',reason:'1982 以後同時標示拆卸、赤柱現址傳聞與重建背景，所以接美利樓與拆卸重建。'},
  '日佔時期':{core:'日治',meaning:'1941–1945 年日軍佔領香港的時期；美利樓曾被日軍憲兵總部使用，屬戰時記憶層（M02／M07）。',reason:'它把空間的戰時用途與酷刑傳聞放進美利樓的歷史背景。'},
  '法事':{core:'法事',meaning:'1963 年 5 月 19 日由佛聯會安排的儀式；1974 年美利大廈亦有一次低調法事，兩者常被混淆（M02／M03／M04）。',reason:'法事是兩夜報告共同的解決方式，但必須按 1963／1974 兩個現場分開讀。'},
  '拆卸重建':{core:'拆卸',meaning:'1982 年逐件拆卸、1998 年赤柱重組的整組過程；M05 回顧時亦再次提起舊法事。',reason:'拆卸重建既是 1982後 的結果，也把謝順佳與 1982 年回顧連起來。'},
  '酷刑':{core:'酷刑',meaning:'日佔時期日軍憲兵總部在美利樓內施刑的傳聞，屬戰時記憶，不是 1963 年鬧鬼事件（M02／M07）。',reason:'酷刑是日軍憲兵總部這個空間使用者的直接後果。'},
  '官員無故被掌摑':{core:'掌摑',meaning:'M05 回顧 1963 年一名差餉物業官員在辦公室無故被掌摑，是原址的具體靈異遭遇。',reason:'它與 1963 同屬 M05 的一段回憶，所以直接接在 1963 之下。'},
  '打字機不翼而飛':{core:'不翼而飛',meaning:'M05 記 1963 年打字機自行消失；同段又記無人使用時傳出卡嗒聲，屬同一辦公室異聞群。',reason:'打字機三則傳聞共享同一物件與同一辦公室場景，因此彼此相連。'},
  '打字機發出「卡嗒」聲':{core:'卡嗒',meaning:'謝順佳轉述差估署職員的說法：無人在附近時打字機仍會發出卡嗒聲（M05）。',reason:'它既是 1963 原址的細節，也是打字機傳聞群的一員。'},
  '門被打開或關上':{core:'不明力量',meaning:'M05 記門被「不明力量」打開及砰然關上；M02 亦把美利樓的門異動與美利大廈打字機飛起分開。',reason:'門的開合是 1963 美利樓一組的標誌性異象。'},
  '洗手間的鬼':{core:'洗手間',meaning:'1974 年美利大廈女職員在洗手間聽到鬼聲的報道（M04）。',reason:'M04 把洗手間異聲放在 1974 運輸署事件中，因此接 1974。'},
  '無故消失的客人':{core:'客人',meaning:'M02 記赤柱美利樓餐廳曾有「人」訂檯，客人其後無端消失；沒有姓名或後續，屬現址傳聞。',reason:'赤柱現址是 1982 重組後才出現，所以這則客人傳聞應放在 1982後。',terms:['訂左檯','無端消失','赤柱美利樓']},
  '謝順佳':{core:'謝順佳',meaning:'M05 受訪的建築拓展署建築師，負責拆卸重建技術細節，同時轉述舊職員的打字機與門聲傳聞。',reason:'謝順佳把 1982 工程與 1963 口述帶到同一篇回顧，因此接拆卸重建。'},
  '打字機凌空飛起':{core:'凌空飛起',meaning:'M02 明言打字機無故凌空飛起的是美利大廈，不是美利樓；屬 1974 運輸署一組。',reason:'它既接 1974，也與其他打字機異聞共享物件母題，所以有跨點連線。',terms:['打字機無故凌空飛起','美利大廈']},
  '員工中邪暈倒':{core:'中邪',meaning:'M02 原文把中邪暈倒的員工放在美利樓一組；作者把此點接到 1974，是為比較兩棟大廈相似的「員工失控」傳聞。',reason:'這是一條比較性連線：對照 1963 美利樓與 1974 美利大廈的辦公室失序模式，原文歸屬仍須標明。',terms:['中邪的員工','暈倒']},

  // ── 第二夜：高街鬼屋 ──
  '外籍醫護宿舍':{core:'外籍護士宿舍',meaning:'1891 年落成的高街 2 號最初用途，古典巴洛克式建築（H05）。',reason:'它代表日佔以前的原始功能，因此接日佔前。'},
  '精神病院女病房':{core:'精神病院女病房',meaning:'1939 年因難民湧入、病房爆滿，外籍護士宿舍被撥作女病房（H05）。',reason:'這是戰前用途的一次轉變，仍屬日佔前。'},
  '域多利精神病院':{core:'域多利精神病院',meaning:'與外籍護士宿舍合稱「癲狂院」的另一半，是麻瘋與精神病患者被污名化的制度背景（H01／H05）。',reason:'它提供高街為何被聯想成鬼屋的歷史背景。'},
  '華人女子精神病院':{core:'華人女子精神病院',meaning:'1945 年起改作華人女子精神病院，是宿舍、女病房之後的第三種用途（H05）。',reason:'戰後制度承接，所以接日佔後。'},
  '高街鬼屋':{core:'高街鬼屋',meaning:'官方推廣冊與《大迷信》沿用的稱呼；由空置、戰時傳聞與靈異節目共同疊成（H02／H05）。',reason:'它是第二夜的中心節點，串起用途變遷、空置、媒介再現與鬼故傳播。'},
  '日佔前':{core:'1891',meaning:'戰前時期，對應外籍醫護宿舍與 1939 年改作女病房的階段（H05）。',reason:'用時間錨點把最早的兩種用途放在同一個年代。'},
  '日軍行刑場':{core:'日軍行刑場',meaning:'H01 指為傳聞而非已證實事件；H03 亦把地牢與日軍刑室說法並列。',reason:'它把日佔時期的空間使用與行刑情景、撞牆聲一類傳聞接在一起。'},
  '日佔時期':{core:'日治',meaning:'日軍佔領香港的時期；高街建築被傳作刑場與逼供房，相關說法多屬回憶或轉錄（H01／H03）。',reason:'這是戰時傳聞的共同時間背景。'},
  '日佔後':{core:'1945',meaning:'戰後香港精神醫療制度重整的轉折點，先後出現華人女子精神病院、空置與鬼屋稱號（H04／H05）。',reason:'用時間軸把戰後用途、空置與鬼故暱稱串起來。'},
  '西營盤社區綜合大樓':{core:'西營盤社區綜合大樓',meaning:'2001 年起重建、2006 年啟用；舊建築大部分拆卸，只保留花崗石立面與 L 形遊廊（H01／H05）。',reason:'它是 2001後 的實體結果，也接上保育處置。'},
  '2001後':{core:'2001',meaning:'2001 年政府拆卸舊建築、重建社區綜合大樓；H01 指出 2006 啟用後這裡再也沒有傳出鬧鬼事件（H01／H05）。',reason:'2001 是鬼屋時期結束與保育時期開始的分界。',terms:['2001 年政府拆卸','2006 年啟用']},
  '空置':{core:'空置',meaning:'1961 年病人轉往青山後大樓開始閒置，1971 年門診結束後空置更久；荒廢建築容易滋生傳聞（H01／H04／H05）。',reason:'空置是從醫療空間變成鬼屋敘事的關鍵中介。'},
  '列為法定古蹟':{core:'法定古蹟',meaning:'2015 年高街鬼屋列為法定古蹟，官方保育文本逐漸取代鬼故事（H02／H05）。',reason:'保育認定是 2001 以後的官方重新定性。'},
  '部份拆卸只留立面游廊':{core:'立面',meaning:'政府決定大部分拆卸，只保留花崗石立面與 L 形遊廊，是保育與重建之間的折衷（H03／H05）。',reason:'它既是法定古蹟的實體結果，也是官方小組建議的處置方案。'},
  '《大迷信》':{core:'《大迷信》',meaning:'靈異節目在此取景，把「鬼屋」稱號、無腳神父與行刑情景帶給更多觀眾（H02／H01）。',reason:'它是鬼故媒介傳播的核心來源，因此同時接鬼屋與具體鬼影。'},
  '無腳神父':{core:'沒有雙腳的神父',meaning:'H01 轉錄專欄作家小時候看《大迷信》所見的半截樓梯神父形象，是節目塑造的具體鬼影。',reason:'它直接由《大迷信》取景與播放而來，也在社交平台被再次轉述。'},
  '鬼叫':{core:'鬼叫',meaning:'H03 居民聽到叫喊與哭聲而聯想鬼叫；受訪小組查訪後認為樓上外籍青年玩鬧或吸食迷幻藥較能解釋。',reason:'鬼叫是官方「合理化原因」要處理的現象，也是《大迷信》放大的聽覺元素。',terms:['叫和哭','迷幻藥']},
  '能量球':{core:'能量球',meaning:'H03 受訪者回憶即影即有相片中拍到被稱為能量球的物體，並伴隨未能解釋的雜聲。',reason:'它屬於鬼屋的靈異說法之一，也透過節目與網上轉述擴散。'},
  '行刑情景':{core:'行刑的一幕',meaning:'H02 寫有人自稱誤闖舊建築時看到日軍行刑的一幕，屬官方推廣冊收錄的說法而非考證事實。',reason:'它由《大迷信》與館冊反覆轉述，因此與節目和鬼屋相連。'},
  '撞牆聲':{core:'撞牆',meaning:'H02 記精神病患者撞牆而死的傳聞與碰撞聲；H03 則提出道友追龍等合理化解釋。',reason:'撞牆聲是鬼故與官方解釋正面交會的聲音證據。'},
  '屋宇署ASD':{core:'屋宇署',meaning:'H03 中要求官方小組提出「合理評估」向承建商交代的政府部門。',reason:'它與官方探靈小組之間是委託與交代關係。'},
  '官方探靈小組':{core:'小組',meaning:'H03 受訪者所屬的評估小組，任務是為地牢聲響與鬼叫提出可對外說明的理由。',reason:'它是官方合理化說法的生產者。'},
  '發展局':{core:'發展局',meaning:'H03 中與屋宇署同屬官方陣線的一方，並涉及文物旅遊推廣與處置方案。',reason:'它把官方闡述延伸到旅遊宣傳與保育處置。'},
  '合理化原因':{core:'合理的評估',meaning:'H03 小組的結論：地牢是道友追龍、樓上外籍青年玩鬧或吸食迷幻藥，聲音因此可以解釋。',reason:'它是官方用來回應鬼叫與撞牆聲的核心說法。'},
  '道友':{core:'道友',meaning:'H03 影片轉錄中被指在地牢追龍的人，是官方解釋地牢聲響的對象。',reason:'道友與追龍、鬼叫三點構成同一條解釋鏈。'},
  '追龍':{core:'追龍',meaning:'H03 官方合理化說法之一，用吸食行為解釋地牢傳出的聲音。',reason:'它是合理化原因與鬼叫之間的具體中介。'},
  '青山精神健康學院':{core:'青山精神病院',meaning:'H04 中承接高街舊精神病院制度史的機構，代表治療場所而非恐怖場景。',reason:'制度沿革考證要從它就讀，才能反駁純鬼故式解讀。'},
  '考證研究':{core:'考證',meaning:'H05 港識多史等沿革整理，對照文件與工作人員回憶，指出戰後在內工作的人不曾聽過鬧鬼。',reason:'考證研究是澄清鬼故的證據基礎。'},
  '旅遊宣傳':{core:'旅遊宣傳',meaning:'H02 官方文物旅遊博覽把高街大樓當景點推廣，且順帶沿用鬼屋稱號。',reason:'它把《大迷信》的鬼屋形象轉成官方觀光資源。'},
  '社交平台群組':{core:'轉錄',meaning:'H01 的 PTT 轉錄貼文與留言、H04／H05 的恐怖在線等網上脈絡，讓高街鬼故在社群中再次流傳。',reason:'社群是鬼故再傳播的載體，因此接傳播鬼故。',terms:['PTT','留言','恐怖在線']},
  '歷史研究組織（e.g. 港識多史）':{core:'港識多史',meaning:'H05 的歷史研究組織，以沿革與口述考證高街建築用途，反對把病人直接變成鬼故對象。',reason:'它與學者同屬考證研究這一側。'},
  '學者':{core:'研究',meaning:'H01／H05 中對官方鬼故論述提出詰問、要求把制度史與媒介再現分開的研究者。',reason:'學者與歷史研究組織都指向考證研究。'},
  '傳播鬼故':{core:'盛傳',meaning:'鬼屋說法透過 PTT 轉錄、《大迷信》與旅遊宣傳反覆擴散，屬媒介再現而非一手證據（H01／H02）。',reason:'它解釋能量球與無腳神父為何會被更多人認識。'},
  '澄清鬼故':{core:'合理',meaning:'H03／H05 以結構、用途沿革與訪談回憶，把鬼故拆回可查證的歷史與社會背景。',reason:'它是考證研究的目標，與官方合理化解釋方向一致。'},
  '政府':{core:'政府',meaning:'在華富邨個案中批出土地、拆卸與重建的決策者；在高街個案中則負責拆卸、保育與旅遊推廣。',reason:'政府是土地使用與官方闡述的決策者，因此與場所變遷相連。'},

  // ── 第三夜：華富邨 ──
  '華富邨':{core:'華富邨',meaning:'1963 年起落成的公共屋邨；建設改變瀑布灣與雞籠灣地貌，也讓鬼故成為地方記憶的備份（W01／W03／W05）。',reason:'它是第三夜的中心場所，連接地貌、傳聞、居民生活與祭祀實踐。'},
  '瀑布灣':{core:'瀑布灣',meaning:'華富邨附近的海灣；同時是 W02 死亡報道、W03 街坊回憶、水鬼與頭骨傳聞的地點。',reason:'同一地點叠著生活記憶與鬼故，因此把居民、頭骨與水鬼連在一起。'},
  '雞籠灣墳場':{core:'雞籠灣墳場',meaning:'1920 年代政府批地給潮洲社群興建的墳場，是華富邨前身之一（W01）。',reason:'墳場把政府批地、潮州社群與 1920 年代放在同一條沿革。'},
  '神像山':{core:'神像山',meaning:'W04 網民記述瀑布灣未拆時的神像山，是「被推手臂」經歷的現場。',reason:'場所本身是該則親身敘事的必要條件。'},
  '亂葬崗':{core:'亂葬崗',meaning:'W03 街坊回憶與 W02 死亡報道中的地名；W05 對照航拍後限定範圍，不能概括全邨。',reason:'它把日佔時期的死亡記憶與地貌考證放在一起。'},
  '農地':{core:'農地',meaning:'W05 對照航拍指出北面一向是農地，用來限定「整個華富邨都是亂葬崗」的說法。',reason:'農地與 1920 年代墳場並列，才能看出傳聞被過度概括。'},
  '潮州社群':{core:'潮洲社群',meaning:'W01 記 1920 年代政府批地給潮洲社群於雞籠灣興建墳場，以拜祭身故同鄉。',reason:'社群是墳場出現與祭祀延續的主體。',terms:['潮洲社群','同鄉']},
  '華富邨居民':{core:'居民',meaning:'W06《大學線》與 W03 香港01 筆下的街坊：他們記得天井聊天、互相照顧、守衛與海邊生活，不只是鬼故事聽眾。',reason:'居民是社區記憶的承載者，所以接生活空間、互助方式與瀑布灣。'},
  '孤魂野鬼':{core:'孤魂野鬼',meaning:'W03 街坊回想盂蘭紙包有不寫名字的，猜是獻給孤魂野鬼；W01 則把祭祀實踐與怪談分開（W01／W03）。',reason:'盂蘭勝會的超度對象正是沒有名字的孤魂，因此兩點相連。'},
  '日佔時期':{core:'日治',meaning:'戰時死亡、臨時埋葬與步操聲、軍服屍體等傳聞的共同背景（W03）。',reason:'日佔時期把亂葬崗與兩則戰時聽覺／視覺傳聞串在一起。'},
  '1920年代':{core:'1920年代',meaning:'政府批出雞籠灣土地給潮洲社群建墳場的年代，也是 W05 所稱北面農地的對照時間（W01／W05）。',reason:'1920 年代是墳場與農地各自形成的時間錨點。'},
  '1963年':{core:'1963年',meaning:'華富邨入伙與地基工程傳聞出現的年代，標誌地貌由墳場／農地轉為公共屋邨（W01／W04）。',reason:'1963 年既是屋邨起點，也是石棺傳聞被附會的時點。'},
  '華富盂蘭勝會':{core:'盂蘭',meaning:'W01 記盂蘭勝會是屋邨落成後延續的祭祀實踐，超度沒有後人拜祭的亡者，不一定等於鬧鬼。',reason:'它把居民社區記憶與孤魂野鬼的祭祀對象接起來。'},
  '泥釘':{core:'泥釘',meaning:'W04 考證指出所謂石棺其實是斜坡工程中保護泥釘的鋼筋水泥結構。',reason:'泥釘是石棺傳聞的現實對應物。'},
  '市鎮式':{core:'市鎮式',meaning:'W06 記設計師採用市鎮式概念，讓華富邨不只是宿舍群，而是有生活節奏的社區。',reason:'市鎮式設計支撐迷你社區與居民回憶。'},
  '迷你社區':{core:'迷你社區',meaning:'W06 對華富邨生活規模的描述：居民在走廊、天井與屋邨空間中形成緊密往來。',reason:'它是華富邨與居民生活記憶之間的結構性中介。'},
  '天井':{core:'天井',meaning:'W06 記雙塔式大廈中央設巨型天井，居民隔著天井聊天，是最具體的社區空間記憶。',reason:'天井直接由居民的使用經驗產生，因此接華富邨居民。'},
  '互相照顧':{core:'照顧',meaning:'W06 街坊回想鄰居送問候、幫買菜照顧小孩，是「社區」式互助的具體例子。',reason:'互助是居民社區記憶的核心內容。'},
  '守衛':{core:'守衛',meaning:'W06 受訪者說以前沒有保安，鄰居就是彼此的守衛，反映治安與信任關係。',reason:'守衛與互相照顧同屬居民對舊日生活的回憶。'},
  '石棺':{core:'石棺',meaning:'W04 流傳巴士總站下有水泥封印的石棺；W04 後文指出其實是泥釘結構，屬傳聞與考證的對照。',reason:'1963 年地基傳聞把石棺接進屋邨初期記憶。'},
  '水鬼':{core:'水鬼',meaning:'W03 街坊提及瀑布灣有人跳水、被拉下水的說法，衍生水鬼傳聞。',reason:'水鬼必須依附瀑布灣這個地點才成立。'},
  '半夜步操聲':{core:'步操',meaning:'W03 街坊回憶夜間聽到軍隊步操聲，屬戰時記憶轉化成的聽覺傳聞。',reason:'它與日佔時期的死亡記憶連在一起。'},
  '頭骨':{core:'頭骨',meaning:'W03 嚴義回想與小朋友在爛地拾到小頭骨，是華富邨兒童親身經驗的一部分。',reason:'頭骨把瀑布灣／爛地的地名記憶與 1920 年代墳場背景接起來。'},
  '升降機內軍服屍體':{core:'軍服',meaning:'W03 街坊說在升降機內見到穿軍服的屍體，屬日佔時期的視覺傳聞。',reason:'它是日佔時期戰時記憶的具體場景。'},
  '打麻雀多一雙手':{core:'打麻將',meaning:'W06 記街坊打麻將時好像多了一雙手，是日常娛樂被鬼故化的例子。',reason:'它屬於居民生活記憶與鬼故交疊的一類。'},
  '推手臂':{core:'推咗一吓手臂',meaning:'W04 網民記下午走入神像山小路時感覺被推了一下手臂，是單一親身敘事。',reason:'推手臂的意義來自神像山這個現場，不應抽象成一般鬧鬼規律。'}
};
const NET_EDGE_ANALYSIS={};
function addNetEdgeReason(a,b,reason){ NET_EDGE_ANALYSIS[[a,b].sort().join('|')]=reason; }
function netEdgeReason(a,b){ return NET_EDGE_ANALYSIS[[a,b].sort().join('|')]||''; }
// 第一夜
addNetEdgeReason('美利樓','1982後','1982 拆卸、1998 赤柱重組，今日現址是 1982 以後的結果（M01）。');
addNetEdgeReason('美利樓','1963','1963 年差估署在原址辦公，報道中的鬧鬼事件也指原址（M01／M02）。');
addNetEdgeReason('無故消失的客人','1982後','訂檯後消失的傳聞發生在赤柱美利樓，屬重組後的現址敘事（M02）。');
addNetEdgeReason('1963','打字機發出「卡嗒」聲','謝順佳轉述 1963 年差估署職員聽過打字機卡嗒聲（M05）。');
addNetEdgeReason('1963','門被打開或關上','M05 把門被不明力量開關與 1963 年差估署時期放在同一段。');
addNetEdgeReason('1963','打字機不翼而飛','M05 明寫「六三年時」打字機不翼而飛。');
addNetEdgeReason('1963','官員無故被掌摑','M05 同一段先記 1963 官員在辦公室被掌摑。');
addNetEdgeReason('美利大廈','1974','M04 指 1974 年運輸署新建總部鬧鬼，與美利樓不同地點。');
addNetEdgeReason('1974','洗手間的鬼','洗水間異聲是 1974 美利大廈的一則具體傳聞（M04）。');
addNetEdgeReason('打字機凌空飛起','1974','M02 明言凌空飛起的是 1974 美利大廈，用來糾正混址。');
addNetEdgeReason('員工中邪暈倒','1974','作者用這條作跨址比較；原文 M02 其實把中邪員工歸美利樓，解讀時要標明差異。');
addNetEdgeReason('打字機發出「卡嗒」聲','打字機凌空飛起','兩則共享打字機母題，但分屬 1963 原址與 1974 美利大廈。');
addNetEdgeReason('打字機發出「卡嗒」聲','打字機不翼而飛','同出 M05 對差估署辦公室的回憶，是同一物件異聞群。');
addNetEdgeReason('打字機不翼而飛','打字機凌空飛起','打字機反覆出現，顯示兩個年代用同一物件講辦公室失控。');
addNetEdgeReason('1963','差餉估價署','差估署是 1963 年原址的 사용者與報告者（M02／M03）。');
addNetEdgeReason('美利樓','日佔時期','日佔時美利樓曾作日軍憲兵總部，屬戰時空間背景（M07）。');
addNetEdgeReason('日佔時期','日軍憲兵總部','憲兵總部是日佔時期進駐美利樓的機關。');
addNetEdgeReason('1982後','拆卸重建','1982 拆卸是 M01／M05 的共同時間起點。');
addNetEdgeReason('日軍憲兵總部','酷刑','酷刑傳聞直接依附日軍憲兵總部這個使用者。');
addNetEdgeReason('成嘉士','香港佛教聯會','1963 年由差估署署長成嘉士聯絡佛聯會安排法事（M02／M03）。');
addNetEdgeReason('成嘉士','差餉估價署','成嘉士是 1963 年差餉估價署署長。');
addNetEdgeReason('差餉估價署','美利樓','差估署是 1963 年美利樓原址的政府使用者。');
addNetEdgeReason('香港佛教聯會','法事','佛聯會是安排法事的宗教團體。');
addNetEdgeReason('謝順佳','拆卸重建','謝順佳以建築拓展署建築師身分講述拆卸重建（M05）。');
addNetEdgeReason('拆卸重建','法事','M05 的 1982 回顧把臨別法事放在拆卸背景下。');
addNetEdgeReason('香港佛教聯會','拆卸重建','佛聯會在 1963 與 1982 兩次回顧中都被聯到舊樓告別。');
addNetEdgeReason('差餉估價署','法事','差估署是 1963 年法事的求助方。');
addNetEdgeReason('差餉估價署','香港佛教聯會','M02 寫差估署高級人員聯絡香港佛教聯會商議。');
addNetEdgeReason('1974','美利大廈','1974 是美利大廈事件的時間錨點。');
addNetEdgeReason('惠柳新','香港佛教聯會','M07 記惠柳新低調聯絡佛聯會作 1974 法事。');
addNetEdgeReason('惠柳新','美利大廈','惠柳新任內的 1974 事件發生在美利大廈。');
addNetEdgeReason('美利大廈','法事','1974 美利大廈運輸署曾舉行法事安人心（M04）。');
// 第二夜
addNetEdgeReason('外籍醫護宿舍','日佔前','1891 年落成的最早用途，早於日佔。');
addNetEdgeReason('精神病院女病房','日佔前','1939 年改作女病房，仍屬戰前。');
addNetEdgeReason('日佔時期','日軍行刑場','行刑場說法是日佔時期的戰時傳聞。');
addNetEdgeReason('日佔後','華人女子精神病院','1945 年起改作華人女子精神病院（H05）。');
addNetEdgeReason('日佔後','高街鬼屋','鬼屋稱號與空置鬼故主要在戰後累積。');
addNetEdgeReason('日佔後','空置','病人轉往青山與門診結束都在戰後，形成長期空置。');
addNetEdgeReason('2001後','西營盤社區綜合大樓','2001 年起重建，2006 年啟用（H01／H05）。');
addNetEdgeReason('2001後','列為法定古蹟','2015 年列為法定古蹟，屬 2001 以後的保育認定。');
addNetEdgeReason('列為法定古蹟','部份拆卸只留立面游廊','保育認定落實為保留立面與 L 形遊廊的折衷方案。');
addNetEdgeReason('《大迷信》','無腳神父','H01 的無腳神父形象直接來自節目畫面。');
addNetEdgeReason('能量球','高街鬼屋','能量球是靈探者在高街鬼屋拍到／叙述的異象（H03）。');
addNetEdgeReason('鬼叫','高街鬼屋','叫聲被居民解讀為鬼屋的聽覺異象（H03）。');
addNetEdgeReason('高街鬼屋','行刑情景','節目與推廣冊把日軍行刑情景放進鬼屋敘事（H02）。');
addNetEdgeReason('高街鬼屋','撞牆聲','撞牆聲是鬼屋最常被引用的聲音傳聞（H02／H03）。');
addNetEdgeReason('《大迷信》','高街鬼屋','靈異片在此取景，令鬼屋稱號廣為流傳（H02）。');
addNetEdgeReason('空置','高街鬼屋','閒置多年的建築更容易被填入鬼故（H01／H05）。');
addNetEdgeReason('屋宇署ASD','官方探靈小組','屋宇署要求小組提出合理評估向承建商交代（H03）。');
addNetEdgeReason('官方探靈小組','合理化原因','小組結論就是可對外說明的合理化原因。');
addNetEdgeReason('合理化原因','道友','地牢聲響被解釋為道友追龍（H03）。');
addNetEdgeReason('道友','追龍','追龍是道友被指從事的吸食行為。');
addNetEdgeReason('發展局','旅遊宣傳','官方陣線同時處理保育與文物旅遊推廣（H02／H03）。');
addNetEdgeReason('旅遊宣傳','《大迷信》','官方推廣冊引用著名靈異片作景點敘事（H02）。');
addNetEdgeReason('《大迷信》','行刑情景','節目再現了自稱目擊日軍行刑的說法（H02）。');
addNetEdgeReason('《大迷信》','撞牆聲','節目把撞牆而死與碰撞聲帶進大眾認識（H02）。');
addNetEdgeReason('合理化原因','鬼叫','小組把叫聲解釋為樓上青年玩鬧或服藥（H03）。');
addNetEdgeReason('青山精神健康學院','考證研究','制度沿革是 H04 考證高街用途的基礎。');
addNetEdgeReason('追龍','鬼叫','追龍之說正是用來解釋地牢傳出的叫聲（H03）。');
addNetEdgeReason('社交平台群組','傳播鬼故','PTT 轉錄與恐怖在線等群組讓鬼故不停被轉述（H01／H04）。');
addNetEdgeReason('傳播鬼故','能量球','能量球相片是媒介轉述中最具體的異象證據。');
addNetEdgeReason('傳播鬼故','無腳神父','無腳神父形象經《大迷信》與網上貼文雙重擴散。');
addNetEdgeReason('歷史研究組織（e.g. 港識多史）','考證研究','港識多史以沿革與回憶做考證（H05）。');
addNetEdgeReason('考證研究','澄清鬼故','考證的目的就是把鬼故拆回可查證的歷史背景。');
addNetEdgeReason('學者','考證研究','學者提出詰問，與歷史組織同屬考證一方。');
// 第三夜
addNetEdgeReason('雞籠灣墳場','潮州社群','1920 年代政府批地給潮洲社群建墳場（W01）。');
addNetEdgeReason('雞籠灣墳場','1920年代','墳場在 1920 年代形成。');
addNetEdgeReason('政府','雞籠灣墳場','政府是批出墳場土地的決策者（W01）。');
addNetEdgeReason('日佔時期','亂葬崗','戰時死亡與臨時埋葬被街坊回憶為亂葬崗（W03）。');
addNetEdgeReason('1920年代','農地','W05 航拍對照指出北面在該時期已是農地。');
addNetEdgeReason('1963年','華富邨','華富邨在 1963 年入伙，地貌從此改變（W01）。');
addNetEdgeReason('華富邨','市鎮式','W06 記設計以市鎮式概念規劃屋邨。');
addNetEdgeReason('華富邨','迷你社區','W06 形容華富邨像一個迷你社區。');
addNetEdgeReason('1963年','石棺','石棺傳聞附會在 1963 年地基工程上（W04）。');
addNetEdgeReason('日佔時期','半夜步操聲','步操聲是戰時記憶轉化成的夜間聽覺傳聞（W03）。');
addNetEdgeReason('日佔時期','升降機內軍服屍體','軍服屍體說法直接指向日佔時期的死亡記憶（W03）。');
addNetEdgeReason('1920年代','頭骨','頭骨在舊墳場遺留的爛地被拾到，接回 1920 年代（W03）。');
addNetEdgeReason('華富邨居民','華富盂蘭勝會','盂蘭勝會是居民延續的祭祀與社區實踐（W01）。');
addNetEdgeReason('瀑布灣','華富邨居民','街坊在海灣一帶生活、玩耍與聽故事（W03）。');
addNetEdgeReason('瀑布灣','頭骨','頭骨是在瀑布灣附近的爛地拾到（W03）。');
addNetEdgeReason('瀑布灣','水鬼','跳水與被拉下水的傳聞依附瀑布灣（W03）。');
addNetEdgeReason('華富邨居民','天井','天井是居民隔欄聊天的具體生活空間（W06）。');
addNetEdgeReason('華富邨居民','互相照顧','鄰居買菜、照顧小孩是 W06 的互助記憶。');
addNetEdgeReason('華富邨居民','守衛','沒有保安時由鄰居充當彼此守衛（W06）。');
addNetEdgeReason('華富盂蘭勝會','孤魂野鬼','不寫名字的紙包被街坊猜是獻給孤魂野鬼（W03）。');
function snippetAround(s, phrase, before, after){
  const at=phrase ? s.indexOf(phrase) : -1;
  if(at<0) return s.length>after+before+6 ? s.slice(0,after+before)+'…' : s;
  const start=Math.max(0,at-before), end=Math.min(s.length,at+phrase.length+after);
  return (start?'…':'')+s.slice(start,end)+(end<s.length?'…':'');
}
function nightArticleText(night){
  if(typeof ARTICLES==='undefined'||!night) return [];
  const prefix='n'+night.id, out=[];
  Object.keys(ARTICLES).filter(k=>k.indexOf(prefix)===0).forEach(k=>{
    const a=ARTICLES[k], code=k.slice(2).toUpperCase();
    const add=t=>{ const s=stripHTML(t); if(s) out.push({code,s,kind:a.kind||'',article:a.label||''}); };
    (a.headline||[]).forEach(add);
    (a.paras||[]).forEach(add);
    if(a.key) add(a.key);
    (a.thread||[]).forEach(t=>add(t.text||t));
    (a.reports||[]).forEach(r=>(r.paras||[]).forEach(add));
    (a.clips||[]).forEach(c=>add(c.text||c.body||c));
  });
  return out;
}
function netTextAnalysis(n,night){
  const lines=nightArticleText(night), label=String(n.label||'');
  /* v2.5.8：先查閱讀理解對照表；表裡的 core 是縮短節點的核心字眼。
     逐字標題找不到時，改數 core，避免「無故消失的客人／打字機凌空飛起」永遠是 0。 */
  const analysis=NET_NODE_ANALYSIS[label]||null;
  const exp=NET_LABEL_EXPANSIONS[label];
  const nodeCtx=stripHTML(n.ctx||'');
  const generic=/^(事件|鬼故)\s*[·．:：]/.test(nodeCtx);
  const meaning=analysis&&analysis.meaning ? analysis.meaning
    : (generic ? stripHTML(NET_NODE_BRIEF[label]||nodeCtx) : nodeCtx);
  const core=analysis&&analysis.core ? analysis.core : label;
  const terms=[].concat((analysis&&analysis.terms)||[],(exp&&exp.terms)||[]).filter(Boolean);
  const needsExpansion=!!analysis||!!exp||generic;
  let exactFreq=0, coreFreq=0;
  const exact=[], extended=[], seen=new Set();
  const pushHit=(line,phrase,isExt)=>{
    const key=line.code+'|'+line.s;
    if(seen.has(key)) return;
    seen.add(key);
    (isExt?extended:exact).push({
      code:line.code,
      text:snippetAround(line.s,phrase,isExt?12:16,isExt?62:38),
      extended:!!isExt
    });
  };
  lines.forEach(line=>{
    let from=0, at;
    while(label && (at=line.s.indexOf(label,from))!==-1){ exactFreq++; from=at+label.length; }
    if(label && line.s.indexOf(label)>=0 && exact.length<2) pushHit(line,label,false);
  });
  if(core && core!==label){
    lines.forEach(line=>{
      let from=0, at;
      while((at=line.s.indexOf(core,from))!==-1){ coreFreq++; from=at+core.length; }
      if(line.s.indexOf(core)>=0 && extended.length<3) pushHit(line,core,true);
    });
  }
  terms.forEach(term=>{
    lines.forEach(line=>{ if(extended.length<3 && line.s.indexOf(term)>=0) pushHit(line,term,true); });
  });
  const freq=exactFreq||coreFreq;
  if(needsExpansion && extended.length<2){
    const reasonText=analysis&&analysis.reason ? analysis.reason : (exp?exp.reason:'');
    const expCode=(reasonText.match(/[MHWD]\d{2}/)||[])[0];
    const codes=expCode ? [expCode] : (meaning.match(/[MHWD]\d{2}/g)||[]);
    codes.forEach(code=>lines.forEach(line=>{
      if(extended.length<3 && line.code===code) pushHit(line,null,true);
    }));
  }
  if(needsExpansion && extended.length<2){
    const prefer = n.group==='ghost' ? ['forum','thread','report'] : ['newspaper','official','report'];
    lines.forEach(line=>{
      if(extended.length<3 && prefer.some(k=>String(line.kind||'').indexOf(k)>=0)) pushHit(line,null,true);
    });
  }
  const hits=exact.concat(extended).slice(0,3);
  // 本夜文字分頁的詞頻表：列出與此節點／核心詞有關的前幾項
  const pool=(night.textAnalysis&&night.textAnalysis.words)||[];
  const related=pool.filter(w=>label.indexOf(w.w)>=0 || core.indexOf(w.w)>=0
    || w.ctx.some(c=>stripHTML(c).indexOf(label)>=0 || stripHTML(c).indexOf(core)>=0)).slice(0,3);
  const reason=analysis&&analysis.reason ? analysis.reason : (exp?exp.reason:'');
  const ctx=meaning+reason;
  const clusters=(night.textAnalysis&&night.textAnalysis.clusters)||[];
  let focus=null, best=-1;
  clusters.forEach(c=>{
    const words=String(c.words||'').split(/[·、,，\s]+/).filter(Boolean);
    const score=words.reduce((s,w)=>s+(ctx.indexOf(w)>=0?2:0)+(label.indexOf(w)>=0?2:0),0)
      + (String(c.name||'').split('').filter(ch=>ctx.indexOf(ch)>=0).length)*0.15;
    if(score>best){ best=score; focus=c; }
  });
  return {freq,hits,related,focus,maxFreq:Math.max(1,...pool.map(w=>w.n||0)),
    expanded:!!analysis||!!exp,meaning,core};
}
function netLinkHint(net,n,night){
  const pairs=net.targets[net.qid]||[];
  const byId={}; net.nodes.forEach(x=>{byId[x.id]=x;});
  const partners=[];
  pairs.forEach(([a,b])=>{
    const other=a===n.id?b:(b===n.id?a:null);
    if(other && byId[other] && partners.indexOf(byId[other].label)<0) partners.push(byId[other].label);
  });
  const label=String(n.label||'');
  const analysis=NET_NODE_ANALYSIS[label]||null;
  const exp=NET_LABEL_EXPANSIONS[label];
  const nodeCtx=stripHTML(n.ctx||'');
  const generic=/^(事件|鬼故)\s*[·．:：]/.test(nodeCtx);
  const meaning=analysis&&analysis.meaning ? analysis.meaning
    : (generic ? stripHTML(NET_NODE_BRIEF[label]||nodeCtx) : nodeCtx);
  let reason=analysis&&analysis.reason ? analysis.reason : (exp?exp.reason:'');
  if(!reason){
    const code=(meaning.match(/[MHWD]\d{2}/)||[])[0];
    const cleaned=meaning
      .replace(/^\s*[MHWD]\d{2}\s*[：:]\s*/,'')
      .replace(/^\s*(地點|地方|人物機構|機構／人物|時間|事件|鬼故)\s*[·．:：]\s*/,'');
    if(cleaned && cleaned!==label){
      reason=cleaned.replace(/[。；！？]+$/,'')+(code?`（${code}）`:'');
    } else {
      const ta=netTextAnalysis(n,night);
      const hit=ta.hits.find(h=>h.text.indexOf(label)>=0)||ta.hits[0];
      if(hit){
        let s=hit.text.replace(/^…/,'').replace(/…$/,'');
        const stop=s.search(/[。；！？]/);
        if(stop>8) s=s.slice(0,stop);
        reason=(s.length>30?s.slice(0,30).replace(/[、，,]\s*$/,'')+'…':s)+`（${hit.code}）`;
      }
    }
  }
  reason=String(reason).replace(/[。；！？]+$/,'').trim();
  if(!reason) reason=`「${label}」與本夜檔案相近段落`;
  if(!partners.length) return `${reason}——這題暫時沒有指定連線，可自行畫出你認為成立的關係。`;
  /* v2.5.8：逐條說明自己為什麼這樣連，不再只丟一串伙伴名稱。 */
  const links=partners.map(p=>{
    const why=netEdgeReason(label,p)||'兩者同屬本題的檔案脈絡，可對讀上方節點解讀。';
    return `<li><b>「${p}」</b>：${why}</li>`;
  }).join('');
  return `<p>${reason}</p><ul class="nc-link-list">${links}</ul>`;
}
function showNetContext(net,id,night){
  const el=$('net-context'), n=net.nodes.find(x=>x.id===id); if(!el||!n) return;
  el.classList.remove('nc-empty');
  const gl={地點:'地點',人物機構:'人物／機構',時間:'時間',事件:'事件',鬼故:'鬼故'}[n.group]||n.group;
  const ta=netTextAnalysis(n,night);
  /* 狀態列要跟著實際操作走：選第一點、取消選取、連第二點各不同。 */
  const prev=S.netSel, other=prev?net.nodes.find(x=>x.id===prev):null;
  let status;
  if(!prev) status=`◈ 已選「${n.label}」— 再按另一節點連線`;
  else if(prev===id) status=`◈ 已取消選取「${n.label}」`;
  else {
    const existed=netEdgesFor(net.qid).has([prev,id].sort().join('|'));
    status=existed
      ? `◈「${other?other.label:''}」↔「${n.label}」已經連線`
      : `✓ 已連線「${other?other.label:''}」↔「${n.label}」`;
  }
  const freqHTML=`<div class="nc-freq"><div class="nc-freq-h">詞頻 <b>${ta.freq}</b> 次 <small>本夜 ${nightArticleText(night).length} 段文本內實際出現次數</small></div>
    <div class="nc-freq-bar"><i style="width:${Math.min(100,ta.freq*9)}%"></i></div>
    ${ta.related.length?`<div class="nc-freq-related">相關高頻詞：${ta.related.map(w=>`<span>${w.w} ${w.n}</span>`).join('')}</div>`:''}</div>`;
  const meaningHTML=ta.meaning
    ? `<div class="nc-meaning"><div class="nc-ctx-h">節點解讀</div><p>${ta.meaning}${ta.core&&ta.core!==n.label?`<small>核心字眼：${ta.core}</small>`:''}</p></div>`
    : '';
  const ctxHTML=`<div class="nc-ctx"><div class="nc-ctx-h">上下文</div>${ta.hits.length
    ? ta.hits.map(h=>`<p><span class="nc-code">${h.code}</span>${h.extended?'<span class="nc-ext">延伸</span>':''}「${h.text}」</p>`).join('')
    : '<p class="nc-no-ref">本夜原文沒有直接出現這個詞，屬分析／標記用語；請對讀文字分頁的詞群。</p>'}</div>`;
  const clusterHTML=`<div class="nc-cluster"><div class="nc-ctx-h">詞群聚焦</div>${ta.focus
    ? `<strong>${ta.focus.name}</strong><span>${ta.focus.words}</span>`
    : '<span>沒有明確詞群；試著從上下文裡找出共同主題。</span>'}</div>`;
  /* v2.4.8b：連線提示放在最前面。面板本身可捲動，若把提示放到最底，
     玩家按節點後還要再捲一次才看得到「因此應連到⋯」，等於沒有提示。 */
  el.innerHTML=`<div class="nc-h">${n.label}<small>${gl}${ta.freq?` · 詞頻 ${ta.freq}`:''}</small></div>`
    +`<div class="nc-status${status.charAt(0)==='✓'?' ok':''}">${status}</div>`
    +meaningHTML
    +`<div class="nc-hint"><div class="nc-ctx-h">連線提示</div>${netLinkHint(net,n,night)}</div>`
    +`<div class="nc-analysis"><div class="nc-analysis-title">文本分析 · 詞頻／上下文／詞群聚焦</div>${freqHTML}${ctxHTML}${clusterHTML}</div>`;
  // 完成任務會觸發整頁重繪，記住這份內容以便還原
  S.netContextId=id; S.netContextHTML=el.innerHTML;
  /* v2.4.8c：提示與網絡 3:7 左右並排，面板本來就在畫面上，不需再捲動頁面。 */
}
/* v2.4.8：連線一律直線，節點不可拖曳、滑過不高亮、沒有「還原排版」。
   作者要求把模仿 Gemini Canvas 的一切改動刪掉，改回參考圖那種細直線聚簇網絡。 */
function drawNetEdge(parent,p1,p2,cls){
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',`M${p1.x.toFixed(1)},${p1.y.toFixed(1)} L${p2.x.toFixed(1)},${p2.y.toFixed(1)}`);
  path.setAttribute('fill','none');
  path.setAttribute('class',cls);
  parent.appendChild(path);
}
/* 這一題所有節點的實際像素座標：直接用作者通道算好的 0–1 位置換算，不再疊玩家位移 */
function netCoords(net){
  const out={};
  net.nodes.forEach(n=>{
    const r=n.r||netNodeRadius(n);
    out[n.id]={ x:n.x*NET_W, y:n.y*NET_H, r };
  });
  return out;
}
function netDrawEdges(net,coords){
  const eg=$('net-edges'); if(!eg) return;
  eg.innerHTML='';
  const pairs=net.targets[net.qid]||[];
  netEdgesFor(net.qid).forEach(key=>{
    const [a,b]=key.split('|'); if(!coords[a]||!coords[b]) return;
    const correct=pairs.some(pair=>(pair[0]===a&&pair[1]===b)||(pair[0]===b&&pair[1]===a));
    drawNetEdge(eg,coords[a],coords[b],correct?'net-edge correct':'net-edge other');
  });
}
function drawNetwork(net,night) {
  const eg=$('net-edges'), ng=$('net-nodes'); if(!eg||!ng) return;
  const gap=(typeof NET_LABEL_GAP!=='undefined')?NET_LABEL_GAP:13;
  const dy=(typeof NET_LABEL_DY!=='undefined')?NET_LABEL_DY:15;
  const coords=netCoords(net);
  netDrawEdges(net,coords);
  ng.innerHTML='';
  net.nodes.forEach(n=>{
    const p=coords[n.id];
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('class','net-node'+(S.netSel===n.id?' sel':'')); g.setAttribute('data-group',n.group); g.dataset.id=n.id;
    const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
    const r=p.r;
    c.setAttribute('cx',p.x.toFixed(1));c.setAttribute('cy',p.y.toFixed(1));c.setAttribute('r',r.toFixed(1));
    const tip=document.createElementNS('http://www.w3.org/2000/svg','title');
    tip.textContent=(n.n?`詞頻 ${n.n} · `:'')+(n.ctx||n.label);
    c.appendChild(tip);
    const t=document.createElementNS('http://www.w3.org/2000/svg','text');
    t.setAttribute('x',p.x.toFixed(1));t.setAttribute('y',(p.y+r+gap).toFixed(1));
    const chars=[...n.label], lines=[];
    for(let i=0;i<chars.length;i+=9) lines.push(chars.slice(i,i+9).join(''));
    lines.forEach((line,i)=>{
      const span=document.createElementNS('http://www.w3.org/2000/svg','tspan');
      span.setAttribute('x',p.x.toFixed(1)); span.setAttribute('dy',i===0?0:dy); span.textContent=line;
      t.appendChild(span);
    });
    g.appendChild(c);g.appendChild(t); ng.appendChild(g);
    g.addEventListener('click',()=>onNodeClick(n.id,net,night));
  });
}
function onNodeClick(id,net,night) {
  showNetContext(net,id,night);
  if(S.netSel===null){ S.netSel=id; drawNetwork(net,night); setStatus(`已選「${net.nodes.find(n=>n.id===id).label}」— 再按另一節點連線`); return; }
  if(S.netSel===id){ S.netSel=null; drawNetwork(net,night); return; }
  const a=S.netSel, b=id; S.netSel=null;
  const key=[a,b].sort().join('|');
  const edges=netEdgesFor(net.qid);
  if(!edges.has(key)) {
    edges.add(key);
    const pairs=net.targets[net.qid]||[];
    if(pairs.length && pairs.every(p=>edges.has([p[0],p[1]].sort().join('|')))) completeTask(net.qid,'本題連線完成');
    tutorialAction('connect');
  }
  drawNetwork(net,night);
}
function completeTask(id,msg) {
  if(S.completed.has(id)) return;
  S.completed.add(id); SFX.good(); toast(msg||'任務完成','ok');
  const night=NIGHTS[S.night-1];
  const isNetwork=night && night.report.flatMap(c=>c.steps).some(s=>s.id===id&&s.type==='network');
  if(isNetwork){
    if(!freePower()){
      S.battery=Math.min(100,S.battery+NETWORK_BONUS);
      toast(`網絡問題完成！電量 +${NETWORK_BONUS}%`,'ok');
    } else toast('網絡問題完成！','ok');
  } else {
    S.textBonuses++;
    const allSourceDone=night && night.docs.length && night.docs.every(d=>S.completed.has(`${d.id}:classify`));
    if(allSourceDone && !S.sourceBonusNights.has(S.night)){
      S.sourceBonusNights.add(S.night);
      if(!freePower()){
        S.battery=Math.min(100,S.battery+SOURCE_CLASS_BONUS);
        toast(`全部來源判斷完成！電量 +${SOURCE_CLASS_BONUS}%`,'ok');
      } else toast('全部來源判斷完成！','ok');
    }
  }
  if(completedThisNight().length===nightTaskTotal() && !S.reportDoneNights.has(S.night)){
    S.reportDoneNights.add(S.night);
    toast('整份報告完成！','ok');
  }
  persist(); updateHUD(); renderMonitor();
}

/* ============ tutorial ============ */
function renderTutorialStep() {
  const st = TUTORIAL_STEPS[S.tutorialStep]; if(!st) return;
  $('tut-step-count').textContent = `步驟 ${S.tutorialStep+1} / ${TUTORIAL_STEPS.length}`;
  $('tut-step-title').textContent = st.title;
  const bodyEl=$('tut-step-body');
  bodyEl.innerHTML = st.body || '';
  bodyEl.classList.toggle('hidden', !st.body);
  $('tut-step-action').textContent = st.action || '';
  $('tut-prev').disabled = S.tutorialStep===0;
  $('tut-next').textContent = S.tutorialStep===TUTORIAL_STEPS.length-1 ? '開始第一夜 →' : '下一步';
  const nar=$('tut-narration');
  if(st.narration){
    const txt=$('tut-narration-text'); txt.textContent=st.narration;
    txt.classList.remove('typing'); void txt.offsetWidth; txt.classList.add('typing');
    nar.classList.remove('hidden'); playNarrationCue();
  } else nar.classList.add('hidden');
}
function tutorialAction(key) {
  if(!S.tutorial) return;
  const st = TUTORIAL_STEPS[S.tutorialStep];
  if(!st || st.wait!==key) return;
  /* v2.5.0 第 4 步：開報告先記下來，不立即跳步；旁白明說「了解完之後可以點下一步」。 */
  if(st.id==='report' && key==='tab:report'){
    S.tutorialReportSeen=true;
    SFX.good(); toast('報告已開啟 · 按「下一步」繼續');
    return;
  }
  SFX.good(); toast('正確！');
  if(key==='room'){
    // v2.5.0 第 8 步點了房間才讓教學用影逐步走向保安室（1.5 秒）
    const tg=S.ghosts.find(g=>g.tutorial && g.tutorialHold);
    if(tg) tg.tutorialHold=false;
  }
  if(S.tutorialStep < TUTORIAL_STEPS.length-1){ S.tutorialStep++; renderTutorialStep(); }
}
function tutorialNext() {
  const st = TUTORIAL_STEPS[S.tutorialStep];
  /* 第 4 步例外：必須先點過報告分頁，再按下一步。 */
  if(st.id==='report'){
    if(!S.tutorialReportSeen){ toast('先點擊「報告」分頁','warn'); return; }
    S.tutorialReportSeen=false; S.tutorialStep++; SFX.good(); renderTutorialStep(); return;
  }
  if(st.wait!=='next'){ toast('請先完成面板提示的操作','warn'); return; }
  if(S.tutorialStep >= TUTORIAL_STEPS.length-1){ SFX.good(); startNight(S.startNightAt||1); return; }
  S.tutorialStep++; SFX.good(); renderTutorialStep();
}
function tutorialPrev(){ if(S.tutorialStep>0){ S.tutorialStep--; renderTutorialStep(); } }

/* ============ night end / ending ============ */
function endNight() {
  clearNightState(); silenceAudio(); S.nightFinished=true;
  const nofog=S.difficulty==='noghost';
  const done=completedThisNight().length, total=S.completed.size, night=NIGHTS[S.night-1];
  $('stat-ghosts').textContent=`${S.blocked} / ${S.threatsTotal}`;
  $('stat-tasks').textContent=`${done} / ${nightTaskTotal()}`;
  $('stat-total').textContent=`${validCompletedTotal()} / ${allTaskTotal()}`;
  $('summary-title').textContent=`第${['一','二','三'][S.night-1]}夜 · ${night.name} · 結算`;
  $('summary-report').innerHTML=`<div class="sr-title">本夜評語</div>${night.summaryLine}<br><br><span class="muted">死亡次數不影響結局。未完成的結論可在檔案庫查看來源，但任務進度不會補回。</span>${nofog?'<br><br><span class="muted">無鬼模式不扣電量，也不會自動過夜：可以留下繼續查閱，或自行決定何時前往下一夜。</span>':''}`;
  $('btn-summary-stay').classList.toggle('hidden', !nofog);
  $('btn-summary-next').textContent = nofog ? (S.night>=3?'查看結局 →':'進入下一夜 →') : '繼續';
  persist({ night: nofog ? S.night : Math.min(S.night+1,4) });
  show('screen-summary');
}
function stayInNight(){
  resumeAudio(); S.nightFinished=false; S.paused=false;
  show('screen-game'); startLoop();
  toast('留在這一夜 · 不扣電量，何時前往下一夜由你決定','ok');
}
function summaryNext(){ if(S.night>=3) showEndingSetup(); else startNight(S.night+1); }
let selectedEnding=null;
function showEndingSetup() {
  silenceAudio();
  const total=validCompletedTotal(), TOTAL=allTaskTotal(), full=total>=TOTAL;
  selectedEnding=null;
  $('ending-eyebrow').textContent = full?'終局 · 全部結論完成':`終局 · 任務進度 ${total}/${TOTAL}`;
  $('ending-title').textContent='選擇';
  $('ending-body').innerHTML = full
    ? `你已完成全部 ${TOTAL} 個任務，可以選擇如何對待這些故事。`
    : `三晚總任務進度未達 100%（${total}/${TOTAL}），只能進入結局 A「驅除」。<br><span class="eb-note">未完成的結論會在畫面提示。</span>`;
  $('ending-choice').classList.remove('hidden'); $('btn-ending-confirm').classList.add('hidden');
  const b=$('ending-b'); b.classList.toggle('locked',!full);
  b.querySelector('span').textContent = full?'承認這些人曾經存在，留下可查證的紀錄。':`需要 ${TOTAL}/${TOTAL} 任務完成才能選擇。`;
  document.querySelectorAll('.ending-card').forEach(c=>{
    c.classList.remove('selected');
    c.onclick=()=>{
      if(c.classList.contains('locked')){ toast(`需要先完成全部 ${TOTAL} 個任務`,'warn'); return; }
      document.querySelectorAll('.ending-card').forEach(x=>x.classList.remove('selected'));
      c.classList.add('selected'); selectedEnding=c.dataset.ending;
      $('btn-ending-confirm').classList.remove('hidden');
    };
  });
  show('screen-ending');
}
function confirmEnding() {
  if(!selectedEnding) return;
  const e=ENDINGS[selectedEnding]; S.endingSeen=selectedEnding; persist();
  $('ending-eyebrow').textContent='終局'; $('ending-title').textContent=e.title;
  $('ending-body').innerHTML=e.body + (selectedEnding==='A' && validCompletedTotal()<allTaskTotal() ? `<br><span class="eb-note">未完成：${allTaskTotal()-validCompletedTotal()} 個任務。那些故事再次沒有人記錄。</span>`:'');
  $('ending-choice').classList.add('hidden'); $('btn-ending-confirm').classList.add('hidden'); resumeAudio(); SFX.good();
}

/* ============ database ============ */
function initDatabase() {
  const list=$('db-list'); list.innerHTML='';
  const bar=document.createElement('div'); bar.className='doc-filters db-filters';
  bar.innerHTML=DOC_CATEGORIES.map(c=>`<button class="doc-filter ${S.dbFilter===c?'active':''}" data-cat="${c}">${c}</button>`).join('');
  list.appendChild(bar);
  NIGHTS.forEach(n=>n.docs.forEach(d=>{
    if(S.dbFilter!=='全部' && docTags(d.id)[0]!==S.dbFilter) return;
    const it=document.createElement('div'); it.className='db-item'; it.dataset.id=d.id;
    it.innerHTML=`${d.title}<small>${d.brief||''}</small><small>第${n.id}夜 · ${d.source} · ${d.status}</small>${docTagHTML(d.id)}`;
    it.onclick=()=>openDbDoc(d,n); list.appendChild(it);
  }));
  bar.querySelectorAll('.doc-filter').forEach(b=>b.onclick=()=>{ S.dbFilter=b.dataset.cat; initDatabase(); });
  $('db-main').innerHTML='<div class="db-empty">選擇左側檔案以閱讀。</div>';
}
function openDbDoc(d,n) {
  document.querySelectorAll('.db-item').forEach(x=>x.classList.toggle('selected',x.dataset.id===d.id));
  $('db-main').innerHTML=`<div class="db-doc"><h2>${d.title}</h2>
    <div class="dbmeta">第${['一','二','三'][n.id-1]}夜 · ${d.date}<br>來源類型：${d.source} · 證據狀態：${d.status}</div>
    ${docHeaderHTML(d)}${articleHTML(d)}${docTagHTML(d.id)}${clippingHTML(d.clipping)}${transcriptHTML(d)}${d.body}${docLinks(d)}<div class="db-evidence">證據狀態：${d.status}</div>
    <div class="db-warn">資料說明：本檔案按《港島鬼故三案研究小冊子》與《港島鬼故事地圖資料彙編》的短引、年代錨點及來源編號整理。直接引文保留原有語言，分析與情境重構另外標示。仍待核的版次、時間碼、款項與範圍一律標「待查」，不當作定論。</div></div>`;
  bindDocInteractions($('db-main'),d,()=>{});
}

/* ============ bindings ============ */
function bind() {
  /* v2.5.4：不同瀏覽器／協定各有自己的 localStorage。把舊存檔的音效開關反映到勾選框，
     免得外部瀏覽器留著「音效關」的存檔、畫面卻顯示「開啟音效」已勾。 */
  const svAudio=loadSave();
  if(svAudio && svAudio.audio===false){
    $('opt-audio').checked=false;
    const h=$('audio-hint'); if(h) h.textContent='音效目前為關閉；請在「新遊戲 → 遊戲設定」勾選開啟音效，再按一下畫面';
  }
  /* 舊存檔可能缺 audio 欄位（undefined），一律視為開啟，避免整個遊戲靜音。 */
  if(svAudio && svAudio.audio===undefined) svAudio.audio=true;
  $('btn-new').onclick=goNewGame;
  $('btn-continue').onclick=()=>{
    const sv=loadSave(); if(!sv) return; ensureAudio();
    if(sv.audio===false) toast('這個存檔設定為靜音；可在「新遊戲 → 遊戲設定」重新開啟音效','ok');
    S=freshState(sv.difficulty,sv.audio!==false,sv);
    if(S.night>3) showEndingSetup(); else startNight(S.night);
  };
  $('btn-database').onclick=()=>{ initDatabase(); show('screen-database'); };
  $('btn-about').onclick=()=>show('screen-about');
  $('btn-about-home').onclick=()=>show('screen-home');
  $('btn-db-home').onclick=()=>show('screen-home');

  // CRT 過場可隨時略過
  $('btn-intro-skip').onclick=skipIntro;
  document.addEventListener('keydown',e=>{
    if($('screen-intro').classList.contains('active') && (e.key==='Enter'||e.key===' '||e.key==='Escape')){
      e.preventDefault(); skipIntro();
    }
  });

  document.querySelectorAll('.diff-card').forEach(c=>c.onclick=()=>{
    document.querySelectorAll('.diff-card').forEach(x=>x.classList.remove('selected'));
    c.classList.add('selected');
  });
  // 開始位置：左「從新開始」／右「跳轉至」，二選一
  const pickStart=which=>{
    $('btn-start-fresh').classList.toggle('selected',which==='fresh');
    $('btn-start-jump').classList.toggle('selected',which==='jump');
  };
  $('btn-start-fresh').onclick=()=>pickStart('fresh');
  $('btn-start-jump').onclick=()=>pickStart('jump');
  $('opt-start-night').onchange=()=>pickStart('jump');
  $('btn-setup-back').onclick=()=>show('screen-home');
  $('btn-setup-start').onclick=()=>{
    const diff=document.querySelector('.diff-card.selected').dataset.diff;
    const audio=$('opt-audio').checked;
    const jump=$('btn-start-jump').classList.contains('selected');
    const startAt=Math.max(1,Math.min(3,parseInt($('opt-start-night').value,10)||1));
    localStorage.removeItem(SAVE_KEY);
    S=freshState(diff,audio,null); ensureAudio();
    S.startNightAt=startAt;
    if(jump){ toast(`跳轉至第${['一','二','三'][startAt-1]}夜`,'ok'); startNight(startAt); }
    else startTutorial();
  };

  $('room-monitor').addEventListener('click',openMonitor);
  $('room-computer').addEventListener('click',openComputer);
  $('btn-room-cam').onclick=openMonitor;
  $('btn-room-comp').onclick=openComputer;
  $('btn-cam-toggle').onclick=toggleMonitor;
  $('btn-comp-toggle').onclick=toggleComputer;
  // 結界只有桌上一個按鈕，護住整間保安室
  $('desk-ward-button').addEventListener('click',placeWard);

  document.querySelectorAll('.tab').forEach(t=>t.onclick=()=>{
    S.currentTab=t.dataset.tab; renderTabs(); renderMonitor();
    tutorialAction(`tab:${S.currentTab}`);
  });

  // 鍵盤 1–9 直接切換對應監控畫面（教程只有 1–2）
  document.addEventListener('keydown', e=>{
    if(!S || S.paused || !$('screen-game').classList.contains('active')) return;
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    const tag=e.target && e.target.tagName;
    if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT') return;
    if(!/^[1-9]$/.test(e.key)) return;
    const i=+e.key-1;
    if(i>=roomsNow().length || i===securityIndex()) return;
    e.preventDefault();
    if(!S.monitorOn) openMonitor();
    selectRoom(i);
  });

  $('tut-next').onclick=tutorialNext;
  $('tut-prev').onclick=tutorialPrev;
  $('btn-tut-skip').onclick=skipTutorial;
  $('btn-tut-min').onclick=()=>{
    const p=$('tut-panel'), min=p.classList.toggle('minimized');
    $('btn-tut-min').textContent = min ? '＋ 展開' : '－ 收起';
  };
  (function(){
    const panel=$('tut-panel'), handle=$('tut-drag');
    let dragging=false, ox=0, oy=0;
    handle.addEventListener('pointerdown',e=>{
      dragging=true;
      const r=panel.getBoundingClientRect();
      panel.style.transform='none'; panel.style.left=r.left+'px'; panel.style.top=r.top+'px'; panel.style.bottom='auto';
      ox=e.clientX-r.left; oy=e.clientY-r.top;
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove',e=>{
      if(!dragging) return;
      panel.style.left=Math.max(0,Math.min(window.innerWidth-panel.offsetWidth,e.clientX-ox))+'px';
      panel.style.top=Math.max(0,Math.min(window.innerHeight-panel.offsetHeight,e.clientY-oy))+'px';
    });
    handle.addEventListener('pointerup',()=>{dragging=false;});
  })();

  $('btn-pause').onclick=()=>{ S.paused=true; silenceAudio(); show('screen-pause'); };
  $('btn-next-night').onclick=()=>{ stopLoop(); endNight(); };
  $('btn-resume').onclick=()=>{ resumeAudio(); S.paused=false; show('screen-game'); startLoop(); };   // 修復：必須重新啟動迴圈
  $('btn-pause-home').onclick=()=>{ stopLoop(); silenceAudio(); show('screen-home'); refreshContinue(); };
  $('btn-death-retry').onclick=()=>{
    // 設計文件：死亡只重來守夜，本夜已完成的研究進度保留
    persist(); startNight(S.night);
  };
  $('btn-death-home').onclick=()=>{ stopLoop(); silenceAudio(); persist(); show('screen-home'); refreshContinue(); };
  $('btn-summary-stay').onclick=stayInNight;
  $('btn-summary-next').onclick=summaryNext;
  $('btn-ending-confirm').onclick=confirmEnding;
  $('btn-ending-home').onclick=()=>{ silenceAudio(); show('screen-home'); refreshContinue(); };
}
document.addEventListener('DOMContentLoaded',()=>{
  bind(); refreshContinue();
  /* 頁面一載入就嘗試播放首頁 BGM；被擋的瀏覽器會退化成靜音播放等手勢解鎖。 */
  startHomeBgm();
  setTimeout(()=>{ if(homeBgm && !homeBgm.muted && !homeBgm.paused) hideAudioHint(); }, 400);
  /* v2.5.8：玩家若只是停在首頁、沒有任何新動作，也要保持 loop；
     分頁重新可見或每隔幾秒檢查一次，只在首頁且未開始過場時補播。 */
  const keepHomeBgm=()=>{
    if(document.hidden || !homeScreenActive() || !homeAudioOn() || homeBgmCarry || homeBgmFadeTimer) return;
    if(!homeBgm || homeBgm.paused) startHomeBgm();
  };
  document.addEventListener('visibilitychange',keepHomeBgm);
  setInterval(keepHomeBgm,5000);
  /* 監聽永久保留：任何稍後被 autoplay 擋下的樣本，都會在下一次手勢補播。 */
  ['pointerdown','mousedown','touchstart','keydown'].forEach(ev=>
    document.addEventListener(ev,unlockAudio,true));
  /* 診斷用：在 DevTools Console 輸入 __audioDiag() 可看到目前聲音狀態。 */
  window.__audioDiag=()=>({
    audio:S?S.audio:'(未開始遊戲)', saved:(loadSave()||{}).audio,
    ctx:soundCtx?soundCtx.state:'none', primed:mediaPrimed, unlocked:audioUnlocked,
    bgm:homeBgm?{loop:homeBgm.loop,paused:homeBgm.paused,muted:homeBgm.muted,time:+homeBgm.currentTime.toFixed(1),ready:homeBgm.readyState,err:homeBgm.error?homeBgm.error.code:null}:null,
    pending:pendingAudio.size, active:activeSamples.size, errors:audioErrors.slice()
  });
  const repaint=()=>{ if(S && $('floorplan-img')) renderFloorplan(); };
  window.addEventListener('resize',repaint);
  // 面板展開／收起時尺寸會過渡變化，熱區要跟著重新對位
  if(window.ResizeObserver && $('floorplan')) new ResizeObserver(repaint).observe($('floorplan'));
});
