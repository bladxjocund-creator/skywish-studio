// Run with Node.js 18+ from any folder. No dependencies.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file));
const utf=file=>read(file).toString('utf8').replace(/\r\n/g,'\n');
const jpg=key=>'data:image/jpeg;base64,'+read(key+'.jpg').toString('base64');
const map={
  ICON:'data:image/png;base64,'+read('brand.png').toString('base64'),
  ASSETS:JSON.stringify({city:jpg('city'),snow:jpg('snow')}),
  SKY:utf('sky.js'),SCENE:utf('scene.js'),EDITOR:utf('editor.js'),MOVIE:utf('movie.js'),CSS:utf('style.css')
};
const html=utf('index.html').replace(/@([A-Z]+)@/g,(_,k)=>map[k]);
const out=path.join(__dirname,'outputs');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,'焰语.html'),html);
console.log('已生成 outputs/焰语.html');
