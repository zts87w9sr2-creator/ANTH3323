/* ============================================================
   鬼故有跡 · 聲音對照表（單一來源）
   所有作者提供的 mp3、音量、trim、場景與鬼種對應都在這裡。
   game.js 只讀這些常數，不再另行定義路徑。
   ============================================================ */

/* 作者提供的 20 個聲音檔。vol 為 0–1，duration 為播放秒數，offset 為起始秒數。 */
const AUDIO_SAMPLES = {
  'child-giggle':    { src:'assets/audio/child-giggle.mp3',    vol:0.50, duration:2.6, note:'華富小朋友鬼' },
  'rustling-paper':  { src:'assets/audio/rustling-paper.mp3',  vol:0.50, duration:5,   note:'美利樓孤魂' },
  'cough':           { src:'assets/audio/cough.mp3',           vol:0.25, duration:4,   note:'高街女院友鬼；原本很大聲' },
  'pounding-door':   { src:'assets/audio/pounding-door.mp3',   vol:0.35, duration:2.7, note:'美利樓拍門' },
  'banging-door':    { src:'assets/audio/banging-door.mp3',    vol:0.45, duration:3,   note:'高街樓梯拍門' },
  'ring-rosie':      { src:'assets/audio/ring-rosie.mp3',      vol:0.30, duration:10,  note:'華富童謠' },
  'home-atmosphere': { src:'assets/audio/home-atmosphere.mp3', vol:0.275, loop:true, note:'遊戲首頁 loop；音量增加 25%' },
  'intro-cinematic': { src:'assets/audio/intro-cinematic.mp3', vol:0.30, duration:5, fadeOut:1.5, note:'過場動畫；最後 1.5 秒淡出' },
  'toilet-flush':    { src:'assets/audio/toilet-flush.mp3',    vol:0.40, duration:4,   note:'美利樓洗手間' },
  'typewriter':      { src:'assets/audio/typewriter.mp3',      vol:0.30, duration:5,   note:'美利樓打字機' },
  'critters':        { src:'assets/audio/critters.mp3',        vol:0.30, duration:6,   note:'華富蟲爬聲' },
  'walking-leaves':  { src:'assets/audio/walking-leaves.mp3',  vol:0.35, duration:6,   note:'通用鬼：樹葉腳步' },
  'walking':         { src:'assets/audio/walking.mp3',         vol:0.20, duration:3,   note:'通用鬼：腳步；調小聲' },
  'ghost-death':     { src:'assets/audio/ghost-death.mp3',     vol:0.50, duration:4,   note:'死亡畫面 50%' },
  'whispers':        { src:'assets/audio/whispers.mp3',        vol:0.28, duration:6,   note:'通用鬼：低語；小聲' },
  'ghostly-singing': { src:'assets/audio/ghostly-singing.mp3', vol:0.30, duration:8,   note:'通用鬼：歌聲 30%' },
  'phone-ringing':   { src:'assets/audio/phone-ringing.mp3',   vol:0.35, duration:3,   note:'教程過場一次 35%' },
  'warning':         { src:'assets/audio/warning.mp3',         vol:0.50, duration:3,   note:'鬼到達保安室一次' },
  'female-crying':   { src:'assets/audio/female-crying.mp3',   vol:0.40, duration:6,   note:'高街女院友鬼：哭聲' },
  'flowing-water':   { src:'assets/audio/flowing-water.mp3',   vol:0.35, duration:6,   note:'瀑布灣水鬼：流水' },
  'army-marching':   { src:'assets/audio/army-marching.mp3',   vol:0.10, duration:6,   note:'日軍鬼：行軍腳步，音量 10%' },
  'priest-sigh':     { src:'assets/audio/priest-sigh.mp3',     vol:0.35, duration:5,   note:'無腳神父：深呼吸／嘆息' },
  'window-knock':    { src:'assets/audio/window-knock.mp3',    vol:0.35, duration:3,   note:'窗外敲窗' },
  'window-shake':    { src:'assets/audio/window-shake.mp3',    vol:0.30, duration:3,   note:'玻璃震動' },
  'digital-countdown':{src:'assets/audio/digital-countdown.mp3',vol:0.30,duration:10,  note:'每晚最後 10 秒倒數，音量 30%' }
};

/* 九種擴充包鬼＋遊戲現有四類鬼的聲音對應。
   sample = 作者提供的 mp3；sfx = 保留的原本合成音效（見 game.js 的 SFX）。 */
const GHOST_AUDIO = {
  'wanderer-01': { name:'長衣孤魂',     sample:'walking-leaves',  sfx:'step',       note:'低速落葉腳步' },
  'wanderer-02': { name:'佝僂孤魂',     sample:'walking',         sfx:'step',       note:'近距離細步' },
  'wanderer-03': { name:'徘徊孤魂',     sample:'whispers',        sfx:'sigh',       note:'低語' },
  'japanese-soldier': { name:'日軍鬼', sample:'army-marching', sfx:'war', note:'行軍腳步，音量 10%' },
  'highstreet-former-patient': { name:'高街女院友鬼', samples:['female-crying','pounding-door'], sfx:'plague', note:'哭聲或敲門二選一，不疊加' },
  'wahfu-child': { name:'華富小朋友鬼', samples:['child-giggle','ghostly-singing'], sfx:'unclaimed', note:'笑聲或歌聲二選一，不疊加' },
  'murray-washroom-ghost': { name:'洗手間的鬼', sample:'toilet-flush', sfx:'institution', note:'馬桶沖水' },
  'highstreet-footless-priest': { name:'無腳神父', sample:'priest-sigh', sfx:'plague', note:'深呼吸／嘆息' },
  'wahfu-water-ghost': { name:'瀑布灣水鬼', sample:'flowing-water', sfx:'unclaimed', note:'流水聲' },
  /* 遊戲目前仍用這四類 type；對應到最接近的擴充包角色 */
  'war':         { name:'戰爭孤魂', sample:'army-marching', sfx:'war',         note:'對應日軍鬼，10%' },
  'plague':      { name:'疫症孤魂', sample:'priest-sigh',   sfx:'plague',      note:'對應無腳神父' },
  'institution': { name:'院舍孤魂', samples:['female-crying','pounding-door'], sfx:'institution', note:'對應高街女院友' },
  'unclaimed':   { name:'無主孤魂', sample:'whispers',      sfx:'unclaimed',   note:'對應徘徊孤魂' }
};
const GHOST_TYPE_AUDIO_ID = {
  war:'japanese-soldier', plague:'highstreet-footless-priest',
  institution:'highstreet-former-patient', unclaimed:'wanderer-03'
};

/* 場景／UI 聲音 */
const SCENE_AUDIO = {
  home:'home-atmosphere',
  intro:'intro-cinematic',
  tutorialPhone:'phone-ringing',
  warning:'warning',
  death:'ghost-death',
  dawn:'digital-countdown'
};
/* 場景候選：每次只播一段，不疊加。 */
const SCENE_SAMPLE_SETS = {
  windowScratch:['window-knock','window-shake']
};

/* 每晚輪播的環境聲音；通用鬼低頻率隨機聲音 */
const NIGHT_GHOST_SAMPLES = {
  1:['rustling-paper','typewriter','toilet-flush','pounding-door'],
  2:['cough','banging-door'],
  3:['child-giggle','ring-rosie','critters']
};
const GENERAL_GHOST_SAMPLES = ['walking-leaves','walking','whispers','ghostly-singing'];
