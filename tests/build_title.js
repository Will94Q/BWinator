// 由 ChatGPT title-kit 的 title-data.js 產生精簡版：拿掉內嵌小貓圖（改用 app 的頭像圖）與副標外框（副標用 HTML 文字）
const fs=require('fs'); global.window={}; require(process.argv[2]); const D=window.BW_TITLE_DATA;
for (const k of Object.keys(D.themes)) D.themes[k].avatar={width:192,height:192,dataUri:'img/'+k+'/avatar-cat.webp'};
for (const k of Object.keys(D.outlines)) if (k.startsWith('tagline')) delete D.outlines[k];
fs.writeFileSync(process.argv[3], '/* BookWalker Planner 標題資料（精簡自 ChatGPT title-kit：小貓改用 app 頭像圖、副標改用 HTML 文字） */\nwindow.BW_TITLE_DATA='+JSON.stringify(D)+';\n');
console.log('bytes', fs.statSync(process.argv[3]).size);
