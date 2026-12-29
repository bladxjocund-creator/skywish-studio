'use strict';
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const icons={
 folder:'M3 19V5h7l2 3h9v11z M3 11h18',save:'M4 3h13l4 4v14H3V3h1 M7 3v6h9V3 M7 21v-8h10v8',down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 image:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0',
 plus:'M12 5v14M5 12h14',shield:'M12 2 3 6v6q0 6 9 10 9-4 9-10V6z M8 12l3 3 5-6',
 replay:'M4 4v6h6M4 10a8 8 0 1 1 1 7',expand:'M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5',
 exit:'M8 4v5H3M21 9h-5V4M16 20v-5h5M3 15h5v5',tap:'M5 3l5 17 3-6 6-3zM13 14l6 6M14 5l2-2M18 7h3',
 pen:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1z M14 6l4 4M13 21h8',
 spark:'M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4zM19 2v6M16 5h6',
 timer:'M12 5a8 8 0 1 0 .01 0M10 2h4M12 9v4l3 2M18 7l2-2',close:'M5 5l14 14M5 19 19 5',film:'M3 5h13v14H3zM16 10l5-3v10l-5-3',mail:'M2 5h20v14H2zM2 6l10 7 10-7',
 check:'M4 12l6 6L20 6',play:'M7 4v16l12-8z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',
 heart:'M12 21S2 14 2 8a5.4 5.4 0 0 1 10-2a5.4 5.4 0 0 1 10 2c0 6-10 13-10 13z',
 ring:'M6 6a8.4 8.4 0 1 0 12 12a8.4 8.4 0 1 0-12-12zM19 2v5M16.5 4.5h5',
 bloom:Array.from({length:14},(_,i)=>{const a=i*Math.PI/7,x=Math.cos(a),y=Math.sin(a);return 'M'+(12+4*x)+' '+(12+4*y)+'l'+x*(i%2?5:7)+' '+y*(i%2?5:7)}).join(' ')
};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="'+(['play','pause'].includes(k)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(['heart','ring','bloom'].includes(k)?1.35:1.7)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>';
all('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
const templates=[
 {name:'跨年之夜',en:'NEW YEAR',cfg:{title:'2027',wish:'新年快乐',signature:'凯凯',palette:'gold',shape:'bloom',scene:'city',countdown:true}},
 {name:'心动一刻',en:'FOR YOU',cfg:{title:'小满',wish:'想和你看每一场烟花',signature:'凯凯',palette:'rose',shape:'heart',scene:'city',countdown:false}},
 {name:'生日许愿',en:'BIRTHDAY',cfg:{title:'生日快乐',wish:'愿你的每个愿望都实现',signature:'凯凯',palette:'ice',shape:'ring',scene:'snow',countdown:true}}
];
const colors={gold:['香槟金','linear-gradient(145deg,#fff0bc,#ee984a)'],rose:['樱花粉','linear-gradient(145deg,#ffd1ea,#fb5a99)'],ice:['冰川蓝','linear-gradient(145deg,#aaf8ff,#5388ff)'],rainbow:['缤纷','linear-gradient(125deg,#ffb766,#fe78ad,#a888ff,#4cf1dc)']};
const shapes={bloom:'绽放',heart:'爱心',ring:'星环'}, limits={title:8,wish:20,signature:10};
let cfg={...templates[0].cfg},chosen=0,images={},viewer,toastId,abort,opening=0;
const say=msg=>{clearTimeout(toastId);$('toast').textContent=msg;$('toast').className='show';toastId=setTimeout(()=>$('toast').className='',3200)};
const clean=(value,key)=>Array.from(value.replace(/[\u0000-\u001f\u007f]/gu,'')).slice(0,limits[key]).join('');
const choice=(el,yes)=>el.setAttribute('aria-pressed',yes);
function sync(){
  for(const key of Object.keys(limits)){
    if($(key).value!==cfg[key]) $(key).value=cfg[key];
    $(key).nextElementSibling.textContent=Array.from(cfg[key]).length+'/'+limits[key];
  }
  all('[data-theme]').forEach(e=>choice(e,Number(e.dataset.theme)===chosen));
  for(const k of ['shape','palette','scene'])all('[data-'+k+']').forEach(e=>choice(e,e.dataset[k]===cfg[k]));
  choice($('import'),cfg.scene==='photo');
  $('import').lastElementChild.textContent=cfg.scene==='photo'?'更换个人照片':'使用自己的照片';
  $('countdown').setAttribute('aria-checked',cfg.countdown);
  viewer.seek(5.2);
}
function themeThumb(c){
  const frame=document.createElement('canvas');frame.width=540;frame.height=960;
  paint(frame.getContext('2d'),540,960,5.2,{...c,title:'',wish:'',signature:''},images[c.scene]);
  const thumbnail=document.createElement('canvas');thumbnail.width=800;thumbnail.height=320;
  const g=thumbnail.getContext('2d');
  g.drawImage(frame,0,0,540,334,260,0,540,334);
  const grad=g.createLinearGradient(0,0,800,0);
  const tone=({gold:'#3d281f',rose:'#3a1e34',ice:'#16274a'})[c.palette];
  grad.addColorStop(0,tone);grad.addColorStop(.33,tone);grad.addColorStop(.68,tone+'30');grad.addColorStop(1,tone+'00');
  g.fillStyle=grad;g.fillRect(0,0,800,320);return thumbnail.toDataURL('image/jpeg',.94);
}
async function decode(src){
  const img=new Image();img.src=src;await img.decode();return img;
}
async function init(){
  await Promise.all(['city','snow'].map(async k=>images[k]=await decode(assets[k])));
  let state;
  viewer=player($('canvas'),()=>cfg,()=>images[cfg.scene],(time,playing)=>{
    $('seek').value=time;$('seek').style.setProperty('--pos',time*10+'%');
    $('clock').value='0'+Math.floor(time)+' / 10s';
    if(state!==playing){state=playing;$('play').innerHTML=icon(playing?'pause':'play')}
  },false);
  templates.forEach(({name,en,cfg:preset},i)=>{
    const b=document.createElement('button');b.dataset.theme=i;
    b.innerHTML='<img alt="" src="'+themeThumb(preset)+'"><strong>'+name+'</strong><small>'+en+'</small><span class="badge">'+icon('check')+'</span>';
    b.title='套用模板，会替换文字和效果';
    b.onclick=()=>{opening++;chosen=i;cfg={...preset};sync()};
    $('themes').appendChild(b);
  });
  all('[data-scene]').forEach(b=>{
    b.firstElementChild.style.backgroundImage='url('+assets[b.dataset.scene]+')';
    b.onclick=()=>{opening++;cfg.scene=b.dataset.scene;sync()};
  });
  for(const k of Object.keys(shapes)){
    const b=document.createElement('button');b.dataset.shape=k;b.innerHTML=icon(k)+shapes[k];
    b.onclick=()=>{cfg.shape=k;sync()};$('shapes').appendChild(b);
  }
  for(const [k,[label,col]] of Object.entries(colors)){
    const b=document.createElement('button');b.dataset.palette=k;
    b.innerHTML='<span class="swatch" style="background:'+col+'"></span>'+label;
    b.onclick=()=>{cfg.palette=k;sync()};$('colors').appendChild(b);
  }
  for(const k of Object.keys(limits)){
    const update=()=>{cfg[k]=clean($(k).value,k);sync()};
    $(k).oninput=e=>{if(!e.isComposing)update()};$(k).oncompositionend=update;
  }
  $('play').onclick=()=>viewer.toggle();$('replay').onclick=()=>viewer.seek(0,true);
  $('seek').oninput=e=>viewer.seek(Number(e.target.value));
  $('countdown').onclick=()=>{cfg.countdown=!cfg.countdown;sync();viewer.seek(0,true)};
  $('expand').onclick=async()=>{
    try{await $('card').requestFullscreen()}catch{$('card').classList.add('full')}
    viewer.seek(0,true);
  };
  $('small').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('card').classList.remove('full');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')$('card').classList.remove('full');
    if(e.code==='Space'&&e.target===document.body&&!$('dialog').open){e.preventDefault();viewer.toggle()}
  });
  sync();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)viewer.seek(4.9,true);
}
const filename=()=>('焰语-'+cfg.title.trim().replace(/[\\/:*?"<>|]/g,'_')).replace(/-$/,'');
function save(blob,name){
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.download=name;a.href=url;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}
$('import').onclick=()=>$('photo').click();
$('photo').onchange=async e=>{
  const [file]=e.target.files;if(!file)return;e.target.value='';const id=++opening;
  if(!/^image\/(jpeg|webp|png)$/.test(file.type)||file.size>25*1024**2)return say('请选择 25 MB 以内的 JPG、PNG 或 WebP 图片');
  const url=URL.createObjectURL(file);
  try{
    const pic=await decode(url), c=document.createElement('canvas');
    c.width=1080;c.height=1920;const g=c.getContext('2d'),s=Math.max(1080/pic.width,1920/pic.height);
    g.drawImage(pic,(1080-pic.width*s)/2,(1920-pic.height*s)/2,pic.width*s,pic.height*s);
    const data=c.toDataURL('image/jpeg',.93), photo=await decode(data);
    if(id!==opening)return;
    assets.photo=data;images.photo=photo;cfg.scene='photo';sync();say('照片已居中裁剪，并调暗天空');
  }catch{say('无法读取这张图片，请换一张试试')}finally{URL.revokeObjectURL(url)}
};
$('save').onclick=()=>{
  const project={version:1,cfg,photo:cfg.scene==='photo'?assets.photo:undefined};
  save(new Blob([JSON.stringify(project)],{type:'application/json'}),filename()+'.skywish');
  say('已请求下载工程文件');
};
$('open').onclick=()=>$('local').click();
$('local').onchange=async e=>{
  const [file]=e.target.files;if(!file)return;e.target.value='';const id=++opening;
  try{
    if(file.size>10*1024**2)throw Error();
    const {version,cfg:p,photo}=JSON.parse(await file.text());
    if(version!==1||!Object.keys(colors).includes(p.palette)||!Object.keys(shapes).includes(p.shape)||!['photo','city','snow'].includes(p.scene)||typeof p.countdown!=='boolean')throw Error();
    const next={shape:p.shape,palette:p.palette,scene:p.scene,countdown:p.countdown};
    for(const key of Object.keys(limits))next[key]=clean(p[key],key);
    if(p.scene==='photo'){
      if(typeof photo!=='string'||!/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(photo))throw Error();
      const image=await decode(photo);if(image.width!==1080||image.height!==1920)throw Error();
      if(id!==opening)return;assets.photo=photo;images.photo=image;
    }
    if(id!==opening)return;cfg=next;chosen=-1;sync();say('已恢复工程');
  }catch{say('无法打开，请选择焰语保存的 .skywish 工程')}
};
function standalone(){
  // Only the active background and the edited values are included. Escape all markup in user text.
  const data=JSON.stringify([cfg,assets[cfg.scene]]).replaceAll('<','\\u003c');
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>送你一场烟花</title>'+
    '<style>*{margin:0}body{background:#040516;display:grid;place-items:center;height:100vh;height:100dvh}canvas{width:min(100vw,56.25dvh);cursor:crosshair;touch-action:manipulation}button{position:absolute;bottom:4%;color:#fff6eb;background:#141128bb;border:1px solid #fff6;padding:10px 20px;border-radius:32px;cursor:pointer}</style>'+
    '<canvas width="810" height="1440" aria-label="点击放烟花"></canvas><button>重播 · 点夜空放烟花</button><script>'+
    $('sky').textContent+'\n'+$('scene').textContent+'\ndisplayCard(...'+data+');<\/script></html>';
}
const dialog=$('dialog');
$('export').onclick=()=>{viewer.pause();$('error').textContent='';dialog.showModal()};
$('close').onclick=()=>abort?abort.abort():dialog.close();
$('cancel').onclick=()=>abort?.abort();
dialog.oncancel=e=>{if(abort){e.preventDefault();abort.abort()}};
$('share').onclick=()=>{save(new Blob([standalone()],{type:'text/html;charset=utf-8'}),filename()+'-互动贺卡.html');dialog.close()};
$('png').onclick=()=>{
  const c=document.createElement('canvas');c.width=1080;c.height=1920;
  paint(c.getContext('2d'),1080,1920,5.2,cfg,images[cfg.scene]);
  const name=filename();c.toBlob(b=>b?save(b,name+'-海报.png'):say('海报生成失败'));dialog.close();
};
$('movie').onclick=async()=>{
  if(abort)return;
  abort=new AbortController();$('formats').hidden=true;$('progress').hidden=false;$('error').textContent='';
  const meter=document.querySelector('progress'),label=document.querySelector('h3');
  try{
    const {blob,ext}=await makeMovie((g,w,h,t)=>paint(g,w,h,t,cfg,images[cfg.scene]),v=>{
      meter.value=v;label.textContent='正在生成视频 · '+Math.round(v*100)+'%';
    },abort.signal);
    save(blob,filename()+'.'+ext);dialog.close();say('已生成 '+ext.toUpperCase()+'，请查看浏览器下载');
  }catch(e){$('error').textContent=e.name==='AbortError'?'已取消生成':e.message}
  finally{abort=null;$('formats').hidden=false;$('progress').hidden=true}
};
init().catch(e=>{console.error(e);say('载入失败，请用最新版 Edge 或 Chrome 打开完整的焰语.html')});
