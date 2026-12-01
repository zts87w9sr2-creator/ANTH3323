'use strict';
const $=id=>document.getElementById(id), all=(q,base=document)=>[...base.querySelectorAll(q)], esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themeColors={'其他／背景不明':'#8c9189','城市變遷與地方記憶':'#c9a66b','戰爭與集體創傷':'#a4504b','日常生活中的恐懼':'#6aa9a1','死亡與亡魂':'#a85c78','民間信仰與超自然力量':'#9a86b8','禁忌與行為規範':'#c28357'};
const stories=window.STORIES, byPlace=new Map(), places=new Map(json_HK_Island_Ghost_Coordinates_7.features.map(f=>[f.properties.place_id,f])), themePlaces=new Map(json_Ghost_Places_Analysis_8.features.map(f=>[f.properties.place_id,f.properties]));
for(const s of stories){if(!byPlace.has(s.place))byPlace.set(s.place,[]);byPlace.get(s.place).push(s)}
const iconNames={'LOC-001':'high','LOC-013':'murray','LOC-036':'murray','LOC-033':'wahfu'};
const pointFeatures=[...places.values()].filter(f=>f.geometry?.type==='Point');
const extent=L.latLngBounds(pointFeatures.map(f=>[f.geometry.coordinates[1],f.geometry.coordinates[0]]));
const map=L.map('map',{minZoom:10,maxZoom:19,zoomControl:false,attributionControl:true}); L.control.zoom({position:'topleft'}).addTo(map);map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a> · QGIS');
const base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,maxNativeZoom:18,className:'dark-basemap',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
const historyDefs=[{id:'1927',label:'1927 香港歷史地圖',image:'data/1927HongKongHistoricalMap_3_web.webp',bounds:[[22.06644608625031,113.6848600722476],[22.68280804256718,114.57281615662785]]},{id:'1957',label:'1957 香港歷史地圖',image:'data/1957HongKongHistoricalMap_1.png',bounds:[[22.102810397209673,113.78266691526161],[22.645067667286575,114.54149823630382]]},{id:'1960',label:'1960–1964 歷史地圖',tile:'https://hkgeotiles.com/api/tiles/dataset/mbtiles-t600-t1200-1960-1964/{z}/{x}/{y}.png'},{id:'1976',label:'1976 航空照片',tile:'https://hkgeotiles.com/api/tiles/dataset/mbtiles-dop1000-1976/{z}/{x}/{y}.png'}];
for(const [i,h] of historyDefs.entries()){h.pane=map.createPane('historic'+h.id);h.pane.style.zIndex=210+i;h.pane.style.pointerEvents='none';h.opacity=.75;h.layer=h.id==='1927'?L.tileLayer('data/1927_tiles/{z}/{x}/{y}.webp',{pane:'historic'+h.id,opacity:h.opacity,minZoom:9,maxZoom:19,maxNativeZoom:14,bounds:L.latLngBounds(h.bounds),noWrap:true,keepBuffer:2,attribution:'1927 歷史地圖（QGIS 匯出）'}):h.image?L.imageOverlay(h.image,h.bounds,{pane:'historic'+h.id,opacity:h.opacity,interactive:false,attribution:h.id+' 歷史地圖（QGIS 匯出）'}):L.tileLayer(h.tile,{pane:'historic'+h.id,opacity:h.opacity,maxZoom:19,maxNativeZoom:18,attribution:'<a href="https://hkgeotiles.com/">HKGeoTiles</a>'});h.layer.on('tileerror error',()=>{if(map.hasLayer(h.layer))$('compareHint').textContent=h.id+' 圖層部分資源未能載入，請檢查網絡或來源。'});}
const shapeStyles={'LOC-013':{color:'#c9a66b',fillColor:'#c9a66b',fillOpacity:.28,weight:2},'LOC-042':{color:'#b98567',fillColor:'#b98567',fillOpacity:.2,weight:2,dashArray:'8 5'},'LOC-033':{color:'#6aa9a1',fillColor:'#6aa9a1',fillOpacity:.2,weight:2,dashArray:'8 5'}};
const shapeMap=new Map(); let matched=new Map(); let mode='ghost';let activePlace=null; const placePopup=L.popup({maxWidth:320,autoPanPadding:[24,24]});
const buildings=L.geoJSON(json_historical_buildings_5,{style:f=>shapeStyles[f.properties.place_id]||{color:'#b39870'},onEachFeature:(f,l)=>{const id=f.properties.place_id;shapeMap.set(id,l);l.on('click',()=>showPlace(id,l.getBounds().getCenter(),null,false));}}).addTo(map);
const coast=L.geoJSON(json_sevensisters_6,{style:{color:'#8fc4bd',weight:4,opacity:.85,dashArray:'7 5'},onEachFeature:(f,l)=>{const id=f.properties.place_id;shapeMap.set(id,l);l.on('click',()=>showPlace(id,l.getBounds().getCenter(),null,false));}}).addTo(map);
const clusters=L.markerClusterGroup({showCoverageOnHover:false,spiderfyOnMaxZoom:true,maxClusterRadius:42,iconCreateFunction:c=>L.divIcon({className:'cluster-custom',html:String(c.getChildCount()),iconSize:[35,35]})}).addTo(map);
const themeLayer=L.layerGroup(), rendered=new Map();
function precision(id,s){return places.get(id)?.properties.precision_short||shapeMap.get(id)?.feature?.properties?.precision_short||s.precision||'Unknown'}
function resetView(){map.fitBounds(extent,{padding:[30,30],maxZoom:14});}resetView();
function makeIcon(id){const name=iconNames[id]||'skull';return L.icon({iconUrl:'assets/'+name+'.png',iconSize:[28,28],iconAnchor:[14,14],className:'ghost-icon'});}
function makeFeature(f){const id=f.properties.place_id,p=f.geometry.coordinates,latlng=[p[1],p[0]];let layer;if(mode==='ghost')layer=L.marker(latlng,{icon:makeIcon(id),zIndexOffset:iconNames[id]?500:0,title:f.properties.name_zh,alt:f.properties.name_zh});else layer=L.circleMarker(latlng,{radius:8,color:'#202420',weight:1.2,fillOpacity:1,fillColor:themeColors[themePlaces.get(id)?.primary_theme]||'#b3a587'});layer.on('click',()=>showPlace(id,layer.getLatLng(),null,false));return layer;}
function renderMap(){map.closePopup();clusters.clearLayers();themeLayer.clearLayers();rendered.clear();if(mode==='ghost'){if(map.hasLayer(themeLayer))map.removeLayer(themeLayer);if(!map.hasLayer(clusters))clusters.addTo(map)}else{if(map.hasLayer(clusters))map.removeLayer(clusters);if(!map.hasLayer(themeLayer))themeLayer.addTo(map)}for(const f of pointFeatures){const id=f.properties.place_id;if(!matched.has(id))continue;const l=makeFeature(f);rendered.set(id,l);(mode==='ghost'?clusters:themeLayer).addLayer(l)}renderLegend();}
function renderLegend(){const list=mode==='ghost'?[['高街','high'],['美利樓','murray'],['華富邨','wahfu'],['其他鬼故地點','skull']].map(([n,k])=>`<div class="legend-item"><img src="assets/${k}.png" alt="">${n}</div>`):Object.entries(themeColors).map(([n,c])=>`<div class="legend-item"><span class="dot" style="background:${c}"></span>${esc(n)}</div>`);$('legend').innerHTML=list.join('')+(mode==='theme'?'<p class="hint">以地點原始主要主題著色；篩選按故事標籤。</p>':'');}
const selectedThemes=new Set(); $('themes').innerHTML=Object.entries(themeColors).map(([n,c])=>`<label><input type="checkbox" value="${esc(n)}"><span class="dot" style="background:${c}"></span>${esc(n)}</label>`).join('');
function selectOptions(id,values){$(id).innerHTML='<option value="">全部</option>'+[...new Set(values)].filter(Boolean).sort().map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}
selectOptions('district',stories.map(s=>s.district));selectOptions('period',stories.map(s=>s.period));selectOptions('precision',stories.map(s=>precision(s.place,s)));
function filter(){const q=$('query').value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean),district=$('district').value,period=$('period').value,prec=$('precision').value;matched=new Map();for(const s of stories){const fields=[s.name,s.english,places.get(s.place)?.properties.name_zh,s.area,s.district,s.brief,s.story,s.people,s.era,s.background,s.theme,...s.tags].join(' ').toLocaleLowerCase();if(q.some(t=>!fields.includes(t))||district&&s.district!==district||period&&s.period!==period||prec&&precision(s.place,s)!==prec||selectedThemes.size&&![...selectedThemes].some(t=>s.tags.includes(t)||s.theme===t))continue;if(!matched.has(s.place))matched.set(s.place,[]);matched.get(s.place).push(s)}$('activeCount').textContent=selectedThemes.size+[district,period,prec].filter(Boolean).length||'';const n=[...matched.values()].reduce((a,v)=>a+v.length,0);$('resultCount').textContent=`${n} 則 · ${matched.size} 地點`;$('results').innerHTML=matched.size?[...matched].map(([id,ss])=>{const s=ss[0],p=places.get(id)?.properties;return `<button class="result" data-place="${esc(id)}">${s.photo?`<img src="${esc(s.photo)}" loading="lazy" alt="">`:''}<span><strong>${esc(p?.name_zh||s.name)}</strong><small>${esc(s.district)} · ${ss.length} 則${p?.located_status==='UNKNOWN'?' · 歷史位置':''}</small></span></button>`}).join(''):'<p class="empty">未找到符合條件的故事。試試其他關鍵字，或清除分類篩選。</p>';renderMap()}
$('query').addEventListener('input',filter);for(const id of ['district','period','precision'])$(id).addEventListener('change',filter);$('themes').addEventListener('change',e=>{if(e.target.checked)selectedThemes.add(e.target.value);else selectedThemes.delete(e.target.value);filter()});$('clear').onclick=()=>{selectedThemes.clear();all('#themes input').forEach(x=>x.checked=false);for(const id of ['query','district','period','precision'])$(id).value='';filter()};all('[name=mode]').forEach(el=>el.onchange=()=>{mode=el.value;renderMap()});$('results').onclick=e=>{const b=e.target.closest('[data-place]');if(b)goTo(b.dataset.place)};
function getStories(id){return matched.get(id)||byPlace.get(id)||[]}
function header(id,s){let p=places.get(id)?.properties;return `<div class="popup-name">${esc(p?.name_zh||s.name)}</div><div class="popup-en">${esc(s.english)}</div><div class="popup-place">${esc(s.district)} · ${esc(s.area)}</div>${s.photo?`<img class="popup-photo" src="${esc(s.photo)}" alt="${esc(p?.name_zh||s.name)} 地點參考照片">`:''}<div class="popup-precision">Location Precision: ${esc(precision(id,s))}</div>`}
function showPlace(id,latlng,index=0,forceAll=false){const ss=forceAll?byPlace.get(id):getStories(id);if(!ss?.length)return;index=Math.max(0,Math.min(index??0,ss.length-1));activePlace={id,latlng,index,forceAll};const s=ss[index];const root=document.createElement('div');root.innerHTML=header(id,byPlace.get(id)[0])+`<p class="popup-brief">${esc(s.brief)}</p><div class="popup-actions"><button class="readMore">Read More　›</button>${ss.length>1?`<div class="pager"><button class="prev" aria-label="上一則故事" ${index===0?'disabled':''}>‹</button><span>${index+1} / ${ss.length}</span><button class="next" aria-label="下一則故事" ${index===ss.length-1?'disabled':''}>›</button></div>`:''}</div>`;root.querySelector('.readMore').onclick=()=>showDetail(id,s);root.querySelector('.prev')?.addEventListener('click',()=>showPlace(id,latlng,index-1,forceAll));root.querySelector('.next')?.addEventListener('click',()=>showPlace(id,latlng,index+1,forceAll));if(latlng)placePopup.setLatLng(latlng).setContent(root).openOn(map);else showDetail(id,s);}
function goTo(id){if(innerWidth<=760)closeSearch();const l=rendered.get(id);if(l){const done=()=>showPlace(id,l.getLatLng(),0,false);if(mode==='ghost')clusters.zoomToShowLayer(l,done);else{map.setView(l.getLatLng(),Math.max(map.getZoom(),16));done()}return}const shape=shapeMap.get(id);if(shape){if(id==='LOC-021'&&!map.hasLayer(coast)){$('coast').checked=true;coast.addTo(map)}if(id!=='LOC-021'&&!map.hasLayer(buildings)){$('buildings').checked=true;buildings.addTo(map)}map.fitBounds(shape.getBounds(),{padding:[45,45],maxZoom:17});showPlace(id,shape.getBounds().getCenter(),0,!matched.has(id));return}const f=places.get(id);if(f?.geometry?.type==='Point'){const p=f.geometry.coordinates;map.setView([p[1],p[0]],16);showPlace(id,[p[1],p[0]],0,true)}else showPlace(id,null,0,true)}
function safeURL(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}}
/* 以該地點為中心的文獻共現資料；找不到對應時退回全島共現 */
function netFor(id){
  const N=window.PLACE_NETWORK;if(!N)return null;
  const pid=N.map?.[id],p=pid?N.places?.[pid]:null;
  return p||N.island||null;
}
let miniState=null;
function drawMiniNet(net,placeName){
  const cv=$('miniGraph'),box=cv?.parentElement;if(!cv||!box)return;
  const W=box.clientWidth,H=box.clientHeight;if(!W||!H)return;
  const DPR=window.devicePixelRatio||1;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';
  const ctx=cv.getContext('2d');ctx.setTransform(DPR,0,0,DPR,0,0);ctx.clearRect(0,0,W,H);
  const terms=(net?.terms||[]).slice(0,18);miniState=null;
  if(!terms.length){ctx.fillStyle='#9f9787';ctx.font='12px sans-serif';ctx.fillText('此地點暫無共現資料',18,28);return}
  const cx=W/2,cy=H/2,R=Math.min(W,H)*0.37;
  let ci=terms.findIndex(t=>placeName&&(placeName.includes(t.t)||t.t.includes(placeName)));
  if(ci<0)ci=0;
  const order=[ci,...terms.map((_,i)=>i).filter(i=>i!==ci)];
  const pts=order.map((idx,k)=>{
    if(k===0)return {t:terms[idx].t,x:cx,y:cy,r:10,df:terms[idx].df};
    const a=(k-1)/(order.length-1)*Math.PI*2-Math.PI/2;
    const rr=R*(k<=9?.62:1);
    return {t:terms[idx].t,x:cx+Math.cos(a)*rr,y:cy+Math.sin(a)*rr*.82,r:5+Math.min(5,Math.sqrt(terms[idx].df||1)),df:terms[idx].df};
  });
  const byT=Object.fromEntries(pts.map(p=>[p.t,p]));
  for(const e of (net.term_edges||[])){
    const a=byT[e.a],b=byT[e.b];if(!a||!b)continue;
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
    ctx.strokeStyle=`rgba(140,203,183,${Math.min(.62,.16+(e.w||1)*.1)})`;
    ctx.lineWidth=Math.min(3.4,.7+(e.w||1)*.42);ctx.stroke();
  }
  pts.forEach((p,i)=>{
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fillStyle=i===0?'#d7bd93':(p.df>5?'#8ccbb7':'#6c8d80');ctx.fill();
    ctx.strokeStyle='#0c1210';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle=i===0?'#f3e2c2':'#d8ddcf';ctx.font=(i===0?'600 12px':'11px')+' "Noto Sans TC",sans-serif';
    ctx.textAlign='center';ctx.fillText(p.t.length>9?p.t.slice(0,9)+'…':p.t,p.x,p.y-p.r-5);
  });
  miniState={pts,net};
  const d=$('miniDetail');if(d)d.innerHTML='<b>點選節點</b>查看它與其他詞語的 bonds，以及出現於哪些文獻。';
}
function showMiniBonds(t){
  const d=$('miniDetail');if(!d||!miniState)return;
  const {net}=miniState;
  const edges=(net.term_edges||[]).filter(e=>e.a===t||e.b===t).sort((a,b)=>b.w-a.w).slice(0,12);
  const term=(net.terms||[]).find(x=>x.t===t);
  const ex=(term?.examples||[]).slice(0,2).map(e=>`<div class="hint">〈${esc(e.title)}〉${esc(e.text)}</div>`).join('');
  d.innerHTML=`<b>${esc(t)}</b> · 出現於 ${term?.df??'—'} 份文獻，共 ${term?.tf??'—'} 次<br>`+
    (edges.length?edges.map(e=>`<span class="bond">${esc(e.a===t?e.b:e.a)} ×${e.w}</span>`).join(''):'<span class="hint">沒有達到最低共現強度的 bonds。</span>')+ex;
}
/* Sourced long reads, keyed by the map’s story IDs. */
const FULL_STORY_READINGS = {
  "HKI-001": {
    "title": "拱廊下的撞擊聲",
    "kind": "文物導覽收錄的傳聞",
    "paragraphs": [
      "《香港文物旅遊博覽》把這段傳說放在西營盤高街二號。導覽轉述，有人將舊院舍內聽見的叫喊和撞擊聲，歸因於一名據說曾在地庫撞牆身亡的病人。2018 年《蘋果日報》的地方史專欄也記下這種說法，並提到大樓廢置後曾兩度失火。兩份資料都以傳聞交代聲音的來歷。",
      "古物古蹟辦事處的年表則從另一處起筆：大樓 1892 年落成，原為國家醫院職員宿舍，1939 年改作女病房。青山醫院 1961 年啟用後，高街改設日間精神科門診，1971 年門診遷出。大樓其後空置，重建時保留花崗石立面。官方文件也記下 1992 年上映的《大迷信》曾在此取景。",
      "故事把聲音定位在地庫，看得見的地標卻是街上的石拱廊。從曾經照顧病人的空間，到空置、火警和電影取景，再到今日的社區大樓，場址的幾次轉變都有資料可追。地庫是否發生傳說所指的死亡，現引文獻沒有具名個案或病歷可供核對。"
    ],
    "sources": [
      {
        "label": "《香港文物旅遊博覽：古蹟遊記》，鬧鬼之旅，頁 40",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/en/content_68/heritageBookletChi.pdf#page=22"
      },
      {
        "label": "黃競聰、施志明，《蘋果日報》地方史專欄，2018 年 9 月 23 日（聞庫存檔）",
        "url": "https://www.collection.news/appledaily/articles/NOISULUPMJNOSPF73AAYLUIUGM"
      },
      {
        "label": "古物古蹟辦事處｜舊精神病院立面",
        "url": "https://www.amo.gov.hk/tc/historic-buildings/monuments/hong-kong-island/monuments_111/index.html"
      },
      {
        "label": "立法會文件｜舊精神病院立面文物評估，附件 B（含日佔記錄缺口）",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/News/sc/upload/61/LegCo_Brief_%28C%29_Antiquities_and_Monuments_%28Declaration_of_Monuments_and_Historical_Buildings%29_%28Consolidation%29_%28Amendment%29.pdf"
      }
    ],
    "short": false
  },
  "HKI-002": {
    "title": "閣樓裡的行刑幻影",
    "kind": "文物導覽收錄的傳聞",
    "paragraphs": [
      "《香港文物旅遊博覽》在高街舊精神病院一節，並列兩種與日佔有關的說法：一種說病院曾用作行刑或逼供，另一種把吊刑安排在後來已拆卸的閣樓。導覽還收錄一名未具名人士自稱誤闖其間、撞見行刑一幕的說法。它沒有交代訪客進入的日期，也沒有提供行刑的紀錄。",
      "古物古蹟辦事處的資料指出，日佔期間病房實際用途的準確紀錄已亡佚。這段缺口無法用後來的口傳補完。可核對的建築史是 1892 年建成、1939 年改作女病房、1961 年轉為日間門診，1971 年門診遷出。現存受保護的是沿高街及東邊街的立面，今天從街上所見並非傳說中的閣樓原貌。",
      "這個版本把恐懼放在樓上，地庫怪聲的版本則把它放在樓下。把兩則分開讀，可以看見同一座大樓怎樣容納不同的戰爭記憶和空間想像。"
    ],
    "sources": [
      {
        "label": "《香港文物旅遊博覽：古蹟遊記》，鬧鬼之旅，頁 40",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/en/content_68/heritageBookletChi.pdf#page=22"
      },
      {
        "label": "古物古蹟辦事處｜舊精神病院立面",
        "url": "https://www.amo.gov.hk/tc/historic-buildings/monuments/hong-kong-island/monuments_111/index.html"
      },
      {
        "label": "立法會文件｜舊精神病院立面文物評估，附件 B（含日佔記錄缺口）",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/News/sc/upload/61/LegCo_Brief_%28C%29_Antiquities_and_Monuments_%28Declaration_of_Monuments_and_Historical_Buildings%29_%28Consolidation%29_%28Amendment%29.pdf"
      }
    ],
    "short": false
  },
  "HKI-003": {
    "title": "地牢 B 的鐵門",
    "kind": "文物導覽收錄的傳聞",
    "paragraphs": [
      "《香港文物旅遊博覽》寫到域多利監獄的地牢 B。導覽轉述，那一層日間也少見天光，鐵門尤其難開，據說要點燃三支香煙、向門致意，才能順利開啟。故事還說，進到牢房範圍的人容易昏昏欲睡，有時又會像被人喚醒一樣突然回過神來。",
      "導覽將這些說法與附近的停屍空間、工作人員盡量避開的路線一同記下。這些敘事中的鐵門本是監獄設施，到了傳說裡，開門之前卻多了一個像祭拜的動作。導覽保留了這個故事，並未提供某一次開門的值勤記錄。"
    ],
    "sources": [
      {
        "label": "《香港文物旅遊博覽：古蹟遊記》，鬧鬼之旅，頁 41",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/en/content_68/heritageBookletChi.pdf#page=22"
      },
      {
        "label": "Hong Kong Heritage Tourism Expo guide, Haunted Heritage (English edition)",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/Publication/en/upload/4/heritageBookletEng.pdf"
      }
    ],
    "short": false
  },
  "HKI-004": {
    "title": "空地上的帽子",
    "kind": "文物導覽收錄的傳聞",
    "paragraphs": [
      "同一本文物導覽另記一個與日常值勤有關的說法：懲教人員走到監獄空曠地方時，據聞要戴着帽子，以免受到鬼怪侵擾。這個版本沒有具名的撞鬼者，流傳的是一條做或不做的規矩。",
      "與地牢 B 裡先點香煙再開門的故事不同，這個版本把禁忌放在露天空地。帽子在故事裡兼具制服和保護物的角色。導覽的寫法是「據聞」，可據以研究這種規矩如何被講述，未能據此認定它是監獄的正式守則。"
    ],
    "sources": [
      {
        "label": "《香港文物旅遊博覽：古蹟遊記》，鬧鬼之旅，頁 41",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/en/content_68/heritageBookletChi.pdf#page=22"
      },
      {
        "label": "Hong Kong Heritage Tourism Expo guide, Haunted Heritage (English edition)",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/Publication/en/upload/4/heritageBookletEng.pdf"
      }
    ],
    "short": false
  },
  "HKI-005": {
    "title": "空置醫院裡的哭聲",
    "kind": "媒體轉述",
    "paragraphs": [
      "The HK HUB 回顧香港中央醫院在 2012 年停止運作後，舊址吸引探靈者，並轉述有人聲稱在樓內聽見異響，部分說成嬰兒哭聲。文章將聽覺傳聞放在停用後的院舍內，也提到舊設備和荒廢景象。",
      "後來的講法常把聲音與建築的醫療用途牽在一起。這篇報道沒有交代具名聽者、日期或聲音來源，因此可追查的是文章如何轉述傳聞，並無可重建的單一目擊經過。2012 年是停用時間，不能當作鬼故首次出現的年份。"
    ],
    "sources": [
      {
        "label": "The HK HUB｜13 Haunted Houses In Hong Kong",
        "url": "https://thehkhub.com/haunted-houses-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-006": {
    "title": "必列者士街的操步聲",
    "kind": "媒體轉述",
    "paragraphs": [
      "The HK HUB 介紹必列者士街的青年會大樓時，把街上流傳的腳步聲與日佔記憶放在一起。文章說，必列者士街一帶的建築曾被軍方利用，並轉述日本投降後有士兵在兵房自盡的說法。有途人據稱從青年會大樓聽到整齊的操步聲和叫喊。",
      "故事把一段關於整條街的軍事記憶，收束到一幢今日仍容易辨認的建築。文章沒有列出目擊者和軍事檔案，不能藉傳說定位士兵死亡的地址，也不能把兩段敘事接成經查證的因果。"
    ],
    "sources": [
      {
        "label": "The HK HUB｜13 Haunted Houses In Hong Kong",
        "url": "https://thehkhub.com/haunted-houses-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-007": {
    "title": "為林士站留下的一層",
    "kind": "報章考證與傳聞對讀",
    "paragraphs": [
      "《香港01》追查上環站地底空置結構，找到 1982 年 5 月 25 日《大公報》關於上環站工程合約的報道。該報道提到工程需預留設備以配合將來的東九龍線。上環站於 1986 年啟用，原構思中的東九龍線則沒有照舊方案建成。",
      "空間存在而列車沒有駛入，成為坊間怪談的起點。有版本把停用或封閉說成工程事故或異象所致。但報章材料支持的是施工時已規劃預留空間，不能從空置狀態反推工程死亡。地圖把傳聞落在上環站相關範圍，沒有公開指認可進入的傳說月台。"
    ],
    "sources": [
      {
        "label": "香港01｜港島西地鐵傳說多籮籮：上環、西營盤（含 1982 年報章考證）",
        "url": "https://www.hk01.com/%E7%A4%BE%E5%8D%80%E5%B0%88%E9%A1%8C/665393/%E6%B8%AF%E5%B3%B6%E8%A5%BF%E5%9C%B0%E9%90%B5%E5%82%B3%E8%AA%AA%E5%A4%9A%E7%B1%AE%E7%B1%AE-%E4%B8%8A%E7%92%B0-%E8%A5%BF%E7%87%9F%E7%9B%A4%E7%AB%99%E5%B1%A2%E5%82%B3%E9%AC%A7%E9%AC%BC%E8%83%8C%E5%BE%8C%E6%9C%89%E5%8E%9F%E5%9B%A0"
      },
      {
        "label": "當代中國｜消失的林士站",
        "url": "https://www.ourchinastory.com/zh/1669"
      }
    ],
    "short": false
  },
  "HKI-008": {
    "title": "出口版畫的眼神",
    "kind": "媒體辨讀與作品資料",
    "paragraphs": [
      "《香港01》記下西營盤站出口通道的版畫招來異樣聯想。有說畫中人物的神情讓人不安，坊間因而附會成招陰。作者則從光線、通道環境和人物表情來看，並提到奇靈里出口工程因地質和施工難度延後。",
      "港鐵的公共藝術資料把這套作品歸於 Louise Soloway Chan，取材自西營盤的街市、店舖和日常生活，以浮雕重現街坊活動。鬼故是對公共藝術的後來讀法。西營盤站 2015 年啟用，這一則屬回歸後的都市傳說。"
    ],
    "sources": [
      {
        "label": "香港01｜港島西地鐵傳說多籮籮：上環、西營盤（含 1982 年報章考證）",
        "url": "https://www.hk01.com/%E7%A4%BE%E5%8D%80%E5%B0%88%E9%A1%8C/665393/%E6%B8%AF%E5%B3%B6%E8%A5%BF%E5%9C%B0%E9%90%B5%E5%82%B3%E8%AA%AA%E5%A4%9A%E7%B1%AE%E7%B1%AE-%E4%B8%8A%E7%92%B0-%E8%A5%BF%E7%87%9F%E7%9B%A4%E7%AB%99%E5%B1%A2%E5%82%B3%E9%AC%A7%E9%AC%BC%E8%83%8C%E5%BE%8C%E6%9C%89%E5%8E%9F%E5%9B%A0"
      },
      {
        "label": "港鐵 Art in MTR｜《裡裡・外外》作品資料",
        "url": "https://www.artinmtr.com.hk/"
      }
    ],
    "short": false
  },
  "HKI-009": {
    "title": "摩星嶺的大頭嬰兒",
    "kind": "媒體轉述",
    "paragraphs": [
      "The HK HUB 將大頭嬰兒故事列為與摩星嶺相連的 1960 年代都市傳說。該版本稱有一名頭部異常大的嬰兒在出生後傷害母親，後來被埋在摩星嶺。故事把下葬地點放進有舊炮台和山路的地景，並未指出具體墓穴。",
      "這則報道沒有提供出生、死亡或埋葬檔案。西環另有以學校或醫院為場景的大頭怪嬰版本，現引文章不足以判定它們源自同一事件。這裡收錄的是摩星嶺的流傳版本。"
    ],
    "sources": [
      {
        "label": "The HK HUB｜13 Haunted Houses In Hong Kong",
        "url": "https://thehkhub.com/haunted-houses-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-010": {
    "title": "舊軍事設施裡的制服",
    "kind": "媒體轉述",
    "paragraphs": [
      "The HK HUB 在摩星嶺一節轉述，曾有戰地遊戲參加者聲稱，在舊軍事設施附近見到穿二戰時期日軍制服的人影，部分敘述還形容人物近乎透明。Honeycombers 另將炮台的鬧鬼流傳與日佔歷史聯繫。",
      "炮台和軍事地景容易讓人將一個看不清楚的人影辨認成士兵。兩篇都是後出的媒體怪談整理，沒有列出可核對的遊戲日期、參加者名單或原訪談。它們提供的是流傳線索。"
    ],
    "sources": [
      {
        "label": "The HK HUB｜13 Haunted Houses In Hong Kong",
        "url": "https://thehkhub.com/haunted-houses-hong-kong/"
      },
      {
        "label": "Honeycombers｜Haunted places in Hong Kong",
        "url": "https://thehoneycombers.com/hong-kong/haunted-places-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-011": {
    "title": "消失在途中 的士乘客",
    "kind": "媒體轉述",
    "paragraphs": [
      "The HK HUB 將此則列為摩星嶺夜路上的士傳聞。依文章所述，司機在夜間接載一名乘客，車還未到目的地，人卻已經不見。文章把它與炮台、大頭嬰兒等故事並列，沒有說三則出於同一人的見聞。",
      "這一則用一段普普通通的車程帶出異常，讓恐懼發生在車廂的前後座之間。報道未交代司機身份、上車地點和目的地，因此無法重構實際行車路線。"
    ],
    "sources": [
      {
        "label": "The HK HUB｜13 Haunted Houses In Hong Kong",
        "url": "https://thehkhub.com/haunted-houses-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-012": {
    "title": "龍廬留在牆上的痕跡",
    "kind": "媒體轉述",
    "paragraphs": [
      "The HK HUB 將龍廬寫成山頂一座後來空置的大宅，轉述日佔時有修女在屋內外被殺的流傳說法，也記載翻新工人據稱因害怕異象而不願繼續工程。文章另提到探訪者拍下室內牆面、發霉用品和被藤蔓覆蓋的外牆。",
      "照片中的荒廢景象與傳說中的戰時情節分屬兩種證據。可看見的破損無法說明過去在此發生了甚麼。文章沒有提供遇害者身份或足以交叉核對的工程資料，故事仍以回顧報道的轉述收錄。"
    ],
    "sources": [
      {
        "label": "The HK HUB｜13 Haunted Houses In Hong Kong",
        "url": "https://thehkhub.com/haunted-houses-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-013": {
    "title": "美利樓辦公室的圖紙與影子",
    "kind": "報章回顧引述 1963 年報道",
    "paragraphs": [
      "2019 年《南華早報》回查 1963 年 5 月 5 日同報報道。當時差餉物業估價署的員工搬進中環原美利軍營的軍官會所後，向報紙描述一連串辦公室異常。有人說攤開晾乾的圖紙後來多了不明痕跡，西部房間的器材不明故障，也有人說聽到難以辨認的聲音，或見到找不到投影者的影子。報紙還將附近一幢與前添馬艦基地有關的建築列在同篇。",
      "報道提到有人希望獲准以道教儀式處理，後來的回顧則提到佛教法事，並稱異象隨後停止。可以追溯的是員工怎樣向報章描述問題、儀式怎樣進入辦公空間。道教請求與佛教法事各有不同語境，記述中的先後關係也不能證明儀式造成了甚麼結果。",
      "後來的媒體把無頭人影、廁格、失物等異文寫在同一則介紹裡，亦有文章提出 1963 和 1974 兩次法事。1963 年有可回查的報章線索，1974 年這裡僅列為後出說法，未核到同等清楚的同期記事或確切場址。地圖把故事定位於中環原址；赤柱節點可另外閱讀這座建築和傳聞如何一起遷移。"
    ],
    "sources": [
      {
        "label": "Michelle Wong，《南華早報》，2019 年 5 月 16 日（引 1963 年 5 月 5 日原報）",
        "url": "https://www.scmp.com/magazines/post-magazine/short-reads/article/3010485/haunted-hong-kong-murray-house-and-its-ghostly"
      },
      {
        "label": "am730｜赤柱古道、美利樓及卜公碼頭",
        "url": "https://www.am730.com.hk/article/323492"
      },
      {
        "label": "Honeycombers｜Haunted places in Hong Kong",
        "url": "https://thehoneycombers.com/hong-kong/haunted-places-hong-kong/"
      },
      {
        "label": "蕭國健、沈思，《失落的歷史》，1996 年（美利樓沿革）",
        "url": "https://www.hkhistory.org.hk/download/siu05.pdf"
      }
    ],
    "short": false
  },
  "HKI-014": {
    "title": "紅屋的火光與石階",
    "kind": "文物導覽收錄的傳聞",
    "paragraphs": [
      "《香港文物旅遊博覽》將船街南固臺的夜間傳聞分為幾種：有人說窗內外見到異色光火，有人說聽見女子喊聲，也有青年據稱在石階遇到向人招手的黑影。導覽把這些版本和日佔期間房屋曾被徵用的說法並列。",
      "本篇保留導覽所記的傳聞及場景。文物導覽的收錄可以說明紅屋怎樣成了灣仔地方記憶的一部分。對於戰時用途、受害人及個別事件，仍須尋找可交叉核對的歷史檔案。"
    ],
    "sources": [
      {
        "label": "《香港文物旅遊博覽：古蹟遊記》，鬧鬼之旅，頁 41",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/en/content_68/heritageBookletChi.pdf#page=22"
      },
      {
        "label": "Hong Kong Heritage Tourism Expo guide, Haunted Heritage (English edition)",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/Publication/en/upload/4/heritageBookletEng.pdf"
      }
    ],
    "short": false
  },
  "HKI-015": {
    "title": "2003 年南固臺夜探的兩個版本",
    "kind": "導覽與媒體異文",
    "paragraphs": [
      "文物導覽記述，一群年輕人於 2003 年夜探南固臺，有人受驚離開，部分少女的反應被旁人形容為異常，後由警方協助送院。Honeycombers 的版本則把遇見向她們招手的女子與其後異常反應連在一起，並對同行者的身份有不同寫法。",
      "兩份後出材料的共同主幹是夜探、受驚和事後流傳，參與者的組成、先見到甚麼、反應如何均不宜拼成一個無縫版本。文獻中的「附身」是講述者給出的解釋，並無獨立記錄證實其成因。"
    ],
    "sources": [
      {
        "label": "《香港文物旅遊博覽：古蹟遊記》，鬧鬼之旅，頁 41",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/en/content_68/heritageBookletChi.pdf#page=22"
      },
      {
        "label": "Honeycombers｜Haunted places in Hong Kong",
        "url": "https://thehoneycombers.com/hong-kong/haunted-places-hong-kong/"
      }
    ],
    "short": false
  },
  "HKI-016": {
    "title": "修頓球場的入夜禁忌",
    "kind": "社區導賞口述",
    "paragraphs": [
      "灣仔街坊 Maria 在《香港自然探索》的導賞採訪中，將修頓球場的夜間禁忌連到日佔記憶。她講到附近區政所曾被用作查問，並轉述有人在球場一帶被行刑的說法。她也提到，從前小孩會被叮囑入夜後不要到球場玩。",
      "這份材料特別之處是它說清楚誰在何種場合講故事。可回查的是社區導賞中流傳這套說法，球場所涉每宗行刑仍有待查找同期檔案。"
    ],
    "sources": [
      {
        "label": "香港自然探索｜灣仔街坊導賞採訪",
        "url": "https://platform.hkdiscovery.com/viewarticle?id=37913"
      }
    ],
    "short": false
  },
  "HKI-017": {
    "title": "只賣一半票的滿座戲院",
    "kind": "社區導賞口述",
    "paragraphs": [
      "在灣仔導賞裡，街坊 Maria 拿東城大廈所在的地段講一間舊戲院。她轉述戲院只賣出約一半門票，開場時座位卻好像已坐滿。這個數目對不上的情節，讓一段看戲的經歷被講成靈異故事。",
      "導賞同時提供另一個講法：街坊可能以共用門票的方式入場。兩個版本一起讀，便能看到同一個街坊觀察，怎樣從戲院營運和觀眾習慣轉成一則怪談。採訪沒有附票務紀錄，不能拿其中的票數作統計。"
    ],
    "sources": [
      {
        "label": "香港自然探索｜灣仔街坊導賞採訪",
        "url": "https://platform.hkdiscovery.com/viewarticle?id=37913"
      },
      {
        "label": "差餉物業估價署｜市區資料（場址對照）",
        "url": "https://www.rvd.gov.hk/doc/sc/urban.pdf"
      }
    ],
    "short": false
  },
  "HKI-018": {
    "title": "鐵門後的防空洞",
    "kind": "社區導賞口述",
    "paragraphs": [
      "灣仔社區導賞走到星街一角時，採訪者記下鐵門背後的防空洞，並提到洞口附近有一座小小的伯公廟。受訪街坊的講法是，居民在那裡設廟求安心，而舊防空洞一帶流傳不少鬼故事。",
      "原文沒有列出一個可從頭跟到尾的目擊，也沒有說建廟由某次遇鬼事件觸發。這篇能追查的是街坊如何把洞口、戰時遺跡和供奉放進同一段導賞路線。"
    ],
    "sources": [
      {
        "label": "香港自然探索｜灣仔街坊導賞採訪",
        "url": "https://platform.hkdiscovery.com/viewarticle?id=37913"
      }
    ],
    "short": false
  },
  "HKI-019": {
    "title": "虎豹別墅的狐仙",
    "kind": "藝團節目記錄的母題",
    "paragraphs": [
      "進念・二十面體在《香港鬼故大喜劇》的節目介紹裡，將灣仔虎豹別墅的狐仙顯靈列為香港各區鬼故之一。這份資料呈現的是故事如何被藝團選入舞台節目，並沒有交代誰首次看見狐仙、看到甚麼、或發生於哪個年份。",
      "虎豹別墅版本與溫莎公爵大廈的石紋狐首，都是同類母題的不同場址。節目簡介只有題材線索，這裡保留短讀和來源，不拿另一地的具體情節補作別墅的故事。"
    ],
    "sources": [
      {
        "label": "進念・二十面體｜《香港鬼故大喜劇》節目資料",
        "url": "https://zuniseason.org.hk/programme/hong-kong-ghost-comedy/"
      }
    ],
    "short": true
  },
  "HKI-020": {
    "title": "墳場邊揮手的女人",
    "kind": "單一網上傳說整理",
    "paragraphs": [
      "《吉宅名捕》把這則夜間傳聞列在跑馬地香港墳場條目，題為墳場邊揮手的女人。可核對的版本識別是墳場外緣與一位揮手女子；故事的場景是墳場旁仍有人車經過的市區道路，而非墳場深處。",
      "現時可回查的是傳聞目錄及條目連結，目擊者的身份和年月沒有找到獨立的報章或檔案支持。故保留來源可確認的情節範圍。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜灣仔區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/灣仔"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/b2000000-0000-4000-8000-000000000013"
      }
    ],
    "short": true
  },
  "HKI-021": {
    "title": "牽手投海與七塊礁石",
    "kind": "地方媒體整理",
    "paragraphs": [
      "《當代中國》的七姊妹道掌故記述，一組結為金蘭的女子，因其中一人被迫出嫁而相約到海邊，最後牽手投海。有版本以她們化成七塊礁石作結，將故事與舊日北角的七姊妹灣相連。",
      "報道也將這一帶放回舊海岸：漁民以成排的礁石辨認水域，其後泳棚和填海改變了居民使用海邊的方式。投海與化石是流傳的解釋，礁石與填海則可另從地方地貌資料追查。這個點位指舊海岸約略範圍。"
    ],
    "sources": [
      {
        "label": "當代中國｜北角七姊妹道：從舊海岸到工商區",
        "url": "https://www.ourchinastory.com/zh/amp/5800"
      }
    ],
    "short": false
  },
  "HKI-022": {
    "title": "上岸之後：七姊妹故事的續篇",
    "kind": "電視異文，全文待核",
    "paragraphs": [
      "七姊妹道地方掌故以結義、投海和礁石為主幹。小組另收錄電視節目索引，將死後現身北角街頭列作一個不同結尾。這種講法把人物從昔日海灣帶到後來的街道，場景與舊海岸版本不同。",
      "這篇可回查地方掌故的通行版本。街頭續篇現仍缺可逐段引用的節目文字或時間碼，所以保留來源索引及版本差別，未補寫街頭相遇的過程。"
    ],
    "sources": [
      {
        "label": "當代中國｜北角七姊妹道：從舊海岸到工商區",
        "url": "https://www.ourchinastory.com/zh/amp/5800"
      },
      {
        "label": "原表收錄的北角七姊妹節目連結（異文索引）",
        "url": "https://www.youtube.com/watch?v=Fn2k29jZyGE"
      }
    ],
    "short": true
  },
  "HKI-023": {
    "title": "健康村鏡裡多出的一張臉",
    "kind": "單一網上傳說整理",
    "paragraphs": [
      "《吉宅名捕》的東區目錄將此則放在健康村的舊升降機。條目從車廂後方的大片鏡子起筆：鏡面原本令車廂看來寬一點，到了深夜，故事卻說倒影會比乘梯的人多出一張臉。",
      "現有可讀的目錄和故事條目指向這一個版本。其流傳年代、座數和目擊者未有獨立來源可查，不宜把它接成某個真實事故的後續。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜東區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/東區"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/b1000000-0000-4000-8000-000000000005"
      }
    ],
    "short": true
  },
  "HKI-024": {
    "title": "鯉魚門營房的戰時傳聞",
    "kind": "報章傳聞與文物資料對讀",
    "paragraphs": [
      "《太陽報》2006 年回顧鯉魚門度假村前身為軍營，轉述日佔時有部分地方作拘禁用途及有人遭虐殺的說法，將它寫成後來鬧鬼傳聞的背景。同篇又另談舊炮台改成的海防博物館，有自稱保安員的電台聽眾說曾在巡更途中遭遇異常。",
      "營房、度假村和炮台博物館同屬較大的軍事地景，但報章安排的是不同小段，不能把炮台巡更的目擊搬到度假村房間。政府文物資料用來核對場址和建築用途，報章的傳聞部分則保留其轉述層級。"
    ],
    "sources": [
      {
        "label": "《太陽報》｜鯉魚門營房及炮台傳說，2006 年 6 月 5 日",
        "url": "https://the-sun.on.cc/channels/adult/20060605/20060604223247_0000.html"
      },
      {
        "label": "政府文物文件｜鯉魚門軍事建築（場址對照）",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/News/tc/upload/62/LegCo_Brief_E_Antiquities_and_Monuments_Declaration_of_Monuments_and_Historical_Buildings_Consolidation_Amendment_C.pdf"
      }
    ],
    "short": false
  },
  "HKI-025": {
    "title": "石橋上揮手的人",
    "kind": "報章實訪與水利史",
    "paragraphs": [
      "東網記者到柴灣後山的大潭峽石橋採訪。報道記下坊間兩個說法：石橋有戰時彈痕，以及有人夜間見到日軍人影揮手。記者到場時沒有見到所稱彈痕；受訪工程師從石橋和引水道的關係，推測它原與大潭水塘的水利工程有關。",
      "《獨立媒體》另從柏架山下引水道說明石橋是怎樣連接谷地兩端。橋既是引水構造，也可供步行。採訪的兩種證據可以並讀：一邊是特定的目擊傳說，一邊是可現場觀察的拱柱和水道。"
    ],
    "sources": [
      {
        "label": "東網｜柴灣石橋現場採訪，2017 年 10 月 27 日",
        "url": "https://hk.on.cc/hk/bkn/cnt/news/20171027/mobile/bkn-20171027060028712-1027_00822_001.html"
      },
      {
        "label": "獨立媒體｜柴灣後山的神秘拱型橋柱：大潭峽石橋",
        "url": "https://www.inmediahk.net/node/保育/柴灣後山的神秘拱型橋柱——大潭峽石橋"
      }
    ],
    "short": false
  },
  "HKI-026": {
    "title": "走廊裡撲近的黑影",
    "kind": "單一網上傳說整理",
    "paragraphs": [
      "《吉宅名捕》把這一則列為漁灣邨的夜間傳聞。可讀的目錄把場景定在邨內筆直而長的走廊，故事題目則直接將牆上的黑影和向人撲近的動作連在一起。走廊本是回家必經之處，於這個版本成了難以看清影子來處的地方。",
      "現引材料未提供可辨認的住戶、樓座或年份。它與同邨的敲門故事各有條目，不能把兩則併成同一戶的經歷。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜東區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/東區"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/b2000000-0000-4000-8000-000000000005"
      }
    ],
    "short": true
  },
  "HKI-027": {
    "title": "凌晨五點前的敲門聲",
    "kind": "單一網上傳說整理",
    "paragraphs": [
      "東區傳說目錄收錄漁灣邨另一版本，從住客的家庭處境起筆：姊姊有一段時間未有回家，深夜門外卻出現異常的敲門聲。整理者將這一則題作「凌晨五點前別開門」，令故事重點落在是否應回應門外的人。",
      "傳聞的場景是自家大門，沒有可回查的住址或日期。可辨認的是目錄所載的家庭敘事與禁忌，敲門者身份並無獨立材料可以確認。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜東區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/東區"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/b2000000-0000-4000-8000-000000000006"
      }
    ],
    "short": true
  },
  "HKI-028": {
    "title": "怪聲消失之後，村民建了一座塔",
    "kind": "地方研究記錄口述",
    "paragraphs": [
      "地方研究在第 56 頁記錄薄扶林村的口述。相傳民國初年村內連日有怪聲，村民夢見李靈仙姐驅鬼，其後聲響消失。這個版本把建塔供奉與那段經歷連在一起，並記村民在農曆四月十五上香，祈求村中平安。",
      "研究亦描述兩層紅磚塔及塔上題記。題記的干支換算為 1916 年，作者提出可能是建造或重修年份。塔和題記是可查的物證，夢與怪聲則是研究採錄的口述。"
    ],
    "sources": [
      {
        "label": "柴宇瀚《南區小誌》，香港史學會，2018 年，第 56 頁",
        "url": "https://www.hkhistory.org.hk/books/book21.pdf"
      }
    ],
    "short": false
  },
  "HKI-029": {
    "title": "不能摸的四不像",
    "kind": "校園掌故彙編",
    "paragraphs": [
      "港大校園掌故將大學堂入口的三隻四不像，分別寫成可見的石雕和流傳的禁忌。故事說宿生若摸石雕，學業或生活便會不順；另一個版本又給出破戒後的辦法，稱碰另一處的石獅便能解厄。",
      "幾種結局的嚴重程度不一。這個版本最穩定的部分是禁忌和解法各借用校內一件看得見的物件。掌故彙編亦區分已知的建築與雕塑，以及沒有事故檔案支持的口傳。"
    ],
    "sources": [
      {
        "label": "HKU Wild｜港大校園鬼故與忌諱掌故彙編",
        "url": "https://hkuwild.com/yue/15-campus-lore/campus-ghost-lore-and-superstitions.html"
      }
    ],
    "short": false
  },
  "HKI-030": {
    "title": "荷花池邊問幾點",
    "kind": "校園掌故彙編",
    "paragraphs": [
      "港大掌故彙編記下夜間荷花池的一條忌諱：若一名女子突然問時間，留在池邊的人不應回答。後來轉述有不同的女子身世，有的以戀情和投池解釋她為甚麼出現，彙編則指出版本對人物來歷和池塘位置都有出入。",
      "這篇以有文獻支持的問時間情節作主軸。地圖點指港大本部大樓一帶，避免把不一致的池塘位置和人物身世寫成一宗可核對的死亡事件。"
    ],
    "sources": [
      {
        "label": "HKU Wild｜港大校園鬼故與忌諱掌故彙編",
        "url": "https://hkuwild.com/yue/15-campus-lore/campus-ghost-lore-and-superstitions.html"
      }
    ],
    "short": false
  },
  "HKI-031": {
    "title": "校門那個掛不穩的 U",
    "kind": "校園掌故彙編",
    "paragraphs": [
      "港大掌故彙編轉述校門的字母故事：相傳英文校名的 U 無法掛穩，裝回去又掉下，於是有人將它的弧形與亡魂相連。故事所指的校門銘刻確實容易辨認，字母掉落卻沒有維修紀錄支持。",
      "彙編還將此說和另一個經常混在一起的問題分開：銘刻以 V 代 U 有羅馬碑銘風格的解釋。字型設計有其歷史緣由，而反覆掉字是另一路的校園口傳。"
    ],
    "sources": [
      {
        "label": "HKU Wild｜港大校園鬼故與忌諱掌故彙編",
        "url": "https://hkuwild.com/yue/15-campus-lore/campus-ghost-lore-and-superstitions.html"
      }
    ],
    "short": false
  },
  "HKI-032": {
    "title": "瀑布前沒有五官的白衣女子",
    "kind": "媒體轉述",
    "paragraphs": [
      "am730 整理瀑布灣的白衣女子版本：傳聞裡，來者在夜間看見一個長髮女子坐近水邊梳洗，走近後女子回過頭，臉上卻沒有五官。這個版本另以情感變故和投瀑布說明身世，未見同時期記錄可獨立核實。",
      "其他報道也收錄瀑布灣水鬼的說法，但場景不必然相同。瀑布、海岸、水潭都是真實地景，故事常以陌生人看不清的臉、夜間接近水邊等細節引起恐懼。"
    ],
    "sources": [
      {
        "label": "am730｜瀑布灣白衣女子版本",
        "url": "https://www.am730.com.hk/article/594734"
      },
      {
        "label": "當代中國｜華富邨、雞籠灣與瀑布灣的地方傳說",
        "url": "https://www.ourchinastory.com/zh/12406"
      }
    ],
    "short": false
  },
  "HKI-033": {
    "title": "華富邨搬不走的石棺",
    "kind": "居民訪談、地方傳聞與公屋史",
    "paragraphs": [
      "華富邨首批居民於 1967 年入伙。房委會資料形容它是按市鎮規劃的公屋，商店、街市、學校和公共設施安排在日常可及的範圍內。較早的地景記憶則指向雞籠灣一帶的舊墳場。《當代中國》刊有舊墳場圖片，並把遷墳與其後的公屋發展放在一起談。",
      "石棺傳聞把故事拉回開路時。按《當代中國》轉述，有工人在施工期間碰到一副據稱留在原地的棺材，其後有人病倒或遇到怪事，流傳中遂有工人停手、棺材不敢再搬的情節。進念的節目簡介也列有華富的石棺母題。兩者用不同形式記下流傳，並無工程事故、病歷或棺材實物紀錄可用來確認故事的前因後果。",
      "2019 年《香港01》因電視劇到華富訪問，文中記錄受訪居民對棺材故事的熟悉，甚至比對同區另一個著名異象更一致。這份訪問能說明受訪者聽過甚麼。石棺如何確切定位、何時首次流傳，仍有待其他版本或檔案補足。"
    ],
    "sources": [
      {
        "label": "當代中國｜華富邨、雞籠灣與瀑布灣的地方傳說",
        "url": "https://www.ourchinastory.com/zh/12406"
      },
      {
        "label": "賴家杰，香港01｜華富邨訪問，2019 年 7 月 29 日",
        "url": "https://www.hk01.com/即時娛樂/357448/十二傳說-華富邨瀑布灣係ufo基地-遊客朝聖當打卡位"
      },
      {
        "label": "香港房屋委員會《互信》｜早年落成的屋邨，2012 年",
        "url": "https://www.housingauthority.gov.hk/tc/about-us/publications-and-statistics/housing-dimensions/article/20120525/index.html"
      },
      {
        "label": "進念・二十面體｜《香港鬼故大喜劇》節目資料",
        "url": "https://zuniseason.org.hk/programme/hong-kong-ghost-comedy/"
      }
    ],
    "short": false
  },
  "HKI-034": {
    "title": "升降機門前的步操聲",
    "kind": "地方媒體與網上整理",
    "paragraphs": [
      "華富邨在 1967 年開始入伙，其後屋邨內的樓座、通道和升降機形成居民日常往來的動線。《當代中國》整理兩種常一併出現的怪談：一些居民據稱夜裡聽見整齊的軍人步操聲，另一種講法則說有人在升降機遇到穿軍服的人影。",
      "《吉宅名捕》的南區目錄另列出升降機版本：人影不出聲，也未見按掣，門打開後便消失。這是後來整理頁面的敘事。較早的傳聞沿不同渠道流轉，現有來源沒有足夠資料將它們綁在同一晚、同一座或同一位住戶身上。",
      "與石棺故事相比，這一則的恐懼發生在屋邨已有人居住的空間。聲響來自走廊，人物則進入一個避無可避的狹小車廂。把兩種說法並列，能看見相同的軍事意象如何借屋邨的日常動線流傳。"
    ],
    "sources": [
      {
        "label": "當代中國｜華富邨、雞籠灣與瀑布灣的地方傳說",
        "url": "https://www.ourchinastory.com/zh/12406"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/e1000000-0000-4000-8000-000000000003"
      },
      {
        "label": "香港房屋委員會《互信》｜早年落成的屋邨，2012 年",
        "url": "https://www.housingauthority.gov.hk/tc/about-us/publications-and-statistics/housing-dimensions/article/20120525/index.html"
      }
    ],
    "short": false
  },
  "HKI-035": {
    "title": "天台水箱附近的耳語",
    "kind": "單一網上傳說整理",
    "paragraphs": [
      "《吉宅名捕》將這一則收錄在香港仔中心。目錄以天台大型水箱和夜間巡查為場景，題目指巡查者在水箱附近聽到耳語。傳聞的異常來自看不見說話者，而非水箱內有某件可核對的事物。",
      "同一處設備在白日屬住戶的基建，在故事裡則是深夜只有少數人會到的角落。現引資料未交代大廈、巡查日期或可獨立查證的人物。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜南區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/南區"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/b1000000-0000-4000-8000-000000000137"
      }
    ],
    "short": true
  },
  "HKI-036": {
    "title": "石塊去到赤柱，故事留在哪裡",
    "kind": "建築遷移與故事流傳對讀",
    "paragraphs": [
      "am730 的赤柱步行介紹沿現址追溯建築的重組：美利樓原在中環，拆卸後有大批構件運往赤柱重新組合。文章在介紹遊覽路線時，也講到原址辦公年代的鬼故，例如走廊或辦公室內的異象。",
      "《南華早報》回顧的 1963 年報道所指為中環大樓及附近的前添馬艦建築。當今天的文章以赤柱美利樓作標題，讀者容易將重組後地址當成原故事現場。赤柱卡片記錄的是傳聞如何隨建築名字和構件抵達新地址；原址所報見聞應回到中環節點讀。"
    ],
    "sources": [
      {
        "label": "am730｜赤柱古道、美利樓及卜公碼頭",
        "url": "https://www.am730.com.hk/article/323492"
      },
      {
        "label": "Michelle Wong，《南華早報》，2019 年 5 月 16 日（引 1963 年 5 月 5 日原報）",
        "url": "https://www.scmp.com/magazines/post-magazine/short-reads/article/3010485/haunted-hong-kong-murray-house-and-its-ghostly"
      },
      {
        "label": "蕭國健、沈思，《失落的歷史》，1996 年（美利樓沿革）",
        "url": "https://www.hkhistory.org.hk/download/siu05.pdf"
      }
    ],
    "short": false
  },
  "HKI-037": {
    "title": "天亮才「出冊」",
    "kind": "單一網上傳說整理與場址資料",
    "paragraphs": [
      "《吉宅名捕》的南區目錄收錄赤柱監獄「天亮的出冊」，以一位曾在監獄工作的人作敘事入口。「出冊」本來是離開監獄的用語，傳聞把它放在夜將盡而又未亮的時間，形成監獄裡特有的異常想像。",
      "現可查到的是目錄及條目識別，並未找到可核對的囚犯名單或值勤記錄。文物文件另用來確認監獄場址背景，不支持傳說涉及的個人經歷。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜南區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/南區"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/b2000000-0000-4000-8000-000000000027"
      },
      {
        "label": "發展局｜古蹟宣布立法會文件（赤柱監獄場址資料）",
        "url": "https://www.heritage.gov.hk/filemanager/heritage/News/tc/upload/1110/LegCo_Brief_Monument_Declaration_2026_Chi.pdf"
      }
    ],
    "short": true
  },
  "HKI-038": {
    "title": "跑馬地的八抬大轎",
    "kind": "單一網上傳說整理",
    "paragraphs": [
      "《吉宅名捕》的灣仔目錄將何東中學與嘉寧徑並列，收錄舊生流傳的八人抬轎與新娘怪談。它常連同附近其他地點被講成跑馬地猛鬼三角的一部分。故事辨認的是大轎、新娘和校園附近的路線。",
      "學校概覽可查學校的身分，但無法據此核實傳聞。現引故事整理未有具名目擊和年月，這裡保留足以辨認版本的母題，並未加入未能查證的行進路線或結局。"
    ],
    "sources": [
      {
        "label": "吉宅名捕｜灣仔區傳說目錄",
        "url": "https://www.hauntcatcher.com/district/灣仔"
      },
      {
        "label": "吉宅名捕｜個別傳說條目",
        "url": "https://www.hauntcatcher.com/s/e1000000-0000-4000-8000-000000000016"
      },
      {
        "label": "家庭與學校合作事宜委員會｜何東中學概覽（場址資料）",
        "url": "https://www.chsc.hk/ssp2025/sch_detail.php?lang_id=2&sch_id=122"
      }
    ],
    "short": true
  },
  "HKI-039": {
    "title": "白衣女子落在預留月台",
    "kind": "地方媒體轉述與工程資料",
    "paragraphs": [
      "《當代中國》轉述一個上環站施工傳聞：有人說曾見一名白衣女子掉下月台，也有人將工程環境中的喊聲講成異象。這個版本將怪事安排在尚未投入使用的地底工地，後來往往與「消失的林士站」一起被提起。",
      "《香港01》回查工程報章，指出林士站相關結構是東九龍線計劃留下的預備工程，上環站本身有自己的通車歷程。結構未用是一件可追查的城市規劃史；白衣目擊仍是另一層傳說。"
    ],
    "sources": [
      {
        "label": "當代中國｜消失的林士站",
        "url": "https://www.ourchinastory.com/zh/1669"
      },
      {
        "label": "香港01｜港島西地鐵傳說多籮籮：上環、西營盤（含 1982 年報章考證）",
        "url": "https://www.hk01.com/%E7%A4%BE%E5%8D%80%E5%B0%88%E9%A1%8C/665393/%E6%B8%AF%E5%B3%B6%E8%A5%BF%E5%9C%B0%E9%90%B5%E5%82%B3%E8%AA%AA%E5%A4%9A%E7%B1%AE%E7%B1%AE-%E4%B8%8A%E7%92%B0-%E8%A5%BF%E7%87%9F%E7%9B%A4%E7%AB%99%E5%B1%A2%E5%82%B3%E9%AC%A7%E9%AC%BC%E8%83%8C%E5%BE%8C%E6%9C%89%E5%8E%9F%E5%9B%A0"
      }
    ],
    "short": false
  },
  "HKI-040": {
    "title": "皇室堡外牆的狐首",
    "kind": "媒體與節目轉述",
    "paragraphs": [
      "ELLE 的港島怪談整理將故事放在銅鑼灣舊溫莎公爵大廈。傳聞說，人們在外牆雲石的自然紋理中辨出多個狐狸頭，後來又衍生道士封紙、拆走石板才讓異象告終的版本。",
      "該文亦提及一個把嬰兒死亡牽入其中的說法，但未提供個案檔案或獨立來源。能從文章追查的，是狐首如何由難以辨認的紋理變成大廈的都市傳說，以及其他版本怎樣添加儀式來收束故事。"
    ],
    "sources": [
      {
        "label": "ELLE HK｜香港都市鬼故：溫莎公爵大廈",
        "url": "https://www.elle.com.hk/life/ghost-story-hong-kong"
      },
      {
        "label": "原表收錄的節目連結（版本對照）",
        "url": "https://www.youtube.com/watch?v=XkzxexyXH9Y"
      },
      {
        "label": "香港政府一站通｜銅鑼灣購物區",
        "url": "https://www.gohk.gov.hk/tc/spots/spot_detail.php?spot=Causeway+Bay+Shopping+Area"
      }
    ],
    "short": false
  },
  "HKI-041": {
    "title": "維園男廁的裂鏡",
    "kind": "媒體轉述，事故細節待核",
    "paragraphs": [
      "《鏡週刊》在遊記中拿維園公廁的銅鏡說一段怪談。流傳版本稱玻璃鏡反覆碎裂，維修者其後改裝金屬鏡。較長的版本把一個現身鏡中的女子與碎裂連在一起，並加上了一宗嚴重罪案作故事前史。",
      "文章的體裁是地方怪談遊記，未列出可獨立核對的案號或同期剪報。這裡只將裂鏡、出現人影和更換鏡子列為它記錄的故事母題，罪案說法不可作為確定的維園史實。"
    ],
    "sources": [
      {
        "label": "《鏡週刊》｜維園銅鏡地方怪談，2016 年",
        "url": "https://www.mirrormedia.mg/story/amp/20161226tour005"
      },
      {
        "label": "原表收錄的節目連結（版本對照）",
        "url": "https://www.youtube.com/watch?v=XkzxexyXH9Y"
      }
    ],
    "short": false
  },
  "HKI-042": {
    "title": "報紙上與美利樓並列的另一幢樓",
    "kind": "報章回顧引述 1963 年報道",
    "paragraphs": [
      "2019 年《南華早報》翻閱 1963 年 5 月 5 日原報時，指出當日報道並列兩棟據稱鬧鬼的建築。一棟是美利樓前身的軍官會所，另一棟被報道描述為稍往東、與前添馬艦海軍基地有關的建築。",
      "原報引述中可清楚辨認的圖紙、設備和聲響多由美利樓辦公人員描述。這裡有同期報道並列兩處的線索，但沒有把美利樓每項異象複製到前添馬。該幢樓的準確位置仍需舊地圖或部門檔案核對。"
    ],
    "sources": [
      {
        "label": "Michelle Wong，《南華早報》，2019 年 5 月 16 日（引 1963 年 5 月 5 日原報）",
        "url": "https://www.scmp.com/magazines/post-magazine/short-reads/article/3010485/haunted-hong-kong-murray-house-and-its-ghostly"
      }
    ],
    "short": false
  }
};

const storyReaderStyles = `
#fullStoryDialog{width:min(720px,calc(100% - 26px));max-width:none;max-height:calc(100dvh - 28px);padding:0;border:1px solid #756348;border-radius:9px;background:#121917;color:#e4dfcf;box-shadow:0 25px 120px #000d;overscroll-behavior:contain;color-scheme:dark}
#fullStoryDialog::backdrop{background:#020605cb}
.story-reader{position:relative;font-family:system-ui,"PingFang HK",sans-serif}
.story-reader__bar{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 22px;background:#181e1b;border-bottom:1px solid #504737}
.story-reader__kicker{font-size:.82rem;letter-spacing:.15em;color:#dec399}
.story-reader__close{padding:.45rem .78rem}
.story-reader__hero{position:relative;isolation:isolate;min-height:162px;display:grid;align-content:end;padding:38px clamp(20px,6vw,52px) 21px;overflow:hidden;background:#202723;border-bottom:1px solid #514938}
.story-reader__hero::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(0deg,#121917 1%,#121917a0 46%,transparent 100%),linear-gradient(90deg,#1219176b,transparent 80%)}
.story-reader__hero svg{position:absolute;inset:0;z-index:-2;width:100%;height:100%;opacity:.83;pointer-events:none}
.story-reader__hero h2{margin:9px 0 0;font:700 clamp(1.65rem,5vw,2.75rem)/1.24 "Songti TC","Noto Serif CJK TC",serif;letter-spacing:.045em;color:#f1dfbe}
.story-reader__location{margin:0;color:#eed3a5;font-size:.86rem;letter-spacing:.08em}
.story-reader__note{margin:0;color:#c6bda9;font-size:.85rem;line-height:1.6}
.story-reader__body{padding:24px clamp(20px,6vw,52px) 30px}
.story-reader__body p:not(.story-reader__note){line-height:1.92;font-size:1rem;margin:1.12em 0;color:#e4dfcf}
.story-reader__body h3{color:#e0c6a0;margin:22px 0 8px;font-family:"Songti TC",serif;font-size:1.2rem}
.story-reader__sources{border-top:1px solid #534b3a;margin-top:24px;overflow-wrap:anywhere}
.story-reader__sources a{color:#f0cc95;display:inline-block;margin:3px 0;line-height:1.55}
.story-reader__open{margin:1px 0 13px;padding:.55rem .85rem;border-color:#8d7450;color:#f2d5a6}
.story-reader__open:focus-visible,.story-reader button:focus-visible,.story-reader a:focus-visible{outline:2px solid #eed29d;outline-offset:3px}
@media(max-width:520px){.story-reader__bar{padding:8px 14px}.story-reader__hero{min-height:130px;padding-top:24px}.story-reader__body{padding-top:18px}}
`;
function mergedStorySources(story, reading) {
  const used = new Set();
  return [...(reading?.sources || []), ...(story.sources || [])].flatMap(source =>
    String(source.url || '').split(/\r?\n/).flatMap(raw => {
      const url = safeURL(raw.trim());
      if (!url) return [];
      const key = url.split('#')[0];
      if (used.has(key)) return [];
      used.add(key);
      return [{label: source.label || '來源連結', url}];
    })
  );
}
function storySourceLinks(sources) {
  return sources.map(source =>
    `<a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.label)} · ${esc(new URL(source.url).hostname)}</a>`
  ).join('') || '<p>原表未提供來源。</p>';
}
function mountStoryReaderStyles() {
  if ($('hauntStoryReaderStyles')) return;
  const style = document.createElement('style');
  style.id = 'hauntStoryReaderStyles';
  style.textContent = storyReaderStyles;
  document.head.append(style);
}
function ensureStoryReader() {
  let reader = $('fullStoryDialog');
  if (reader) return reader;
  reader = document.createElement('dialog');
  reader.id = 'fullStoryDialog';
  reader.setAttribute('aria-labelledby', 'fullStoryTitle');
  reader.addEventListener('click', event => {
    if (event.target === reader) reader.close();
  });
  document.body.append(reader);
  return reader;
}
function openStoryReader(story, reading) {
  const reader = ensureStoryReader();
  const photo = /^images\/[\w./-]+\.(jpe?g|webp|png)$/i.test(story.photo || '') ? story.photo : '';
  const art = photo ? `<svg viewBox="0 0 700 212" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs><filter id="archiveTrace" color-interpolation-filters="sRGB">
      <feColorMatrix type="saturate" values="0"/>
      <feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" divisor="1" preserveAlpha="true"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .79 0 0 0 0 .67 0 0 0 0 .48 1.65 0 0 0 0"/>
    </filter></defs>
    <image href="${esc(photo)}" width="700" height="212" preserveAspectRatio="xMidYMid slice" filter="url(#archiveTrace)"/>
  </svg>` : '';
  reader.innerHTML = `<article class="story-reader">
    <div class="story-reader__bar"><div class="story-reader__kicker">${reading.short?'來源短記':'完整故事'}</div><button class="story-reader__close" type="button" autofocus>返回故事摘要</button></div>
    <header class="story-reader__hero">${art}<p class="story-reader__location">${esc(story.name)}</p><h2 id="fullStoryTitle">${esc(reading.title)}</h2></header>
    <div class="story-reader__body">
    <p class="story-reader__note">${esc(reading.kind)} · 文獻轉述${photo?' · 線描取自本站場景圖':''}</p>
    ${reading.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}
    <section class="story-reader__sources" aria-labelledby="fullStorySources"><h3 id="fullStorySources">資料來源</h3>
    ${reading.sources.map(source=>`<div>${storySourceLinks([source])}</div>`).join('')}</section></div>
  </article>`;
  reader.querySelector('.story-reader__close').onclick = () => reader.close();
  if (!reader.open) reader.showModal();
  reader.scrollTop = 0;
}

function showDetail(id,s){
  const reading = FULL_STORY_READINGS[s.id];
  const sources = mergedStorySources(s, reading);
  if (reading) mountStoryReaderStyles();
  const relation={'LOC-013':'LOC-036','LOC-036':'LOC-013','LOC-021':'LOC-022','LOC-022':'LOC-021'}[id];
  const other=relation?places.get(relation)?.properties.name_zh:null;
  const net=netFor(id),pname=places.get(id)?.properties.name_zh||s.name;
  const note=window.PLACE_NETWORK?.notes?.[id]||'';
  $('detailContent').innerHTML=`<div class="detail-shell"><article class="detail-story">${header(id,byPlace.get(id)[0])}<h2>故事記載</h2><p>${esc(s.story||s.brief)}</p><p class="hint">${esc(s.status)} · ${esc(s.era)}</p>${reading?`<button type="button" class="story-reader__open" id="openFullStory">${reading.short?'閱讀來源短記':'閱讀完整故事'}　›</button>`:''}<h2>歷史背景</h2><p>${esc(s.background||'暫無額外背景記載。')}</p><p class="hint">${esc(s.photoNote||'')}</p><h2>資料來源</h2>${storySourceLinks(sources)}${other?`<h2>相關地點</h2><button id="related">${esc(other)}　›</button>`:''}</article>`+
    `<aside class="detail-net"><h2>文獻共現 · ${esc(pname)}</h2><div class="net-meta">${net?esc(net.summary||''):'暫無資料'}<br>${esc(note)}</div><div class="net-stage"><canvas id="miniGraph" aria-label="此地點的文獻共現詞語網絡"></canvas><div class="net-tip" id="miniTip"></div></div><div class="net-detail" id="miniDetail">點選節點查看 bonds。</div><div class="net-actions"><button id="enlargeNet">放大共現圖　↗</button></div></aside></div>`;
  if(reading) $('openFullStory').onclick = () => openStoryReader(s, reading);
  if(other)$('related').onclick=()=>{$('detail').close();goTo(relation)};
  if(!$('detail').open)$('detail').showModal();
  requestAnimationFrame(()=>drawMiniNet(net,pname));
  const cv=$('miniGraph');
  cv.onclick=e=>{
    if(!miniState)return;const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
    const hit=miniState.pts.find(p=>Math.hypot(p.x-mx,p.y-my)<=p.r+6);
    if(hit)showMiniBonds(hit.t);
  };
  cv.onmousemove=e=>{const tip=$('miniTip');if(!miniState||!tip)return;const r=cv.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;const hit=miniState.pts.find(p=>Math.hypot(p.x-mx,p.y-my)<=p.r+6);tip.style.display=hit?'block':'none';if(hit){tip.textContent=hit.t;tip.style.left=Math.min(mx+12,r.width-90)+'px';tip.style.top=Math.max(4,my-28)+'px'}};
  cv.onmouseleave=()=>{const tip=$('miniTip');if(tip)tip.style.display='none'};
  $('enlargeNet').onclick=()=>{
    $('detail').close();
    const nav=all('.nav button').find(b=>b.dataset.page==='analysis');nav?.click();
    const frame=document.querySelector('#analysis iframe');
    const send=()=>frame?.contentWindow?.postMessage({type:'HAUNT_OPEN_NET',place:net,mode:'terms'},'*');
    if(frame){frame.addEventListener('load',send,{once:true});send();setTimeout(send,700)}
  };
}
$('closeDetail').onclick=()=>$('detail').close();$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});
$('historical').innerHTML=historyDefs.map(h=>`<div class="hist"><label><input type="checkbox" id="hist${h.id}"> ${h.label}</label><div class="opacity"><input aria-label="${h.label} 透明度" type="range" id="op${h.id}" min="0" max="100" value="75"><span id="val${h.id}">75%</span></div></div>`).join('');
function syncHistory(changed){const comp=$('compare').checked;let enabled=historyDefs.filter(h=>$('hist'+h.id).checked);if(comp&&enabled.length>1){const keep=changed&&$('hist'+changed.id).checked?changed:enabled[enabled.length-1];for(const h of enabled)if(h!==keep)$('hist'+h.id).checked=false;enabled=[keep]}
for(const h of historyDefs){h.pane.style.clip='';const on=$('hist'+h.id).checked;if(on&&!map.hasLayer(h.layer))h.layer.addTo(map);if(!on&&map.hasLayer(h.layer))map.removeLayer(h.layer);h.layer.setOpacity(comp&&on?1:h.opacity);$('op'+h.id).disabled=comp&&on;}$('swipeUI').hidden=!(comp&&enabled.length);$('compareHint').textContent=comp?(enabled.length?'拖動分隔線，左歷史、右現代。':'請先勾選一張歷史地圖。'):'可疊加歷史地圖並調節透明度。';applyClip()}
function applyClip(){const value=Number($('swipe').value),on=$('compare').checked;const sz=map.getSize();const p=map.containerPointToLayerPoint([sz.x*value/100,sz.y]);const origin=map.containerPointToLayerPoint([0,0]);$('swipeLine').style.left=value+'%';for(const h of historyDefs)h.pane.style.clip=on&&map.hasLayer(h.layer)?`rect(${origin.y-5000}px,${p.x}px,${p.y+5000}px,${origin.x-5000}px)`:'';}
for(const h of historyDefs){$('hist'+h.id).onchange=()=>syncHistory(h);$('op'+h.id).oninput=e=>{h.opacity=Number(e.target.value)/100;$('val'+h.id).textContent=e.target.value+'%';h.layer.setOpacity(h.opacity)}}$('compare').onchange=()=>syncHistory();$('swipe').oninput=applyClip;map.on('move zoom zoomend resize',applyClip);
$('buildings').onchange=e=>e.target.checked?buildings.addTo(map):map.removeLayer(buildings);$('coast').onchange=e=>e.target.checked?coast.addTo(map):map.removeLayer(coast);
function invalidate(){requestAnimationFrame(()=>{map.invalidateSize({pan:false});applyClip()})}function closeSearch(){$('explore').classList.add('searchclosed');$('searchPanel').hidden=true;$('openSearch').hidden=false;invalidate()}function openSearch(){$('explore').classList.remove('searchclosed');$('searchPanel').hidden=false;$('openSearch').hidden=true;if(innerWidth<=760)closeLayers();invalidate()}function closeLayers(){$('explore').classList.add('layersclosed');$('layerPanel').hidden=true;invalidate()}function openLayers(){$('explore').classList.remove('layersclosed');$('layerPanel').hidden=false;if(innerWidth<=760)closeSearch();invalidate()}
$('closeSearch').onclick=closeSearch;$('openSearch').onclick=openSearch;$('openLayers').onclick=openLayers;$('closeLayers').onclick=closeLayers;$('reset').onclick=()=>{map.closePopup();resetView()};
all('.nav button').forEach(b=>b.onclick=()=>{all('.nav button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');for(const sec of all('main>section'))sec.hidden=sec.id!==b.dataset.page;if(b.dataset.page==='explore')invalidate();if(b.dataset.page==='analysis'){const fr=document.querySelector('#analysis iframe');const ping=()=>fr?.contentWindow?.postMessage({type:'HAUNT_RESIZE'},'*');requestAnimationFrame(ping);setTimeout(ping,120);setTimeout(ping,550)}});document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!$('explore').hidden){e.preventDefault();openSearch();$('query').focus()}});if(innerWidth<=760){closeSearch();closeLayers()}let mobile=innerWidth<=760;window.addEventListener('resize',()=>{const now=innerWidth<=760;if(mobile!==now){mobile=now;if(now){closeSearch();closeLayers()}else{openSearch();openLayers()}}invalidate()});
/* 進場 logo → 地圖 */
let introDone=false;
function finishIntro(){
  if(introDone)return;introDone=true;
  document.body.classList.add('intro-exit');
  setTimeout(()=>{document.body.classList.add('intro-done');invalidate()},950);
}
$('skipIntro')?.addEventListener('click',finishIntro);
setTimeout(finishIntro,matchMedia('(prefers-reduced-motion: reduce)').matches?350:2650);

filter();syncHistory();
