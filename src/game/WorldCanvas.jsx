import { useEffect, useRef } from 'react';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export default function WorldCanvas({ level, state, onCollect, onRestore, onPearl, onPause, soundOn }) {
  const canvasRef=useRef(null), worldRef=useRef(null), keys=useRef({});
  useEffect(()=>{
    const canvas=canvasRef.current, ctx=canvas.getContext('2d');
    const dpr=Math.min(window.devicePixelRatio||1,2);
    let width=900,height=520,raf=0,last=0;
    const world=worldRef.current={player:{x:105,y:260,r:17},items:[],bubbles:[],fish:[],tick:0};
    const reset=()=>{
      world.items=[];
      const pearlCount=level.pearls||0;
      const extraCount=Math.max(3,pearlCount);
      const total=level.target+extraCount;
      const columns=Math.min(4,total);
      for(let i=0;i<total;i++){
        const col=i%columns,row=Math.floor(i/columns);
        const x=width*(.16+(columns===1?0:.68*col/(columns-1)));
        const y=height*(.28+row*.23);
        const type=i<level.target?'coral':(level.id>=3?'pearl':'shell');
        world.items.push({x,y,type,done:false,phase:Math.random()*7});
      }
      world.bubbles=Array.from({length:34},()=>({x:Math.random()*width,y:Math.random()*height,r:2+Math.random()*5,s:.2+Math.random()*.7}));
      world.fish=Array.from({length:9},(_,i)=>({x:Math.random()*width,y:70+Math.random()*height*.75,s:.25+Math.random()*.7,dir:i%2?1:-1}));
    };
    const resize=()=>{const rect=canvas.getBoundingClientRect();width=Math.max(320,rect.width);height=Math.max(300,rect.height);canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);reset();};
    resize(); const observer=new ResizeObserver(resize);observer.observe(canvas);
    const draw=(time)=>{
      const dt=Math.min((time-last)/16.67||1,2);last=time;world.tick+=dt;
      const p=world.player, k=keys.current;
      if(state==='playing'){
        let dx=(k.ArrowRight||k.d?1:0)-(k.ArrowLeft||k.a?1:0),dy=(k.ArrowDown||k.s?1:0)-(k.ArrowUp||k.w?1:0);
        const mag=Math.hypot(dx,dy)||1;p.x=clamp(p.x+dx/mag*3.1*dt,25,width-25);p.y=clamp(p.y+dy/mag*3.1*dt,45,height-40);
      }
      const g=ctx.createLinearGradient(0,0,0,height);g.addColorStop(0,level.palette[0]);g.addColorStop(1,'#031d3c');ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
      ctx.globalAlpha=.13;for(let i=0;i<7;i++){ctx.fillStyle='#a5fff0';ctx.beginPath();ctx.ellipse((i*177+world.tick*.25)%(width+160)-70,20,25, height*.65,Math.PI/8,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
      world.bubbles.forEach(b=>{b.y-=b.s*dt;if(b.y<0){b.y=height;b.x=Math.random()*width;}ctx.strokeStyle='rgba(194,248,255,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.stroke();});
      world.fish.forEach(f=>{f.x+=f.s*f.dir*dt;if(f.x< -40)f.x=width+30;if(f.x>width+40)f.x=-30;ctx.save();ctx.translate(f.x+Math.sin(world.tick*.025+f.y)*5,f.y);ctx.scale(f.dir,1);ctx.fillStyle='rgba(255,205,142,.75)';ctx.beginPath();ctx.ellipse(0,0,12,6,0,0,7);ctx.fill();ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-19,-7);ctx.lineTo(-19,7);ctx.fill();ctx.restore();});
      // Seabed and swaying sea grass
      ctx.fillStyle='#073b50';ctx.beginPath();ctx.moveTo(0,height-32);for(let x=0;x<=width;x+=35)ctx.lineTo(x,height-34+Math.sin(x*.025+world.tick*.02)*9);ctx.lineTo(width,height);ctx.lineTo(0,height);ctx.fill();
      for(let i=0;i<19;i++){let x=i*width/18;ctx.strokeStyle=i%2?'#168d83':'#35a98c';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x,height-30);ctx.quadraticCurveTo(x+Math.sin(world.tick*.03+i)*18,height-70,x+Math.sin(world.tick*.03+i+1)*20,height-95-(i%3)*10);ctx.stroke();}
      world.items.forEach((it,i)=>{
        if(it.done)return;const bob=Math.sin(world.tick*.04+it.phase)*4;
        if(it.type==='coral'){ctx.save();ctx.translate(it.x,it.y+bob);ctx.strokeStyle=['#ff997f','#f4bd75','#d69ce8'][i%3];ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,18);ctx.lineTo(0,-5);ctx.moveTo(0,4);ctx.lineTo(-13,-9);ctx.moveTo(0,0);ctx.lineTo(13,-14);ctx.moveTo(-13,-9);ctx.lineTo(-16,-19);ctx.moveTo(13,-14);ctx.lineTo(17,-23);ctx.stroke();ctx.restore();}
        else{ctx.fillStyle='#f7d88d';ctx.beginPath();ctx.arc(it.x,it.y+bob,10,0,7);ctx.fill();ctx.fillStyle='#fff0c3';ctx.beginPath();ctx.arc(it.x-3,it.y+bob-3,3,0,7);ctx.fill();}
      });
      // Explorer
      ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle='#ffcf91';ctx.beginPath();ctx.arc(0,-18,9,0,7);ctx.fill();ctx.fillStyle='#f2a66f';ctx.beginPath();ctx.ellipse(0,0,17,13,0,0,7);ctx.fill();ctx.fillStyle='#b9f4ed';ctx.beginPath();ctx.arc(7,-19,4,0,7);ctx.fill();ctx.fillStyle='#d5fff4';ctx.fillRect(-18,-5,9,9);ctx.fillRect(10,-5,9,9);ctx.restore();
      ctx.fillStyle='rgba(3,25,48,.42)';ctx.fillRect(14,14,174,28);ctx.fillStyle='#d8fff6';ctx.font='600 12px system-ui';ctx.fillText('✦  REEF EXPLORATION',26,33);
      raf=requestAnimationFrame(draw);
    };
    raf=requestAnimationFrame(draw);
    const down=e=>{if(e.key==='Escape'){e.preventDefault();onPause();return;}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.current[e.key]=true;if(e.key.toLowerCase()==='e'||e.key===' '){const p=world.player;let nearest=null,dist=58;world.items.forEach((it,i)=>{if(it.done)return;const d=Math.hypot(it.x-p.x,it.y-p.y);if(d<dist){dist=d;nearest=i;}});if(nearest!==null){const item=world.items[nearest];item.done=true;if(item.type==='coral')onRestore();else if(level.id>=3)onPearl();else onCollect();}}};
    const up=e=>{keys.current[e.key]=false;};
    window.addEventListener('keydown',down);window.addEventListener('keyup',up);
    return()=>{cancelAnimationFrame(raf);observer.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
  },[level,state,onCollect,onRestore,onPearl,onPause]);
  return <canvas className="game-canvas" ref={canvasRef} aria-label="Interactive underwater reef game. Use arrow keys or WASD to swim and E to interact." />;
}
