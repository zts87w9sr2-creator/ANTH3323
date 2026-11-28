V7 Repaired — 解壓整個 ZIP 到新資料夾，開啟 index.html。不要覆蓋原 GitHub repository。
修復：由組員 ANTH3323(1).zip 恢復缺失的 data，保留 V7 index.html、assets、full_story_readings.js 及其餘現有檔案。排除舊的 2 副本及 .git 歷史。
驗證：主頁本地引用存在；原 GIS、歷史圖、故事、分析資料 SHA-256 一致；Chromium 模擬（inline scripts/styles，未載入外部網絡）Skip 正常、42 則故事、42 筆長文、31 個 marker DOM、四個導航、無 pageerror。環境封鎖 file://，未能直接實測解壓網站或 Safari、真實網絡底圖。
沒有 Push；若正式提交，先 Fetch/Pull 並比較最新組員版本。
