// Common renderer for the editor, downloads and the standalone card.
function paint(ctx,w,h,t,cfg,image,extra=[]) {
  ctx.drawImage(image,0,0,w,h);
  if(cfg.scene==='photo'){
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#050528b8');g.addColorStop(.58,'#030222b5');g.addColorStop(1,'#0000193d');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  }
  Sky.draw(ctx,w,h,t,cfg,extra);
}
function player(el,settings,picture,onTime,autoplay=true) {
  const ctx=el.getContext('2d',{alpha:false});
  let sparks=[], time=autoplay?0:5.2, playing=autoplay, last=performance.now(), request;
  function draw(){
    const now=performance.now();
    if(playing) time=(time+(now-last)/1000)%10;
    last=now;
    sparks=sparks.filter(p=>now-p.at<2900);
    paint(ctx,el.width,el.height,time,settings(),picture(),sparks.map(p=>({...p,age:(now-p.at)/1000})));
    onTime(time,playing);
    cancelAnimationFrame(request);
    if(playing||sparks.length) request=requestAnimationFrame(draw);
  }
  el.onpointerdown=e=>{
    const r=el.getBoundingClientRect();
    sparks.push({x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,at:performance.now()});
    sparks=sparks.slice(-10);draw();
  };
  draw();
  return {
    seek(t,play=false){time=t;playing=play;last=performance.now();sparks=[];draw()},
    toggle(){playing=!playing;last=performance.now();draw()},
    pause(){playing=false;draw()},
    refresh:draw
  };
}
async function displayCard(cfg,src) {
  const image=new Image();
  image.src=src;await image.decode();
  const canvas=document.querySelector('canvas');
  const play=player(canvas,()=>cfg,()=>image,()=>{});
  document.querySelector('button').onclick=()=>play.seek(0,true);
}
