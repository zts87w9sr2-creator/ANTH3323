港島冥勝 V4（以完整 V3 網站為基礎）

1. 解壓後覆蓋 V3 的 index.html、assets/site.css、assets/site.js。不要替換整個 assets 資料夾。保留 .git、.gitattributes、原來地圖、照片及資料。若組員在相同檔案已有修改，先合併差異；這份更新尚未與遠端最新版本合併。
2. OpenStreetMap 是預設底圖。右側「現代底圖」可選 CARTO Positron。CARTO 現需合法的專案 API key：https://carto.com/basemaps/apikey/ 。若尚未配置，介面會提示輸入並保留 OSM。輸入的 browser key 可暫存該瀏覽器 localStorage（如允許）；若要所有訪客使用，組員應按 CARTO 的條款在 assets/site.js 的 CARTO_PROJECT_KEY 配置可公開使用的瀏覽器底圖 key，而非私人或後端密鑰。CARTO 出現多次圖磚錯誤時自動返回 OSM。
3. 初始視野按香港島範圍 fitBounds，畫面比例不同會露出少量周邊海域/陸地。切換底圖不重設中心或 zoom。
4. Read More 保留「故事記載」標題、正文預設空白；原 stories.js 不變。組員可在各故事物件加 fullText 欄位，網站即顯示（純文字，保留換行）。原故事預覽不變，歷史資料頁的故事簡介也不變。來源仍可展開。
5. 長英文標題自動縮字並使用半形 /，括號改為同行優先；資料來源單三角；位置圖示對齊；較小滑桿圓點；七姊妹舊海岸線加粗、高對比；歷史小地圖移除重複 caption，保留必要 attribution。
6. Popup 自動平移至可見位置（內容過高可滾動）；關閉／點外部回到原視野。Read More 對話框在狹小視窗可內部滾動，右上角固定關閉，支援 Escape。保留全景和圖層控制。
7. 檢查：JS 語法；Chromium 內嵌本地資源及模擬圖磚測試，42/33 計數、底圖切換、故事翻頁、Read More 留白及關閉後中心/zoom 恢復、小視窗關閉、歷史地圖容器及加粗線，無 JS 錯誤。未測真實網絡圖磚、API key、Safari、遠端部署。請先在本機驗收。
8. 不包含大型歷史圖檔；1927 Git LFS 檔案未改。
