'use strict';
const $=id=>document.getElementById(id), all=(q,base=document)=>[...base.querySelectorAll(q)], esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const themeColors={'其他／背景不明':'#3f5566','城市變遷與地方記憶':'#4aea83','戰爭與集體創傷':'#9c46ce','日常生活中的恐懼':'#1f7f8c','死亡與亡魂':'#e31a1c','民間信仰與超自然力量':'#818181','禁忌與行為規範':'#ea9284'};
const stories=window.STORIES, byPlace=new Map(), places=new Map(json_HK_Island_Ghost_Coordinates_7.features.map(f=>[f.properties.place_id,f])), themePlaces=new Map(json_Ghost_Places_Analysis_8.features.map(f=>[f.properties.place_id,f.properties]));
for(const s of stories){if(!byPlace.has(s.place))byPlace.set(s.place,[]);byPlace.get(s.place).push(s)}
const FULL_STORY_READINGS=window.HAUNT_FULL_STORIES||{};
function storyReading(s){return FULL_STORY_READINGS[s.id]||null;}
function mixedTitle(n){return esc(n).replace(/([\u3400-\u9fff])(\s*[A-Za-z0-9]+\s*)(?=[\u3400-\u9fff])/g,(_,han,latin)=>`${han}<span class="mixed-title-latin">${latin}</span>`);}
function readingHTML(s){const r=storyReading(s);return r?`<h3 class="reading-title">${mixedTitle(r.title)}</h3>${r.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}`:esc(s.fullText||'');}
function netFor(id){const n=window.PLACE_NETWORK;const pid=n?.map?.[id];return (pid&&n?.places?.[pid])||n?.island||null;}
function jumpToAnalysis(id){const net=netFor(id),frame=document.querySelector('#analysis iframe');if(!net||!frame)return;analysisReturn={center:map.getCenter(),zoom:map.getZoom(),scroll:$('detailContent').scrollTop};skipDetailRestore=true;$('detail').close();all('.nav button').find(b=>b.dataset.page==='analysis')?.click();const send=()=>frame.contentWindow?.postMessage({type:'HAUNT_OPEN_NET',place:net,mode:'terms'},'*');frame.addEventListener('load',send,{once:true});send();setTimeout(send,700);}
function returnFromAnalysis(){if(!analysisReturn)return;const state=analysisReturn;analysisReturn=null;syncAnalysisReturn();requestAnimationFrame(()=>{map.invalidateSize({pan:false});map.setView(state.center,state.zoom,{animate:false});if(!$('detail').open)$('detail').showModal();$('detailContent').scrollTop=state.scroll;fitTitles($('detailContent'));});}


const popupVariants={"LOC-023": 1, "LOC-020": 2, "LOC-036": 3, "LOC-040": 1, "LOC-018": 2, "LOC-029": 3, "LOC-035": 1, "LOC-012": 2, "LOC-017": 3, "LOC-009": 1, "LOC-028": 2, "LOC-030": 3, "LOC-008": 1, "LOC-016": 2, "LOC-041": 3, "LOC-033": 1, "LOC-024": 2, "LOC-006": 3, "LOC-026": 1, "LOC-022": 2, "LOC-013": 3, "LOC-001": 1, "LOC-014": 2, "LOC-021": 3, "LOC-037": 1, "LOC-038": 2, "LOC-025": 3, "LOC-032": 1, "LOC-003": 2, "LOC-007": 3, "LOC-042": 1, "LOC-019": 2, "LOC-005": 3};
const iconNames={'LOC-001':'high','LOC-013':'murray','LOC-036':'murray','LOC-033':'wahfu'};
const pointFeatures=[...places.values()].filter(f=>f.geometry?.type==='Point');
const extent=L.latLngBounds([[22.178,114.106],[22.330,114.262]]);
const map=L.map('map',{minZoom:9,maxZoom:19,zoomSnap:.1,zoomDelta:.5,wheelDebounceTime:20,wheelPxPerZoomLevel:95,touchZoom:true,zoomControl:false,attributionControl:true}); L.control.zoom({position:'topleft'}).addTo(map);map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
// Safari desktop trackpad pinch: native GestureEvent, not a browser page zoom.
function enableMacPinch(m){
 const el=m.getContainer();let pinch=null,frame=0;
 function point(e){const r=el.getBoundingClientRect();return L.point(Number.isFinite(e.clientX)?e.clientX-r.left:r.width/2,Number.isFinite(e.clientY)?e.clientY-r.top:r.height/2);}
 function start(e){if(e.target.closest?.('.leaflet-control,.leaflet-popup'))return;e.preventDefault();m.stop();const anchor=point(e);pinch={zoom:m.getZoom(),anchor,latlng:m.containerPointToLatLng(anchor),scale:1,moved:false};}
 function draw(){frame=0;if(!pinch)return;const p=pinch;const z=Math.max(m.getMinZoom(),Math.min(m.getMaxZoom(),m.getScaleZoom(p.scale,p.zoom)));if(!p.moved){m._moveStart(true,false);p.moved=true;}const center=m.unproject(m.project(p.latlng,z).subtract(p.anchor.subtract(m.getSize().divideBy(2))),z);m._move(center,z,{pinch:true,round:false});}
 function change(e){if(!pinch)return;e.preventDefault();if(Number.isFinite(e.scale)&&e.scale>0)pinch.scale=e.scale;if(!frame)frame=requestAnimationFrame(draw);}
 function end(e){if(!pinch)return;if(e?.cancelable)e.preventDefault();if(frame){cancelAnimationFrame(frame);draw();}const p=pinch;pinch=null;if(p.moved){const z=m._limitZoom(m.getZoom());const center=m.unproject(m.project(p.latlng,z).subtract(p.anchor.subtract(m.getSize().divideBy(2))),z);m._move(center,z,{pinch:true,round:false})._moveEnd(true);}}
 el.addEventListener('gesturestart',start,{passive:false});el.addEventListener('gesturechange',change,{passive:false});el.addEventListener('gestureend',end,{passive:false});m.on('unload',()=>{if(frame)cancelAnimationFrame(frame);el.removeEventListener('gesturestart',start);el.removeEventListener('gesturechange',change);el.removeEventListener('gestureend',end);});
}
enableMacPinch(map);
const osmCredit='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';
const hkmsCredit='<a class="hkms-credit" href="https://api.portal.hkmapservice.gov.hk/disclaimer"><img src="https://api.hkmapservice.gov.hk/mapapi/landsdlogo.jpg" alt="" width="20" height="20"> Map from Lands Department</a>';
const CARTO_PROJECT_KEY='cb1_5hmz_1_c2f3c199fb17deb0419e824c';
const baseMaps=[
 {id:'hkms', label:'HKMS（預設）', source:'HKMS', layer:L.tileLayer(
  'https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/xyz/basemap/WGS84/{z}/{x}/{y}.png',
  {maxZoom:19,minNativeZoom:10,maxNativeZoom:20,noWrap:true,attribution:hkmsCredit}
 )},
 {id:'osm', label:'OpenStreetMap', source:'OpenStreetMap', layer:L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  {maxZoom:19,maxNativeZoom:19,attribution:osmCredit}
 )},
 {id:'positron', label:'CARTO Positron（淺灰）', source:'CARTO Positron', layer:L.tileLayer(
  'https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key='+encodeURIComponent(CARTO_PROJECT_KEY),
  {maxZoom:19,maxNativeZoom:19,attribution:osmCredit+' &copy; <a href="https://carto.com/attribution/">CARTO</a>'}
 )}
];
const baseSelect=$('basemapChoice');
const basePane=map.getPane('tilePane');
const baseSource=document.querySelector('#historicLinks + .hint');
baseSelect.replaceChildren(...baseMaps.map(({id,label})=>new Option(label,id)));
let activeBase;
function baseMessage(message=''){
 const status=$('baseStatus');
 status.textContent=message;
 status.hidden=!message;
}
function switchBase(id){
 const next=baseMaps.find(base=>base.id===id);
 if(!next || next===activeBase)return;
 if(activeBase)map.removeLayer(activeBase.layer);
 activeBase=next;
 basePane.dataset.basemap=id;
 baseSelect.value=id;
 if(baseSource)baseSource.textContent='底圖：'+next.source;
 baseMessage();
 next.layer.addTo(map);
}
for(const base of baseMaps){
 let failed=0, loaded=0;
 base.layer.on('loading',()=>{failed=0;loaded=0;});
 base.layer.on('tileerror',()=>{failed++;});
 base.layer.on('tileload',()=>{loaded++;});
 base.layer.on('load',()=>{
  if(activeBase!==base)return;
  if(failed && !loaded && base.id==='positron'){
   switchBase('osm');
   baseMessage('CARTO 底圖未能載入（預覽網址可能未獲授權），已返回 OSM。');
  }else if(base.id==='hkms'){
   baseMessage(failed && !loaded ? base.source+' 底圖未能載入，請嘗試切換底圖。' : '');
  }
 });
}
baseSelect.onchange=event=>switchBase(event.target.value);
switchBase('hkms');

// HKMS_VECTOR_EXPERIMENT: optional vector rendering above the unchanged raster base.
// Keep all Leaflet positions, zoom, overlays and original three base choices intact.
const vectorRoot='https://mapapi.hkmapservice.gov.hk/gs/api/v1.0.0/vt/';
const vectorStyleURL=vectorRoot+'basemap/WGS84/resources/styles/root.json';
const labelStyleURL=vectorRoot+'label/hk/tc/WGS84/resources/styles/root.json';
const vectorPane=map.createPane('hkmsVectorPane');
vectorPane.style.zIndex='201';
vectorPane.style.pointerEvents='none';
vectorPane.style.visibility='hidden';
baseSelect.add(new Option('HKMS（自訂矢量・測試）','hkms-vector'));
let vectorLayer=null,vectorToken=0,vectorWanted=false,vectorLibraries=null,vectorTimer=null;
const palette={
 water:'#141F2B',land:'#303B34',building:'#48534B',major:'#A3977E',
 minor:'#69746B',label:'#E5DFD1',edge:'#526157',halo:'#202B29',park:'#3C4D3E'
};
function absoluteHKMS(value,styleURL){
 return new URL(value,styleURL).href.replace(/%7B/gi,'{').replace(/%7D/gi,'}')
 .replace('https://mapapi.geodata.gov.hk/','https://mapapi.hkmapservice.gov.hk/');
}
function getVectorJSON(url){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 return fetch(url,{signal:controller.signal,credentials:'omit'}).then(r=>{
  if(!r.ok)throw new Error('HTTP '+r.status);return r.json();
 }).finally(()=>clearTimeout(timeout));
}
function fixSources(style,url,prefix){
 const out={};for(const [key,source] of Object.entries(style.sources||{})){
  const s={...source};
  if(s.type==='vector'){
   const root=s.url?absoluteHKMS(s.url,url):absoluteHKMS('../../',url);
   if(s.tiles)s.tiles=s.tiles.map(t=>absoluteHKMS(t,url));
   else s.tiles=[root.replace(/\/?$/,'/')+'tile/{z}/{y}/{x}.pbf'];
   delete s.url;
  }
  out[prefix+key]=s;
 }
 return out;
}
function recolourHKMS(style){
 const water=new Set(['#CCEDFF','#CCECFF','#A0E8FF','#BEE8FF','#9CCBEC','#BBD4EE']);
 const elevations=['#F3F5E6','#EDF0DF','#E7EBD5','#E1E6CC','#DEE3C5','#D8DEBF','#D2D9B6','#CBD4AE','#C7D1A7'];
 const elevationPalette=['#303B34','#344037','#37443A','#3A473D','#3D4A40','#404D43','#435046','#465349','#49564C'];
 const building=new Set(['#C8CDE1','#DEE3F5','#D2D7EB','#EBEBEB','#E2E3E4']);
 const park=new Set(['#CEE3C1','#C4D9AD','#E2F7D5','#C4D9A3','#D9E0C8']);
 const major=new Set(['#FFE1A9','#FED591','#FFD37F','#FEE9CA','#FFBE00','#FFB012']);
 const road=/road|tsptline|pednbike|runway/i;
 const buildingLayer=/building|bldgpoly/i;
 for(const l of style.layers||[]){
  const p=l.paint||(l.paint={}),id=l.id||'',f=p['fill-color'],line=p['line-color'];
  if(l.type==='fill'){
   if(f&&f!=='rgba(240,240,240,0)'){
    if(water.has(f))p['fill-color']=palette.water;
    else if(major.has(f))p['fill-color']=palette.major;
    else if(road.test(id))p['fill-color']=palette.minor;
    else if(buildingLayer.test(id)||building.has(f))p['fill-color']=palette.building;
    else if(elevations.includes(f))p['fill-color']=elevationPalette[elevations.indexOf(f)];
    else if(park.has(f))p['fill-color']=palette.park;
    else if(f==='#9D2133')p['fill-color']='#9C6763';
    else p['fill-color']=palette.land;
   }
   if(p['fill-outline-color'])p['fill-outline-color']=palette.edge;
   // Original sprites are light-coloured hatching; remove pattern-only detail
   // rather than painting the entire polygon repeatedly.
   if(p['fill-pattern']){if(f)delete p['fill-pattern'];else l.layout={...l.layout,visibility:'none'};}
  }
  if(l.type==='line'&&line){
   if(major.has(line))p['line-color']=palette.major;
   else if(/hydro|hydr|seawall/i.test(id))p['line-color']='#527485';
   else if(/contour|elevline/i.test(id))p['line-color']='#626F5F';
   else if(road.test(id))p['line-color']=line==='#FFFFFF'?palette.minor:'#515B51';
   else p['line-color']=palette.edge;
  }
  if(l.type==='symbol'){
   if(l.layout?.['text-field']){
    p['text-color']=palette.label;p['text-halo-color']=palette.halo;
    p['text-halo-width']=1.25;
   }
   if(p['icon-color'])p['icon-color']='#9FAF9E';
  }
 }
 return style;
}
async function makeHKMSVectorStyle(){
 const style=recolourHKMS(await getVectorJSON(vectorStyleURL));
 if(style.version!==8||!style.layers?.length)throw new Error('Unexpected HKMS style');
 style.sources=fixSources(style,vectorStyleURL,'');
 if(style.glyphs)style.glyphs=absoluteHKMS(style.glyphs,vectorStyleURL);
 if(typeof style.sprite==='string')style.sprite=absoluteHKMS(style.sprite,vectorStyleURL);
 style.layers.unshift({id:'haunt-water-background',type:'background',paint:{'background-color':palette.water}});
 let labelsOK=false;
 try{
  const label=await getVectorJSON(labelStyleURL);
  const labelLayers=(label.layers||[]).filter(l=>l.type==='symbol'&&l.source&&label.sources?.[l.source]);
  if(!labelLayers.length)throw new Error('No label layers');
  Object.assign(style.sources,fixSources(label,labelStyleURL,'label-'));
  // Keep all existing geographical text. Suppress only explicitly named
  // commercial classes, never ambiguous coded groups.
  for(const l of labelLayers){
   const id=l.id||'';
   if(/restaurant|convenience.?store|supermarket|fast.?food|shopping.?centre|shopping.?mall|餐廳|便利店|超級市場|商場/i.test(id)&&!/religio|temple|church|heritage|文化|宗教/i.test(id))continue;
   l.id='label-'+id;l.source='label-'+l.source;
   l.paint={...l.paint};
   if(l.layout?.['text-field']){
    l.paint['text-color']=palette.label;l.paint['text-halo-color']=palette.halo;
    l.paint['text-halo-width']=1.25;
   }
   // Preserve label sprite icons only when their original static sprite name
   // can be namespaced safely; leave all text and filter definitions intact.
   const icon=l.layout?.['icon-image'];
   if(icon){
    l.layout={...l.layout};
    if(typeof label.sprite==='string'&&typeof icon==='string'&&!icon.includes('{'))l.layout['icon-image']='labels:'+icon;
    else {delete l.layout['icon-image'];if(!l.layout['text-field'])continue;}
   }
   style.layers.push(l);
  }
  if(typeof label.sprite==='string'){
   const base=typeof style.sprite==='string'?style.sprite:null;
   const other=absoluteHKMS(label.sprite,labelStyleURL);
   if(base&&base!==other)style.sprite=[{id:'default',url:base},{id:'labels',url:other}];
   else if(!base)style.sprite=[{id:'labels',url:other}];
   else for(const l of style.layers)if(l.id.startsWith('label-')&&typeof l.layout?.['icon-image']==='string')l.layout['icon-image']=l.layout['icon-image'].replace(/^labels:/,'');
  }
  if(label.glyphs)style.glyphs=absoluteHKMS(label.glyphs,labelStyleURL);
  labelsOK=true;
 }catch(err){console.warn('HKMS label style unavailable',err);}
 return {style,labelsOK};
}
function vectorScript(src){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src=src;script.async=true;
  script.onload=resolve;script.onerror=()=>reject(new Error('Library unavailable: '+src));
  document.head.appendChild(script);
 });
}
function loadVectorLibraries(){
 if(!vectorLibraries)vectorLibraries=(async()=>{
  const link=document.createElement('link');link.rel='stylesheet';
  link.href='https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';document.head.appendChild(link);
  if(!window.maplibregl)await vectorScript('https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js');
  if(!L.maplibreGL)await vectorScript('https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js');
  if(!L.maplibreGL)throw new Error('Leaflet vector adapter unavailable');
 })().catch(err=>{vectorLibraries=null;throw err;});
 return vectorLibraries;
}
function stopVector(){
 vectorWanted=false;vectorToken++;clearTimeout(vectorTimer);
 vectorPane.style.visibility='hidden';
 if(vectorLayer){try{map.removeLayer(vectorLayer);}catch(err){console.warn(err);}vectorLayer=null;}
}
function vectorFallback(token,message){
 if(!vectorWanted||token!==vectorToken)return;
 stopVector();baseSelect.value='hkms';if(baseSource)baseSource.textContent='底圖：HKMS';
 baseMessage(message+'，已保留 HKMS 原底圖。');
}
async function showVector(){
 stopVector();switchBase('hkms');vectorWanted=true;const token=++vectorToken;
 baseSelect.value='hkms-vector';if(baseSource)baseSource.textContent='底圖：HKMS 自訂矢量';
 baseMessage('載入矢量底圖中… 原 HKMS 底圖仍可使用。');
 vectorTimer=setTimeout(()=>vectorFallback(token,'矢量底圖載入逾時'),25000);
 try{
  const [,result]=await Promise.all([loadVectorLibraries(),makeHKMSVectorStyle()]);
  if(!vectorWanted||token!==vectorToken)return;
  vectorLayer=L.maplibreGL({style:result.style,pane:'hkmsVectorPane',interactive:false,attributionControl:false}).addTo(map);
  const gl=vectorLayer.getMaplibreMap();
  let ready=false,tileErrors=0;
  gl.on('error',e=>{
   console.warn('HKMS vector',e.error||e);
   if(e.tile||e.sourceId)tileErrors++;
   if(!ready&&tileErrors>=4)vectorFallback(token,'矢量圖磚未能載入');
  });
  gl.once('load',()=>{
   if(!vectorWanted||token!==vectorToken)return;
   if(tileErrors>=4){vectorFallback(token,'矢量圖磚未能載入');return;}
   ready=true;clearTimeout(vectorTimer);vectorPane.style.visibility='visible';
   baseMessage(result.labelsOK?'':'矢量底圖已載入；地名服務暫未能載入。');
  });
 }catch(err){console.warn(err);vectorFallback(token,'矢量底圖暫不可用');}
}
baseSelect.onchange=event=>{
 const choice=event.target.value;
 if(choice==='hkms-vector')showVector();
 else{
  const wasVector=vectorWanted;stopVector();switchBase(choice);
  if(wasVector&&choice==='hkms'){baseSelect.value='hkms';if(baseSource)baseSource.textContent='底圖：HKMS';baseMessage();}
 }
};


const historyDefs=[{id:'1927',label:'1927 香港歷史地圖',image:'data/1927HongKongHistoricalMap_3.png',bounds:[[22.06644608625031,113.6848600722476],[22.68280804256718,114.57281615662785]]},{id:'1957',label:'1957 香港歷史地圖',image:'data/1957HongKongHistoricalMap_1.png',bounds:[[22.102810397209673,113.78266691526161],[22.645067667286575,114.54149823630382]]},{id:'1960',label:'1960–1964 歷史地圖',tile:'https://hkgeotiles.com/api/tiles/dataset/mbtiles-t600-t1200-1960-1964/{z}/{x}/{y}.png'},{id:'1976',label:'1976 航空照片',tile:'https://hkgeotiles.com/api/tiles/dataset/mbtiles-dop1000-1976/{z}/{x}/{y}.png'}];
for(const [i,h] of historyDefs.entries()){h.pane=map.createPane('historic'+h.id);h.pane.style.zIndex=410+i;h.pane.style.pointerEvents='none';h.opacity=.75;h.layer=h.image?L.imageOverlay(h.image,h.bounds,{pane:'historic'+h.id,opacity:h.opacity,interactive:false,attribution:h.id+' 歷史地圖（QGIS 匯出）'}):L.tileLayer(h.tile,{pane:'historic'+h.id,opacity:h.opacity,maxZoom:19,maxNativeZoom:18,attribution:'<a href="https://hkgeotiles.com/">HKGeoTiles</a>'});h.layer.on('tileerror error',()=>{if(map.hasLayer(h.layer))$('compareHint').textContent=h.id+' 圖層部分資源未能載入，請檢查網絡或來源。'});}
const shapeStyles={'LOC-013':{color:'#a52d35',fillColor:'#a52d35',fillOpacity:.30,weight:4,opacity:1,className:'historic-shape murray-shape'},'LOC-042':{color:'#e19a0c',fillColor:'#c18a19',fillOpacity:.34,weight:6,opacity:1,dashArray:'10 6',className:'historic-shape tamar-shape'},'LOC-033':{color:'#943ba9',fillColor:'#943ba9',fillOpacity:.28,weight:4,opacity:1,dashArray:'10 6',className:'historic-shape'}};
const shapeMap=new Map(); let matched=new Map(); let mode='ghost';let activePlace=null, priorView=null, suppressRestore=false; const placePopup=L.popup({maxWidth:365,minWidth:365,autoPan:true,autoPanPaddingTopLeft:[60,20],autoPanPaddingBottomRight:[18,20],keepInView:false,closeOnClick:false,className:'haunt-popup'});
const buildings=L.geoJSON(json_historical_buildings_5,{style:f=>shapeStyles[f.properties.place_id]||{color:'#b39870'},onEachFeature:(f,l)=>{const id=f.properties.place_id;shapeMap.set(id,l);l.on('click',e=>{L.DomEvent.stopPropagation(e);openHistoric(id)});}}).addTo(map);
const coastStyle={color:'#008b96',weight:8,opacity:1,lineCap:'round',lineJoin:'round',className:'historic-coastline'};
const coast=L.geoJSON(json_sevensisters_6,{style:coastStyle,onEachFeature:(f,l)=>{const id=f.properties.place_id;shapeMap.set(id,l);l.on('click',e=>{L.DomEvent.stopPropagation(e);openHistoric(id)});}}).addTo(map);
const clusters=L.markerClusterGroup({showCoverageOnHover:false,zoomToBoundsOnClick:false,spiderfyOnMaxZoom:false,maxClusterRadius:48,iconCreateFunction:c=>L.divIcon({className:'cluster-custom',html:`<span>${c.getChildCount()}</span>`,iconSize:[44,44]})}).addTo(map);
const specialPane=map.createPane('landmarkPins');specialPane.style.zIndex='625';
const themeLayer=L.layerGroup(), specialLayer=L.layerGroup().addTo(map), rendered=new Map();
let clusterFocus=null;
function exitClusterFocus(restore=false){if(!clusterFocus)return;const state=clusterFocus;clusterFocus=null;clusters.unspiderfy();for(const layer of state.hidden)if(!clusters.hasLayer(layer))clusters.addLayer(layer);if(restore){priorView=null;map.stop();map.setView(state.initialCenter,state.initialZoom,{animate:false});}queuePinLayout();}
clusters.on('clusterclick',e=>{if(mode!=='ghost')return;const children=e.layer.getAllChildMarkers();if(!children.length)return;const initialZoom=clusterFocus?.initialZoom??map.getZoom(),initialCenter=clusterFocus?.initialCenter??map.getCenter();if(map.hasLayer(placePopup)){suppressRestore=true;map.closePopup();suppressRestore=false;priorView=null;}exitClusterFocus();const chosen=new Set(children),hidden=[...rendered.values()].filter(l=>clusters.hasLayer(l)&&!chosen.has(l));clusterFocus={initialZoom,initialCenter,hidden};clusters.removeLayers(hidden);if(map.getZoom()>=map.getMaxZoom()){const group=clusters.getVisibleParent(children[0]);if(group?.spiderfy)group.spiderfy();}else{const bounds=L.latLngBounds(children.map(l=>l.getLatLng()));map.fitBounds(bounds,{padding:[55,55],maxZoom:map.getMaxZoom(),animate:false});const group=clusters.getVisibleParent(children[0]);if(group?.spiderfy&&map.getZoom()>=map.getMaxZoom())group.spiderfy();}if(clusterFocus)clusterFocus.focusZoom=map.getZoom();queuePinLayout();});
map.on('click',e=>{if($('detail').open||e.sourceTarget!==map)return;if(clusterFocus){suppressRestore=true;map.closePopup();suppressRestore=false;exitClusterFocus(true);}else if(map.hasLayer(placePopup)){map.closePopup();}});
map.on('zoomend',()=>{if(clusterFocus&&map.getZoom()<=clusterFocus.initialZoom+.05&&map.getZoom()<(clusterFocus.focusZoom??-Infinity)-.05)exitClusterFocus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('detail').open&&!map.hasLayer(placePopup))exitClusterFocus(true)});

// Display-only offsets on ordinary icons if their painted bounds would cover a priority pin.
// Keep every Leaflet LatLng and cluster membership unchanged; reset offsets each pass.
let layoutFrame=0;
function queuePinLayout(){if(layoutFrame)cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(layoutPins);}
function layoutPins(){layoutFrame=0;const ordinary=[...map.getPane('markerPane').querySelectorAll('.leaflet-marker-icon')];for(const el of ordinary)el.style.removeProperty('translate');if(mode!=='ghost')return;
 const special=[...specialPane.querySelectorAll('.leaflet-marker-icon')].map(e=>e.getBoundingClientRect());if(!special.length)return;
 const bounds=map.getContainer().getBoundingClientRect(), fixed=[...special];
 const items=ordinary.map(el=>({el,r:el.getBoundingClientRect()})).filter(o=>o.r.width>0&&o.r.height>0);
 const collide=(a,b,g=4)=>a.left<b.right+g&&a.right>b.left-g&&a.top<b.bottom+g&&a.bottom>b.top-g;
 const shifted=(r,x,y)=>({left:r.left+x,right:r.right+x,top:r.top+y,bottom:r.bottom+y});
 const inside=r=>r.left>=bounds.left+3&&r.right<=bounds.right-3&&r.top>=bounds.top+3&&r.bottom<=bounds.bottom-3;
 const moving=items.filter(o=>special.some(b=>collide(o.r,b)));const stationary=items.filter(o=>!moving.includes(o));fixed.push(...stationary.map(o=>o.r));
 for(const {el,r} of moving){let found=null;for(let radius=12;radius<=144&&!found;radius+=6){for(const angle of [0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4]){const x=Math.round(radius*Math.cos(angle)),y=Math.round(radius*Math.sin(angle)),b=shifted(r,x,y);if(inside(b)&&!fixed.some(a=>collide(a,b))){found={x,y,b};break;}}}if(found){el.style.translate=`${found.x}px ${found.y}px`;fixed.push(found.b);}else fixed.push(r);}
}
map.on('zoomend moveend resize',queuePinLayout);clusters.on('animationend spiderfied unspiderfied',queuePinLayout);

function precision(id,s){return places.get(id)?.properties.precision_short||shapeMap.get(id)?.feature?.properties?.precision_short||s.precision||'Unknown'}
function resetView(){map.fitBounds(extent,{padding:[0,0],maxZoom:15,animate:false});}resetView();
const markerDimensions={"high": [50, 64, 25, 61], "murray": [50, 64, 25, 61], "wahfu": [50, 64, 25, 61], "skull": [34, 43, 17, 40]};
function makeIcon(id){const name=iconNames[id]||'skull',d=markerDimensions[name];return L.icon({iconUrl:'assets/'+name+'.png',iconSize:d.slice(0,2),iconAnchor:d.slice(2),className:'ghost-icon'});}
function makeFeature(f){const id=f.properties.place_id,p=f.geometry.coordinates,latlng=[p[1],p[0]];let layer;if(mode==='ghost')layer=L.marker(latlng,{icon:makeIcon(id),pane:iconNames[id]?'landmarkPins':'markerPane',zIndexOffset:iconNames[id]?1000:0,title:f.properties.name_zh,alt:f.properties.name_zh});else layer=L.circleMarker(latlng,{bubblingMouseEvents:false,radius:10,color:'#d9cba8',weight:1.1,fillOpacity:1,fillColor:themeColors[themePlaces.get(id)?.primary_theme]||'#b3a587'});layer.on('click',()=>showPlace(id,layer.getLatLng(),null,false));return layer;}
function renderMap(){exitClusterFocus();map.closePopup();clusters.clearLayers();specialLayer.clearLayers();themeLayer.clearLayers();rendered.clear();if(mode==='ghost'){if(map.hasLayer(themeLayer))map.removeLayer(themeLayer);if(!map.hasLayer(clusters))clusters.addTo(map)}else{if(map.hasLayer(clusters))map.removeLayer(clusters);if(!map.hasLayer(themeLayer))themeLayer.addTo(map)}for(const f of pointFeatures){const id=f.properties.place_id;if(!matched.has(id))continue;const l=makeFeature(f);rendered.set(id,l);(mode==='ghost'?(iconNames[id]?specialLayer:clusters):themeLayer).addLayer(l)}renderLegend();queuePinLayout();}
function renderLegend(){const list=mode==='ghost'?[['高街','high'],['美利樓','murray'],['華富邨','wahfu'],['其他鬼故地點','skull']].map(([n,k])=>`<div class="legend-item"><img src="assets/${k}.png" alt="">${n}</div>`):Object.entries(themeColors).map(([n,c])=>`<div class="legend-item"><span class="dot" style="background:${c}"></span>${esc(n)}</div>`);$('legend').innerHTML=list.join('');alignLegend();}
function alignLegend(){const f=$('legend'),m=$('mapwrap');f.style.setProperty('--legend-offset',Math.max(8,Math.round(m.getBoundingClientRect().left-f.getBoundingClientRect().left)+8)+'px');}

const selectedThemes=new Set(); $('themes').innerHTML=Object.entries(themeColors).map(([n,c])=>`<label><input type="checkbox" value="${esc(n)}"><span class="dot" style="background:${c}"></span>${esc(n)}</label>`).join('');
function selectOptions(id,values){$(id).innerHTML='<option value="">全部</option>'+[...new Set(values)].filter(Boolean).sort().map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}
selectOptions('district',stories.map(s=>s.district));selectOptions('period',stories.map(s=>s.period));selectOptions('precision',stories.map(s=>precision(s.place,s)));
function filter(){const q=$('query').value.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean),district=$('district').value,period=$('period').value,prec=$('precision').value;matched=new Map();for(const s of stories){const fields=[s.name,s.english,places.get(s.place)?.properties.name_zh,s.area,s.district,s.brief,s.story,s.people,s.era,s.background,s.theme,...s.tags].join(' ').toLocaleLowerCase();if(q.some(t=>!fields.includes(t))||district&&s.district!==district||period&&s.period!==period||prec&&precision(s.place,s)!==prec||selectedThemes.size&&![...selectedThemes].some(t=>s.tags.includes(t)||s.theme===t))continue;if(!matched.has(s.place))matched.set(s.place,[]);matched.get(s.place).push(s)}$('activeCount').textContent=selectedThemes.size+[district,period,prec].filter(Boolean).length||'';const n=[...matched.values()].reduce((a,v)=>a+v.length,0);$('resultCount').textContent=`${n} 則 · ${matched.size} 地點`;$('results').innerHTML=matched.size?[...matched].map(([id,ss])=>{const s=ss[0],p=places.get(id)?.properties;return `<button class="result" data-place="${esc(id)}">${s.photo?`<img src="${esc(s.photo)}" loading="lazy" alt="">`:''}<span><strong>${esc(p?.name_zh||s.name)}</strong><small>${esc(s.district)} · ${ss.length} 則${p?.located_status==='UNKNOWN'?' · 歷史位置':''}</small></span></button>`}).join(''):'<p class="empty">未找到符合條件的故事。試試其他關鍵字，或清除分類篩選。</p>';renderMap()}
$('query').addEventListener('input',filter);for(const id of ['district','period','precision'])$(id).addEventListener('change',filter);$('themes').addEventListener('change',e=>{if(e.target.checked)selectedThemes.add(e.target.value);else selectedThemes.delete(e.target.value);filter()});$('clear').onclick=()=>{selectedThemes.clear();all('#themes input').forEach(x=>x.checked=false);for(const id of ['query','district','period','precision'])$(id).value='';filter()};all('[name=mode]').forEach(el=>el.onchange=()=>{mode=el.value;renderMap()});$('results').onclick=e=>{const b=e.target.closest('[data-place]');if(b)goTo(b.dataset.place)};
function getStories(id){return matched.get(id)||byPlace.get(id)||[]}
function formatName(n){const m=String(n||'').match(/^(.+?)(（.+）)$/);return m?`${esc(m[1])}<span class="name-note">${esc(m[2])}</span>`:esc(n)}
function formatEnglish(n){n=String(n||'').replace(/\s*[／/]\s*/g,' / ');const m=n.match(/^(.+?)\s*(\(.+\))$/);return m?`${esc(m[1])} <span class="en-note">${esc(m[2])}</span>`:esc(n)}
function alignLocationLines(root){
 const ctx=document.createElement('canvas').getContext('2d');if(!ctx)return;
 for(const row of root.querySelectorAll('.popup-place')){
  const label=row.querySelector(':scope > span'),pin=row.querySelector(':scope > svg'),baseline=label?.querySelector('.location-baseline');if(!label||!pin||!baseline||!row.getClientRects().length)continue;
  const style=getComputedStyle(label),district=label.textContent.split(' · ')[0].trim();if(!district)continue;
  ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const metric=ctx.measureText(district),ascent=metric.actualBoundingBoxAscent,descent=metric.actualBoundingBoxDescent;
  if(!Number.isFinite(ascent)||!Number.isFinite(descent)||ascent+descent<=0)continue;
  row.style.setProperty('--location-pin-height',`${ascent+descent}px`);row.style.setProperty('--location-pin-offset','0px');
  const inkCenter=baseline.getBoundingClientRect().top+(descent-ascent)/2,box=pin.getBoundingClientRect();
  row.style.setProperty('--location-pin-offset',`${inkCenter-(box.top+box.height/2)}px`);
 }
}
function fitTitles(root){alignLocationLines(root);for(const el of root.querySelectorAll('.popup-en')){el.classList.remove('title-wrap','note-wrap');el.style.fontSize='';const note=el.querySelector('.en-note');if(note&&(/Windsor House|Murray House/i.test(el.textContent)||el.scrollWidth>el.clientWidth+1))el.classList.add('note-wrap');if(el.scrollWidth>el.clientWidth+1)el.classList.add('title-wrap');}}
function locationLine(s){return `<div class="popup-place"><svg viewBox="0 0 20 24" width="12" height="14" aria-hidden="true"><path fill="currentColor" d="M10 0a8 8 0 0 0-8 8c0 6 8 16 8 16s8-10 8-16a8 8 0 0 0-8-8zm0 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/></svg><span><i class="location-baseline" aria-hidden="true"></i>${esc(s.district)} · ${esc(s.area)}</span></div>`}

function sizeDetailPhoto(){const img=$('detailContent').querySelector(':scope > .popup-photo');if(!img)return;const apply=()=>{if(!img.naturalWidth||!img.naturalHeight)return;img.classList.toggle('portrait-photo',img.naturalHeight>img.naturalWidth);img.style.width=`min(92%, ${img.naturalWidth}px)`;};if(img.complete)apply();else img.addEventListener('load',apply,{once:true});}
function briefHTML(text){return esc(text).replace(/(?<![&\w;])[A-Za-z0-9]+(?![\w;])/g,m=>`<span class="brief-latin">${m}</span>`);}
function categoryInfo(id,s){const name=themePlaces.get(id)?.primary_theme||s.theme||'其他／背景不明';return {name,color:themeColors[name]||themeColors['其他／背景不明']};}
function categoryBadge(id,s){const c=categoryInfo(id,s);return `<div class="category-line"><span class="category-badge" style="--category-color:${c.color}">${esc(c.name)}</span></div>`;}
function setCategoryTint(el,id,s){el.style.setProperty('--category-color',categoryInfo(id,s).color);}
function header(id,s){let p=places.get(id)?.properties;return `<div class="popup-name">${formatName(p?.name_zh||s.name)}</div><div class="popup-en">${formatEnglish(s.english)}</div>${locationLine(s)}${s.photo?`<img class="popup-photo" src="${esc(s.photo)}" alt="${esc(p?.name_zh||s.name)} 地點參考照片">`:''}<div class="popup-precision">Location Precision: ${esc(precision(id,s))}</div>${categoryBadge(id,s)}`}
function sizePopup(){const sz=map.getSize(),w=Math.max(170,Math.min(365,sz.x-80));const el=map.getContainer();el.style.setProperty('--popup-width',w+'px');placePopup.options.minWidth=w;placePopup.options.maxWidth=w;placePopup.options.maxHeight=Math.max(85,sz.y-102);}
function fitPopup(){if(!map.hasLayer(placePopup))return;const el=placePopup.getElement(),m=map.getContainer().getBoundingClientRect(),r=el.getBoundingClientRect();const left=m.left+58,right=m.right-15,top=m.top+16,bottom=m.bottom-15;let dx=0,dy=0;if(r.left<left)dx=r.left-left;else if(r.right>right)dx=r.right-right;if(r.top<top)dy=r.top-top;else if(r.bottom>bottom)dy=r.bottom-bottom;if(Math.abs(dx)>1||Math.abs(dy)>1)map.panBy([dx,dy],{animate:false});}
function showPlace(id,latlng,index=0,forceAll=false){const ss=forceAll?byPlace.get(id):getStories(id);if(!ss?.length)return;index=Math.max(0,Math.min(index??0,ss.length-1));if(!priorView&&latlng)saveView();activePlace={id,latlng,index,forceAll};const s=ss[index];const root=document.createElement('div');root.className='popup-card variant-'+(popupVariants[id]||1);setCategoryTint(root,id,s);root.innerHTML=header(id,s)+`<p class="popup-brief">${briefHTML(s.brief)}</p><div class="popup-actions"><button class="readMore">Read More　›</button>${ss.length>1?`<div class="pager"><button class="prev" aria-label="上一則故事" ${index===0?'disabled':''}>‹</button><span>${index+1} / ${ss.length}</span><button class="next" aria-label="下一則故事" ${index===ss.length-1?'disabled':''}>›</button></div>`:''}</div>`;L.DomEvent.disableClickPropagation(root);L.DomEvent.disableScrollPropagation(root);root.querySelector('.readMore').onclick=e=>{e.stopPropagation();showDetail(id,s)};root.querySelector('.prev')?.addEventListener('click',e=>{e.stopPropagation();showPlace(id,latlng,index-1,forceAll)});root.querySelector('.next')?.addEventListener('click',e=>{e.stopPropagation();showPlace(id,latlng,index+1,forceAll)});if(latlng){sizePopup();placePopup.setLatLng(latlng).setContent(root);if(!map.hasLayer(placePopup))placePopup.openOn(map);root.querySelector('img')?.addEventListener('load',()=>{if(activePlace?.id===id&&map.hasLayer(placePopup)){placePopup.update();requestAnimationFrame(fitPopup)}},{once:true});requestAnimationFrame(()=>{if(map.hasLayer(placePopup)&&activePlace?.id===id){fitTitles(root);placePopup.update();requestAnimationFrame(fitPopup);}});}else showDetail(id,s);}
function goTo(id){exitClusterFocus();if(map.hasLayer(placePopup)){suppressRestore=true;map.closePopup();suppressRestore=false}priorView=null;saveView();if(innerWidth<=760)closeSearch();const l=rendered.get(id);if(l){const done=()=>showPlace(id,l.getLatLng(),0,false);if(mode==='ghost'&&!iconNames[id])clusters.zoomToShowLayer(l,done);else{map.setView(l.getLatLng(),Math.max(map.getZoom(),16),{animate:false});done()}return}const shape=shapeMap.get(id);if(shape){if(id==='LOC-021'&&!map.hasLayer(coast))coast.addTo(map);if(id!=='LOC-021'&&!map.hasLayer(buildings))buildings.addTo(map);map.fitBounds(shape.getBounds(),{padding:[45,45],maxZoom:17,animate:false});showPlace(id,shape.getBounds().getCenter(),0,!matched.has(id));return}const f=places.get(id);if(f?.geometry?.type==='Point'){const p=f.geometry.coordinates;map.setView([p[1],p[0]],16,{animate:false});showPlace(id,[p[1],p[0]],0,true)}else showPlace(id,null,0,true)}
function safeURL(url){try{const u=new URL(url);return ['https:','http:'].includes(u.protocol)?u.href:null}catch{return null}}
const historicInfo={
'LOC-021':{name:'七姊妹舊海岸線',en:'Former Tsat Tsz Mui Coastline',kind:'線',background:'七姊妹一帶昔日位於北角海旁，曾有泳棚供市民游泳。1930年代起進行大規模填海，舊岸線逐漸變成今日市區的一部分。',evidence:'按1927年歷史地圖描繪的近似岸線；並非傳說事件的精確位置。',refs:[['港文化18區：北角歷史','https://had18.huluhk.org/article-history.php?cate=1&lang=en&region=3'],['環保署：填海歷史','https://www.epd.gov.hk/eia/files/applications/en/pp_193/eia_1788/progress/action_2338/HTML/Sec%204.htm']],today:'LOC-022',todayName:'七姊妹一帶'},
'LOC-013':{name:'美利樓原址',en:'Murray House (Original Site, Central)',kind:'面',background:'美利樓原為英軍兵房，二戰後曾供政府部門使用。1980年代初拆卸，其後在赤柱海旁重組；原址現為中銀大廈地段。',evidence:'依1960–1964歷史地圖描繪近似建築輪廓。',refs:[['古物古蹟辦事處：中西區文物徑','https://www.amo.gov.hk/en/heritage-trails/cw-trails/central/section-a/central-a7/index.html']],today:'LOC-036',todayName:'美利樓現址 · 赤柱'},
'LOC-042':{name:'前添馬艦海軍基地',en:'Former HMS Tamar Naval Base',kind:'面',background:'二戰結束後，英國皇家海軍在威靈頓兵房重設岸上海軍基地。1978年起新的海軍總部大樓投入使用；1997年英國海軍岸上基地退役。傳說涉及的具體舊樓尚未確認。',evidence:'現有面為威靈頓兵房一帶候選範圍，不代表已確認的舊樓位置。',refs:[['Royal Navy Research Archive','https://www.royalnavyresearcharchive.org.uk/HMS_Tamar.htm'],['HMS Tamar 岸上基地','https://en.wikipedia.org/wiki/HMS_Tamar_(shore_station)']],today:null,todayName:'今日候選地段 · 金鐘'},
'LOC-033':{name:'雞籠灣舊墳場',en:'Former Kai Lung Wan Cemetery',kind:'面',background:'華富邨興建前，雞籠灣一帶曾設墳場，包括1907年興建的雞籠灣東墳場。1963年房屋委員會公布在原址興建華富邨，屋邨自1967年起落成。',evidence:'依組內歷史航照對比所繪推定範圍，非官方墳場界線。',refs:[['香港大學：History before Wah Fu','https://wahfuestate.hku.hk/history-before-wah-fu/'],['房屋委員會：華富邨','https://www.housingauthority.gov.hk/en/about-us/publications-and-statistics/housing-dimensions/article/20120525/index.html']],today:'LOC-033',todayName:'華富邨'}};
const localBackground={'LOC-009':'摩星嶺位於港島西部，昔日曾設軍事防禦設施，現仍有部分軍事遺跡。','LOC-001':'1892年落成，原為外籍醫護宿舍，其後用作精神科設施，原立面獲保留。','LOC-003':'域多利監獄為昔日監獄設施，現屬大館的歷史建築群。','LOC-005':'香港中央醫院曾在此提供醫療服務，於2012年停業。','LOC-007':'上環站為港鐵港島綫車站，工程曾預留東九龍綫連接空間。','LOC-024':'鯉魚門公園及度假村前身為舊鯉魚門軍營。','LOC-037':'赤柱監獄於1937年啟用。','LOC-036':'美利樓由中環原址拆卸後在赤柱海旁重組。'};
function sourceHTML(ss,extra=[],evidence=''){const refs=new Map();for(const s of ss){for(const x of s.sources||[])refs.set(x.url,x.label);for(const x of storyReading(s)?.sources||[])if(x.url&&!refs.has(x.url))refs.set(x.url,x.label);}for(const [label,url] of extra)refs.set(url,label);return `<details class="sources"><summary>資料來源</summary><div>${[...refs].map(([url,label])=>{const u=safeURL(url);return u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(label)} · ${esc(new URL(u).hostname)}</a>`:`<p>${esc(label)}：${esc(url)}</p>`}).join('')}${evidence?`<p>${esc(evidence)}</p>`:''}</div></details>`}
let miniMap=null,skipDetailRestore=false,detailKind=null,historicReturn=null,detailPlace=null,analysisReturn=null;function clearMini(){if(miniResizeObserver){miniResizeObserver.disconnect();miniResizeObserver=null}if(miniMap){miniMap.remove();miniMap=null}}
function detailNetworkPreview(id){
 const net=netFor(id);if(!net)return null;
 const terms=(net.terms||[]).filter(t=>t.t&&Number(t.df)>0);
 const box=document.createElement('div');box.className='detail-network-preview';
 const chart=document.createElement('div');chart.className='detail-network-chart';box.append(chart);
 const controls=document.createElement('div');controls.className='detail-network-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','顯示關鍵詞數量');
 const labelEl=document.createElement('span');labelEl.textContent='顯示關鍵詞：';controls.append(labelEl);
 const choices=[8,16,24,'all'];
 const buttons=choices.map(n=>{const btn=document.createElement('button');btn.type='button';btn.textContent=n==='all'?'全部':`${n} 個`;btn.dataset.count=n;btn.setAttribute('aria-pressed','false');if(n!=='all'&&n>terms.length)btn.disabled=true;controls.append(btn);return btn;});box.append(controls);
 const info=document.createElement('details');info.className='detail-network-help';
 const summary=document.createElement('summary');summary.textContent='ⓘ';summary.setAttribute('aria-label','文獻共現圖讀圖說明');summary.title='讀圖說明';info.append(summary);
 const help=document.createElement('div');help.innerHTML='<span class="network-legend-row"><i class="network-legend-line solid" aria-hidden="true"></i><span>實線：地點相關文獻收錄的詞語</span></span><span class="network-legend-row"><i class="network-legend-line dashed" aria-hidden="true"></i><span>虛線：詞語於同一文獻中共現</span></span>';info.append(help);
 box.networkHelp=info;
 function render(count){
  const selected=terms.slice(0,count==='all'?terms.length:count),dense=selected.length>8;
  const w=440,h=dense?Math.max(350,Math.ceil(selected.length/2)*25+36):350,cx=w/2,cy=h/2;
  const nodes=selected.map((t,i)=>{if(!dense){const a=-Math.PI/2+2*Math.PI*i/Math.max(1,selected.length),cos=Math.cos(a),sin=Math.sin(a),side=Math.abs(cos)>.35;
   const reserve=side?Math.max(22,Array.from(t.t).length*13+21):20,rx=Math.min(165,(cx-reserve)/Math.max(.01,Math.abs(cos)));
   return {...t,x:cx+rx*cos,y:cy+143*sin,side,left:cos<0};}
   const half=Math.ceil(selected.length/2),left=i<half,j=left?i:i-half,n=left?half:selected.length-half,y=18+(h-36)*(n===1?.5:j/Math.max(1,n-1));
   const reserve=Math.max(28,Array.from(t.t).length*13+19),x=left?reserve:w-reserve;return {...t,x,y,left,side:true};});
  const byTerm=new Map(nodes.map(n=>[n.t,n])),edges=(net.term_edges||[]).filter(e=>byTerm.has(e.a)&&byTerm.has(e.b)&&e.w>0);
  const graphLabel=net.name||'文獻共現圖';
  const chunks=Array.from(graphLabel),lbl=[],lineLength=Math.ceil(chunks.length/Math.ceil(chunks.length/6));while(chunks.length)lbl.push(chunks.splice(0,lineLength).join(''));
  const label=lbl.map((line,i)=>`<tspan x="${cx}" dy="${i?16:0}">${esc(line)}</tspan>`).join('');
  const membership=nodes.map(n=>`<line x1="${cx}" y1="${cy}" x2="${n.x}" y2="${n.y}" stroke="#a1c6a7" stroke-width="1.25" opacity=".90"/>`).join('');
  const cooccur=edges.map(e=>{const a=byTerm.get(e.a),b=byTerm.get(e.b);return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#d5b781" stroke-dasharray="4 3" stroke-width="${Math.min(2.7,1.05+.19*e.w)}" opacity="${dense?.65:.82}"><title>${esc(e.a)}／${esc(e.b)}：${e.w} 篇共現文獻</title></line>`;}).join('');
  const dots=nodes.map(n=>{const side=n.side,left=n.left,anchor=side?(left?'end':'start'):'middle',tx=side?n.x+(left?-13:13):n.x,ty=side?n.y+4:n.y+(n.y<cy?-17:24);return `<g class="detail-term"><title>${esc(n.t)}：${n.df} 篇文獻</title><circle cx="${n.x}" cy="${n.y}" r="${Math.min(dense?7:11,5+Math.sqrt(n.df)*1.5)}" fill="#87a58b" stroke="#afc1a6" stroke-width=".7"/><text x="${tx}" y="${ty}" text-anchor="${anchor}" fill="#eee4d1" font-size="${dense?12:13}">${esc(n.t)}</text></g>`;}).join('');
  chart.innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(net.name)}：${selected.length} 個現有關鍵詞" xmlns="http://www.w3.org/2000/svg">${membership}${cooccur}<circle cx="${cx}" cy="${cy}" r="49" fill="#354b3c" stroke="#8ba48c" stroke-width="1.5"/><text x="${cx}" y="${cy+4-(lbl.length-1)*8}" text-anchor="middle" font-size="13" fill="#eee4d1">${label}</text>${dots}</svg>`;
  buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.count===String(count))));
 }
 buttons.forEach((btn,i)=>btn.addEventListener('click',()=>render(choices[i])));render(8);
 return box;
}
function layoutStoryDetail(id,s){
 const content=$('detailContent'),name=content.querySelector('.popup-name'),en=content.querySelector('.popup-en'),loc=content.querySelector('.popup-place'),photo=content.querySelector('.popup-photo'),precisionEl=content.querySelector('.popup-precision'),category=content.querySelector('.category-line');
 const headings=[...content.querySelectorAll(':scope > h2')],background=headings[0]?.nextElementSibling,reading=content.querySelector('.full-story'),readingTitle=reading?.querySelector('.reading-title'),analysis=content.querySelector('.story-analysis'),sources=content.querySelector('.sources');
 const grid=document.createElement('div');grid.className='detail-editorial-grid';
 const left=document.createElement('div');left.className='detail-editorial-left';
 const right=document.createElement('aside');right.className='detail-editorial-right';right.setAttribute('aria-label','文獻共現圖及資料來源');
 const head=document.createElement('div');head.className='detail-editorial-head'+(photo?'':' no-photo');
 if(photo){const image=document.createElement('div');image.className='detail-editorial-image';image.append(photo);head.append(image);}
 const meta=document.createElement('div');meta.className='detail-editorial-meta';
 const idLine=document.createElement('div');idLine.className='detail-story-id';idLine.textContent=s.id||'';meta.append(idLine);
 if(readingTitle){readingTitle.classList.add('detail-editorial-title');meta.append(readingTitle);}
 const placeTitle=document.createElement('div');placeTitle.className='detail-place-title';for(const el of [name,en])if(el)placeTitle.append(el);if(placeTitle.childNodes.length)meta.append(placeTitle);
 const placeMeta=document.createElement('div');placeMeta.className='detail-place-meta';for(const el of [loc,precisionEl])if(el)placeMeta.append(el);if(placeMeta.childNodes.length)meta.append(placeMeta);
 if(category)meta.append(category);
 head.append(meta);left.append(head);
 for(const el of [headings[0],background,headings[1],reading])if(el)left.append(el);
 if(analysis){const tool=document.createElement('div');tool.className='detail-network-toolbar';const title=document.createElement('h2');title.textContent='文獻共現圖';const graph=detailNetworkPreview(id);if(graph?.networkHelp)title.append(graph.networkHelp);tool.append(title,analysis);right.append(tool);if(graph)right.append(graph);}
 if(sources)right.append(sources);
 grid.append(left,right);content.append(grid);
 const localStories=byPlace.get(id)||[];const i=localStories.findIndex(t=>t.id===s.id);if(localStories.length>1&&i>=0){const foot=document.createElement('div');foot.className='detail-editorial-pager';const previous=localStories[i-1],next=localStories[i+1];
 const titleFor=t=>storyReading(t)?.title||t.name;
 foot.innerHTML=`<button type="button" class="detail-prev" ${previous?'':'disabled'}>${previous?`← 上一則：${esc(titleFor(previous))}`:'← 上一則'}</button><span>${i+1} / ${localStories.length}</span><button type="button" class="detail-next" ${next?'':'disabled'}>${next?`下一則：${esc(titleFor(next))} →`:'下一則 →'}</button>`;
 foot.querySelector('.detail-prev').onclick=()=>{if(previous)showDetail(previous.place,previous)};foot.querySelector('.detail-next').onclick=()=>{if(next)showDetail(next.place,next)};content.append(foot);}
}
function showDetail(id,s){if(detailKind==='historic'&&miniMap){historicReturn={id:detailPlace,center:miniMap.getCenter(),zoom:miniMap.getZoom(),scroll:$('detailContent').scrollTop,sources:all('.sources[open]',$('detailContent')).length>0};}else if(detailKind!=='story'){historicReturn=null;}clearMini();detailKind='story';detailPlace=id;$('detail').classList.add('story-detail');setCategoryTint($('detail'),id,s);const b=localBackground[id]||historicInfo[id]?.background||`${s.name}位於${s.district}的${s.area}一帶。`;const extra=historicInfo[id]?.refs||[];$('detailContent').innerHTML=header(id,s)+`<h2>地方背景</h2><p>${esc(b)}</p><h2>故事記載</h2><div class="full-story" data-story-id="${esc(s.id||'')}">${readingHTML(s)}</div>${netFor(id)?`<button class="story-analysis" type="button">查看完整共現圖 ↗</button>`:''}${sourceHTML([s],extra,[s.background,s.photoNote,historicInfo[id]?.evidence].filter(Boolean).join('　'))}`;layoutStoryDetail(id,s);if(!$('detail').open)$('detail').showModal();$('detailContent').scrollTop=0;sizeDetailPhoto();$('detailContent').querySelector('.story-analysis')?.addEventListener('click',()=>jumpToAnalysis(id));requestAnimationFrame(()=>fitTitles($('detailContent')))}
const historicStoryTitles={'HKI-033':'搬不走的石棺','HKI-034':'穿軍服的身影'};
function historicStories(ss){if(ss.length===1)return `<p>${esc(ss[0].brief)}</p><button class="hist-read" data-i="0">Read More　›</button>`;return `<div class="historic-stories">${ss.map((s,i)=>`<article class="historic-story-card ${s.photo?'has-photo':''}">${s.photo?`<img class="historic-story-photo" src="${esc(s.photo)}" alt="${esc(s.name)} 地點參考照片" title="地點參考照片，非事件影像">`:''}<div class="historic-story-text"><h3>${esc(historicStoryTitles[s.id]||'故事 '+(i+1))}</h3><p>${esc(s.brief)}</p></div><button class="hist-read" data-i="${i}">Read More ›</button></article>`).join('')}</div>`;}
function fitHistoricMini(shape,id){if(!miniMap)return;miniMap.invalidateSize({pan:false,debounceMoveend:true});miniMap.fitBounds(shape.getBounds(),{padding:id==='LOC-013'?[65,65]:[23,23],maxZoom:id==='LOC-013'?19:18,animate:false});if(id==='LOC-013'){const w=miniMap.getSize().x, b=shape.getBounds(),a=miniMap.latLngToContainerPoint(b.getNorthWest()),z=miniMap.latLngToContainerPoint(b.getSouthEast());const ratio=w*.48/Math.max(1,z.x-a.x);miniMap.setView(b.getCenter(),Math.min(19,miniMap.getZoom()+Math.log2(ratio)),{animate:false});}}
let miniResizeObserver=null;
function openHistoric(id,returnState=null){const h=historicInfo[id],ss=byPlace.get(id)||[],shape=shapeMap.get(id);if(!h||!shape||!ss.length)return;clearMini();detailKind='historic';detailPlace=id;historicReturn=null;$('detail').classList.remove('story-detail');setCategoryTint($('detail'),id,ss[0]);if(!priorView)saveView();suppressRestore=true;map.closePopup();suppressRestore=false;if(!returnState)map.fitBounds(shape.getBounds(),{padding:[45,45],maxZoom:17,animate:false});$('detailContent').innerHTML=`<div class="historic-grid"><div><div id="historicMap" aria-label="歷史範圍地圖"></div></div><div class="historic-text"><div class="popup-name">${esc(h.name)}</div><div class="popup-en">${formatEnglish(h.en)}</div>${locationLine(ss[0])}<div class="popup-precision">Location Precision: ${esc(precision(id,ss[0]))}</div>${categoryBadge(id,ss[0])}<h2>歷史背景</h2><p>${esc(h.background)}</p><h2>故事簡介</h2>${historicStories(ss)}<button id="todayLocation" class="today-location">查看今日位置　›<small>${esc(h.todayName)}</small></button>${sourceHTML(ss,h.refs,h.evidence)}</div></div>`;if(!$('detail').open)$('detail').showModal();$('detailContent').scrollTop=0;miniMap=L.map('historicMap',{attributionControl:true,maxZoom:19,zoomSnap:.1,zoomDelta:.5,wheelDebounceTime:20,wheelPxPerZoomLevel:95,touchZoom:true});enableMacPinch(miniMap);miniMap.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');fitHistoricMini(shape,id);L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19,maxNativeZoom:19}).addTo(miniMap);L.geoJSON(shape.feature,{style:h.kind==='線'?coastStyle:shapeStyles[id]}).addTo(miniMap);if(h.kind==='面')L.circleMarker(shape.getBounds().getCenter(),{radius:4,color:'#fff0ce',fillColor:'#853c35',fillOpacity:1}).addTo(miniMap);requestAnimationFrame(()=>{fitTitles($('detailContent'));if(miniMap){if(returnState){miniMap.invalidateSize({pan:false});miniMap.setView(returnState.center,returnState.zoom,{animate:false});if(returnState.sources)all('.sources',$('detailContent')).forEach(e=>e.open=true);$('detailContent').scrollTop=returnState.scroll;}else fitHistoricMini(shape,id);if(typeof ResizeObserver!=='undefined'){miniResizeObserver=new ResizeObserver(()=>{if(miniMap)miniMap.invalidateSize({pan:false,debounceMoveend:true})});miniResizeObserver.observe($('historicMap'));}}});all('.hist-read').forEach(b=>b.onclick=()=>showDetail(id,ss[+b.dataset.i]));$('todayLocation').onclick=()=>{const target=h.today;priorView=null;historicReturn=null;detailKind=null;skipDetailRestore=true;clearMini();$('detail').close();if(target)goTo(target);else map.fitBounds(shape.getBounds(),{padding:[40,40],maxZoom:17})}}
const historicIcons={"LOC-021": "<path d=\"M2 6c3-3 5 3 8 0s5-3 8 0 5 3 8 0M2 13c3-3 5 3 8 0s5-3 8 0 5 3 8 0M2 20c3-3 5 3 8 0s5-3 8 0 5 3 8 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\"/>", "LOC-013": "<path d=\"M2 8 14 2 26 8v2H2zM3 12h22v12H3zM2 25h24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M6 24v-4a3 3 0 0 1 6 0v4m4 0v-4a3 3 0 0 1 6 0v4M6 17v-2a3 3 0 0 1 6 0v2m4 0v-2a3 3 0 0 1 6 0v2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.2\"/>", "LOC-042": "<path d=\"M2 17h25l-6 7H8zM7 15h15v2H7zM10 11h9v4h-9zM13 7h4v4h-4z\" fill=\"currentColor\"/><path d=\"M15 2v7M11 5h8M3 25h24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.2\" stroke-linecap=\"round\"/>", "LOC-033": "<path d=\"M2 24h24M6 24v-8m-3 3h6m5 5V4m-5 5h10m3 15v-8m-3 3h6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/><path d=\"M3 24c4-4 6-4 10-1 4-4 8-3 13 1z\" fill=\"currentColor\"/>"};
$('historicLinks').innerHTML=['LOC-021','LOC-013','LOC-042','LOC-033'].map(id=>`<button class="historic-link" data-id="${id}"><svg class="historic-button-icon" viewBox="0 0 28 28" aria-hidden="true">${historicIcons[id]}</svg><span class="historic-button-name">${historicInfo[id].name}</span><span class="link-arrow">›</span></button>`).join('');$('historicLinks').onclick=e=>{const b=e.target.closest('[data-id]');if(b)openHistoric(b.dataset.id)};
function saveView(){priorView={center:map.getCenter(),zoom:map.getZoom()}}function restoreView(){if(priorView){const v=priorView;priorView=null;map.stop();map.setView(v.center,v.zoom,{animate:false})}}
map.on('popupclose',()=>{activePlace=null;if(!suppressRestore&&!$('detail').open)restoreView()});$('detail').addEventListener('close',()=>{clearMini();if(skipDetailRestore){skipDetailRestore=false;return}if(detailKind==='story'&&historicReturn){const state=historicReturn;historicReturn=null;openHistoric(state.id,state);return;}const keepPopup=detailKind==='story'&&map.hasLayer(placePopup);detailKind=null;detailPlace=null;$('detail').classList.remove('story-detail');if(keepPopup){requestAnimationFrame(()=>{placePopup.update();fitPopup()});return;}suppressRestore=true;map.closePopup();suppressRestore=false;restoreView()});
$('closeDetail').onclick=()=>$('detail').close();$('detail').addEventListener('click',e=>{if(e.target===$('detail')){const r=$('detail').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('detail').close()}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('detail').open&&map.hasLayer(placePopup))map.closePopup()});
$('historical').innerHTML=historyDefs.map(h=>`<div class="hist"><label><input type="checkbox" id="hist${h.id}"> ${h.label}</label><div class="opacity"><input aria-label="${h.label} 透明度" type="range" id="op${h.id}" min="0" max="100" value="75"><span id="val${h.id}">75%</span></div></div>`).join('');
function syncHistory(changed){const comp=$('compare').checked;let enabled=historyDefs.filter(h=>$('hist'+h.id).checked);if(comp&&enabled.length>1){const keep=changed&&$('hist'+changed.id).checked?changed:enabled[enabled.length-1];for(const h of enabled)if(h!==keep)$('hist'+h.id).checked=false;enabled=[keep]}
for(const h of historyDefs){h.pane.style.clip='';const on=$('hist'+h.id).checked;if(on&&!map.hasLayer(h.layer))h.layer.addTo(map);if(!on&&map.hasLayer(h.layer))map.removeLayer(h.layer);h.layer.setOpacity(comp&&on?1:h.opacity);$('op'+h.id).disabled=comp&&on;}$('swipeUI').hidden=!(comp&&enabled.length);$('compareHint').textContent=comp?(enabled.length?'拖動分隔線，左歷史、右現代。':'請先勾選一張歷史地圖。'):'可疊加歷史地圖並調節透明度。';applyClip()}
function applyClip(){const value=Number($('swipe').value),on=$('compare').checked;const sz=map.getSize();const p=map.containerPointToLayerPoint([sz.x*value/100,sz.y]);const origin=map.containerPointToLayerPoint([0,0]);$('swipeLine').style.left=value+'%';for(const h of historyDefs)h.pane.style.clip=on&&map.hasLayer(h.layer)?`rect(${origin.y-5000}px,${p.x}px,${p.y+5000}px,${origin.x-5000}px)`:'';}
for(const h of historyDefs){$('hist'+h.id).onchange=()=>syncHistory(h);$('op'+h.id).oninput=e=>{h.opacity=Number(e.target.value)/100;$('val'+h.id).textContent=e.target.value+'%';h.layer.setOpacity(h.opacity)}}$('compare').onchange=()=>syncHistory();$('swipe').oninput=applyClip;map.on('move zoom zoomend resize',applyClip);

function invalidate(){requestAnimationFrame(()=>{map.invalidateSize({pan:false});alignLegend();queuePinLayout();applyClip();if(activePlace&&map.hasLayer(placePopup)){sizePopup();fitTitles(placePopup.getElement());placePopup.update();requestAnimationFrame(fitPopup)}if($('detail').open)fitTitles($('detailContent'));if(miniMap)miniMap.invalidateSize({pan:false})})}function closeSearch(){$('explore').classList.add('searchclosed');$('searchPanel').hidden=true;$('openSearch').hidden=false;invalidate()}function openSearch(){$('explore').classList.remove('searchclosed');$('searchPanel').hidden=false;$('openSearch').hidden=true;if(innerWidth<=760)closeLayers();invalidate()}function closeLayers(){$('explore').classList.add('layersclosed');$('layerPanel').hidden=true;$('openLayers').hidden=false;invalidate()}function openLayers(){$('explore').classList.remove('layersclosed');$('layerPanel').hidden=false;$('openLayers').hidden=true;if(innerWidth<=760)closeSearch();invalidate()}
$('closeSearch').onclick=closeSearch;$('openSearch').onclick=openSearch;$('openLayers').onclick=openLayers;$('closeLayers').onclick=closeLayers;$('reset').onclick=()=>{exitClusterFocus();priorView=null;map.closePopup();map.stop();resetView()};let full=false, panelState=[],fullPrior=null;$('fullMap').onclick=()=>{full=!full;if(full){fullPrior={center:map.getCenter(),zoom:map.getZoom()};panelState=[$('searchPanel').hidden,$('layerPanel').hidden];closeSearch();closeLayers();document.body.classList.add('fullmap')}else{document.body.classList.remove('fullmap');if(!panelState[0])openSearch();if(!panelState[1])openLayers()}$('fullMap').textContent=full?'⛶　退出全景':'⛶　全景模式';$('fullMap').setAttribute('aria-pressed',String(full));requestAnimationFrame(()=>{map.invalidateSize({pan:false});if(full)resetView();else if(fullPrior){map.setView(fullPrior.center,fullPrior.zoom,{animate:false});fullPrior=null}})};
all('.nav button').forEach(b=>b.onclick=()=>{all('.nav button').forEach(x=>x.removeAttribute('aria-current'));b.setAttribute('aria-current','page');for(const sec of all('main>section'))sec.hidden=sec.id!==b.dataset.page;$('legend').hidden=b.dataset.page!=='explore';if(b.dataset.page==='explore'){invalidate();returnFromAnalysis();}if(b.dataset.page==='analysis'){const fr=document.querySelector('#analysis iframe');const ping=()=>{fr?.contentWindow?.postMessage({type:'HAUNT_RESIZE'},'*');syncAnalysisReturn();};requestAnimationFrame(ping);setTimeout(ping,120);setTimeout(ping,550)}});document.addEventListener('keydown',e=>{if(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&!$('explore').hidden){e.preventDefault();openSearch();$('query').focus()}});if(innerWidth<=760){closeSearch();closeLayers()}let mobile=innerWidth<=760;window.addEventListener('resize',()=>{const now=innerWidth<=760;if(mobile!==now){mobile=now;if(now){closeSearch();closeLayers()}else{openSearch();openLayers()}}invalidate()});
function syncAnalysisReturn(){document.querySelector('#analysis iframe')?.contentWindow?.postMessage({type:'HAUNT_RETURN_STATE',visible:!!analysisReturn},'*')}
window.addEventListener('message',e=>{const fr=document.querySelector('#analysis iframe');if(e.source!==fr?.contentWindow)return;if(e.data?.type==='HAUNT_RETURN_READY')syncAnalysisReturn();if(e.data?.type==='HAUNT_RETURN_STORY'&&analysisReturn&&!$('analysis').hidden)all('.nav button').find(b=>b.dataset.page==='explore')?.click();});
filter();syncHistory();requestAnimationFrame(()=>{map.invalidateSize({pan:false});resetView();alignLegend();queuePinLayout()});

/* Team intro: keep the same entry flow, with the V6 map reset after the animation. */
let introDone=false;
function finishIntro(){if(introDone)return;introDone=true;document.body.classList.add('intro-exit');setTimeout(()=>{document.body.classList.add('intro-done');invalidate()},950);}
if($('intro')){$('skipIntro')?.addEventListener('click',finishIntro);setTimeout(finishIntro,matchMedia('(prefers-reduced-motion: reduce)').matches?350:2650);}
