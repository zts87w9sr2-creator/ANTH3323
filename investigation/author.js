/* ============================================================
   鬼故有跡 · 作者通道 UI
   v2.5.0：教程改十步；作者／遊戲共用的直線聚簇排版與 3:7 顯示維持不變，
           本檔僅同步版本註記，不改作者操作流程。
   作者點節點連線 → 保存 → 寫入 localStorage 並下載 author-data.js

   美利樓已拆成三條問題（n1n1 / n1n2 / n1n3）：
   · 上方可切換「問題 1／2／3／總圖」，逐題查看該題的關係圖並編輯。
   · 編輯某一題時，只會動到該題的節點與連線；儲存時三題答案一併保留，
     並重新產生 author-data.js。
   ============================================================ */
const AUTHOR_ANSWER_STORAGE = 'ghostAuthorNetworkAnswers_v2';

/* 作者通道與遊戲共用同一個畫布座標（像素），x/y 一律以 0–1 正規化儲存。
   作者通道裡節點排在哪裡，遊戲裡就排在哪裡——遊戲不再自行計算分佈。 */
const AUTHOR_CANVAS_W = 1360, AUTHOR_CANVAS_H = 760;   // v2.5.5：畫布向上增高，吃掉原本的留白
const AUTHOR_COLUMNS = [100, 400, 700, 1000, 1290];
/* v2.5.3 放大後，作者覺得圓與字太大，v2.5.5 全部收回 0.9 倍；
   改由「畫布框架」增高、上移來取得空間，而不是把節點撐大。
   遊戲端與作者通道共用同一組常數，兩邊位置仍然 1:1。 */
const NET_LAYOUT_SCALE = 1.19;      // 圓半徑／標籤外框（1.32 × 0.9）
const NET_LAYOUT_SPREAD_X = 1.36;   // 橫向：畫布是寬幅，多往外攤開
const NET_LAYOUT_SPREAD_Y = 1.28;   // 縱向：畫布加高後同步往外攤，吃掉上下留白
const NET_LABEL_DY = 17;         // 標籤換行行距（配合 CSS 字級 22px）
const NET_LABEL_GAP = 15;        // 圓底到標籤第一行
const NET_LABEL_FONT = 22;       // 遊戲端字級（styles.css .net-node text 同步）

function loadAuthorAnswers() {
  try {
    const raw = localStorage.getItem(AUTHOR_ANSWER_STORAGE);
    return raw ? JSON.parse(raw) : {};
  } catch (e) { return {}; }
}
function saveAuthorAnswers(all) {
  localStorage.setItem(AUTHOR_ANSWER_STORAGE, JSON.stringify(all));
}
function authorDownloadData(all) {
  return `/* ============================================================
   鬼故有跡 · 作者通道數據（由作者工具保存時自動產生）
   保存日期：${new Date().toLocaleString('zh-Hant')}
   ============================================================ */
const AUTHOR_NETWORK_ANSWERS = ${JSON.stringify(all, null, 2)};

const AUTHOR_BUILDINGS = ${JSON.stringify(AUTHOR_BUILDINGS, null, 2)};
`;
}
function downloadAuthorData(all) {
  const blob = new Blob([authorDownloadData(all)], { type: 'text/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'author-data.js';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/* AUTHOR_UI.mode：'master' = 總圖；'question' = 編輯某一題 */
const AUTHOR_UI = {
  building: 'murray', mode: 'master', qid: null,
  nodes: [], edges: [], history: [], sel: null, locked: false,
  deletedIds: new Set(), dragging: false, justDragged: false
};
/* v2.5.8：舊 localStorage 不應把新題目／新標題帶回舊版。 */
const AUTHOR_TITLE_OVERRIDES = {
  n1n1:'不同時期的美利樓和美利大廈分別有甚麼傳聞？這些傳聞有甚麼相同之處？',
  n3n3:'華富邨居民有甚麼社區記憶？'
};
/* AUTHOR_NODE_LABEL_OVERRIDES 定義在 game.js（author.js 在其後載入），不要重複宣告。 */

/* 建築物可用的問題清單。
   骨架一律是遊戲資料的三題 id，之後才補上本機／內建檔裡多出來的題目。
   舊版「優先用已保存的 questions」有個坑：作者只存過問題 1 時，
   saved.questions 只有一個 key，問題 2／3 的分頁就整個消失（華富邨即如此）。
   現在不論本機存了幾題，三題分頁都恆常存在。 */
function authorQuestionIds(b) {
  const ids = [];
  const push = q => { if (q && !ids.includes(q)) ids.push(q); };
  if (typeof NIGHTS !== 'undefined') {
    const night = NIGHTS.find(n => n.id === b.night);
    if (night) {
      try { networkQuestionIds(night).forEach(push); } catch (e) { /* 遊戲資料未載入時忽略 */ }
    }
  }
  const saved = loadAuthorAnswers()[b.id];
  if (saved && saved.questions) Object.keys(saved.questions).forEach(push);
  if (typeof AUTHOR_NETWORK_ANSWERS !== 'undefined' && AUTHOR_NETWORK_ANSWERS[b.id]
      && AUTHOR_NETWORK_ANSWERS[b.id].questions) {
    Object.keys(AUTHOR_NETWORK_ANSWERS[b.id].questions).forEach(push);
  }
  return ids;
}
/* 某一題的標題 */
function authorQuestionTitle(b, qid, all) {
  if (AUTHOR_TITLE_OVERRIDES[qid]) return AUTHOR_TITLE_OVERRIDES[qid];
  /* v2.4.8：華富邨第 2 題已改為遊戲內的疊圖地圖任務，作者通道不需連線。 */
  if (b.id === 'wahfu' && qid === 'n3n2') return '亂葬崗範圍 · 疊圖地圖任務（不需連線）';
  const src = (all && all[b.id] && all[b.id].questions && all[b.id].questions[qid])
    || (typeof AUTHOR_NETWORK_ANSWERS !== 'undefined' && AUTHOR_NETWORK_ANSWERS[b.id]
        && AUTHOR_NETWORK_ANSWERS[b.id].questions && AUTHOR_NETWORK_ANSWERS[b.id].questions[qid]);
  if (src && src.title) return src.title;
  if (typeof NIGHTS !== 'undefined') {
    const night = NIGHTS.find(n => n.id === b.night);
    if (night) {
      const col = night.report.find(c => c.steps.some(s => s.id === qid));
      if (col) return col.title;
    }
  }
  return qid;
}

/* 內建 author-data.js 的答案（深拷貝） */
function authorFileAnswer(b) {
  if (typeof AUTHOR_NETWORK_ANSWERS !== 'undefined' && AUTHOR_NETWORK_ANSWERS[b.id]) {
    return JSON.parse(JSON.stringify(AUTHOR_NETWORK_ANSWERS[b.id]));
  }
  return null;
}
/* localStorage 的答案是否「比檔案新」：
   · 檔案有存檔時間而本機沒有 → 本機是舊版，作廢；
   · 兩者都有時間 → 取較新者；
   · 都沒有時間 → 沿用本機（尊重手動保存）。
   這條規則是為了避免：改了 author-data.js 之後，瀏覽器裡舊的
   ghostAuthorNetworkAnswers_v2 仍然默默蓋過新資料（例如第三題還顯示惠柳新）。 */
function authorStoredIsNewer(stored, filed) {
  if (!stored) return false;
  if (!filed) return true;
  const a = Date.parse(stored.savedAt || '') || 0;
  const b = Date.parse(filed.savedAt || '') || 0;
  if (a && b) return a >= b;
  if (b && !a) return false;
  return true;
}
/* 取得建築物的既有答案（較新者優先：本機保存 vs 內建 author-data.js） */
function authorGetAnswer(b) {
  const stored = loadAuthorAnswers()[b.id];
  const filed = authorFileAnswer(b);
  if (stored && authorStoredIsNewer(stored, filed)) return stored;
  if (filed) return filed;
  return stored || null;
}

/* 連線的唯一鍵：兩端 id 排序後串起來，用於去重與退回。 */
function authorEdgeKey(a, b) { return [a, b].sort().join('|'); }

/* 節點分欄基準：五個群組各自一欄，垂直平均分佈。 */
function authorLayoutNodes(building) {
  const out = [];
  const W = AUTHOR_CANVAS_W, H = AUTHOR_CANVAS_H;
  const groups = building.groups || [];
  // 分欄：群組順序固定為 地點／人物／時間／事件／鬼故，缺席的群組不佔欄。
  const colOfGroup = { place: 0, person: 1, time: 2, event: 3, ghost: 4 };
  const present = groups.map(g => colOfGroup[g.id]).filter(v => v != null);
  const used = [...new Set(present)].sort((a, b) => a - b);
  const colX = used.length ? used.map(ci => AUTHOR_COLUMNS[ci]) : [W / 2];
  groups.forEach(g => {
    const gi = Math.max(0, used.indexOf(colOfGroup[g.id]));
    const count = g.nodes.length;
    const step = Math.min(120, (H - 96) / Math.max(count - 1, 1));
    const start = (H - step * (count - 1)) / 2;
    g.nodes.forEach((label, i) => {
      out.push({
        id: `${building.id}-${g.id}-${i}`,
        label,
        group: g.id,
        groupLabel: g.label,
        color: g.color,
        x: (colX[gi] || W / 2) / W,
        y: (start + step * i) / H,
        n: 0,
        ctx: `${g.label} · ${label}`
      });
    });
  });
  return out;
}
/* 節點屬於哪一欄（0–4）：由 id 內含的群組名決定 */
const AUTHOR_GROUP_COL = { place: 0, person: 1, time: 2, event: 3, ghost: 4 };
/* 中文分組名 → 欄位（遊戲裡 data.js 的節點用中文 group，作者通道用英文） */
const AUTHOR_GROUP_NAME_COL = {
  '地點': 0, '地方': 0, 'place': 0,
  '人物機構': 1, '人物／機構': 1, '機構／人物': 1, '人物': 1, '機構': 1, 'person': 1,
  '時間': 2, 'time': 2,
  '事件': 3, 'event': 3,
  '鬼故': 4, '鬼': 4, 'ghost': 4
};
function authorColumnOf(id) {
  // 允許 -x1 這種「作者新增」的序號尾綴
  const m = /(?:^|-)(place|person|time|event|ghost)-x?\d+$/.exec(id);
  return AUTHOR_GROUP_COL[m ? m[1] : 'event'] || 0;
}

/* ============================================================
   authorSolveLayout(ids, edges, radiusOf)
   —— 作者通道與遊戲共用的唯一排版函數。
   1. 節點先按群組分欄（地點／人物／時間／事件／鬼故），同欄垂直平均分佈；
   2. 同欄節點保持最小間距，圓形與標籤不會相撞；
   3. 連線會避開中間欄的節點：若某條線要跨過中間一欄，就把該欄的節點
      上下錯開讓出通路（真的避不開才由線微調），確保線不壓住節點。
   結果是確定性的：同一組 ids／edges 每次都得到同一張圖。
   回傳 Map{ id → {x, y} }，座標為 AUTHOR_CANVAS 像素。
   ============================================================ */
function authorSolveLayout(ids, edges, radiusOf, groupOf, labelOf) {
  const W = AUTHOR_CANVAS_W, H = AUTHOR_CANVAS_H;
  const pos = new Map();
  const n = ids.length;
  if (!n) return pos;
  // 以「作者通道畫的圓 + 標籤高度」作避讓半徑，兩邊視覺一致。
  const baseRad = {};
  // 標籤行數：作者通道與遊戲都把標籤切成每 9 字一行（authorDraw / drawNetwork
  // 同一規則），多行標籤會往下長，同欄節點若只按圓形半徑排距會互相覆蓋。
  const labelLines = {};
  ids.forEach(id => {
    baseRad[id] = Math.max(radiusOf ? radiusOf(id) : 22, 24);
    const txt = (labelOf ? (labelOf(id) || '') : '');
    labelLines[id] = Math.max(1, Math.ceil([...txt].length / 9));
  });
  const colOf = {};
  // 欄位來源：先看節點自帶的 group（地點／人物機構／時間／事件／鬼故），
  // 沒有 group 才由 id 格式推斷（murray-place-0 之類）。
  ids.forEach(id => {
    let c = -1;
    if (groupOf) {
      const g = groupOf(id);
      if (typeof g === 'number' && g >= 0 && g <= 4) c = g;
      else if (typeof g === 'string') {
        const t = AUTHOR_GROUP_NAME_COL[g];
        if (t !== undefined) c = t;
      }
    }
    if (c < 0) c = authorColumnOf(id);
    colOf[id] = c;
  });
  const colX = AUTHOR_COLUMNS;

  /* ── 標籤與圓形的實際幾何常數（game.js drawNetwork / author.js authorDraw）──
     標籤第一行基線在「圓心 + r + 13」，每多一行再往下 15 px，文字下緣再加約 4 px。
     因此上方節點 a 的標籤下緣要落在下方節點 b 的圓上緣之下，
     兩者圓心距必須 ≥ r_a + r_b + 17 + (L_a-1)*15。 */
  const LABEL_DY = 13, LINE_H = 15, TEXT_BOTTOM = 4;

  /* 一欄要放下 k 個節點，需要的總高度：
       上下各留 PAD，再加 k 顆圓（2r）＋ (k-1) 段間距。
     當某欄節點很多（例如高街總圖的事件欄有 10 個），固定半徑會超出畫布，
     這裡就自動縮小半徑直到放得下。 */
  const PAD_Y = 48, TOP = PAD_Y;
  const byCol = [[], [], [], [], []];
  ids.forEach(id => byCol[colOf[id]].push(id));

  /* 每欄的底界要留出「最下面那個節點的標籤」的高度，
     否則多行標籤（例如「官員回憶（1974）」兩行）會掉出畫布外。 */
  const colBot = byCol.map(list => {
    const maxLines = list.reduce((m, id) => Math.max(m, labelLines[id]), 1);
    // 這是「圓心」的底界：圓心再往下，圓的下緣＋標籤就會掉出畫布。
    // 半徑此時還沒定，先用半徑 0 估；真正的底界在算完 rad 之後由 botOfNode 修正。
    return H - PAD_Y - (maxLines - 1) * LINE_H - TEXT_BOTTOM;
  });
  // 欄位底界（給 colNeeded / 初始分佈用）：把半徑也算進去，確保最下面一顆
  // 連同它的標籤一起留在畫布內。
  const colBotWithRad = ci => {
    const list = byCol[ci];
    if (!list || !list.length) return H - PAD_Y;
    const maxR = list.reduce((m, id) => Math.max(m, rad[id] || 0), 0);
    const maxLines = list.reduce((m, id) => Math.max(m, labelLines[id]), 1);
    return H - PAD_Y - maxR - (maxLines - 1) * LINE_H - TEXT_BOTTOM;
  };

  // 先求每欄在半徑 r 下所需的高度
  function colNeeded(list, r) {
    if (!list.length) return 0;
    let need = 2 * r;
    for (let k = 0; k < list.length - 1; k++) {
      const a = list[k], b = list[k + 1];
      need += r + r + LABEL_DY + TEXT_BOTTOM + (labelLines[a] - 1) * LINE_H;
    }
    return need;
  }
  // 某一欄的底界（該欄最下方節點的圓＋標籤要留得住）
  const botOf = ci => (colBot[ci] === undefined ? H - PAD_Y : colBot[ci]);
  /* 每個節點自己的底界：它的標籤有幾行，就要留幾行的位置。
     欄位底界是用「該欄最高的標籤」算出來的，若把這個底界套到所有節點上，
     標籤較短的節點會被壓到畫布外——所以節點用屬於自己的底界。 */
  /* 每個節點自己的底界（延遲求值，等半徑算出來才準）。
     ① 欄位底界是用「該欄最高的標籤」算出來的，標籤較短的節點可以再往下走；
     ② 但圓的下緣＋自己的標籤一定要留在畫布內。 */
  const botOfNode = id => {
    const ci = colOf[id];
    const colBotCi = colBot[ci] === undefined ? H - PAD_Y : colBot[ci];
    const maxLines = byCol[ci].reduce((m, x) => Math.max(m, labelLines[x]), 1);
    const r = rad[id] || 0;
    const labelH = LABEL_DY + (labelLines[id] - 1) * LINE_H + TEXT_BOTTOM;
    const byRadius = H - PAD_Y - r - labelH;
    // 欄位底界已含半徑 → 標籤較短的節點可以多讓出 (maxLines-自己的行數) 行
    return Math.min(colBotCi + (maxLines - labelLines[id]) * LINE_H, byRadius);
  };

  // 依「最擁擠的一欄」決定整體半徑（各欄共用同一個視覺大小）
  let rScale = 1;
  byCol.forEach((list, ci) => {
    if (list.length < 2) return;
    // 用 24 為基準估算，若超出可用高度就等比縮小
    let r = 24;
    for (let iter = 0; iter < 24; iter++) {
      // 這一欄要放得下：k 顆圓＋段間距＋最下面那顆的標籤
      const maxLines = list.reduce((m, id) => Math.max(m, labelLines[id]), 1);
      const avail = (H - PAD_Y - r - (maxLines - 1) * LINE_H - TEXT_BOTTOM) - TOP;
      if (colNeeded(list, r) <= avail) break;
      r -= 0.5;
      if (r < 11) { r = 11; break; }
    }
    rScale = Math.min(rScale, r / 24);
  });
  const rad = {};
  ids.forEach(id => { rad[id] = Math.max(11, Math.round(baseRad[id] * rScale)); });
  // 半徑定下來後，欄位底界要重算（把圓的下緣也算進去）
  byCol.forEach((list, ci) => {
    if (!list.length) return;
    const maxR = list.reduce((m, id) => Math.max(m, rad[id] || 0), 0);
    const maxLines = list.reduce((m, id) => Math.max(m, labelLines[id]), 1);
    colBot[ci] = H - PAD_Y - maxR - (maxLines - 1) * LINE_H - TEXT_BOTTOM;
  });

  // 1) 分欄初始位置：每欄平均分佈在畫布上
  byCol.forEach((list, ci) => {
    if (!list.length) return;
    const span = botOf(ci) - TOP;
    const step = list.length > 1 ? Math.min(150, span / (list.length - 1)) : 0;
    const start = TOP + (span - step * (list.length - 1)) / 2;
    list.forEach((id, k) => pos.set(id, { x: colX[ci], y: start + step * k }));
  });

  const edgeList = (edges || []).filter(([a, b]) => pos.has(a) && pos.has(b) && a !== b);

  /* 某條線跨過的第 k 欄節點（不含兩端），回傳 [{col, yAt}]
     連「同一欄內」的節點也要算：線從某節點出發往斜下方走時，
     會掃過自己那一欄的其他節點（例：青山→考證研究 會壓到 發展局）。 */
  function blockers(a, b) {
    const pa = pos.get(a), pb = pos.get(b);
    const ca = colOf[a], cb = colOf[b];
    const out = [];
    const dir = Math.sign(cb - ca);
    if (Math.abs(ca - cb) >= 2) {
      for (let c = ca + dir; c !== cb; c += dir) {
        const t = (colX[c] - pa.x) / (pb.x - pa.x);
        if (t <= 0.02 || t >= 0.98) continue;
        const yAt = pa.y + (pb.y - pa.y) * t;
        out.push({ col: c, yAt });
      }
    }
    /* 同欄且幾乎垂直的線（兩端在同一欄、y 差很多）：
       這條線會直接穿過中間的節點，必須把中間那些節點都算出來。 */
    if (ca === cb) {
      const yLo = Math.min(pa.y, pb.y), yHi = Math.max(pa.y, pb.y);
      (byCol[ca] || []).forEach(id => {
        if (id === a || id === b) return;
        const o = pos.get(id);
        if (o.y <= yLo + 2 || o.y >= yHi - 2) return;
        out.push({ col: ca, yAt: o.y });
      });
      return out;
    }
    // 出發欄與終點欄：線在該欄的垂直範圍內會掃到哪些節點
    [[ca, 0], [cb, 1]].forEach(([c, endIdx]) => {
      const p0 = endIdx === 0 ? pa : pb, p1 = endIdx === 0 ? pb : pa;
      if (Math.abs(p1.x - p0.x) < 1) return;
      const col = byCol[c] || [];
      col.forEach(id => {
        if (id === a || id === b) return;
        const o = pos.get(id);
        const t = (o.x - p0.x) / (p1.x - p0.x);
        if (t <= 0.02 || t >= 0.98) return;
        const yAt = p0.y + (p1.y - p0.y) * t;
        if (Math.abs(o.y - yAt) > rad[id] + 16) return;
        out.push({ col: c, yAt });
      });
    });
    return out;
  }

  // 2) 迭代：同欄排序推開 → 線跨欄時錯開中間欄節點 → 邊界夾住
  for (let pass = 0; pass < 220; pass++) {
    // 2a) 同欄最小間距（先按 y 排序，再逐對推開；並保持在畫布內）
    for (let c = 0; c < 5; c++) {
      const list = byCol[c].slice().sort((i, j) => pos.get(i).y - pos.get(j).y);
      for (let k = 1; k < list.length; k++) {
        const a = list[k - 1], b = list[k];
        /* 同欄兩個節點（a 在上、b 在下）之間要留多少：
           a 的標籤下緣 ＝ a.cy + r_a + LABEL_DY + (L_a-1)*LINE_H + TEXT_BOTTOM
           必須在 b 的圓上緣 ＝ b.cy - r_b 之下，
           所以 gap ≥ r_a + r_b + LABEL_DY + TEXT_BOTTOM + (L_a-1)*LINE_H。
           重點：多行標籤的「第一行」不會往上長——b 的第一行標籤在 b 的圓下方，
           永遠碰不到 a；真正會往上頂的是 a 的最後一行，所以只需計 a 的行數。 */
        const need = rad[a] + rad[b] + LABEL_DY + TEXT_BOTTOM + (labelLines[a] - 1) * LINE_H;
        const gap = pos.get(b).y - pos.get(a).y;
        if (gap < need) {
          const push = (need - gap) / 2;
          pos.get(a).y -= push;
          pos.get(b).y += push;
        }
      }
      /* 夾在界內。
         注意：這一步不能把「讓路」擠出欄位的節點拉回原位，
         否則 2b 的錯開成果會在下一輪被抵銷，線又會壓到節點。
         所以只有「整欄確實超出界外」時才整欄平移，而且只平移必要的量。 */
      const ys = list.map(i => pos.get(i).y);
      if (ys.length) {
        const over = Math.min(...ys) - TOP, under = botOf(c) - Math.max(...ys);
        if (over < 0) list.forEach(i => { pos.get(i).y -= over; });
        else if (under < 0) list.forEach(i => { pos.get(i).y += under; });
      }
    }
    // 2c) 線仍然貼住節點時，微調兩端（只推一點，保持整體欄位感）
    edgeList.forEach(([a, b]) => {
      const pa = pos.get(a), pb = pos.get(b);
      const dx = pb.x - pa.x, dy = pb.y - pa.y;
      const L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      ids.forEach(oid => {
        if (oid === a || oid === b) return;
        const o = pos.get(oid);
        const t = (o.x - pa.x) * ux + (o.y - pa.y) * uy;
        if (t < 10 || t > L - 10) return;
        const gap = Math.abs((o.x - pa.x) * uy - (o.y - pa.y) * ux);
        const clear = rad[oid] + 14;
        if (gap >= clear) return;
        const nx = -uy, ny = ux;
        const sign = ((pa.x - o.x) * nx + (pa.y - o.y) * ny) >= 0 ? 1 : -1;
        const shift = Math.min(16, (clear - gap) * 0.6);
        pa.y += ny * sign * shift; pb.y += ny * sign * shift;
      });
    });
    // 2b) 跨欄連線：讓中間欄的節點讓路
    edgeList.forEach(([a, b]) => {
      blockers(a, b).forEach(({ col, yAt }) => {
        const mid = byCol[col];
        if (!mid.length) return;
        // 找最接近這條線交點、且擋住的節點
        const sorted = mid.slice().sort((i, j) => Math.abs(pos.get(i).y - yAt) - Math.abs(pos.get(j).y - yAt));
        for (const id of sorted) {
          const o = pos.get(id);
          const d = Math.abs(o.y - yAt);
          if (d > rad[id] + 16) break;
          const need = rad[id] + 20;
          // 找出同欄上下最近且不擋路的空位，往那邊推
          const up = sorted.filter(v => pos.get(v).y < o.y - 1).map(v => pos.get(v));
          const dn = sorted.filter(v => pos.get(v).y > o.y + 1).map(v => pos.get(v));
          const upLimit = up.length ? up.reduce((m, p) => Math.max(m, p.y), -1e9) : TOP - rad[id];
          const dnLimit = dn.length ? dn.reduce((m, p) => Math.min(m, p.y), 1e9) : botOf(col) + rad[id];
          const roomUp = o.y - (upLimit === -1e9 ? o.y - 999 : upLimit);
          const roomDn = (dnLimit === 1e9 ? o.y + 999 : dnLimit) - o.y;
          const targetUp = yAt - need, targetDn = yAt + need;
          const canUp = roomUp > 1e9 / 2 ? true : (o.y - need >= upLimit + rad[id] + 26);
          const canDn = roomDn > 1e9 / 2 ? true : (o.y + need <= dnLimit - rad[id] - 26);
          if (canUp && (!canDn || Math.abs(targetUp - o.y) <= Math.abs(targetDn - o.y))) {
            o.y = Math.min(o.y, targetUp);
          } else if (canDn) {
            o.y = Math.max(o.y, targetDn);
          }
        }
      });
    });
    // 2b-2) 讓路後再整理一次同欄間距，避免剛剛的微調造成重疊
    for (let c = 0; c < 5; c++) {
      const list = byCol[c].slice().sort((i, j) => pos.get(i).y - pos.get(j).y);
      for (let k = 1; k < list.length; k++) {
        const a = list[k - 1], b = list[k];
        const need = rad[a] + rad[b] + LABEL_DY + TEXT_BOTTOM + (labelLines[a] - 1) * LINE_H;
        const gap = pos.get(b).y - pos.get(a).y;
        if (gap < need) {
          const push = (need - gap) / 2;
          pos.get(a).y -= push; pos.get(b).y += push;
        }
      }
    }
    // 2d) 不讓節點漂離原本欄位太遠
    ids.forEach(id => {
      const p = pos.get(id);
      p.x += (colX[colOf[id]] - p.x) * 0.18;
      p.x = Math.max(64, Math.min(W - 64, p.x));
      p.y = Math.max(TOP, Math.min(botOfNode(id), p.y));
    });
  }
  // 最後一輪：硬性解疊（同一欄內不容許圓形重疊）
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let c = 0; c < 5; c++) {
      const list = byCol[c].slice().sort((i, j) => pos.get(i).y - pos.get(j).y);
      for (let k = 1; k < list.length; k++) {
        const a = list[k - 1], b = list[k];
        const need = rad[a] + rad[b] + LABEL_DY + TEXT_BOTTOM + (labelLines[a] - 1) * LINE_H;
        const gap = pos.get(b).y - pos.get(a).y;
        if (gap < need) {
          const push = (need - gap) / 2;
          pos.get(a).y -= push; pos.get(b).y += push; moved = true;
        }
      }
    }
    ids.forEach(id => { const p = pos.get(id); p.y = Math.max(TOP, Math.min(botOfNode(id), p.y)); });
    if (!moved) break;
  }
  // 把半徑一併帶出：節點一多，畫布放不下時半徑會自動縮小，
  // 绘制端必須用同一個數值，否則圓形與標籤會錯位。
  pos.radii = rad;
  return pos;
}

/* ============================================================
   作者自加節點（author-data.js 的 extraNodes / extraQuestions）
   —— 不寫進 AUTHOR_BUILDINGS.groups（那份是「作者原本的五組清單」，
      不動它），而是另存一層，跟連線一起由作者通道維護。
   extraNodes：總圖新增的節點；extraQuestions[qid]：只出現在某一題的節點。
   這兩層都會併進節點池，讓作者通道與遊戲都看得到。
   ============================================================ */
const AUTHOR_EXTRA_GROUP = {
  place: { label: '地點', color: '#6fb7c9' },
  person: { label: '機構／人物', color: '#7fb8d8' },
  time: { label: '時間', color: '#e0c05f' },
  event: { label: '事件', color: '#e08a5f' },
  ghost: { label: '鬼故', color: '#cf8ee0' }
};
/* 新增節點的 id：<building>-<group>-x<n>，避免與原本的 -0… 撞號 */
function authorNewNodeId(b, group) {
  const ans = authorGetAnswer(b) || {};
  const used = new Set([].concat(ans.nodes || [], ans.extraNodes || []).map(n => n.id));
  Object.values(ans.extraQuestions || {}).forEach(list => (list || []).forEach(n => used.add(n.id)));
  let i = 1;
  while (used.has(`${b.id}-${group}-x${i}`)) i++;
  return `${b.id}-${group}-x${i}`;
}
/* 目前這張圖要顯示哪些「可加」節點：
   總圖 → extraNodes；某題 → extraNodes + 該題專屬的 extraQuestions[qid] */
function authorExtraFor(qid) {
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  if (!b) return [];
  const ans = authorGetAnswer(b) || {};
  const list = (ans.extraNodes || []).slice();
  if (qid && ans.extraQuestions && ans.extraQuestions[qid]) list.push(...ans.extraQuestions[qid]);
  return list.map(n => ({ ...n }));
}
/* 用題目／總圖的節點清單為底，把 extra 節點補進去（位置沿用 extra 的） */
function authorMergeExtras(nodes, extra) {
  const have = new Set(nodes.map(n => n.id));
  const out = nodes.slice();
  extra.forEach(n => {
    const found = out.find(x => x.id === n.id);
    if (found) { if (n.ctx) found.ctx = found.ctx || n.ctx; return; }
    if (!have.has(n.id)) { have.add(n.id); out.push({ ...n }); }
  });
  return out;
}

/* ============================================================
   共用的連線避讓：算出一條線為了避開中間節點，該往哪邊彎、彎多少。
   作者通道與遊戲都用這一個函數，兩邊畫出來的線才會一樣。
   ============================================================ */
/* nodes: [{id,x,y,r}]（像素座標）；rad(id) 取半徑。
   回傳 {mx, my}：控制點要往哪個方向偏、偏多少。
   判斷方式：把線段切成 40 段取樣，每個擋路節點都算它到「折線」的最短距離；
   若有節點太靠近，就往該節點的另一側推。 */
function authorEdgeDetour(nodes, a, b, radOf) {
  const pa = nodes.find(n => n.id === a), pb = nodes.find(n => n.id === b);
  if (!pa || !pb) return { mx: 0, my: 0 };
  const dx = pb.x - pa.x, dy = pb.y - pa.y;
  const L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  /* 收集所有擋路的節點：分別記錄它們在線的哪一側、需要讓多寬。
     一條線可能同時被左右兩側的節點夾住，所以兩邊都要算，取較大的。 */
  const sides = { 1: 0, '-1': 0 };
  let any = false;
  nodes.forEach(o => {
    if (o.id === a || o.id === b) return;
    const t = (o.x - pa.x) * ux + (o.y - pa.y) * uy;
    /* t 的有效範圍：只要節點落在線段的投影內就算擋路。
       原本設 12～L-12 是怕「差一點在線外」的節點被算進來，
       但這樣會漏掉貼近端點的節點（例：屋宇署ASD 在 400,64 附近）。 */
    if (t < -2 || t > L + 2) return;
    const gap = Math.abs((o.x - pa.x) * uy - (o.y - pa.y) * ux);
    const clear = (radOf ? radOf(o.id) : (o.r || 16)) + 15;
    if (gap >= clear) return;
    /* 節點在線的哪一側 → 線要往「反方向」彎才會離開它。
       cross = (節點 - 起點) × 垂直方向；為正表示節點在左側，
       所以要往右側彎 → 取 -1。 */
    const cross = (o.x - pa.x) * (-uy) - (o.y - pa.y) * ux;
    const side = cross >= 0 ? -1 : 1;
    /* 二次貝茲曲線在靠近端點時幾乎不受控制點影響，
       所以擋路節點離端點越近，需要的避讓量越大。 */
    const near = Math.min(t, L - t) / L;   // 0 = 在端點上, 0.5 = 正中間
    const boost = near < 0.5 ? (1 + (0.5 - near) * 6) : 1;
    const need = (clear - gap) * boost;
    if (need > sides[side]) sides[side] = need;
    any = true;
  });
  if (!any) return { mx: 0, my: 0 };
  const worst = Math.max(sides[1], sides[-1]);
  /* 偏移方向 = 垂直於線：side=+1 → (-uy, ux)；side=-1 → (uy, -ux)。
     主要往「讓得比較多」的那一側彎。 */
  const dirX = -uy * (sides[1] >= sides[-1] ? 1 : -1);
  const dirY = ux * (sides[1] >= sides[-1] ? 1 : -1);

  /* 取樣驗證：把二次貝茲曲線畫出來後沿曲線取樣，確認沒有節點被壓到。
     這樣才能保證「畫出來的線真的避開節點」，而不是靠估算。
     重要：加大偏移量時必須同時檢查畫布邊界——否則會一路把線推出畫面。
     注意只檢查「曲線上的取樣點」是否在畫布內，不要檢查控制點：
     一條近水平的線，控制點偏 100px 時曲線本身仍在畫布內。 */
  const midX = (pa.x + pb.x) / 2, midY = (pa.y + pb.y) / 2;
  const MARGIN = 6;
  const inCanvas = pt => pt.x >= MARGIN && pt.x <= AUTHOR_CANVAS_W - MARGIN
    && pt.y >= MARGIN && pt.y <= AUTHOR_CANVAS_H - MARGIN;
  const curveOk = (ox, oy) => {
    const ctrlX = midX + ox, ctrlY = midY + oy;
    for (let t = 0.04; t <= 0.96; t += 0.04) {
      const mt = 1 - t;
      const px = mt * mt * pa.x + 2 * mt * t * ctrlX + t * t * pb.x;
      const py = mt * mt * pa.y + 2 * mt * t * ctrlY + t * t * pb.y;
      if (!inCanvas({ x: px, y: py })) return false;
      for (let i = 0; i < nodes.length; i++) {
        const o = nodes[i];
        if (o.id === a || o.id === b) continue;
        const rr = (radOf ? radOf(o.id) : (o.r || 16)) + 8;
        if (Math.hypot(o.x - px, o.y - py) < rr) return false;
      }
    }
    return true;
  };
  let best = null;
  [1, -1].forEach(sign => {
    if (best) return;
    let mag = worst * 2.2;
    for (let iter = 0; iter < 8; iter++) {
      if (curveOk(dirX * sign * mag, dirY * sign * mag)) {
        best = { mx: dirX * sign * mag, my: dirY * sign * mag };
        return;
      }
      mag *= 1.45;
    }
  });
  /* 兩邊都試不出乾淨的曲線（通常是超長斜線要橫跨五個密集欄位）：
     退回最小的讓讓量，寧可略壓到節點，也不要讓線跑出畫布。
     這只會發生在作者通道的總圖；遊戲內每題的線都短得多，不受影響。 */
  if (!best) best = { mx: dirX * worst * 2.2, my: dirY * worst * 2.2 };
  return best;
}

/* ============================================================
   題目圖專用排版：依「連線數」排出「核心 → 外圍」的放射狀網絡。
   越多連線的節點，圓越大、越靠近畫面中央；沒有連線的排到最外圈。
   作者通道的問題分頁與遊戲內的題目圖都呼叫這一個函數，用同一組插槽，
   所以同一個節點在兩邊的位置完全一致（遊戲只是少畫了沒連線的節點）。
   總圖仍用五欄排版（authorSolveLayout），方便逐欄編輯。
   ============================================================ */
function authorSolveRadial(ids, edges, labelOf, groupOf) {
  const W = AUTHOR_CANVAS_W, H = AUTHOR_CANVAS_H;
  const pos = new Map();
  if (!ids || !ids.length) { pos.radii = {}; return pos; }
  const have = new Set(ids);
  const deg = {};
  ids.forEach(id => { deg[id] = 0; });
  (edges || []).forEach(e => {
    const a = e[0], b = e[1];
    if (have.has(a) && have.has(b)) { deg[a]++; deg[b]++; }
  });
  const maxDeg = Math.max(1, ...ids.map(id => deg[id]));

  /* 題目主角（地點）不該被一個「年份」節點比下去：美利樓第一題裡
     1963 連了最多線，但整題問的是兩幢樓，所以地點節點額外放大，
     年份／時間節點則縮小。連線數仍是主軸，群組只做語意微調。 */
  const SIZE_BONUS = { place: 8, person: 3, time: -7, event: 0, ghost: 0 };
  const SORT_BONUS = { place: 2.5, person: 0.5, time: -1, event: 0, ghost: 0 };
  const catOf = id => {
    const g = groupOf ? String(groupOf(id) || '') : '';
    if (/^(地點|地方|place)$/i.test(g)) return 'place';
    if (/^(人物機構|人物／機構|機構／人物|人物|機構|person)$/i.test(g)) return 'person';
    if (/^(時間|time)$/i.test(g)) return 'time';
    if (/^(事件|event|鬼故|鬼|ghost)$/i.test(g)) return 'event';
    return 'event';
  };
  const cat = {};
  ids.forEach(id => { cat[id] = catOf(id); });

  // 圓半徑：連線越多越大，再叠加群組微調（夾在 15–32）
  const radii = {};
  ids.forEach(id => {
    radii[id] = Math.max(15, Math.min(32,
      13 + 17 * Math.sqrt(deg[id] / maxDeg) + (SIZE_BONUS[cat[id]] || 0)));
  });
  // 標籤行數：兩邊統一每 9 字一行
  const lines = {};
  ids.forEach(id => {
    const txt = labelOf ? (labelOf(id) || '') : '';
    lines[id] = Math.max(1, Math.ceil([...txt].length / 9));
  });

  // 同心橢圓插槽，由內到外。橢圓是配合 1360×620 的寬畫布，
  // 圓形的話最外圈會上下出界。
  const cx = W / 2, cy = H / 2 - 8;
  const rings = [
    { count: 1,  rx: 0,   ry: 0,   phase: 0 },
    { count: 6,  rx: 238, ry: 120, phase: -Math.PI / 2 },
    { count: 10, rx: 448, ry: 205, phase: -Math.PI / 2 + Math.PI / 10 },
    { count: 14, rx: 602, ry: 258, phase: -Math.PI / 2 + Math.PI / 14 }
  ];
  const slots = [];
  rings.forEach(r => {
    for (let i = 0; i < r.count; i++) {
      const th = r.phase + (2 * Math.PI * i) / r.count;
      slots.push({ x: cx + r.rx * Math.cos(th), y: cy + r.ry * Math.sin(th) });
    }
  });
  while (slots.length < ids.length) {
    const k = slots.length - 31;
    const th = (2 * Math.PI * k) / 20;
    slots.push({ x: cx + 620 * Math.cos(th), y: cy + 270 * Math.sin(th) });
  }

  // 依「連線數 + 群組微調」排序；同分用 id 排序，確保作者通道與遊戲算出同一位置
  const score = id => deg[id] + (SORT_BONUS[cat[id]] || 0);
  const sorted = ids.slice().sort((a, b) => (score(b) - score(a)) || (a < b ? -1 : a > b ? 1 : 0));
  sorted.forEach((id, i) => {
    const s = slots[i], r = radii[id];
    const labH = 13 + (lines[id] - 1) * 15 + 4;
    const halfW = 58;   // 9 字標籤約 108px 寬，預留左右各 58
    const x = Math.max(halfW, Math.min(W - halfW, s.x));
    const y = Math.max(10 + r, Math.min(H - 10 - r - labH, s.y));
    pos.set(id, { x, y });
  });
  pos.radii = radii;
  return pos;
}

/* ============================================================
   v2.4.7：題目圖改回「相關節點靠在一起」的欄位排版。
   放射狀版面把高連線數節點放正中、連線往四面八方散出去，
   玩家反而看不出哪兩個節點該配對。這裡回到作者截圖那種五欄版面
   （地點／人物／時間／事件／鬼故），但多一步「欄內重心排序」：
   反覆用「連到隔壁欄誰」的平均高度當目標，調整同欄的上下順序，
   讓有連線的節點落在相近高度，線變短、接近水平，配對一眼可見。
   幾何（間距／避讓／標籤／出界）仍全部交給 authorSolveLayout，
   作者通道問題分頁與遊戲呼叫同一個函式，座標 1:1。
   ============================================================ */
function authorColumnFor(id, groupOf) {
  const g = groupOf ? String(groupOf(id) || '') : '';
  if (AUTHOR_GROUP_NAME_COL[g] !== undefined) return AUTHOR_GROUP_NAME_COL[g];
  return authorColumnOf(id);
}

/* 欄內重心排序（barycenter heuristic）：只決定「上下順序」，不算座標。
   左右來回疊代 8 輪，讓跨欄連線兩端盡量落在同一水平帶。
   全程確定性：初始按 id 排序、同分再比 id，重繪不會跳位。 */
function authorProximityOrder(ids, edges, colOf) {
  const byCol = [[], [], [], [], []];
  ids.forEach(id => byCol[colOf[id]].push(id));
  const idOrder = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  byCol.forEach(list => list.sort(idOrder));
  const adj = new Map(ids.map(id => [id, []]));
  (edges || []).forEach(([a, b]) => {
    if (a !== b && adj.has(a) && adj.has(b)) { adj.get(a).push(b); adj.get(b).push(a); }
  });
  const rank = new Map();
  const refresh = () => byCol.forEach(list =>
    list.forEach((id, i) => rank.set(id, list.length > 1 ? i / (list.length - 1) : 0.5)));
  refresh();
  for (let pass = 0; pass < 8; pass++) {
    const cols = pass % 2 === 0 ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
    cols.forEach(c => {
      const list = byCol[c];
      if (list.length < 2) return;
      const score = new Map();
      list.forEach(id => {
        const ns = adj.get(id).filter(v => colOf[v] !== c);
        score.set(id, ns.length
          ? ns.reduce((s, v) => s + (rank.get(v) === undefined ? 0.5 : rank.get(v)), 0) / ns.length
          : rank.get(id));
      });
      list.sort((a, b) => (score.get(a) - score.get(b)) || idOrder(a, b));
      refresh();
    });
  }
  return byCol.flat();
}

function authorSolveProximity(ids, edges, labelOf, groupOf) {
  const empty = new Map(); empty.radii = {};
  if (!ids || !ids.length) return empty;
  const colOf = {};
  ids.forEach(id => { colOf[id] = authorColumnFor(id, groupOf); });
  const ordered = authorProximityOrder(ids, edges, colOf);
  /* 半徑沿用 v2.4.6 的語意：連線數為主軸，地點額外放大、時間縮小。
     把這些數值當 radiusOf 交進排版器，欄內間距才會用真正的圓大小去算。 */
  const have = new Set(ids), deg = {};
  ids.forEach(id => { deg[id] = 0; });
  (edges || []).forEach(([a, b]) => {
    if (have.has(a) && have.has(b) && a !== b) { deg[a]++; deg[b]++; }
  });
  const maxDeg = Math.max(1, ...ids.map(id => deg[id]));
  const SIZE_BONUS = { place: 7, person: 3, time: -4, event: 0 };
  const catOf = id => ({ 0: 'place', 1: 'person', 2: 'time' })[colOf[id]] || 'event';
  const radiusOf = id => Math.max(15, Math.min(32,
    13 + 17 * Math.sqrt(deg[id] / maxDeg) + (SIZE_BONUS[catOf(id)] || 0)));
  const pos = authorSolveLayout(ordered, edges, radiusOf, id => colOf[id], labelOf);
  if (!pos.radii) pos.radii = {};
  return pos;
}

/* ============================================================
   v2.4.8：題目圖改成「直線・聚簇・核心放大」的放射網絡。
   依作者提供的參考圖：一顆最大的核心放正中，週圍幾顆中等樞紐，
   每個樞紐外圈再散開一圈小節點；相連／同類的聚在一起，連線一律直線。
   連線數決定大小（核心最大、葉節點最小），群組只做小幅語意微調。
   作者通道的問題分頁與遊戲呼叫同一個函式，兩邊座標 1:1。
   ============================================================ */
function authorSolveCluster(ids, edges, labelOf, groupOf) {
  const W = AUTHOR_CANVAS_W, H = AUTHOR_CANVAS_H;
  const pos = new Map(); pos.radii = {};
  if (!ids || !ids.length) return pos;

  const have = new Set(ids), deg = {}, adj = {};
  ids.forEach(id => { deg[id] = 0; adj[id] = []; });
  (edges || []).forEach(([a, b]) => {
    if (a !== b && have.has(a) && have.has(b)) { deg[a]++; deg[b]++; adj[a].push(b); adj[b].push(a); }
  });
  const catOf = id => {
    const g = groupOf ? String(groupOf(id) || '') : '';
    if (/^(地點|地方|place)$/i.test(g)) return 'place';
    if (/^(人物機構|人物／機構|機構／人物|人物|機構|person)$/i.test(g)) return 'person';
    if (/^(時間|time)$/i.test(g)) return 'time';
    if (/^(鬼故|鬼|ghost)$/i.test(g)) return 'ghost';
    return 'event';
  };
  const cat = {}; ids.forEach(id => { cat[id] = catOf(id); });
  const SIZE_BONUS = { place: 4, person: 2, time: -3, event: 0, ghost: -1 };
  const maxDeg = Math.max(1, ...ids.map(id => deg[id]));
  const radii = {};
  ids.forEach(id => {
    radii[id] = Math.max(11, Math.min(38,
      10 + 26 * Math.pow(deg[id] / maxDeg, 0.85) + (SIZE_BONUS[cat[id]] || 0))) * NET_LAYOUT_SCALE;
  });

  // 標籤外框：統一九字換行，算出每個節點實際佔用的矩形（給避撞用）
  const labelLen = id => [...(labelOf ? (labelOf(id) || '') : '')].length;
  const box = {};
  ids.forEach(id => {
    const lines = Math.max(1, Math.ceil(labelLen(id) / 9));
    box[id] = {
      r: radii[id],
      top: radii[id],
      bottom: radii[id] + NET_LABEL_GAP + (lines - 1) * NET_LABEL_DY + 5,
      hw: Math.min(NET_LABEL_FONT * 4.7, (12 + 8 * Math.min(labelLen(id), 9)) * NET_LAYOUT_SCALE)
    };
  });

  // 核心＝連線最多者；樞紐＝其餘連線數 ≥2 的節點。資料很稀疏時補到至少兩顆。
  const idOrder = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  const byDegree = ids.slice().sort((a, b) =>
    (deg[b] - deg[a]) || ((SIZE_BONUS[cat[b]] || 0) - (SIZE_BONUS[cat[a]] || 0)) || idOrder(a, b));
  const core = byDegree[0];
  const leaders = [core];
  byDegree.slice(1).forEach(id => { if (deg[id] >= 2) leaders.push(id); });
  while (leaders.length < Math.min(3, ids.length)) {
    const next = byDegree.find(id => !leaders.includes(id));
    if (!next) break;
    leaders.push(next);
  }
  const isLeader = new Set(leaders);

  /* 其餘節點用多源 BFS 歸到最近的樞紐；完全孤立的節點依類別或角度歸位，
     這樣「相關的聚在一起」是照著連線關係，不是照著 id 隨機分。 */
  const owner = {};
  leaders.forEach(id => { owner[id] = id; });
  let frontier = leaders.slice();
  while (frontier.length) {
    const next = [];
    frontier.forEach(id => {
      adj[id].forEach(v => {
        if (owner[v] !== undefined || isLeader.has(v)) return;
        owner[v] = owner[id]; next.push(v);
      });
    });
    frontier = next;
  }
  /* 完全沒有連線的節點不要全擠到核心：輪流分給各個樞紐，
     讓「無連線」的備選節點也散成數個小群，畫面才不會中央打結。 */
  let orphan = 0;
  ids.forEach(id => {
    if (owner[id] !== undefined) return;
    const sameCat = leaders.find(l => cat[l] === cat[id]);
    owner[id] = (sameCat && orphan % 3 === 0) ? sameCat : leaders[orphan % leaders.length];
    orphan++;
  });

  const cx = W / 2, cy = H / 2 - 10;
  const anchor = {};
  anchor[core] = { x: cx, y: cy };
  const hubs = leaders.filter(id => id !== core);
  const K = Math.max(1, hubs.length);
  /* v2.4.8b：樞紐不要排成「正對面」。原本平均分 2π，兩顆樞紐成 180° 時，
     它們之間的直線會不偏不倚穿過正中央的核心圓（華富邨 Q1 就是這樣）。
     改用黃金角散開，並在 16 個旋轉量裡挑「有連線的樞紐對離核心最遠」的一組。 */
  const linkedHub = (a, b) => (adj[a] && adj[a].includes(b)) || (adj[b] && adj[b].includes(a));
  const hubAt = (i, rot) => {
    const th = -Math.PI / 2 + rot + i * 2.399963229728653;
    return { th, x: cx + 330 * NET_LAYOUT_SPREAD_X * Math.cos(th),
                  y: cy + 182 * NET_LAYOUT_SPREAD_Y * Math.sin(th) };
  };
  let bestRot = 0, bestScore = Infinity;
  for (let s = 0; s < 16; s++) {
    const rot = (2 * Math.PI * s) / 16;
    const pts = hubs.map((id, i) => hubAt(i, rot));
    let score = 0;
    for (let i = 0; i < hubs.length; i++) {
      for (let j = i + 1; j < hubs.length; j++) {
        if (!linkedHub(hubs[i], hubs[j])) continue;
        const p = pts[i], q = pts[j], vx = q.x - p.x, vy = q.y - p.y, L2 = vx * vx + vy * vy;
        if (!L2) continue;
        let t = ((cx - p.x) * vx + (cy - p.y) * vy) / L2; t = Math.max(0, Math.min(1, t));
        const d = Math.hypot(p.x + t * vx - cx, p.y + t * vy - cy);
        score += Math.max(0, radii[core] + 55 - d);
      }
    }
    if (score < bestScore - 0.001) { bestScore = score; bestRot = rot; }
  }
  const hubDir = {};
  hubs.forEach((id, i) => {
    const p = hubAt(i, bestRot);
    anchor[id] = { x: p.x, y: p.y };
    hubDir[id] = { x: Math.cos(p.th), y: Math.sin(p.th) };
  });

  /* 每個樞紐外圈用「向日葵」分層散開：第一圈朝外張成扇形，
     之後每圈繞滿一圈，節點多時也不會疊在同一個位置。 */
  const groups = {};
  ids.forEach(id => { const o = owner[id]; (groups[o] = groups[o] || []).push(id); });
  const PER_RING = 7;
  Object.keys(groups).forEach(o => {
    const leaves = groups[o].filter(id => id !== o).sort(idOrder);
    if (!leaves.length) return;
    const baseAng = o === core ? -Math.PI / 2 : Math.atan2((hubDir[o] || {x:0,y:-1}).y, (hubDir[o] || {x:0,y:-1}).x);
    const ox = anchor[o].x, oy = anchor[o].y;
    leaves.forEach((id, i) => {
      const ring = Math.floor(i / PER_RING);
      const inRing = i % PER_RING;
      const count = Math.min(PER_RING, leaves.length - ring * PER_RING);
      const t = (inRing + 0.5) / count;
      const th = ring === 0 ? baseAng + (t - 0.5) * 2.4 : baseAng + (t - 0.5) * 2 * Math.PI;
      const dist = 104 + ring * 64;
      anchor[id] = { x: ox + dist * NET_LAYOUT_SPREAD_X * Math.cos(th),
                     y: oy + dist * NET_LAYOUT_SPREAD_Y * Math.sin(th) * 0.82 };
    });
  });

  // 初始位置＝錨點；接著做確定性的矩形避撞 + 弱彈簧，保留聚簇形狀
  const px = {}, py = {};
  ids.forEach(id => { px[id] = anchor[id].x; py[id] = anchor[id].y; });
  const clampPos = id => {
    const b = box[id];
    px[id] = Math.max(b.hw + 6, Math.min(W - b.hw - 6, px[id]));
    py[id] = Math.max(b.r + 8, Math.min(H - b.bottom - 8, py[id]));
  };
  ids.forEach(clampPos);
  const order = ids.slice().sort(idOrder);
  /* 兩段式：先帶弱彈簧保住聚簇形狀，再關掉彈簧純粹把重疊推開到底。
     第二段會一直跑到零重疊（或到達上限），避免節點多的題目留下一堆疊字。 */
  const relax = (passes, strength, springs) => {
    for (let pass = 0; pass < passes; pass++) {
      let collisions = 0;
      for (let i = 0; i < order.length; i++) {
        for (let j = i + 1; j < order.length; j++) {
          const a = order[i], b = order[j], ba = box[a], bb = box[b];
          const dx = px[b] - px[a], dy = py[b] - py[a];
          const ox = (ba.hw + bb.hw + 7) - Math.abs(dx);
          if (ox <= 0) continue;
          const need = (dy >= 0 ? ba.bottom + bb.top : bb.bottom + ba.top) + 6;
          const oy = need - Math.abs(dy);
          if (oy <= 0) continue;
          collisions++;
          if (ox < oy) {
            const s = (dx === 0 ? 1 : Math.sign(dx)) * ox * 0.5 * strength;
            px[a] -= s; px[b] += s;
          } else {
            const s = (dy === 0 ? 1 : Math.sign(dy)) * oy * 0.5 * strength;
            py[a] -= s; py[b] += s;
          }
          clampPos(a); clampPos(b);
        }
      }
      if (springs) {
        order.forEach(id => {
          const pull = id === core ? 0.18 : (isLeader.has(id) ? 0.03 : 0.012);
          px[id] += (anchor[id].x - px[id]) * pull;
          py[id] += (anchor[id].y - py[id]) * pull;
          clampPos(id);
        });
      } else if (!collisions) break;
    }
  };
  relax(140, 0.9, true);
  relax(160, 1, false);
  /* 收尾：前兩段會留下幾 px 的切線殘差，這裡一律沿垂直方向硬性推開；
     撞到畫布上下緣時改沿水平推，確保最後是零重疊而不是「差不多」。 */
  for (let pass = 0; pass < 260; pass++) {
    let collisions = 0;
    for (let i = 0; i < order.length; i++) {
      for (let j = i + 1; j < order.length; j++) {
        const a = order[i], b = order[j], ba = box[a], bb = box[b];
        const dx = px[b] - px[a], dy = py[b] - py[a];
        const ox = (ba.hw + bb.hw + 7) - Math.abs(dx);
        if (ox <= 0) continue;
        const need = (dy >= 0 ? ba.bottom + bb.top : bb.bottom + ba.top) + 6;
        const oy = need - Math.abs(dy);
        if (oy <= 0) continue;
        collisions++;
        const sgn = dy === 0 ? 1 : Math.sign(dy);
        const room = sgn > 0
          ? (H - 8 - bb.bottom) - py[b]
          : (py[a] - (8 + ba.r));
        if (room >= oy / 2 + 1) {
          const s = sgn * (oy / 2 + 0.6);
          py[a] -= s; py[b] += s;
        } else {
          const sx = dx === 0 ? 1 : Math.sign(dx);
          const s = sx * (ox / 2 + 0.6);
          px[a] -= s; px[b] += s;
        }
        clampPos(a); clampPos(b);
      }
    }
    if (!collisions) break;
  }
  /* 最後一道保險：極少數卡在畫布邊緣的節點，用固定順序的螺旋候選點找
     最近的一個「完全不撞別人」的位置。確定性、可重現，作者與遊戲一致。 */
  const hitsAt = (id, x, y) => {
    const me = box[id];
    return order.reduce((acc, other) => {
      if (other === id) return acc;
      const o = box[other], dx = px[other] - x, dy = py[other] - y;
      const ox = (me.hw + o.hw + 7) - Math.abs(dx);
      if (ox <= 0) return acc;
      const need = (dy >= 0 ? me.bottom + o.top : o.bottom + me.top) + 6;
      return acc + (need - Math.abs(dy) > 0 ? 1 : 0);
    }, 0);
  };
  const byImportance = order.slice().sort((a, b) => (deg[b] - deg[a]) || idOrder(a, b));
  byImportance.forEach(id => {
    if (hitsAt(id, px[id], py[id]) === 0) return;
    const bx = px[id], by = py[id], b = box[id];
    let found = null;
    for (let r = 24; r <= 560 && !found; r += 18) {
      for (let k = 0; k < 20 && !found; k++) {
        const th = (2 * Math.PI * k) / 20;
        const nx = Math.max(b.hw + 6, Math.min(W - b.hw - 6, bx + r * Math.cos(th)));
        const ny = Math.max(b.r + 8, Math.min(H - b.bottom - 8, by + r * Math.sin(th) * 0.75));
        if (hitsAt(id, nx, ny) === 0) found = { x: nx, y: ny };
      }
    }
    if (found) { px[id] = found.x; py[id] = found.y; }
  });

  /* v2.4.8b：連線一律直線，所以「線穿過非端點節點」會被誤看成另一條關係。
     用最近距離的確定性螺旋候選點，把擋路的節點推到不壓別人、也不被線穿過的位置；
     連線數少的節點先讓路，核心／樞紐盡量留在原位，聚簇形狀才不會散掉。
     位移會改動線段本身，故跑數輪讓其他節點也有機會再讓一次。 */
  const segs = (edges || []).filter(([a, b]) => have.has(a) && have.has(b) && a !== b);
  const edgeHitsAt = (id, x, y) => {
    let n = 0;
    for (let s = 0; s < segs.length; s++) {
      const a = segs[s][0], b = segs[s][1];
      if (id === a || id === b) continue;
      const ax = px[a], ay = py[a], vx = px[b] - ax, vy = py[b] - ay;
      const L2 = vx * vx + vy * vy;
      if (!L2) continue;
      let t = ((x - ax) * vx + (y - ay) * vy) / L2; t = Math.max(0, Math.min(1, t));
      if (Math.hypot(ax + t * vx - x, ay + t * vy - y) < box[id].r + 5) n++;
    }
    return n;
  };
  const bySacrifice = order.slice().sort((a, b) => (deg[a] - deg[b]) || idOrder(a, b));
  for (let round = 0; round < 5; round++) {
    let moved = 0;
    bySacrifice.forEach(id => {
      if (!edgeHitsAt(id, px[id], py[id])) return;
      const b = box[id], bx = px[id], by = py[id];
      let found = null;
      for (let r = 22; r <= 460 && !found; r += 14) {
        for (let k = 0; k < 24 && !found; k++) {
          const th = (2 * Math.PI * k) / 24;
          const nx = Math.max(b.hw + 6, Math.min(W - b.hw - 6, bx + r * Math.cos(th)));
          const ny = Math.max(b.r + 8, Math.min(H - b.bottom - 8, by + r * Math.sin(th) * 0.75));
          if (hitsAt(id, nx, ny) !== 0) continue;
          if (edgeHitsAt(id, nx, ny) === 0) found = { x: nx, y: ny };
        }
      }
      if (found) { px[id] = found.x; py[id] = found.y; moved++; }
    });
    if (!moved) break;
  }
  order.forEach(id => { pos.set(id, { x: +px[id].toFixed(1), y: +py[id].toFixed(1) }); });
  pos.radii = radii;
  return pos;
}

/* 把求解結果換算成 0–1 正規化座標 */
function authorNormalise(pos) {
  const out = new Map();
  pos.forEach((p, id) => out.set(id, {
    x: +(p.x / AUTHOR_CANVAS_W).toFixed(5),
    y: +(p.y / AUTHOR_CANVAS_H).toFixed(5)
  }));
  return out;
}

/* 某一題的節點：以該題已保存的節點為底，補上「作者另外加的節點」 */
function authorNodesForQuestion(b, q) {
  const all = authorLayoutNodes(b);
  const byId = Object.fromEntries(all.map(n => [n.id, n]));
  // 先取已保存的節點（保留作者調過的 ctx 等資料）
  const savedNodes = (q && q.nodes && q.nodes.length) ? q.nodes : all;
  const out = savedNodes.map(n => {
    const base = byId[n.id];
    return { ...(base || {}), ...n, x: n.x != null ? n.x : 0.5, y: n.y != null ? n.y : 0.5 };
  });
  return authorMergeExtras(out, authorExtraFor(AUTHOR_UI.qid));
}

/* 把目前這張圖的節點位置重算一次並寫回 AUTHOR_UI.nodes（連線一改就跟著重排）。
   編輯器與遊戲用同一個函數，所以作者通道看到的位置就是遊戲看到的位置。 */
function authorApplyLayout() {
  const nodes = AUTHOR_UI.nodes;
  if (!nodes.length) return;
  const ids = nodes.map(n => n.id);
  const byIdMap = Object.fromEntries(nodes.map(n => [n.id, n]));
  const labelOf = id => { const n = byIdMap[id]; return n ? (n.label || "") : ""; };
  const groupOf = id => { const n = byIdMap[id]; return n ? (n.group || "") : ""; };
  /* 題目圖：v2.4.8 直線聚簇（核心放大、相關聚在一起）；總圖：維持五欄方便逐欄編輯。
     radial／proximity 兩個舊模式仍保留在檔案裡，把 AUTHOR_QUESTION_LAYOUT 改成
     'radial' 或 'proximity' 即可切回，但遊戲端預設只會走 cluster。 */
  const mode = (typeof AUTHOR_QUESTION_LAYOUT !== 'undefined') ? AUTHOR_QUESTION_LAYOUT : 'cluster';
  const pos = (AUTHOR_UI.mode === 'question')
    ? (mode === 'radial'
        ? authorSolveRadial(ids, AUTHOR_UI.edges, labelOf, groupOf)
        : (mode === 'proximity'
            ? authorSolveProximity(ids, AUTHOR_UI.edges, labelOf, groupOf)
            : authorSolveCluster(ids, AUTHOR_UI.edges, labelOf, groupOf)))
    : authorSolveLayout(ids, AUTHOR_UI.edges, () => 24, null, labelOf);
  nodes.forEach(n => {
    // 作者親手拖過的節點固定在原處；其餘節點仍由共用排版器自動排列。
    if (n.pinned && n.x != null && n.y != null) return;
    const p = pos.get(n.id);
    if (!p) return;
    n.x = +(p.x / AUTHOR_CANVAS_W).toFixed(5);
    n.y = +(p.y / AUTHOR_CANVAS_H).toFixed(5);
  });
  AUTHOR_UI.radii = pos.radii || {};
}
/* 總圖的「預設連線組合」：作者先前存過的三個版本，點一下即可整組套用。
   （三個版本的差異只在總圖連線；三題的節點與連線完全一致，所以隨時可切換。） */
function authorPresetBar(b, saved) {
  const presets = (saved && saved.masterPresets) || (authorFileAnswer(b) || {}).masterPresets;
  if (!presets || !Object.keys(presets).length) return '';
  const cur = (saved && saved.edges) || [];
  const curKey = cur.map(e => authorEdgeKey(e[0], e[1])).sort().join(',');
  const items = Object.keys(presets).map(name => {
    const ps = presets[name];
    const psKey = ps.map(e => authorEdgeKey(e[0], e[1])).sort().join(',');
    const active = psKey === curKey;
    return `<button class="author-preset-btn${active ? ' active' : ''}" data-preset="${name}">${name}<small>${ps.length} 條${active ? '（目前）' : ''}</small></button>`;
  }).join('');
  return `<span class="author-preset-wrap"><span class="author-preset-label">總圖預設：</span>${items}</span>`;
}
function authorRender() {
  const tabs = document.getElementById('author-buildings');
  const body = document.getElementById('author-body');
  if (!tabs || !body) return;
  tabs.innerHTML = Object.values(AUTHOR_BUILDINGS).map(b =>
    `<button class="author-building ${AUTHOR_UI.building === b.id ? 'active' : ''}" data-building="${b.id}" ${b.status === '待製作' ? 'disabled' : ''}>${b.name}<small>${b.status}</small></button>`
  ).join('');
  tabs.querySelectorAll('.author-building:not([disabled])').forEach(b => {
    b.onclick = () => {
      AUTHOR_UI.building = b.dataset.building; AUTHOR_UI.mode = 'master'; AUTHOR_UI.qid = null;
      AUTHOR_UI.deletedIds = new Set(); authorLoadBuilding();
    };
  });

  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  if (!b || b.status === '待製作') {
    body.innerHTML = `<div class="author-empty">${b ? b.note : '尚未選擇建築。'}</div>`;
    return;
  }
  const all = loadAuthorAnswers();
  const saved = authorGetAnswer(b);
  const qids = authorQuestionIds(b);
  const extraCount = (a => ((a && a.extraNodes) || []).length)(saved);
  AUTHOR_UI.locked = !!(saved && saved.questions);

  // 題目切換列
  const modeIsQuestion = AUTHOR_UI.mode === 'question' && AUTHOR_UI.qid && qids.includes(AUTHOR_UI.qid);
  if (!modeIsQuestion && AUTHOR_UI.mode === 'question') { AUTHOR_UI.mode = 'master'; AUTHOR_UI.qid = null; }
  const qbar = qids.length ? `
    <div class="author-qbar">
      <button class="author-qbtn ${AUTHOR_UI.mode === 'master' ? 'active' : ''}" data-mode="master">總圖<small>${(saved && saved.nodes ? saved.nodes.length : authorLayoutNodes(b).length) + extraCount} 節點${extraCount ? '（含新增 ' + extraCount + '）' : ''}</small></button>
      ${qids.map((qid, i) => `
        <button class="author-qbtn ${AUTHOR_UI.mode === 'question' && AUTHOR_UI.qid === qid ? 'active' : ''}" data-qid="${qid}">
          問題 ${i + 1}<small>${authorQuestionTitle(b, qid, all)}</small>
        </button>`).join('')}
    </div>` : '';

  // 載入目前要編輯的資料
  if (modeIsQuestion) {
    const q = (saved && saved.questions && saved.questions[AUTHOR_UI.qid]) || {};
    AUTHOR_UI.nodes = authorNodesForQuestion(b, q);
    AUTHOR_UI.edges = (q.edges || []).map(e => [...e]);
  } else {
    const baseNodes = (saved && saved.nodes && saved.nodes.length) ? saved.nodes.map(n => ({ ...n })) : authorLayoutNodes(b);
    AUTHOR_UI.nodes = authorMergeExtras(baseNodes, authorExtraFor(null));
    AUTHOR_UI.edges = (saved && saved.edges) ? saved.edges.map(e => [...e]) : [];
  }
  /* v2.5.8：只改顯示名稱；id、座標與連線保持不變。 */
  AUTHOR_UI.nodes.forEach(n => {
    if (AUTHOR_NODE_LABEL_OVERRIDES[n.id]) n.label = AUTHOR_NODE_LABEL_OVERRIDES[n.id];
    if (typeof NET_NODE_ANALYSIS !== 'undefined' && NET_NODE_ANALYSIS[n.label] && NET_NODE_ANALYSIS[n.label].meaning) {
      n.ctx = NET_NODE_ANALYSIS[n.label].meaning;
    }
  });
  AUTHOR_UI.history = [];
  AUTHOR_UI.sel = null;
  // 節點位置一律由共用排版函數決定：這裡排成怎樣，遊戲裡就顯示成怎樣。
  authorApplyLayout();

  const isMapTask = b.id === 'wahfu' && AUTHOR_UI.qid === 'n3n2' && modeIsQuestion;
  const modeHint = isMapTask
    ? `第 2 題已改為<b>遊戲內的「亂葬崗範圍」疊圖地圖任務</b>：三張歷史航拍依 HK80 配準疊在 2026 數碼地形圖上，玩家點選屬於雞籠灣墳場的樓宇名稱即可完成。這裡<b>不需要、也不應該建立連線答案</b>；請回到總圖或問題 1／3 編輯。`
    : (modeIsQuestion
    ? `正在編輯<b>問題 ${qids.indexOf(AUTHOR_UI.qid) + 1}</b>：${authorQuestionTitle(b, AUTHOR_UI.qid, all)}。儲存只會更新這一題，總圖與其餘兩題不受影響。`
    : (AUTHOR_UI.locked
      ? '總圖模式：三題答案已分立。切到上面的問題分頁可逐題編輯；此處的儲存只更新總圖連線，不會改動三題答案。'
      : '總圖模式：直接按兩個節點連線，然後儲存成為正式答案。'));

  body.innerHTML = `
    <div class="author-note">${b.note}</div>
    ${qbar}
    <div class="author-mode-hint">${modeHint}</div>
    <div class="author-toolbar">
      <button class="author-btn" id="author-undo">退回上一步</button>
      <button class="author-btn danger" id="author-clear">清除所有連線</button>
      <button class="author-btn danger" id="author-delete-node">刪除選中節點</button>
      <span class="author-add-wrap">
        <button class="author-btn" id="author-add-node">＋ 新增節點</button>
        <select class="author-add-group" id="author-add-group">
          <option value="place">地點</option>
          <option value="person">機構／人物</option>
          <option value="time">時間</option>
          <option value="event">事件</option>
          <option value="ghost">鬼故</option>
        </select>
      </span>
      ${modeIsQuestion ? '' : authorPresetBar(b, saved)}
      <span class="author-count" id="author-count">已連 0 條</span>
    </div>
    <div class="author-stage-wrap">
      <svg id="author-svg" viewBox="0 0 ${AUTHOR_CANVAS_W} ${AUTHOR_CANVAS_H}" preserveAspectRatio="xMidYMid meet">
        <g id="author-edges"></g><g id="author-nodes"></g>
      </svg>
    </div>
    <div class="author-route" id="author-route">
      <div class="author-route-title">${modeIsQuestion
        ? `把本題的連線分派到其他問題（點問題鈕即時寫入；再點一次可移除）`
        : `把連線分派到問題（點問題鈕即時生效；再點一次可移除）`}</div>
      <div class="author-route-list" id="author-route-list">尚未連線，無法分派。</div>
    </div>
    <div class="author-bottom">
      <div class="author-edge-list" id="author-edge-list">尚未連線。</div>
      <div class="author-actions">
        <button class="author-btn primary" id="author-save">${modeIsQuestion ? '保存本題答案' : '保存連線為正式答案'}</button>
        <span class="author-save-hint">${modeIsQuestion
          ? '儲存後會即時在本機生效，並下載 author-data.js（三題答案一併匯出）。'
          : (AUTHOR_UI.locked ? '已拆分為三題；保存只更新總圖連線，三題答案會保留。' : '保存後會立即在本機生效，並下載 author-data.js 以寫入遊戲資料。')}</span>
      </div>
    </div>`;
  document.getElementById('author-undo').onclick = authorUndo;
  document.getElementById('author-clear').onclick = authorClear;
  document.getElementById('author-delete-node').onclick = authorDeleteNode;
  document.getElementById('author-add-node').onclick = () => {
    const sel = document.getElementById('author-add-group');
    authorAddNode(sel ? sel.value : 'place');
  };
  const saveBtn = document.getElementById('author-save');
  saveBtn.onclick = authorSave;
  saveBtn.disabled = false;
  saveBtn.textContent = modeIsQuestion ? '保存本題答案' : '保存連線為正式答案';
  body.querySelectorAll('.author-preset-btn').forEach(btn => {
    btn.onclick = () => authorApplyPreset(btn.dataset.preset);
  });
  body.querySelectorAll('.author-qbtn').forEach(btn => {
    btn.onclick = () => {
      if (btn.dataset.mode === 'master') { AUTHOR_UI.mode = 'master'; AUTHOR_UI.qid = null; }
      else { AUTHOR_UI.mode = 'question'; AUTHOR_UI.qid = btn.dataset.qid; }
      authorRender();
    };
  });
  authorDraw();
}
/* 套用某一組預設連線：直接覆蓋總圖的連線（節點與三題答案不動） */
function authorApplyPreset(name) {
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  if (!b) return;
  const ans = authorGetAnswer(b) || {};
  const presets = ans.masterPresets || (authorFileAnswer(b) || {}).masterPresets;
  const ps = presets && presets[name];
  if (!ps) { toast('找不到這組預設連線', 'ok'); return; }
  AUTHOR_UI.edges = ps.map(e => [...e]);
  AUTHOR_UI.history = [];
  AUTHOR_UI.sel = null;
  authorApplyLayout();
  authorDraw();
  toast(`已套用「${name}」：${ps.length} 條總圖連線（按「保存」寫入 author-data.js）`, 'ok');
}
function authorLoadBuilding() { authorRender(); }
function authorDraw() {
  const eg = document.getElementById('author-edges');
  const ng = document.getElementById('author-nodes');
  if (!eg || !ng) return;
  eg.innerHTML = ''; ng.innerHTML = '';
  const byId = Object.fromEntries(AUTHOR_UI.nodes.map(n => [n.id, n]));
  const radiusOf = id => (AUTHOR_UI.radii && AUTHOR_UI.radii[id]) ? AUTHOR_UI.radii[id] : 22;
  const pixelNodes = AUTHOR_UI.nodes.map(n => ({
    id: n.id, x: n.x * AUTHOR_CANVAS_W, y: n.y * AUTHOR_CANVAS_H, r: radiusOf(n.id)
  }));
  AUTHOR_UI.edges.forEach(([a, b]) => {
    const p1 = byId[a], p2 = byId[b]; if (!p1 || !p2) return;
    const x1 = p1.x * AUTHOR_CANVAS_W, y1 = p1.y * AUTHOR_CANVAS_H;
    const x2 = p2.x * AUTHOR_CANVAS_W, y2 = p2.y * AUTHOR_CANVAS_H;
    /* v2.4.8：題目圖的線一律直的（參考圖那種細直線）；只有總圖仍用避讓曲線，
       方便作者在密集的五欄版面裡逐條分辨連線。 */
    const det = (AUTHOR_UI.mode === 'question') ? { mx: 0, my: 0 }
      : authorEdgeDetour(pixelNodes, a, b, radiusOf);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    if (det.mx || det.my) {
      const mx = (x1 + x2) / 2 + det.mx, my = (y1 + y2) / 2 + det.my;
      path.setAttribute('d', `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`);
    } else {
      path.setAttribute('d', `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`);
    }
    path.setAttribute('class', 'author-edge');
    eg.appendChild(path);
  });
  AUTHOR_UI.nodes.forEach(n => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'author-node' + (AUTHOR_UI.sel === n.id ? ' selected' : ''));
    g.setAttribute('data-group', n.group);
    g.dataset.id = n.id;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    const r = AUTHOR_UI.radii && AUTHOR_UI.radii[n.id] ? AUTHOR_UI.radii[n.id] : 22;
    c.setAttribute('cx', n.x * AUTHOR_CANVAS_W); c.setAttribute('cy', n.y * AUTHOR_CANVAS_H); c.setAttribute('r', r);
    c.style.fill = n.color; c.style.stroke = n.color;
    const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    t.setAttribute('x', n.x * AUTHOR_CANVAS_W); t.setAttribute('y', n.y * AUTHOR_CANVAS_H + r + NET_LABEL_GAP);
    t.setAttribute('text-anchor', 'middle');
    const chars = [...n.label];
    const lines = [];
    for (let i = 0; i < chars.length; i += 9) lines.push(chars.slice(i, i + 9).join(''));
    lines.forEach((line, i) => {
      const span = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
      span.setAttribute('x', n.x * AUTHOR_CANVAS_W);
      span.setAttribute('dy', i === 0 ? 0 : NET_LABEL_DY);
      span.textContent = line;
      t.appendChild(span);
    });
    g.appendChild(c); g.appendChild(t); ng.appendChild(g);
    /* 拖曳節點：連線在 authorDraw() 裡一律依節點 x/y 重畫，所以移動時線會即時跟著走。
       放開後記為 pinned，並寫入保存資料，遊戲端 layoutQuestionNodes() 會沿用這個位置。 */
    g.style.cursor = 'grab';
    g.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      const svg = document.getElementById('author-svg'); if (!svg || !svg.getScreenCTM()) return;
      e.preventDefault(); e.stopPropagation();
      const toSvg = ev => {
        const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
        return p.matrixTransform(svg.getScreenCTM().inverse());
      };
      const start = toSvg(e);
      const ox = n.x * AUTHOR_CANVAS_W - start.x, oy = n.y * AUTHOR_CANVAS_H - start.y;
      const old = { x: n.x, y: n.y, pinned: !!n.pinned };
      let moved = false;
      AUTHOR_UI.dragging = true;
      const move = ev => {
        const p = toSvg(ev);
        n.x = Math.max(0.02, Math.min(0.98, (p.x + ox) / AUTHOR_CANVAS_W));
        n.y = Math.max(0.04, Math.min(0.96, (p.y + oy) / AUTHOR_CANVAS_H));
        n.pinned = true; moved = true;
        authorDraw();
      };
      const up = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
        AUTHOR_UI.dragging = false;
        if (moved) {
          AUTHOR_UI.history.push({ type: 'move', id: n.id, x: old.x, y: old.y, pinned: old.pinned });
          AUTHOR_UI.justDragged = true;
          setTimeout(() => { AUTHOR_UI.justDragged = false; }, 0);
        }
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
    g.onclick = () => {
      if (AUTHOR_UI.justDragged || AUTHOR_UI.dragging) { AUTHOR_UI.justDragged = false; return; }
      authorNodeClick(n.id);
    };
  });
  const count = document.getElementById('author-count');
  if (count) count.textContent = `已連 ${AUTHOR_UI.edges.length} 條`;
  const list = document.getElementById('author-edge-list');
  if (list) {
    const byId2 = Object.fromEntries(AUTHOR_UI.nodes.map(n => [n.id, n]));
    list.innerHTML = AUTHOR_UI.edges.length
      ? AUTHOR_UI.edges.map((e, i) => `<span class="author-edge-chip">${i + 1}. ${byId2[e[0]] ? byId2[e[0]].label : e[0]} — ${byId2[e[1]] ? byId2[e[1]].label : e[1]}</span>`).join('')
      : '尚未連線。';
  }
  authorDrawRoutes();
}

/* ============================================================
   連線分派（作者通道專用，不會出現在遊戲裡）
   總圖與「問題 1／2／3」分頁都有這組按鈕：點「問題 N」就把這條線
   即時寫進那一題的答案（再點一次移除），不必切過去重連一次。
   分派狀態存在 localStorage，按「保存」後一併寫入 author-data.js。
   ============================================================ */
function authorRouteState() {
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  const ans = b ? (authorGetAnswer(b) || {}) : {};
  /* 同一條線可以同時屬於好幾題，所以記錄「每一題有沒有這條線」，
     不能只記一個擁有者（舊寫法 map[key]=qid 會互相覆蓋）。 */
  const map = {};
  Object.keys(ans.questions || {}).forEach(qid => {
    (ans.questions[qid].edges || []).forEach(e => {
      const k = authorEdgeKey(e[0], e[1]);
      (map[k] || (map[k] = [])).push(qid);
    });
  });
  return map;
}
function authorDrawRoutes() {
  const box = document.getElementById('author-route-list');
  if (!box) return;
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  if (!b) return;
  const qids = authorQuestionIds(b);
  /* 分派面板在「總圖」與「問題 1／2／3」分頁都要出現：
     總圖 → 把總圖的連線分派給三題；
     某題 → 該題的連線再分派給其他題（本題那顆按鈕不給按）。 */
  const isQuestion = AUTHOR_UI.mode === 'question' && qids.includes(AUTHOR_UI.qid);
  if (!AUTHOR_UI.edges.length) { box.innerHTML = '尚未連線，無法分派。'; return; }
  const byId = Object.fromEntries(AUTHOR_UI.nodes.map(n => [n.id, n]));
  const state = authorRouteState();
  box.innerHTML = AUTHOR_UI.edges.map((e, i) => {
    const key = authorEdgeKey(e[0], e[1]);
    const owners = state[key] || [];
    const btns = qids.map((qid, qi) => {
      if (isQuestion && qid === AUTHOR_UI.qid) {
        return `<button class="author-route-btn current active" disabled>本題</button>`;
      }
      return `<button class="author-route-btn${owners.includes(qid) ? ' active' : ''}" data-key="${key}" data-qid="${qid}">問題 ${qi + 1}</button>`;
    }).join('');
    const nm = x => byId[x] ? byId[x].label : x;
    return `<div class="author-route-row"><span class="author-route-name">${i + 1}. ${nm(e[0])} — ${nm(e[1])}</span>${btns}</div>`;
  }).join('');
  box.querySelectorAll('.author-route-btn:not([disabled])').forEach(btn => {
    btn.onclick = () => authorRouteEdge(btn.dataset.key, btn.dataset.qid);
  });
}
/* 把目前這張圖的某一條連線指派給某一題：即時寫進該題的 edges（與節點清單） */
function authorRouteEdge(key, qid) {
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  if (!b) return;
  const edge = AUTHOR_UI.edges.find(e => authorEdgeKey(e[0], e[1]) === key);
  if (!edge) return;
  const all = loadAuthorAnswers();
  const baseF = authorFileAnswer(b) || {};
  const stored = all[b.id];
  const useStored = authorStoredIsNewer(stored, baseF);
  const merged = { ...baseF, ...(useStored ? (stored || {}) : {}) };
  const questions = { ...(merged.questions || {}) };
  const q = questions[qid] || { title: authorQuestionTitle(b, qid, all), nodes: [], edges: [] };
  const qNodes = (q.nodes || []).map(n => ({ ...n }));
  const qEdges = (q.edges || []).map(e => [...e]);
  const exists = qEdges.some(e => authorEdgeKey(e[0], e[1]) === key);
  if (exists) {
    // 再點一次 = 從該題移除
    q.edges = qEdges.filter(e => authorEdgeKey(e[0], e[1]) !== key);
    toast('已從該題移除這條連線', 'ok');
  } else {
    q.edges = qEdges.concat([[edge[0], edge[1]]]);
    // 這條線的兩個節點要出現在該題裡（若節點還沒在該題清單）
    [edge[0], edge[1]].forEach(id => {
      if (qNodes.some(n => n.id === id)) return;
      const src = AUTHOR_UI.nodes.find(n => n.id === id);
      if (src) qNodes.push({ ...src });
    });
    toast(`已分派到「問題 ${authorQuestionIds(b).indexOf(qid) + 1}」`, 'ok');
  }
  q.nodes = qNodes;
  questions[qid] = q;
  merged.questions = questions;
  merged.building = b.id; merged.night = b.night;
  merged.savedAt = new Date().toISOString();
  all[b.id] = merged;
  saveAuthorAnswers(all);
  authorDrawRoutes();
}
/* 新增節點：
   · 在總圖按 → 加入 extraNodes（總圖與遊戲都看得到）；
   · 在某一題按 → 加入該題的 extraQuestions[qid]（只出現在這一題）。
   位置先給同欄中段，馬上重排一次。 */
function authorAddNodeTo(qid, group) {
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  if (!b) return;
  const meta = AUTHOR_EXTRA_GROUP[group] || AUTHOR_EXTRA_GROUP.event;
  const label = (prompt('新節點名稱（' + meta.label + '）') || '').trim();
  if (!label) return;
  const ans = authorGetAnswer(b) || {};
  const node = {
    id: authorNewNodeId(b, group),
    label,
    group,
    groupLabel: meta.label,
    color: meta.color,
    x: 0.5, y: 0.5, n: 0, custom: true,
    ctx: `自訂節點：${label}；請補上來源代號與節點意義。`
  };
  // 立即寫進「較新的答案」裡（不動 nodes / questions 的既有內容）
  const all = loadAuthorAnswers();
  const baseF = authorFileAnswer(b) || {};
  const merged = authorStoredIsNewer(all[b.id], baseF) ? { ...baseF, ...(all[b.id] || {}) } : { ...baseF };
  const isQ = !!qid;
  if (isQ) {
    merged.extraQuestions = { ...(merged.extraQuestions || {}) };
    merged.extraQuestions[qid] = [].concat(merged.extraQuestions[qid] || [], [node]);
  } else {
    merged.extraNodes = [].concat(merged.extraNodes || [], [node]);
  }
  merged.building = b.id; merged.night = b.night;
  merged.savedAt = new Date().toISOString();
  all[b.id] = merged;
  saveAuthorAnswers(all);
  // 同步到畫面
  const target = isQ
    ? (merged.extraQuestions[qid] || [])
    : (merged.extraNodes || []);
  AUTHOR_UI.nodes = authorMergeExtras(AUTHOR_UI.nodes, [node]);
  AUTHOR_UI.history.push({ type: 'addnode', id: node.id, qid: isQ ? qid : null });
  authorApplyLayout();
  authorDraw();
  toast(`已新增節點「${label}」到${isQ ? '本題' : '總圖'}；按「保存」才會寫進 author-data.js`, 'ok');
}
function authorAddNode(group) {
  const qid = (AUTHOR_UI.mode === 'question' && AUTHOR_UI.qid) ? AUTHOR_UI.qid : null;
  authorAddNodeTo(qid, group);
}
function authorNodeClick(id) {
  if (AUTHOR_UI.sel === null) { AUTHOR_UI.sel = id; authorDraw(); return; }
  if (AUTHOR_UI.sel === id) { AUTHOR_UI.sel = null; authorDraw(); return; }
  const key = authorEdgeKey(AUTHOR_UI.sel, id);
  if (!AUTHOR_UI.edges.some(e => authorEdgeKey(e[0], e[1]) === key)) {
    AUTHOR_UI.edges.push([AUTHOR_UI.sel, id]);
    AUTHOR_UI.history.push({ type: 'add', key });
  }
  AUTHOR_UI.sel = null;
  authorApplyLayout();
  authorDraw();
}
function authorUndo() {
  const last = AUTHOR_UI.history.pop();
  if (!last) { toast('沒有可退回的連線'); return; }
  if (last.type === 'add') AUTHOR_UI.edges = AUTHOR_UI.edges.filter(e => authorEdgeKey(e[0], e[1]) !== last.key);
  if (last.type === 'clear') AUTHOR_UI.edges = last.edges.map(e => [...e]);
  if (last.type === 'delete-node') {
    AUTHOR_UI.nodes.push({ ...last.node });
    AUTHOR_UI.edges = last.edges.map(e => [...e]);
    AUTHOR_UI.deletedIds.delete(last.node.id);
  }
  if (last.type === 'move') {
    const n = AUTHOR_UI.nodes.find(x => x.id === last.id);
    if (n) { n.x = last.x; n.y = last.y; n.pinned = last.pinned; }
  }
  AUTHOR_UI.sel = null;
  authorApplyLayout();
  authorDraw();
}
function authorClear() {
  if (!AUTHOR_UI.edges.length) { toast('目前沒有連線'); return; }
  AUTHOR_UI.history.push({ type: 'clear', edges: AUTHOR_UI.edges.map(e => [...e]) });
  AUTHOR_UI.edges = [];
  AUTHOR_UI.sel = null;
  authorApplyLayout();
  authorDraw();
  toast('已清除所有連線；可按「退回上一步」還原');
}
/* 刪除節點時，把同一建築物所有答案（總圖、三題、預設連線、新增節點）一併清掉，
   避免只删掉目前畫面、遊戲其他題目還留著完全相同節點。 */
function authorStripDeleted(answer, ids) {
  if (!answer || !ids || !ids.size) return answer;
  const cleanEdges = arr => (arr || []).filter(e => e && !ids.has(e[0]) && !ids.has(e[1]));
  const cleanNodes = arr => (arr || []).filter(n => n && !ids.has(n.id));
  const out = {
    ...answer,
    nodes: cleanNodes(answer.nodes),
    edges: cleanEdges(answer.edges),
    extraNodes: cleanNodes(answer.extraNodes)
  };
  if (answer.questions) {
    out.questions = Object.fromEntries(Object.entries(answer.questions).map(([qid, q]) => [
      qid, { ...q, nodes: cleanNodes(q.nodes), edges: cleanEdges(q.edges) }
    ]));
  }
  if (answer.extraQuestions) {
    out.extraQuestions = Object.fromEntries(Object.entries(answer.extraQuestions).map(([qid, arr]) => [qid, cleanNodes(arr)]));
  }
  if (answer.masterPresets) {
    out.masterPresets = Object.fromEntries(Object.entries(answer.masterPresets).map(([name, arr]) => [name, cleanEdges(arr)]));
  }
  return out;
}
function authorDeleteNode() {
  const id = AUTHOR_UI.sel;
  if (!id) { toast('先點選要刪除的節點'); return; }
  const n = AUTHOR_UI.nodes.find(x => x.id === id);
  if (!n) return;
  AUTHOR_UI.history.push({ type: 'delete-node', node: { ...n }, edges: AUTHOR_UI.edges.map(e => [...e]) });
  AUTHOR_UI.deletedIds.add(id);
  AUTHOR_UI.nodes = AUTHOR_UI.nodes.filter(x => x.id !== id);
  AUTHOR_UI.edges = AUTHOR_UI.edges.filter(e => e[0] !== id && e[1] !== id);
  AUTHOR_UI.sel = null;
  authorApplyLayout(); authorDraw();
  toast(`已刪除節點「${n.label}」；按「退回上一步」可還原`, 'ok');
}
function authorSave() {
  if (!AUTHOR_UI.edges.length) { toast('請先至少連一條線'); return; }
  const b = AUTHOR_BUILDINGS[AUTHOR_UI.building];
  const all = loadAuthorAnswers();
  // 以「較新的答案」為基礎（本機保存或內建 author-data.js），
  // 避免第一次儲存時把既有的三題答案（questions）漏掉，
  // 也避免舊的本機資料蓋過剛更新過的 author-data.js。
  const base = authorStripDeleted(authorGetAnswer(b) || {}, AUTHOR_UI.deletedIds);
  const existing = base;
  const isQuestion = AUTHOR_UI.mode === 'question' && AUTHOR_UI.qid;

  // 節點清單：把「作者另外加的節點」留在正確的層
  //   總圖 → extraNodes；某一題 → extraQuestions[qid]
  // 這樣原本的五組清單（AUTHOR_BUILDINGS.groups）不會被改動，新增的節點可以逐層維護。
  const onStage = AUTHOR_UI.nodes.filter(n => n.custom).map(n => ({ ...n }));

  if (isQuestion) {
    // 只更新這一題；總圖與其餘題目原封不動保留。
    const prev = (existing.questions && existing.questions[AUTHOR_UI.qid]) || {};
    const q = {
      ...prev,
      title: prev.title || authorQuestionTitle(b, AUTHOR_UI.qid, all),
      nodes: AUTHOR_UI.nodes.map(n => ({ ...n })),
      edges: AUTHOR_UI.edges.map(e => [...e])
    };
    const answer = {
      ...existing,
      building: b.id,
      night: b.night,
      savedAt: new Date().toISOString(),
      extraQuestions: { ...(existing.extraQuestions || {}), [AUTHOR_UI.qid]: onStage },
      questions: { ...(existing.questions || {}), [AUTHOR_UI.qid]: q }
    };
    all[b.id] = answer;
    saveAuthorAnswers(all);
    AUTHOR_UI.deletedIds.clear();
    downloadAuthorData(all);
    toast(`已保存「問題 ${authorQuestionIds(b).indexOf(AUTHOR_UI.qid) + 1}」的連線（總圖不變），並已下載 author-data.js`, 'ok');
    return;
  }

  // 總圖模式：保留 questions，只更新總圖（含新增節點）。
  const answer = {
    ...existing,
    building: b.id,
    night: b.night,
    savedAt: new Date().toISOString(),
    extraNodes: onStage,
    nodes: AUTHOR_UI.nodes.map(n => ({ ...n })),
    edges: AUTHOR_UI.edges.map(e => [...e])
  };
  all[b.id] = answer;
  saveAuthorAnswers(all);
  AUTHOR_UI.deletedIds.clear();
  downloadAuthorData(all);
  toast(existing.questions
    ? '已保存總圖連線；三題答案已保留，並已下載 author-data.js'
    : '已保存：連線即時成為本機正式答案，並已下載 author-data.js', 'ok');
}
function initAuthorTool() {
  const btn = document.getElementById('btn-author');
  if (btn) btn.onclick = () => { authorRender(); show('screen-author'); };
  const home = document.getElementById('btn-author-home');
  if (home) home.onclick = () => show('screen-home');
}
document.addEventListener('DOMContentLoaded', initAuthorTool);
