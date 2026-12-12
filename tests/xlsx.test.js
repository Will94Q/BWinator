require(process.argv[2]); const X = globalThis.BWXlsx; const fs=require('fs');
X.build([{name:'分帳',rows:[['成員','應付'],['我（買家）',739],['阿凱',398],['特殊<&>"',1.5]]},{name:'書單',rows:[['書名','價格'],['冰之城牆（8）',160]]}]).arrayBuffer().then(b=>{fs.writeFileSync('/tmp/t.xlsx',Buffer.from(b));console.log('written',b.byteLength)});
