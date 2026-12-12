# 字型來源與製作方式

英文與中文使用以下 Google Fonts 官方倉庫中的 SIL Open Font License 1.1 字型。完整授權文字保留在 `licenses/`。對應來源：

- [DM Serif Display](https://github.com/google/fonts/tree/main/ofl/dmserifdisplay)：A 的 BookWalker Regular、Planner Italic。授權 `licenses/DMSerifDisplay-OFL.txt`。
- [Nunito Sans](https://github.com/google/fonts/tree/main/ofl/nunitosans)：B 的 BookWalker weight820、Planner weight680。授權 `licenses/NunitoSans-OFL.txt`。
- [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope)：C 的 BookWalker weight650、Planner weight450。授權 `licenses/Manrope-OFL.txt`。
- [Noto Sans TC](https://github.com/google/fonts/tree/main/ofl/notosanstc)：中文副標 weight450／550。授權 `licenses/NotoSansTC-OFL.txt`。

製作時以 CoreText 進行實際字形排版，逐字檢查無缺字與字型替補，再轉成向量外框。主標與副標的 SVG 內沒有 `<text>` 或字型下載，因此使用者裝置不需安裝相同字型。原始字型檔未作為執行期相依套件，也未修改或重新命名字型。

書本符號為本次繪製的向量形狀；角色來自先前已交付的同主題頭貼。圖檔命名、精確字形來源、輸出尺寸與配色記錄在 `manifest.json`。
