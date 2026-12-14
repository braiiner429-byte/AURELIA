import type { AmbientEffectId, InvitationConfig } from '@/types/template.types';

const {sin,cos,PI}=Math;
const tau=2*PI;
const fract=(x:number)=>x-Math.floor(x);
export const ambientSeed=(i:number)=>fract(sin(i*32.47+3.62)*43758.545);
const rand=ambientSeed;
const clear='#ffffff00';

export function ambientInk(config:InvitationConfig){
  const {theme,motion:m}=config;
  const manual=m?.lightingColor;
  const accent=m?.ambientAutoColor || !manual || (m.ambientAutoColor===undefined && manual==='#B99A61') ? theme.accentColor : manual;
  return /^#[\da-f]{6}$/i.test(accent)?accent:'#B99A61';
}

// One normalized stage for the invitation and the selector's still frames.
export function paintAmbient(c:CanvasRenderingContext2D,id:AmbientEffectId,config:InvitationConfig,time:number,scroll:number,secondary=false){
  const m=config.motion;
  const w=400,h=400*c.canvas.height/c.canvas.width;
  // Work in invitation units. Short previews and landscape layouts retain round particles.
  const aspect=h/w;
  const fit=Math.max(.57,Math.min(1.08,Math.sqrt(aspect/1.65)));
  const a=ambientInk(config);
  const bg=parseInt(config.theme.backgroundColor.slice(1),16);
  const light=((bg>>16)*3+((bg>>8)&255)*6+(bg&255))>1480;
  const b=/^#[\da-f]{6}$/i.test(config.theme.primaryColor)?config.theme.primaryColor:a;
  const white='#fffdf6';
  // Text tokens can be charcoal. Never build translucent pigment from body text.
  const tint=(hex:string,mix:number)=>'#'+[1,3,5].map(k=>{
    const channel=parseInt(hex.slice(k,k+2),16);
    return Math.round(channel+(255-channel)*mix).toString(16).padStart(2,'0');
  }).join('');
  const pigment=tint(a,light?.23:.08);
  const shade=light?pigment:white;
  const depth=m?.ambientDepth==='flat'?0:m?.ambientDepth==='cinematic'?1.5:1;
  const scale=fit*(m?.ambientParticleSize==='lg'?1.32:m?.ambientParticleSize==='sm'?.76:1);
  const density=m?.particlesDensity==='high'?1.35:m?.particlesDensity==='medium'?1:.74;
  const coverage=Math.min(1.2,Math.max(.68,Math.sqrt(aspect/1.85)));
  const count=(n:number)=>Math.max(1,Math.round(n*density*(secondary?.72:1)*(n>10?coverage:1)));
  const pairs=(n:number)=>2*Math.max(1,Math.round(count(n)/2));
  const phase=[config.stylePresetId,config.templateCategory,config.theme.fontHeading,config.heroPhotoPath?.slice(-40)].join('').split('').reduce((sum,ch)=>sum+ch.charCodeAt(0),0)%37;
  const direction=m?.ambientDirection;
  const sign=direction==='down'?-1:1;
  const t=time+(secondary?13:0)+phase*.17;
  const flow=t*sign+scroll*.0015*depth;
  const sway=direction==='diagonal'?sin(t*.35)*13:direction==='radial'?cos(t*.46)*10:0;
  const glow=(x:number,y:number,r:number,color:string,alpha:number,ratio=1)=>{
    c.save(); c.translate(x,y); c.scale(1,ratio);
    const g=c.createRadialGradient(0,0,0,0,0,r);
    g.addColorStop(0,color);g.addColorStop(.36,color+'95');g.addColorStop(1,color+'00');
    c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  };
  const star=(r:number)=>{
    glow(0,0,r*1.7,a,.65);
    c.fillStyle=white;c.beginPath();c.moveTo(0,-r);
    for(let j=0;j<4;j++){c.quadraticCurveTo(0,0,r,0);c.rotate(PI/2)}
    c.fill(); c.fillStyle=a;c.beginPath();c.arc(0,0,r*.095,0,tau);c.fill();
  };
  const band=(r:number,colors:string[])=>{
    const g=c.createLinearGradient(-r,0,r,0);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  const leaf=new Path2D('M0 0 Q-12 -13 3 -29 Q14 -8 0 0');
  const petal=new Path2D('M0 7 C-17 -1 -7 -15 0 -9 C9 -14 14 -3 0 7');
  c.save();c.scale(c.canvas.width/w,c.canvas.width/w);
  c.globalAlpha=(secondary?.57:m?.ambientSecondaryEffect && m.ambientSecondaryEffect!=='none'?.9:1);
  const drift=sin(flow*.26)*depth+sway*.1;
  if(depth>1&&!secondary){
    glow(45+drift*10,h*.18,146*fit,a,.42);
    glow(w-45-drift*10,h*.82+12*drift,146*fit,a,.42);
  }
  switch(id){
    case 'silk_motion':
    case 'aurora_light': {
      const silk=id==='silk_motion';
      for(let i=0;i<pairs(silk?4:6);i++){
        c.save();
        const side=i%2?-1:1;
        const lane=2*Math.floor(i/2);
        const wave=flow+side*.35;
        c.translate(side===1?0:w,h*.5);c.scale(side,1);
        const r=scale*(silk?54:90);
        if(silk){
          // Sample a moving fold in cross section. The ridge narrows at each bend.
          const ridge=.5+.2*sin(wave*.39+lane);
          const samples=24;
          const sections=Array.from({length:samples+1},(_,k)=>{
            const y=(k/samples-.5)*h;
            const x=55+lane*10+37*sin(y*.007+wave*.3+lane*.67+sway*.015)+17*sin(y*.013-wave*.32+lane)+drift*6;
            return {y,x,width:2*r*(.88+.37*cos(y*.009+wave*.33+lane))};
          });
          const strips=14;
          for(let j=0;j<strips;j++){
            const u=(j+.5)/strips;
            const strength=Math.exp(-((u-ridge)**2)*64);
            c.fillStyle=u<ridge-.08?pigment:u<ridge+.06?white:a;
            c.save();c.globalAlpha*=Math.sin(PI*u)*(.08+strength*.37);
            c.beginPath();
            for(const {x,y,width} of sections)c.lineTo(x+(j/strips-.5)*width,y);
            for(let k=samples;k>=0;k--){
              const {x,y,width}=sections[k];
              c.lineTo(x+((j+1)/strips-.5)*width+.45,y);
            }
            c.fill();c.restore();
          }
          c.restore();continue;
        }
        // Curved ribbons with asymmetric specular crests, sampled along the weave.
        const path=new Path2D();
        for(let k=0;k<=48;k++){
          const y=(k/48-.5)*(h+200);
          const x=48+lane*8+sin(y*.008+wave*.35+lane*.64+sway*.015)*42+cos(y*.012-wave*.25+lane)*22+drift*7;
          if(k===0)path.moveTo(x,y);else path.lineTo(x,y);
        }
        c.lineCap='round';
        const colors=[a+'08',a+'0b','#58caca12',a+'19','#b4a5ff23',shade+'22'];
        colors.forEach((color,j)=>{c.strokeStyle=color;c.lineWidth=r*[2,1.45,1,.54,.18,.035][j];c.stroke(path)});
        c.restore();
      } break;
    }
    case 'botanical_motion':
      for(let i=0;i<2;i++){
        c.save();c.translate(i?w-18:18,i?h-12:12);c.scale(fit,fit);c.rotate(i?PI:0);
        c.rotate(.09*sin(flow*.45+i)+drift*.03+sway*.003);
        c.strokeStyle=a;c.lineWidth=1.2;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(13,132,124,176);c.stroke();
        for(let j=1;j<=count(10);j++){
          const u=j/count(10);
          c.save();c.translate(26*u+98*u*u,264*u-88*u*u);
          c.rotate(2.43+(j%2?.78:-.82)+.13*sin(t*.64+j));
          c.scale(scale,scale);c.fillStyle=band(8,[b+'88',a,a+'55']);c.fill(leaf);
          c.strokeStyle=white+'98';c.lineWidth=.65;c.stroke(new Path2D('M0 0 L3 -26'));c.restore();
        }c.restore();
      } break;
    case 'editorial_lines':
      for(let i=0;i<count(3);i++){
        const d=16+i*5+sway*.28;
        const y=fract(.08*flow+i*.32)*1.6-.3;
        const g=c.createLinearGradient(0,h*y-100,0,h*y+100);
        [a+'52',a,white,a,a+'52'].forEach((v,j)=>g.addColorStop(j/4,v));
        c.strokeStyle=g;c.lineWidth=scale*(i? 1:2.1);c.beginPath();
        if(c.roundRect)c.roundRect(d,d,w-2*d,h-2*d,Math.min(120,Math.max(10,h*.3-d)));else c.rect(d,d,w-2*d,h-2*d);c.stroke();
        c.save();c.translate(i%2?w-d:d,h*y);star(9*scale);c.restore();
      }break;
    case 'luxury_spotlight':
      for(const side of [-1,1]){
        c.save();c.translate(200+side*168,-10);c.rotate(side*Math.atan((128+48*sin(flow*.38+side*.32)+drift*5+sway)/h));
        c.scale(1,h/430);
        const beams=count(18);
        for(let j=0;j<beams;j++){
          const y=(j+.5)*430/beams;
          glow(0,y,(21+y*.34)*scale,j%3?a:white,.29/(1+y*.009),1.75);
        }
        glow(0,55,72,white,.55,1.5);c.restore();
      }break;
    case 'watercolor_motion':
    case 'floating_clouds':
      for(let i=0;i<pairs(5);i++){
        const lane=Math.floor(i/2);
        const offset=37+sin(flow*.23+lane+i*.12)*17+sway;
        const x=i%2?w-offset:offset;
        const y=h*(lane+.5+(i%2?1:-1)*.13+.09*sin(flow*.32+i))/(pairs(5)/2)+drift*8;
        if(id==='floating_clouds'){
          for(let j=0;j<9;j++)glow(x+cos(j)*68*scale,y+sin(j*4+flow*.32)*26,96*scale,j%4?white:a,.26,.5+rand(j)*.34);
        }else{
          for(let j=0;j<10;j++){
            c.beginPath();
            for(let k=0;k<=100;k++){
              const angle=k*tau/100,r=scale*(96+23*sin(3*angle+t*.27+i)+12*cos(7*angle-t*.24)+rand(k+j)*12-j*3);
              c.lineTo(x+cos(angle)*r,y+sin(angle)*r);
            }
            c.fillStyle=(j%3?a:pigment)+'0d';c.fill();
          }
          for(let j=0;j<24;j++){c.beginPath();c.arc(x+rand(j)*300-150,y+rand(j+12)*250-125,rand(j)*3,0,tau);c.fillStyle=a+'52';c.fill()}
        }
      }break;
    default:{
      const sky=id==='celestial_dreams',dust=id==='golden_dust',spark=id==='celebration_sparkle';
      if(sky) for(let j=0;j<7;j++)glow(j*62,h*(.18+.12*sin(j*.67+t*.21)),95,j%2?a:pigment,.32);
      const n=pairs(sky?82:dust?62:spark?25:14);
      for(let i=0;i<n;i++){
        // Pairs share a depth plane and vertical stratum but not a trajectory.
        const pair=Math.floor(i/2),side=i%2?1:-1;
        const z=.92+depth*(rand(pair+33)-.5)*.62;
        const phaseY=fract(pair*.618033989+side*(.025+.032*rand(pair+2)));
        const p=fract(phaseY+t*z*(id==='floating_petals'?.049:.021)/Math.max(.85,Math.sqrt(aspect/2))+scroll*.00013*z*depth);
        const down=direction?direction==='down':id==='floating_petals';
        let y=(down?p:1-p)*(h+68)-34;
        const lane=fract((pair+1)*.41421356);
        const offset=48+lane*108+sin(t*.49+i)*12;
        let x=w/2+side*offset;
        if(direction==='diagonal')x+=side*32*(p-.5);
        if(direction==='radial'){
          const theta=(lane-.5)*PI;
          x=w/2+side*cos(theta)*p*w*.54;
          y=h*(.5+sin(theta)*p*.55);
        }
        const pulse=.5+.5*cos(t*(.9+rand(i))+i*9);
        const r=scale*z*(.71+rand(pair+2)*.72);
        c.save();c.translate(x,y);c.scale(r,r);
        c.globalAlpha*=Math.min(1,p*8,(1-p)*8)*(.58+.42*pulse);
        if(id==='floating_petals'){
          c.rotate(i+t*.55*z);c.scale(.18+.82*Math.abs(sin(i+t*.84)),1);
          c.fillStyle=band(9,[a,white,a+'9a']);c.fill(petal);c.strokeStyle=a+'aa';c.stroke(petal);
        }else if(id==='champagne_lights'){
          glow(0,0,70,a,.55);const g=c.createRadialGradient(0,0,1,0,0,26);
          [white+'48',a+'67',white+'88',clear].forEach((v,j)=>g.addColorStop([0,.64,.8,1][j],v));
          c.fillStyle=g;c.fillRect(-26,-26,52,52);
        }else if(id==='pearl_reflections'){
          const g=c.createRadialGradient(-4,-5,0,0,0,15);
          [white,white+'ae',a+'42','#b3cce593',a+'bc',white].forEach((v,j)=>g.addColorStop([0,.22,.54,.72,.94,1][j],v));
          c.fillStyle=g;c.beginPath();c.arc(0,0,15,0,tau);c.fill();glow(-4,-6,5,white,.9);
        }else if(id==='crystal_glow'){
          c.rotate(t*.28+i);
          for(let j=0;j<6;j++){
            c.rotate(tau/6);c.fillStyle=band(14,[a+'32',j%2?white:'#acdcef',a+'78']);c.fill(new Path2D('M0 0 L13 -7 L13 7 Z'));
          }c.translate(10,-7);star(5+9*pulse);
        }else if(spark){
          c.rotate(t*.22+i);star(5+14*pulse**3);
          for(let j=0;j<6;j++){c.rotate(PI/3);glow(12+pulse*8,0,2.6,a,.92)}
        }else if(pair%(sky?5:9)===0){
          c.rotate(sky?.1*sin(t+i):t*.39);star(4+9*pulse);
        }else{
          glow(0,0,sky?4:9,a,.75);c.fillStyle=band(2,[a,white,a]);
          c.beginPath();c.arc(0,0,sky?1.1:2.15,0,tau);c.fill();
        }
        c.restore();
      }
    }
  }
  c.restore();
}
