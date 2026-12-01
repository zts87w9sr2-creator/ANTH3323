/* ============================================================
   鬼故有跡 · GAME DATA
   v2.5.0：TUTORIAL_STEPS 依作者新教程改為十步——加入「檔案來源判斷」
   與「網絡連線」兩步，並把監控／房間／結界／電量順延。
   所有史實年份/地點均為設計構想，遊戲內標示「待查／原型示意」。
   ============================================================ */

/* 內部只保留差異，不向玩家顯示鬼的類型；畫面所見是剪影與聲音，不是標籤。 */
const GHOSTS = {
  war:         { color:'#9aa7b4', speed:1.0,  shape:'headless', mix:['step','step','sigh','paper'] },
  plague:      { color:'#7fbfc9', speed:1.0,  shape:'drip',     mix:['sigh','step','paper','sigh'] },
  institution: { color:'#c9a86f', speed:1.15, shape:'hunched',  mix:['type','paper','type','step'] },
  unclaimed:   { color:'#b7a0cb', speed:0.78, shape:'thin',     mix:['sigh','paper','step','sigh'] }
};

/* 額外歸類：不改動原有證據任務，只讓檔案可依來源性質與人文主題篩選 */
const DOC_TAGS = {
  n1m01:['官方','都市更新'], n1m02:['地方團體','殖民空間'], n1m03:['報章','民俗禁忌'],
  n1m04:['報章','殖民空間'], n1m05:['報章','都市更新'], n1m06:['地方團體','記憶'], n1m07:['口述','記憶'],
  n2h01:['社群','記憶'], n2h02:['官方','記憶'], n2h03:['口述','記憶'],
  n2h04:['官方','制度'], n2h05:['倡議','媒介化'], n2h06:['學術','戰爭'],
  n3w01:['倡議','民俗禁忌'], n3w02:['報章','無主孤魂'], n3w03:['報章','無主孤魂'], n3w04:['地方團體','都市更新'],
  n3w05:['學術','都市更新'], n3w06:['報章','記憶']
};
const DOC_CATEGORIES = ['全部','報章','官方','口述','倡議','學術','地方團體'];
/* 檔案內即時分類用的來源類型（取代獨立的「分類」分頁） */
const SOURCE_TYPES = ['官方論述','報章','社群討論','個人回憶','團體倡議','考證研究'];

/* 教程地圖：三個任務目標 + 兩個港島例子。只有 target 三個要點開。 */
const TUTORIAL_LOCATIONS = [
  { id:'murray', x:560,y:205, name:'美利樓', era:'1963—1998', rumor:'不同時間的美利樓所牽涉的鬼故內容有甚麼不同？', src:'同期報道有據', fear:'戰爭、城市變遷、民間信仰', target:true, night:'第一夜任務目標' },
  { id:'high',   x:250,y:165, name:'舊精神病院（高街鬼屋）', era:'1892—2015', rumor:'不同人的眼中能看到怎樣的高街鬼屋？', src:'同期報道有據', fear:'戰爭、精神疾病污名化', target:true, night:'第二夜任務目標' },
  { id:'wahfu',  x:150,y:440, name:'華富邨及附近區域', era:'1963—', rumor:'公共建設改變地貌後，鬼故如何成為地方記憶的備份？', src:'後來重述', fear:'戰爭、禁忌、民間信仰', target:true, night:'第三夜任務目標' },
  { id:'hku',    x:105,y:95,  name:'港大校園', era:'1997', rumor:'電梯與午夜問時間的校園禁忌', src:'回歸後記錄', fear:'禁忌', target:false, night:'港島其他鬼故' },
  { id:'happy',  x:505,y:445, name:'跑馬地墳場', era:'1918—', rumor:'馬場大火與墳場的冤魂敘事', src:'時段外背景', fear:'集體死亡', target:false, night:'港島其他鬼故' }
];

const NIGHTS = [
/* ══════════════════════════ NIGHT 1 · 美利樓 ══════════════════════════ */
{
  id:1, name:'美利樓', time:'從中環到赤柱：辦公室怪談背後的歷史變遷',
  objective:'不同時期的美利樓和美利大廈分別有甚麼傳聞？這些傳聞有甚麼相同之處？',
  fear:'戰爭、城市變遷、民間信仰',
  learning:'區分證據層級——不要把「有人說」當成「已證實」。',
  ghosts:['institution','war'], intrusions:4,
  rooms:['廁所','辦公室1','電梯','辦公室2','遊廊'],
  summaryLine:'你開始學會追問：這句話是誰說的？有沒有批准人？款項呢？',
  sourceIndex:[
    {id:'M01',title:'政府網站：赤柱廣場及美利樓',tier:'官方論述',url:'https://www.gohk.gov.hk/tc/spots/spot_detail.php?spot=Stanley+Plaza+and+Murray+House'},
    {id:'M02',title:'黃名帝國論壇 [鬼怪恐怖] 美利樓鬧鬼歷程',tier:'社群討論',url:'https://www.wongmingempire.com/bbswm/forum.php?mod=viewthread&tid=15868&fbclid=IwY2xjawV3wXBleHRuA2FlbQIxMABwZG9mBWJyaWQRMWJ5YjNkdkh2d0M1c1NKMWVzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEfQl_y8KZxsJhE5NScRFoqZaEHL6nkGGZ1PiVfosG5gl0FVCEnx973WMoGmzg_aem_XzelwJ8QxU_n-mAK1fjWmw'},
    {id:'M03',title:'《工商日報》1963-05-20 剪報影像',tier:'報章',url:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1220&searchId=7f2022d311ed4c0296ec2e926d820d07&catalogueId=16dc42e59cb711ef9c2&mainKeyword=香港工商日報&isHKMP='},
    {id:'M04',title:'《工商日報》1974年-02-08 剪報影像、Facebook 港故事（港歷史 X 港文化 2.0）',tier:'報章／社群討論',url:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=2f0064ac9cb711ef9c2&mainKeyword=高僧作法&isHKMP=',url2:'https://www.facebook.com/watch/?v=467904132589515'},
    {id:'M05',title:'《大公報》1982年-07-23 剪報影像、《工商晚報》1982年-10-29 剪報影像',tier:'報章',url:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=10&catalogueId=26a9dcd79cb711ef9c2&mainKeyword=美利樓&isHKMP=',url2:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=9&catalogueId=2ffde9219cb711ef9c2&mainKeyword=美利樓&isHKMP='},
    {id:'M06',title:'Gwulo Forum Murray House Haunting',tier:'社群討論',url:'https://gwulo.com/node/39039'},
    {id:'M07',title:'Brian D. Wilson：Hong Kong Then',tier:'個人回憶',url:'https://www.britishempire.co.uk/article/hongkongthen.htm'}
  ],  sortCards:[
    {id:'s1a',text:'「高僧禮懺超度亡魂／署長親自焚香跪拜」——1963-05-20《工商日報》大字標題',claim:'M03 報章標題',tier:'同期記錄或官方材料'},
    {id:'s1b',text:'黃名帝國論壇重述職員反映尋求許可做法事',claim:'M02 論壇重述',tier:'回憶及重述'},
    {id:'s1c',text:'《大公報》1982-07-23／《工商晚報》1982-10-29 剪報',claim:'M05 較後報道',tier:'背景或考證'},
    {id:'s1d',text:'政府資料：原址中環、1982 拆卸、1998 赤柱重組',claim:'M01 官方沿革',tier:'同期記錄或官方材料'},
    {id:'s1e',text:'Gwulo 與 Brian Wilson 對 1974 年／法事次數的說法',claim:'M06／M07 回憶',tier:'回憶及重述'}
  ],
  docs:[
    {
      id:'n1m01', title:'M01｜政府網站：赤柱廣場及美利樓', date:'官方論述',
      source:'官方論述', status:'來源索引',
      brief:'政府資料：原址中環、1982 拆卸、1998 赤柱重組——今日所見不是 1963 年現場。', view:'清楚讀來源，再作答。',
      keywords:['殖民空間'],
      links:[['M01 政府網站','https://www.gohk.gov.hk/tc/spots/spot_detail.php?spot=Stanley+Plaza+and+Murray+House']],
      body:`<div class="doc-bullets"><li>核對<b>原址與重組年份</b>，不要把两个地點當成同一現場。</li></div>`
    },
    {
      id:'n1m02', title:'M02｜黃名帝國論壇 [鬼怪恐怖] 美利樓鬧鬼歷程', date:'社群討論',
      source:'社群討論', status:'來源索引',
      brief:'論壇網民重述鬧鬼歷程——屬<b>事後重述</b>，可追線索但不是當年紀錄。', view:'清楚讀來源，再作答。',
      keywords:['職員','公帑','殖民空間'],
      links:[['M02 討論串','https://www.wongmingempire.com/bbswm/forum.php?mod=viewthread&tid=15868']],
      body:`<div class="doc-bullets"><li>找出「<b>職員</b>反映」與「<b>公帑</b>」的說法，標明是誰講的。</li></div>`
    },
    {
      id:'n1m03', title:'M03｜《工商日報》1963-05-20 剪報影像', date:'報章',
      source:'報章', status:'來源索引',
      brief:'1963-05-20《工商日報》大字標題「高僧禮懺超度亡魂／署長親自焚香跪拜」——做法事是<b>報章用詞</b>。', view:'清楚讀來源，再作答。',
      keywords:['法事','超渡','公帑'],
      links:[['M03 剪報影像','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1220&searchId=7f2022d311ed4c0296ec2e926d820d07&catalogueId=16dc42e59cb711ef9c2&mainKeyword=香港工商日報&isHKMP=']],
      body:`<div class="doc-bullets"><li>可讀到大字標題；<b>批准人與款項數目</b>未見，標待查。</li></div>`
    },
    {
      id:'n1m04', title:'M04｜《工商日報》1974-02-08 剪報影像、Facebook 港故事', date:'報章／社群討論',
      source:'報章／社群討論', status:'來源索引',
      brief:'1974 年剪報與港故事短片：提及美利樓與高僧作法，<b>年份指涉仍待查</b>。', view:'清楚讀來源，再作答。',
      keywords:['法事','殖民空間'],
      links:[['M04 1974 剪報','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=2f0064ac9cb711ef9c2&mainKeyword=高僧作法&isHKMP='],['港故事短片','https://www.facebook.com/watch/?v=467904132589515']],
      body:`<div class="doc-bullets"><li>1974 年報道與 1963 年法事要<b>分開存檔</b>，不能互換。</li></div>`
    },
    {
      id:'n1m05', title:'M05｜《大公報》1982-07-23、《工商晚報》1982-10-29 剪報影像', date:'報章',
      source:'報章', status:'來源索引',
      brief:'1982 年兩份剪報：美利樓拆卸前後的報道，可作<b>都市更新背景</b>。', view:'清楚讀來源，再作答。',
      keywords:['都市更新'],
      links:[['大公報 1982-07-23','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=10&catalogueId=26a9dcd79cb711ef9c2&mainKeyword=美利樓&isHKMP='],['工商晚報 1982-10-29','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=9&catalogueId=2ffde9219cb711ef9c2&mainKeyword=美利樓&isHKMP=']],
      body:`<div class="doc-bullets"><li>報道年份與事件年份不同；先核<b>刊期</b>再談內容。</li></div>`
    },
    {
      id:'n1m06', title:'M06｜Gwulo Forum Murray House Haunting', date:'社群討論',
      source:'社群討論', status:'來源索引',
      brief:'Gwulo 網民比對照片與法事次數——<b>版本各異</b>，屬社群回憶。', view:'清楚讀來源，再作答。',
      keywords:['記憶'],
      links:[['M06 Gwulo','https://gwulo.com/node/39039']],
      body:`<div class="doc-bullets"><li>不同版本分開存檔，不能合併成「大家都說」。</li></div>`
    },
    {
      id:'n1m07', title:'M07｜Brian D. Wilson：Hong Kong Then', date:'個人回憶',
      source:'個人回憶', status:'來源索引',
      brief:'前官員個人回憶，可追任職時段與當時 space —— 屬<b>個人記憶</b>。', view:'清楚讀來源，再作答。',
      keywords:['記憶'],
      links:[['M07 Hong Kong Then','https://www.britishempire.co.uk/article/hongkongthen.htm']],
      body:`<div class="doc-bullets"><li>回憶能告訴我們<b>故事如何被記住</b>，不能回填未寫的款項。</li></div>`
    }
  ],
  textAnalysis:{
    words:[
      {w:'法事',n:16,ctx:['M02：差估署高級人員向華民政務司報告，最後聯絡香港佛教聯會，決定在5月19日進行<span class="kw" data-kw="法事">法事</span>。','M03：五十六位高僧誦經<span class="kw" data-kw="法事">超渡</span>，成嘉士親在靈前焚香跪拜。']},
      {w:'職員',n:8,ctx:['M02：1963年差估署的<span class="kw" data-kw="職員">職員</span>及工人透露樓內經常鬼影幢幢。','M04：1974年運輸署<span class="kw" data-kw="職員">職員</span>日常上班殊感疑懼。']},
      {w:'1963',n:5,ctx:['M01：今日美利樓不是<span class="kw" data-kw="1963">1963</span>年辦事處所在的現場。','M02：<span class="kw" data-kw="1963">1963</span>年差估署與 1974 運輸署可能是兩次不同的事件。']},
      {w:'1974',n:5,ctx:['M02：網上資料常把美利樓與<span class="kw" data-kw="1974">1974</span>年美利大廈運輸署總部鬧鬼混為同一事故。','M04：這是<span class="kw" data-kw="1974">1974</span>年運輸署的事，不是同一地點。']},
      {w:'打字機',n:3,ctx:['M02：傳聞<span class="kw" data-kw="打字機">打字機</span>無故凌空飛起的是美利大廈。','M05：六三年時官員被掌摑，<span class="kw" data-kw="打字機">打字機</span>又不翼而飛。']},
      {w:'美利大廈',n:3,ctx:['M02：傳聞打字機凌空飛起的是<span class="kw" data-kw="美利大廈">美利大廈</span>，不是美利樓。','M04：<span class="kw" data-kw="美利大廈">美利大廈</span>運輸署新建總部最近傳聞有鬼魅出現。']},
      {w:'超渡',n:3,ctx:['M04：佛聯高僧作法<span class="kw" data-kw="超渡">超渡</span>幽靈。','M05：舉行<span class="kw" data-kw="超渡">超渡</span>法事，祈求拆除工程順利。']},
      {w:'政府部門',n:1,ctx:['M01：美利樓曾先後用作駐港英軍軍營和<span class="kw" data-kw="政府部門">政府部門</span>的辦事處。']},
      {w:'客人',n:1,ctx:['M02：曾有「人」向餐廳員工講訂左檯，之後呢啲<span class="kw" data-kw="客人">客人</span>無端消失。']},
      {w:'中邪',n:1,ctx:['M02：美利樓則是門無故有外力開關，又或者是<span class="kw" data-kw="中邪">中邪</span>的員工無故會暈倒。']},
      {w:'1982年',n:1,ctx:['M01：大樓於<span class="kw" data-kw="1982年">1982年</span>拆卸，三千多件組件於1998年移遷至赤柱重組。']}
    ],
    clusters:[
      {name:'儀式與法事',size:76,words:'法事 · 超渡 · 僧人 · 高僧',target:'法事'},
      {name:'辦公室異聞',size:70,words:'打字機 · 美利大廈 · 中邪 · 客人',target:'打字機'},
      {name:'時間與沿革',size:58,words:'1963 · 1974 · 1982年 · 政府部門',target:'1963'}
    ]
  },
  network:{
    nodes:[
      {id:'murray',label:'美利樓（原址）',group:'事件',x:0.12,y:0.16,n:0,ctx:'M01：1846 建於中環，1982 拆卸，1998 在赤柱重組。'},
      {id:'clerk',label:'職員',group:'人物機構',x:0.34,y:0.10,n:11,ctx:'「職員透露近來樓內常有異響」——M02 論壇重述、M03 報章轉述。'},
      {id:'dept',label:'政府部門',group:'人物機構',x:0.55,y:0.10,n:3,ctx:'差估署高級人員向華民政務司報告（M02）；公帑說法亦屬行政層次。'},
      {id:'monk',label:'僧人',group:'人物機構',x:0.78,y:0.14,n:4,ctx:'「僧人已到場超渡」；M03 寫五十六位高僧誦經。'},
      {id:'rite',label:'法事',group:'鬼故',x:0.90,y:0.34,n:14,ctx:'詞頻最高；1963 超薦法會與 1974 運輸署法事常被混淆。'},
      {id:'superst',label:'超渡',group:'鬼故',x:0.78,y:0.70,n:8,ctx:'「高僧禮懺超度亡魂」是 1963-05-20《工商日報》標題用詞。'},
      {id:'fund',label:'公帑',group:'事件',x:0.44,y:0.78,n:5,ctx:'「據悉費用由公帑支付」——批准人與款項數目查不到，標待查。'},
      {id:'pap63',label:'1963 法事報道',group:'事件',x:0.12,y:0.46,n:0,ctx:'M03《工商日報》1963-05-20 剪報：同期記錄。'},
      {id:'pap74',label:'1974 鬧鬼報道',group:'事件',x:0.36,y:0.44,n:0,ctx:'M04 運輸署新總部鬧鬼，與美利樓是不同事件。'},
      {id:'pap82',label:'1982後 拆卸報道',group:'事件',x:0.62,y:0.44,n:0,ctx:'M05 拆卸與重組報道：都市更新背景。'},
      {id:'memoir',label:'官員回憶（1974）',group:'事件',x:0.91,y:0.88,n:0,ctx:'M07 Brian Wilson 回憶 1974 年法事與傳媒反應。'}
    ],
    targets:{
      n1n1:[['murray','clerk'],['clerk','dept'],['pap63','rite']],
      n1n2:[['pap63','pap74'],['pap74','memoir'],['murray','pap82']],
      n1n3:[['dept','monk'],['monk','rite'],['rite','superst'],['fund','dept']]
    }
  },
  report:[
    {title:'不同時期的美利樓和美利大廈分別有甚麼傳聞？這些傳聞有甚麼相同之處？',note:'先讀 M01–M05，分清 1963 法事、1974 運輸署與 1982後 拆卸三組報道，再比較兩組傳聞都以「無人操控的辦公室異動」為共同模式。',steps:[
      {id:'n1n1',type:'network',desc:'連線「美利樓（原址）—職員—政府部門」，以及「1963 法事報道—法事」。'}
    ]},
    {title:'這些傳聞和美利樓的歷史背景有甚麼聯繫？',note:'對照 M01 沿革與 M06／M07 回憶；公帑與批准人查不到就標待查。',steps:[
      {id:'n1n2',type:'network',desc:'連線「1963 法事報道—1974 鬧鬼報道—官員回憶（1974）」，以及「美利樓（原址）—1982後 拆卸報道」。'}
    ]},
    {title:'最後是怎樣解決的？',note:'讀 M03 內文：高僧誦經超度、署長焚香跪拜；行政細節仍待查。',steps:[
      {id:'n1n3',type:'network',desc:'連線「政府部門—僧人—法事—超渡」，以及「政府部門—公帑」。'}
    ]}
  ]
},

/* ══════════════════════════ NIGHT 2 · 高街鬼屋 ══════════════════════════ */
{
  id:2, name:'高街鬼屋', time:'同一座樓的多重敘事',
  objective:'不同人的眼中能看到怎樣的高街鬼屋？',
  fear:'戰爭、精神疾病污名化',
  learning:'同一個地方有多重敘事；最常被轉述的說法，不一定最能代表曾在那裡生活或接受治療的人。',
  ghosts:['plague','institution'], intrusions:5,
  rooms:['臥室','遊廊','起居室','工人房','用膳間','浴室','辦公室','樓梯'],
  summaryLine:'你發現「鬼屋」這個名字，在不同的檔案裡時而出現、時而缺席。',
  sourceIndex:[
    {id:'H01',title:'PTT shawnyhc01 [轉錄]不為人知的都市傳說：香港傳說之高街鬼屋',tier:'社群討論',url:'https://www.ptt.cc/bbs/marvel/M.1442295430.A.69A.html'},
    {id:'H02',title:'發展局文物保育專員辦事處《香港文物旅遊博覽》（頁41）',tier:'官方論述',url:'https://www.heritage.gov.hk/filemanager/heritage/Publication/tc/upload/4/heritageBookletChi.pdf'},
    {id:'H03',title:'Youtube 恐怖在線返去舊事嗰度：高街鬼屋開放究竟裡面係點？當年官方小組調查鬧鬼原因得出呢個答案！',tier:'個人回憶',url:'https://www.youtube.com/watch?v=ScIMT6prBXo',note:'遊戲內附文字轉錄（檔案 n2h03，按時間軸分七段，預設顯示前三段，可展開全部）'},
    {id:'H04',title:'青山醫院精神健康學院《香港精神服務科簡史》',tier:'官方論述',url:'https://www3.ha.org.hk/cph/imh/images/aboutUs/subcommittee/Booklet_Traditional.pdf'},
    {id:'H05',title:'港識多史【高街鬼屋】香港精神病院的故事',tier:'團體倡議',url:'https://www.wetoasthk.com/高街鬼屋'},
    {id:'H06',title:'Dark heritage under a football pitch: locating and interpreting an East Asian Second World War-era mass grave in urban Hong Kong',tier:'考證研究',url:'https://www.tandfonline.com/doi/full/10.1080/15740773.2026.2667162#d1e234'}
  ],
  sortCards:[
    {id:'s2a',text:'H05 港識多史列出 1891／1939／1941／1945／1971／2001 用途沿革',claim:'H05 地方史整理',tier:'背景或考證'},
    {id:'s2b',text:'H04 精神服務科簡史記大樓先後為宿舍、女病房、華人女子精神病院與日間門診',claim:'H04 制度背景',tier:'同期記錄或官方材料'},
    {id:'s2c',text:'H02 文物旅遊博覽把鬼故與建築價值並列',claim:'H02 官方論述',tier:'背景或考證'},
    {id:'s2d',text:'H01 PTT 轉錄與 H03 恐怖在線的街坊、靈探隊回憶',claim:'H01／H03 回憶',tier:'回憶及重述'},
    {id:'s2e',text:'H06 考證研究示範如何把傳聞與物質證據分開處理',claim:'H06 考證研究',tier:'背景或考證'}
  ],
docs:[
    {
      id:'n2h01', title:'H01｜PTT shawnyhc01 [轉錄]香港傳說之高街鬼屋', date:'社群討論',
      source:'社群討論', status:'來源索引',
      brief:'2015 年 PTT 轉錄貼文：明言部分說法<b>不確定是否真實</b>，同時流傳「神父現身」敘事。', view:'清楚讀來源，再作答。',
      keywords:['鬼屋','記憶'],
      links:[['H01 PTT 原文','https://www.ptt.cc/bbs/marvel/M.1442295430.A.69A.html']],
      body:`<div class="doc-bullets"><li>轉錄者自己已標明傳聞性質；<b>社群回憶 ≠ 建築紀錄</b>。</li></div>`
    },
    {
      id:'n2h02', title:'H02｜發展局文物保育專員辦事處《香港文物旅遊博覽》（頁41）', date:'官方論述',
      source:'官方論述', status:'來源索引',
      brief:'官方把大樓定位為古蹟，描述<b>建築價值</b>；亦收錄日佔傳聞與「高街鬼屋」稱號。', view:'清楚讀來源，再作答。',
      keywords:['建築價值','鬼屋','戰爭'],
      links:[['H02 香港文物旅遊博覽','https://www.heritage.gov.hk/filemanager/heritage/Publication/tc/upload/4/heritageBookletChi.pdf']],
      body:`<div class="doc-bullets"><li>推廣冊收錄說法，<b>不等於考證</b>。</li></div>`
    },
    {
      id:'n2h03', title:'H03｜Youtube 恐怖在線返去舊事嗰度：高街鬼屋開放究竟裡面係點？當年官方小組調查鬧鬼原因得出呢個答案！', date:'個人回憶 · 約 19 分鐘',
      source:'個人回憶', status:'影像轉錄／事後回憶',
      brief:'同一段影片裡至少有四種說法：歷史、靈探、官方合理化解釋、街坊傳聞——附文字轉錄，可按時間軸查。',
      view:'說話者：主持／靈探隊員／街坊｜確認程度：口述轉錄，未經獨立核實',
      keywords:['用途','恐怖','建築價值'],
      links:[['H03 原影片','https://www.youtube.com/watch?v=ScIMT6prBXo']],
      transcript:[
        {t:'0:00–2:22',tag:'歷史背景',text:'高街鬼屋原為國家醫院的外籍護士宿舍，1891 年落成，坐落高街二號。同年首間華人精神病院在東邊街與高街交界落成；因精神病院人滿為患，外籍護士宿舍改建成精神病女病房，整棟大樓同樣被稱為精神病院。日治時期曾空置，有傳日本憲兵長駐、以地牢作刑室，但未有確實紀錄。對面的佐治五世公園亦是亂葬崗，這一帶因此常有靈異傳聞。1961 年青山精神病院成立，大樓改為精神科門診部；1971 年再空置，校舍遷出。其間發生兩次大火，燒毀大部分木建主樓。2001 年政府決定拆卸大部分建築，只保留花崗石立面與 L 型走廊；2015 年列入法定古蹟。'},
        {t:'2:30–5:27',tag:'開放日觀察',text:'主持又被宣傳 Banner「高街舊精神病院立面現已全面開放」吸引回來。現場看到很大的 Backdrop、兩塊珍珠板交代歷史與背景，並澄清以往對此地的誤解與傳聞。實際開放的只是原本封閉的走廊；主持感嘆：「起碼有一個位置……給人拍照打卡是可以的」，但地下室等地方好像仍沒有開，傳聞真假不得而知。'},
        {t:'5:46–8:57',tag:'五人靈探隊',text:'受訪者說隊伍共五人，從新蒲崗政府合署出發，十點鐘下地庫車場集合，除了司機之外個個都不知道去哪裡。那一晚去到十二點半左右，當時還未圍封，是木門，到處破爛。進去巡一巡，下鐵樓梯到後面小花園，下面有個地牢，很髒很臭——「不可以形容那些是屍體的臭還是糞便的臭」。第二次再去，隊長有夜視鏡，有 Sony 卡式錄音機、That\'s 鐵帶、寶麗來即影即有相機，每人一支 Mag-Lite。坐到大約四點完成任務，每隔十五至二十分鐘拍一張照片；相片拍不到東西，但記得有幾張拍到現在叫「能量球」的物體。'},
        {t:'9:29–13:14',tag:'官方小組報告',text:'政府原想拆卸，後來古物委員會評為一級或二級建築物，不可拆卸；招標時很多工人說知道這是鬼屋，覺得不吉利。屋宇署 ASD 向大老闆提出要求，希望給一個合理評估，讓署方對承建商有交代，於是他們去現場寫報告。結論：地牢一帶是「道友」追龍吸毒，地上烏煙瘴氣；樓上聽到的叫聲與哭聲，很多情況是外籍青年好奇冒險，晚上在那裡玩、吸食迷幻藥（LSD），進入瘋狂狀態叫喊與破壞；晚上聲音傳得遠，下面的人聽到就以為上面有鬼叫，電筒照來照去更讓人誤會。這份「可以合理解釋」的報告交給 ASD，90 年代初開始圍封，後來重建。受訪者說他們這組人的責任，就是去找一個合理化、可以令人接受的理據，向公眾或部門交代。'},
        {t:'13:29–14:41',tag:'今日剩餘',text:'二樓也有感覺一點，因為走廊長一點；現在只剩下牆身給大家摸一下。上面與下面都是一條走廊，不要想有什麼特別房間；地下室沒有了，只是部分走廊。'},
        {t:'14:41–16:20',tag:'閉路電視傳聞',text:'另一位觀眾分享：八至九年前在一間社福機構總部工作，其中一個弱能人士宿舍位於西營盤社區綜合大樓，即以前的高街鬼屋。有晚一個學員坐在地上吃到滿口都是泥，旁邊擺泥的櫃也打開了。同事看閉路電視時見到不可思議畫面：半夜時分學員好像被人帶領，一步一步走到櫃前，最靈異的是帶領他的是一雙沒有人穿的拖鞋，然後櫃門自動打開。負責同事說那櫃早已上鎖很久。這件事他只是聽回來，最後怎樣寫意外報告不知道。'},
        {t:'16:35–19:02',tag:'街坊與期望',text:'街坊說「有沒有傳聞聽過？都有的」，但只是聽別人說見到鬼影。有人小時候不敢走過這裡，現在開放了走廊，「好像沒有什麼特別」。有人以為有秘室密道開放，結果只是看到一塊介紹板，「其實是不是被人騙了」。主持回應：可能大家期望過高，以為全範圍都可以看到；起碼這兩層樓給大家走走，感受一下，都算是一個靈異的回憶。'}
      ],
      clipping:{ kind:'text', paper:'H03 影片轉錄卡 · 恐怖在線', date:'約 19 分鐘 · 時間碼為原型整理',
        headline:'同一座樓，四種說法',
        lines:['歷史：1891 宿舍 → 1939 女病房 → 1971 空置 → 2015 古蹟。','靈探：地牢惡臭、卡式錄音、即影即有「能量球」。','官方報告：追龍吸毒與外籍青年 LSD 解釋怪聲。','街坊：無人拖鞋、吃泥學員；也有「好像沒有什麼特別」。'],
        caption:'軸承轉錄只作原型整理；時間碼與逐字內容未與原片逐秒核對。' },
      body:`<div class="doc-sec">要點</div>
<ul class="doc-bullets"><li><b>同一座樓在不同人口中是不同的東西</b>——這正是本夜的調查目標。</li><li>官方小組的責任是找「合理解釋」向公眾交代，不一定是在驗證鬼。</li><li>街坊的傳聞同時承載地方生活與安全提醒，不應只讀成怪談。</li></ul>
<div class="doc-src">來源：H03（影片轉錄，原型整理）· 未與原片逐秒核對</div>`
    },
    {
      id:'n2h04', title:'H04｜青山醫院精神健康學院《香港精神服務科簡史》', date:'官方論述',
      source:'官方論述', status:'來源索引',
      brief:'精神科服務制度背景：院舍是<b>治療場所</b>，不是恐怖場景。', view:'清楚讀來源，再作答。',
      keywords:['用途','制度'],
      links:[['H04 香港精神服務科簡史','https://www3.ha.org.hk/cph/imh/images/aboutUs/subcommittee/Booklet_Traditional.pdf']],
      body:`<div class="doc-bullets"><li>不要把病人身份變成跳嚇對象。</li></div>`
    },
    {
      id:'n2h05', title:'H05｜港識多史【高街鬼屋】香港精神病院的故事', date:'團體倡議',
      source:'團體倡議', status:'來源索引',
      brief:'地方史整理：把醫療、電影、保育與鬼故並列，屬<b>團體倡議</b>。', view:'清楚讀來源，再作答。',
      keywords:['恐怖','鬼屋'],
      links:[['H05 港識多史','https://www.wetoasthk.com/高街鬼屋']],
      body:`<div class="doc-bullets"><li>「恐怖、驚慄、鬧鬼」是<b>媒介詞群</b>，不是建築紀錄。</li></div>`
    },
    {
      id:'n2h06', title:'H06｜Dark heritage under a football pitch', date:'考證研究',
      source:'考證研究', status:'來源索引',
      brief:'二戰亂葬崗考證：以考古與文獻討論集體死亡地點，屬<b>考證研究</b>。', view:'清楚讀來源，再作答。',
      keywords:['戰爭','遷葬'],
      links:[['H06 考證研究','https://www.tandfonline.com/doi/full/10.1080/15740773.2026.2667162#d1e234']],
      body:`<div class="doc-bullets"><li>傳聞所指年代與核心報道相隔數十年，要分開看。</li></div>`
    }
  ],
  textAnalysis:{
    words:[
      {w:'高街鬼屋',n:9,ctx:['H01：PTT 轉錄的標題是「不為人知的都市傳說：香港傳說之<span class="kw" data-kw="高街鬼屋">高街鬼屋</span>」。','H02：舊精神病院，即大名鼎鼎的「<span class="kw" data-kw="高街鬼屋">高街鬼屋</span>」，是鬧鬼勝地。']},
      {w:'空置',n:5,ctx:['H01：1961 年病人轉往青山後，此處開始<span class="kw" data-kw="空置">空置</span>，鬧鬼之說盛傳。','H04：精神科發展重心轉移，大樓於1971年<span class="kw" data-kw="空置">空置</span>。']},
      {w:'恐怖',n:3,ctx:['H01：病人被視為鬼一般，晚上又發出許多<span class="kw" data-kw="恐怖">恐怖</span>的怪聲。','H04：在制度史裡這是治療場所，不是<span class="kw" data-kw="恐怖">恐怖</span>場景。']},
      {w:'靈異',n:3,ctx:['H02：將百年建築與<span class="kw" data-kw="靈異">靈異</span>故事相提並論，無須大驚小怪。','H02：著名<span class="kw" data-kw="靈異">靈異</span>片《大迷信》更在此取景。']},
      {w:'2001',n:3,ctx:['H01：<span class="kw" data-kw="2001">2001</span> 年政府拆卸舊建築，重建西營盤社區綜合大樓。','H05：1971－<span class="kw" data-kw="2001">2001</span> 高街鬼屋：空置後民間頻傳秘聞。']},
      {w:'社區',n:3,ctx:['H01：2001 年重建<span class="kw" data-kw="社區">社區</span>綜合大樓，2006 年啟用。','H04：由療養院式照料逐步發展為<span class="kw" data-kw="社區">社區</span>支援。']},
      {w:'鬼叫',n:2,ctx:['H03：附近的人聽到有人叫和哭，好像傳到有<span class="kw" data-kw="鬼叫">鬼叫</span>。','H03：小組其後查訪，認為是外籍青年玩鬧與迷幻藥造成的聲音。']},
      {w:'西營盤社區綜合大樓',n:2,ctx:['H01：2001 年重建<span class="kw" data-kw="西營盤社區綜合大樓">西營盤社區綜合大樓</span>，2006 年啟用。','H05：只保留花崗石立面以及 L 形遊廊。']},
      {w:'能量球',n:1,ctx:['H03：有幾張即影即有相片拍到現在我們叫<span class="kw" data-kw="能量球">能量球</span>的物體。']},
      {w:'轉錄',n:1,ctx:['H01：[<span class="kw" data-kw="轉錄">轉錄</span>]不為人知的都市傳說：香港傳說之高街鬼屋。']}
    ],
    clusters:[
      {name:'媒介鬼故詞群',size:86,words:'高街鬼屋 · 恐怖 · 靈異 · 《大迷信》',target:'高街鬼屋'},
      {name:'聲音與解釋',size:68,words:'鬼叫 · 能量球 · 空置 · 道友',target:'鬼叫'},
      {name:'保育與重建',size:58,words:'2001 · 西營盤社區綜合大樓 · 社區 · 法定古蹟',target:'2001'}
    ]
  },
  network:{
    nodes:[
      /* ── 地點 ── */
      {id:'nursehouse',label:'外籍醫護宿舍',group:'地點',x:0.07,y:0.10,n:0,ctx:'H05：1891 年落成、高街 2 號，古典巴洛克風格；是這座樓最早的用途。'},
      {id:'ward',label:'精神病院女病房',group:'地點',x:0.07,y:0.24,n:0,ctx:'H05：1939 年因難民湧入、病房爆滿，把外籍護士宿舍撥作女病房。'},
      {id:'asylum',label:'域多利精神病院',group:'地點',x:0.07,y:0.38,n:0,ctx:'H05：與外籍護士宿舍合稱「癲狂院」的另一半。'},
      {id:'executed',label:'日軍行刑場',group:'地點',x:0.07,y:0.52,n:0,ctx:'H03：地牢傳聞與戰時行刑說法所在；H01 亦提及樓下的歷史。'},
      {id:'womens',label:'華人女子精神病院',group:'地點',x:0.07,y:0.66,n:0,ctx:'H05：1945 年起改作華人女子精神病院，是宿舍→女病房之後的第三種用途。'},
      {id:'ghosthouse',label:'高街鬼屋',group:'地點',x:0.07,y:0.80,n:0,ctx:'H02：官方推廣冊與《大迷信》都沿用這個稱呼。'},
      /* ── 人物／機構 ── */
      {id:'asd',label:'屋宇署ASD',group:'人物機構',x:0.27,y:0.10,n:0,ctx:'H03：要求官方小組給出一個「合理的評估」向承建商交代。'},
      {id:'devbureau',label:'發展局',group:'人物機構',x:0.27,y:0.24,n:0,ctx:'H03：發展局一方的官方代表，與屋宇署同屬官方陣線。'},
      {id:'castle',label:'青山精神健康學院',group:'人物機構',x:0.27,y:0.38,n:0,ctx:'H04：制度沿革中的精神健康機構，承接華人女子精神病院的歷史。'},
      {id:'probe',label:'官方探靈小組',group:'人物機構',x:0.27,y:0.52,n:0,ctx:'H03：受訪者所屬的評估小組。'},
      {id:'taoist',label:'道友',group:'人物機構',x:0.27,y:0.66,n:0,ctx:'H03：影片轉錄指地牢是道友追龍、樓上是外籍青年吸食 LSD。'},
      {id:'historyorg',label:'歷史研究組織（e.g. 港識多史）',group:'人物機構',x:0.27,y:0.80,n:0,ctx:'H05：港識多史的沿革整理，戰後在內工作的醫生護士工友不曾聽過鬧鬼。'},
      {id:'scholar',label:'學者',group:'人物機構',x:0.27,y:0.92,n:0,ctx:'H01／H05：對官方論述提出詰問、要求澄清鬼故的研究者。'},
      /* ── 時間 ── */
      {id:'before',label:'日佔前',group:'時間',x:0.47,y:0.10,n:0,ctx:'H03：戰前的原用途，行刑說法的年代背景。'},
      {id:'during',label:'日佔時期',group:'時間',x:0.47,y:0.24,n:0,ctx:'H03：日軍佔領時期，樓下傳出撞牆聲與行刑情景。'},
      {id:'after',label:'日佔後',group:'時間',x:0.47,y:0.38,n:0,ctx:'H04／H05：戰後接納 Mental Health 系統的轉折點。'},
      {id:'y2001',label:'2001後',group:'時間',x:0.47,y:0.52,n:0,ctx:'H01／H05：2001 年拆卸舊建築、重建西營盤社區綜合大樓；鬼屋時期在此結束。'},
      /* ── 事件 ── */
      {id:'monument',label:'列為法定古蹟',group:'事件',x:0.67,y:0.10,n:0,ctx:'H02／H05：2015 年列為法定古蹟，保育文本取代鬼故事成為官方說法。'},
      {id:'vacant',label:'空置',group:'事件',x:0.67,y:0.24,n:4,ctx:'H02／H05：門診用途於 1971 年結束，其後空置。'},
      {id:'promo',label:'旅遊宣傳',group:'事件',x:0.67,y:0.38,n:0,ctx:'H02：香港文物旅遊博覽把大樓當作景點推廣，順帶沿用「鬼屋」說法。'},
      {id:'film',label:'《大迷信》',group:'事件',x:0.67,y:0.52,n:0,ctx:'H02：靈異片在此取景，是「鬼屋」稱號的傳播來源之一。'},
      {id:'rational',label:'合理化原因',group:'事件',x:0.67,y:0.66,n:0,ctx:'H03：小組報告的結論——地牢是道友追龍、樓上是外籍青年吸食 LSD，可以合理解釋。'},
      {id:'chasing',label:'追龍',group:'事件',x:0.67,y:0.80,n:0,ctx:'H03：道友吸食「追龍」之說，官方用來解釋地牢的撞牆聲。'},
      {id:'partialdemo',label:'部份拆卸只留立面游廊',group:'事件',x:0.67,y:0.92,n:0,ctx:'H03：官方小組／發展局一方的處置方案，保留立面與游廊。'},
      {id:'spread',label:'傳播鬼故',group:'事件',x:0.86,y:0.10,n:0,ctx:'H01／H02：鬼故透過 PTT、影片、旅遊宣傳與恐怖在線擴散。'},
      {id:'clarify',label:'澄清鬼故',group:'事件',x:0.86,y:0.24,n:0,ctx:'H03／H05：學者與官方小組試圖用結構與制度沿革解釋、澄清鬼故事。'},
      {id:'research',label:'考證研究',group:'事件',x:0.86,y:0.38,n:0,ctx:'H05：港識多史等歷史研究組織的沿革考證。'},
      /* ── 鬼故 ── */
      {id:'wall',label:'撞牆聲',group:'鬼故',x:0.93,y:0.58,n:0,ctx:'H03：地牢傳出的撞牆聲，官方解釋為道友追龍。'},
      {id:'execution',label:'行刑情景',group:'鬼故',x:0.93,y:0.72,n:0,ctx:'H03：日軍行刑的說法，出現於靈異片與街坊回憶。'},
      {id:'energy',label:'能量球',group:'鬼故',x:0.93,y:0.86,n:0,ctx:'H01：鬼屋相關的靈異說法之一。'},
      {id:'cry',label:'鬼叫',group:'鬼故',x:0.93,y:0.94,n:0,ctx:'H03：居民聽到叫喊與哭聲而聯想鬼叫；小組查訪後認為可從外籍青年玩鬧與迷幻藥解釋。'},
      {id:'priest',label:'無腳神父',group:'鬼故',x:0.93,y:0.98,n:0,ctx:'H01：街坊與恐怖在線流傳的具體鬼影形象。'}
    ],
    targets:{
      n2n1:[['nursehouse','ward'],['ward','asylum'],['asylum','womens'],['womens','ghosthouse']],
      n2n2:[['asd','rational'],['rational','research'],['asd','partialdemo'],['devbureau','partialdemo']],
      n2n3:[['film','spread'],['spread','clarify'],['clarify','energy'],['historyorg','cry']]
    }
  },
  report:[
    {title:'這座樓經歷過甚麼？有甚麼傳聞？',note:'先讀 H05 沿革與 H04 制度背景，再對照 H01 PTT 與 H03 恐怖在線的說法。',steps:[
      {id:'n2n1',type:'network',desc:'連線「外籍醫護宿舍—精神病院女病房—域多利精神病院—華人女子精神病院」，以及「華人女子精神病院—高街鬼屋」。'}
    ]},
    {title:'官方以什麼方式闡述它？',note:'H02 文物旅遊博覽、H04 精神服務科簡史與 H03 轉錄中的小組報告，都偏向「合理解釋」。',steps:[
      {id:'n2n2',type:'network',desc:'連線「屋宇署ASD—合理化原因—考證研究」，以及「屋宇署ASD—部份拆卸只留立面游廊—發展局」。'}
    ]},
    {title:'其他人／社群又以甚麼方式闡述它？',note:'H01 轉錄、H03 靈探與街坊、H05 港識多史：鬼屋、恐怖、靈異是媒介詞群。',steps:[
      {id:'n2n3',type:'network',desc:'連線「《大迷信》—傳播鬼故—澄清鬼故」，以及「歷史研究組織（e.g. 港識多史）—鬼叫」。'}
    ]}
  ]
},

/* ══════════════════════════ NIGHT 3 · 華富邨 ══════════════════════════ */
{
  id:3, name:'華富邨', time:'地方記憶備份與重建',
  objective:'公共建設改變地貌後，鬼故如何成為地方記憶的備份？',
  fear:'戰爭、禁忌、民間信仰',
  learning:'公共建設改變地貌後，鬼故如何成為地方記憶的備份；沒有後人祭祀的死者，為何最容易變成鬼。',
  ghosts:['unclaimed','war','institution','plague'], intrusions:5,
  rooms:['瀑布灣','華清樓','華信樓','巴士站','華翠樓','華景樓','華泰樓','華昌樓','華安樓'],
  summaryLine:'三個個案浮現同一個模式：被當作「不屬於我們的人」，最後都變成了鬼。',
  sourceIndex:[
    {id:'W01',title:'華富盂蘭勝會網站：歷史',tier:'團體倡議',url:'https://www.wahfuyulan.net/%E6%AD%B7%E5%8F%B2'},
    {id:'W02',title:'《大公報》1981-07-09 剪報影像、《工商晚報》1981-08-01 剪報影像、《工商晚報》1982-08-08 剪報影像',tier:'報章',url:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=26a4956e9cb711ef9c2&mainKeyword=瀑布灣男屍&isHKMP=',url2:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=1986a14b9cb711ef9c2&mainKeyword=香港工商日報+華富邨+瀑布灣&isHKMP=',url3:'https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=198f7fac9cb711ef9c2&mainKeyword=香港工商日報+香港仔+瀑布灣&isHKMP='},
    {id:'W03',title:'香港01：瀑布灣有水鬼？華富邨前身竟是亂葬崗！舊街坊細說與鬼同行的歲月',tier:'報章、個人回憶',url:'https://www.hk01.com/%E7%A4%BE%E5%8D%80%E5%B0%88%E9%A1%8C/35496/'},
    {id:'W04',title:'Facebook 爸爸嘆世界 Papa Sighs the World',tier:'社群討論',url:'https://www.facebook.com/papasighstheworld/posts/pfbid0RNHeAV8DwMZvh21YHEWKCLkvHaFDHpRQ69CTAaSKX96sivVuFN54eLXDiUhD9niml'},
    {id:'W05',title:'梁啟智：華富邨以前真的是亂葬崗嗎？',tier:'考證研究',url:'https://www.inmediahk.net/node/%E7%A4%BE%E5%8D%80/%E8%8F%AF%E5%AF%8C%E9%82%A8%E4%BB%A5%E5%89%8D%E7%9C%9F%E7%9A%84%E6%98%AF%E4%BA%82%E8%91%AC%E5%B4%97%E5%97%8E%EF%BC%9F'},
    {id:'W06',title:'中大《大學線》：華富邨半世紀平民樂土',tier:'報章',url:'https://ubeat.com.cuhk.edu.hk/124hkhistory/'}
  ],
  sortCards:[
    {id:'s3a',text:'梁啟智對照航拍指出北面一向是農地',claim:'W05 考證研究',tier:'背景或考證'},
    {id:'s3c',text:'W03 香港01 街坊 2016 年回憶瀑布灣與童年生活',claim:'W03 街坊回憶',tier:'回憶及重述'},
    {id:'s3d',text:'W01 盂蘭籌辦方講述儀式起源與延續',claim:'W01 團體自述',tier:'背景或考證'},
    {id:'s3e',text:'W04 公開帖流傳巴士總站石棺說法',claim:'W04 社群討論',tier:'回憶及重述'},
    {id:'s3f',text:'W02《大公報》《工商晚報》1981–82 報道瀑布灣男屍',claim:'W02 報章',tier:'同期記錄或官方材料'}
  ],
  docs:[
    {
      id:'n3w01', title:'W01｜華富盂蘭勝會網站：歷史', date:'團體倡議',
      source:'團體倡議', status:'來源索引',
      brief:'盂蘭勝會關乎祭祀與社區，不一定關乎「鬧鬼」——<b>無主孤魂</b>有現實祭祀對象。', view:'清楚讀來源，再作答。',
      keywords:['無主孤魂','禁忌'],
      links:[['W01 盂蘭勝會歷史','https://www.wahfuyulan.net/%E6%AD%B7%E5%8F%B2']],
      body:`<div class="doc-bullets"><li>把祭祀實踐與怪談<b>兩層分開</b>。</li></div>`
    },
    {
      id:'n3w02', title:'W02｜《大公報》《工商晚報》剪報影像（1981–82）', date:'報章',
      source:'報章', status:'來源索引',
      brief:'1981–82 剪報報道<b>瀑布灣男屍</b>——可與街坊回憶並列，不互相置換。', view:'清楚讀來源，再作答。',
      keywords:['無主孤魂','地名'],
      links:[['大公報 1981-07-09','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=26a4956e9cb711ef9c2&mainKeyword=瀑布灣男屍&isHKMP='],['工商晚報 1981-08-01','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=1986a14b9cb711ef9c2&mainKeyword=香港工商日報+華富邨+瀑布灣&isHKMP='],['工商晚報 1982-08-08','https://sls.hkpl.gov.hk/digital-collection/tc/contentcoverpage.html?currentPosition=1&catalogueId=198f7fac9cb711ef9c2&mainKeyword=香港工商日報+香港仔+瀑布灣&isHKMP=']],
      body:`<div class="doc-bullets"><li>報道年份與口述年份分開；海灣是代表位置。</li></div>`
    },
    {
      id:'n3w03', title:'W03｜香港01：瀑布灣有水鬼？舊街坊細說與鬼同行', date:'報章、個人回憶',
      source:'報章、個人回憶', status:'來源索引',
      brief:'2016 刊出的街坊回憶：同一地方既是家，也是夜間聽故事的場景。', view:'清楚讀來源，再作答。',
      keywords:['無主孤魂','記憶'],
      links:[['W03 香港01 訪問','https://www.hk01.com/%E7%A4%BE%E5%8D%80%E5%B0%88%E9%A1%8C/35496/']],
      body:`<div class="doc-bullets"><li><b>2016 是刊載年</b>，不是故事首次記錄年份。</li></div>`
    },
    {
      id:'n3w04', title:'W04｜Facebook 爸爸嘆世界 Papa Sighs the World', date:'社群討論',
      source:'社群討論', status:'來源索引',
      brief:'公開帖流傳<b>巴士總站石棺</b>說法——屬社群討論，未見工程原件。', view:'清楚讀來源，再作答。',
      keywords:['都市更新'],
      links:[['W04 公開帖','https://www.facebook.com/papasighstheworld/posts/pfbid0RNHeAV8DwMZvh21YHEWKCLkvHaFDHpRQ69CTAaSKX96sivVuFN54eLXDiUhD9niml']],
      body:`<div class="doc-bullets"><li>要挑可驗證材料，不要把猜測當成獨立證據。</li></div>`
    },
    {
      id:'n3w05', title:'W05｜梁啟智：華富邨以前真的是亂葬崗嗎？', date:'考證研究',
      source:'考證研究', status:'來源索引',
      brief:'對照航拍指出北面一向是<b>農地</b>——「整個華富邨都是亂葬崗」受挑戰。', view:'清楚讀來源，再作答。',
      keywords:['亂葬崗','都市更新'],
      links:[['W05 梁啟智文章','https://www.inmediahk.net/node/%E7%A4%BE%E5%8D%80/%E8%8F%AF%E5%AF%8C%E9%82%A8%E4%BB%A5%E5%89%8D%E7%9C%9F%E7%9A%84%E6%98%AF%E4%BA%82%E8%91%AC%E5%B4%97%E5%97%8E%EF%BC%9F']],
      body:`<div class="doc-bullets"><li>局部不明用斜線或虛線，不要概括全邨。</li></div>`
    },
    {
      id:'n3w06', title:'W06｜中大《大學線》：華富邨半世紀平民樂土', date:'報章',
      source:'報章', status:'來源索引',
      brief:'社區史：屋邨生活與地方記憶，可作為<b>地貌改變前後</b>的背景。', view:'清楚讀來源，再作答。',
      keywords:['記憶','地名'],
      links:[['W06 大學線','https://ubeat.com.cuhk.edu.hk/124hkhistory/']],
      body:`<div class="doc-bullets"><li>鬼故成了地方記憶的備份，但不能代替地圖。</li></div>`
    }
  ],
  map:{
    regions:[
      {id:'estate1',label:'華富一邨',x:0.30,y:0.34},
      {id:'estate2',label:'華富二邨',x:0.55,y:0.30},
      {id:'fall',label:'瀑布灣',x:0.34,y:0.72},
      {id:'coop',label:'雞籠灣',x:0.68,y:0.66}
    ],
    layers:['歷史航拍','今日屋邨','資料支持範圍']
  },
  textAnalysis:{
    words:[
      {w:'華富邨',n:31,ctx:['W01：<span class="kw" data-kw="華富邨">華富邨</span>位於香港島南區的瀑布灣和雞籠灣，分（一）邨及（二）邨兩期。','W06：<span class="kw" data-kw="華富邨">華富邨</span>半世紀平民樂土，見證地貌與生活記憶的轉變。']},
      {w:'瀑布灣',n:15,ctx:['W03：<span class="kw" data-kw="瀑布灣">瀑布灣</span>有水鬼？舊街坊細說與鬼同行的歲月。','W02：1981–82 剪報報道<span class="kw" data-kw="瀑布灣">瀑布灣</span>男屍。']},
      {w:'亂葬崗',n:8,ctx:['W03：華富邨前身竟是<span class="kw" data-kw="亂葬崗">亂葬崗</span>！','W05：對照航拍後，只能說南面可能是墓地，不能概括全邨。']},
      {w:'居民',n:3,ctx:['W01：最早的<span class="kw" data-kw="居民">居民</span>在1967年華富邨大部分地方仍在興建時已入住。','W06：開放式設計令<span class="kw" data-kw="居民">居民</span>更易相見，隔著天井聊天。']},
      {w:'天井',n:2,ctx:['W06：雙塔式大廈中央有一個巨型<span class="kw" data-kw="天井">天井</span>。','W06：居民搬椅子到走廊欄杆旁，便能隔著<span class="kw" data-kw="天井">天井</span>聊天。']},
      {w:'孤魂野鬼',n:1,ctx:['W03：有包紙是不寫名字的——「我猜那些就是要獻給<span class="kw" data-kw="孤魂野鬼">孤魂野鬼</span>。」']},
      {w:'泥釘',n:1,ctx:['W04：所謂石棺其實是斜坡工程中用來保護<span class="kw" data-kw="泥釘">泥釘</span>的普通鋼筋水泥結構。']},
      {w:'守衛',n:1,ctx:['W06：以前沒有保安，鄰居就是彼此的「<span class="kw" data-kw="守衛">守衛</span>」。']},
      {w:'頭骨',n:1,ctx:['W03：與小朋友在爛地裏拾到一塊小小的<span class="kw" data-kw="頭骨">頭骨</span>，事後不敢告訴爸媽。']},
      {w:'政府',n:1,ctx:['W01：1920年代<span class="kw" data-kw="政府">政府</span>批出土地給潮洲社群於雞籠灣興建墳場。']},
      {w:'市鎮式',n:1,ctx:['W06：設計師廖本懷採用<span class="kw" data-kw="市鎮式">市鎮式</span>的樓宇設計，四邊是長條形走廊。']},
      {w:'迷你社區',n:1,ctx:['W05／W06：華富邨如同<span class="kw" data-kw="迷你社區">迷你社區</span>，生活與祭祀在同一範圍內延續。']}
    ],
    clusters:[
      {name:'地方與記憶',size:96,words:'華富邨 · 瀑布灣 · 亂葬崗 · 居民',target:'華富邨'},
      {name:'社區生活',size:70,words:'居民 · 天井 · 市鎮式 · 迷你社區 · 守衛',target:'居民'},
      {name:'祭祀與考證',size:62,words:'孤魂野鬼 · 泥釘 · 頭骨 · 政府',target:'孤魂野鬼'}
    ]
  },
  network:{
    nodes:[
      {id:'landform',label:'地貌改變',group:'事件',x:0.14,y:0.14,n:0,ctx:'公共建設與屋邨落成改變地貌；鬼故成為地方記憶的備份。'},
      {id:'fall',label:'瀑布灣',group:'事件',x:0.38,y:0.10,n:0,ctx:'W03/W02：街坊回憶與 1981–82 死亡事件都在海灣一帶。'},
      {id:'resident',label:'街坊回憶',group:'人物機構',x:0.62,y:0.10,n:0,ctx:'W03 香港01：2016 刊出的「與鬼同行」生活記憶。'},
      {id:'grave',label:'亂葬崗',group:'鬼故',x:0.86,y:0.20,n:11,ctx:'「街坊提及以前係亂葬崗」——W05 對照航拍後限定範圍。'},
      {id:'aerial',label:'地貌對照',group:'事件',x:0.90,y:0.48,n:0,ctx:'W05：北面農地、南面梯級；只是其中一個時間點。'},
      {id:'research',label:'梁啟智考證',group:'人物機構',x:0.64,y:0.62,n:0,ctx:'W05：北面一向是農地，不是整個華富邨都是墳地。'},
      {id:'yulan',label:'盂蘭勝會',group:'事件',x:0.16,y:0.48,n:0,ctx:'W01：屋邨落成後才出現，並非沿自該區舊習俗。'},
      {id:'colonial',label:'殖民',group:'事件',x:0.14,y:0.80,n:13,ctx:'「殖民、疫症、戰爭、遷葬」——制度與標記詞群。'},
      {id:'war',label:'戰爭',group:'事件',x:0.38,y:0.88,n:10,ctx:'「戰爭、集體死亡、臨時埋葬」——H06 以地圖與文獻考證。'},
      {id:'unclaimed',label:'無主孤魂',group:'鬼故',x:0.62,y:0.88,n:16,ctx:'詞頻最高；「沒有後人祭祀的死者，最容易變成無主孤魂」。'},
      {id:'taboo',label:'禁忌',group:'鬼故',x:0.86,y:0.80,n:7,ctx:'「禁忌、民俗畏懼」——祭祀實踐與怪談要分開讀。'}
    ],
    targets:{
      n3n1:[['landform','fall'],['fall','resident'],['resident','grave']],
      n3n2:[['aerial','research'],['research','grave'],['grave','fall']],
      n3n3:[['resident','yulan'],['yulan','unclaimed'],['unclaimed','taboo'],['war','colonial'],['colonial','unclaimed']]
    }
  },
  report:[
    {title:'華富邨經歷過甚麼？如何和傳聞有所聯繫？',note:'讀 W02 剪報、W03 街坊回憶與 W05 梁啟智考證：地貌改變與口述並列。',steps:[
      {id:'n3n1',type:'network',desc:'連線「地貌改變—瀑布灣—街坊回憶—亂葬崗」。'}
    ]},
    {title:'傳聞中的亂葬坑是指哪一片地方？',note:'到網絡分頁的第 2 題做疊圖考證；對照 W05 梁啟智考證、1949／1963／2021 航拍與 2026 數碼地形圖。',steps:[
      {id:'n3n2',type:'network',desc:'疊圖任務：開關三張歷史航拍、對齊 HK80 座標，點選屬於雞籠灣墳場範圍的樓宇名稱。此題不連線。'}
    ]},
    {title:'華富邨居民有甚麼社區記憶？',note:'讀 W01 盂蘭勝會、W03 香港01 與 W06 大學線：生活記憶與祭祀實踐。',steps:[
      {id:'n3n3',type:'network',desc:'連線「街坊回憶—盂蘭勝會—無主孤魂—禁忌」，以及「戰爭—殖民—無主孤魂」。'}
    ]}
  ]
}
];

const ENDINGS = {
  A:{title:'驅除',body:`你守住了保安室，直到天亮。<br><br>但檔案室裡未完成的報告被封存，那些故事再次沒有人記錄。<br><span class="eb-note">不了解，就只能驅趕。</span>`},
  B:{title:'安魂',body:`你不再驅趕，而是把完整的調查報告寫入檔案，標明出處與不確定之處。<br><br>鬼的聲音變成檔案裡的錄音與名字，不再是怪物。<br><br>這不是「與鬼和解」，而是承認這些人和這些事曾經存在，並留下可查證的紀錄。<br><span class="eb-note">30 / 30 · 全部來源判斷與網絡連線完成</span>`}
};


/* ============================================================
   逐步教程：在實際遊戲介面上操作才會前進（v2.5.0 共十步）
   wait 對應 game.js 的 tutorialAction(key)
   · next      按「下一步」
   · comp-on   打開電腦
   · maploc    點齊地圖三個任務目標
   · tab:report 點「報告」分頁（之後還要按一次下一步）
   · source    完成第一份檔案的來源判斷
   · connect   完成網絡題的兩點連線
   · cam-on    打開監控
   · room      點紅點所在房間
   · ward      按桌上八卦盤生成結界
   narration = 粵語旁白文字（原型以合成音效＋文字呈現）
   ============================================================ */
const TUTORIAL_STEPS = [
  { id:'welcome', wait:'next',
    title:'身份確認',
    narration:'喂喂——聽唔聽到啊？你就係新派嚟港島嘅「鬼故特派調查員」啊？呢度係港島鬼故檔案室，我會嚟指導你完成調查報告任務同保護自己！',
    action:'按「下一步」繼續' },
  { id:'comp-on', wait:'comp-on',
    title:'打開電腦',
    narration:'請先打開中間嘅電腦，里面有你需要做嘅調查報告目標同檔案文件',
    action:'點擊電腦螢幕／右側「開」' },
  { id:'maploc', wait:'maploc',
    title:'了解港島鬼故和三晚的目標',
    narration:'點擊「地圖」，查閱歷年嘅港島鬼故檔案，而當中嘅美利樓、域多利精神病院（高街鬼屋），同華富邨，就係嚟緊你呢三晚需要以保安身份潛入嘅調查目標，聽講好猛鬼㗎！',
    action:'點擊「地圖」中的美利樓、舊精神病院（高街鬼屋）、華富邨' },
  { id:'report', wait:'tab:report',
    title:'了解調查報告目標',
    narration:'而家點擊「報告」，每晚嘅報告目標都有所不同，主要探討建築嘅歷史文化變遷同鬼故內容之間嘅聯繫～了解完之後可以點下一步！',
    action:'點擊「報告」，再按下一步' },
  { id:'source', wait:'source',
    title:'檔案來源判斷',
    narration:'要點樣完成報告呢？首先點擊「檔案」嘅第一份檔案，上面已經自動標記左關鍵詞句，完成閱讀後你可以完成「來源判斷」，例如呢份來自於政府網站，所以係「官方論述」，完成所有檔案嘅來源判斷會+15%電量！',
    action:'點擊「檔案」，完成第一份文件的「來源判斷」' },
  { id:'connect', wait:'connect',
    title:'檔案來源判斷',
    narration:'然後點擊「網絡」之中嘅節點，根據左邊嘅提示完成節點網絡，完成一題+10%電量！',
    action:'點擊「網絡」，完成兩個節點之間的連線' },
  { id:'cam-on', wait:'cam-on',
    title:'打開監控',
    narration:'而家你可以點擊右邊嘅「關」關閉電腦，點擊左邊嘅監控。兩個設備可以透過左右兩邊嘅「開」或者「關」去使用，亦可以同時使用兩個設備。',
    action:'點擊監控螢幕' },
  { id:'room', wait:'room',
    title:'監察行蹤',
    narration:'我哋安排左一個工作人員扮演入侵嘅鬼，監控上面嘅紅點就係佢，快啲點擊佢所在嘅房間了解佢嘅行蹤！',
    action:'點擊紅點所在房間' },
  { id:'ward', wait:'ward',
    title:'生成結界',
    narration:'而家鬼已經移動到房間出面，你需要關閉頁面，點擊檯上面嘅八卦盤，生成10秒結界抵擋入侵，鬼入侵失敗就會離開，生成一次結界會扣2%電量。',
    action:'點擊桌上的八卦盤' },
  { id:'done', wait:'next',
    title:'電量',
    narration:'你嘅調查時間係每晚嘅凌晨12點到6點，房間里面嘅電量由100%慢慢消耗，基本每小時掉10%。使用一個設備時消耗速度×1.1、兩個同時使用就會×1.2。如果電量歸0嘅話，鬼就會輕易入侵房間，後果不堪設想......如果準備好嘅話，就可以開始你嘅第一晚——祝你好運。',
    action:'開始第一夜' }
];

