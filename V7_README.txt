港島冥勝 V7 Merged
基礎：你上傳的 ANTH3323.zip + V6 Map Update。

完整網站：解壓到新資料夾，開啟 index.html。此版本不含 .git；原本 GitHub Desktop repository 保持不變。
若要提交至 GitHub，先 Fetch/Pull，確認組員沒有更新相同檔案，再將增量包逐檔合併到原本 repository。不要整個替換 assets / data，保留 .git 和 .gitattributes。

保留組員的四個中英導航、進場、分析 iframe、情境遊戲預留頁及 About。地圖採用 V6；42 則原文按 HKI ID 直接加入資料頁，來源在原有收合區，保留分析連動。
原始 GIS、照片、歷史地圖及分析資料均保留。1927/1957 原圖 SHA-256 與上傳原檔一致。原始根目錄 site.js 未修改，HTML 使用 assets/site.js。

驗證：42 則長文與來源 JSON 逐項一致；分析 iframe 及其後頁面原字串一致；所有主頁 script/stylesheet 檔案存在；JS 語法檢查通過。
瀏覽器本機檔案及 HTTP 測試被環境封鎖，未能驗證實際渲染、手勢、CARTO 網絡或實際互動。正式部署前請本機驗收。
