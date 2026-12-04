// Measurements are shared by the two adjoining cars. The portal is 160 wide.
const designs = [
  ['Kanda, 1978','teak','#725039','#a69979','#fff0cc','split',342,240],
  ['昭和の団地','enamel','#9baf98','#929e89','#eff4dd','telescope',322,218],
  ['Bloomsbury flats','oak','#67462f','#a28b59','#ffe3ab','split',330,224],
  ['Paris, passage couvert','brass','#6b6552','#ad8e58','#ffedc3','telescope',322,210],
  ['Grand hotel','walnut','#5c3d2e','#b69866','#ffe7b7','split',358,272],
  ['Municipal hospital','enamel','#beccbb','#a3aaa0','#eefbec','telescope',384,294],
  ['Department store','stone','#baa996','#b3a68f','#fff0d5','split',368,270],
  ['Freight depot','steel','#7d827d','#898c83','#fff0ca','vertical',400,310],
  ['Балтийская, 1981','enamel','#849c9f','#929d9e','#f4f4d5','telescope',324,216],
  ['Financial district','steel','#8d9698','#a4acac','#eaf5ff','split',352,264],
  ['Observation terrace','glass','#97a6a3','#a1a8a2','#f5f6df','split',380,290],
  ['Research tower','ceramic','#bdc6c2','#b2c1c2','#e4fcff','split',366,280],
  ['Baltimore library','mahogany','#694838','#a89068','#fff2c8','split',338,235],
  ['Helsinki housing','ash','#b19470','#a1a298','#fff2db','telescope',334,244],
  ['Harbour service lift','steel','#697878','#9da29a','#ebf5eb','vertical',394,302],
  ['Turin modernist block','stone','#ae9f8e','#a7a098','#fff0ce','split',328,228],
  ['Railway terminus','enamel','#899382','#879284','#fff2d9','telescope',382,278],
  ['Botanical conservatory','glass','#a4b1a8','#a2aba1','#f7ffe9','split',350,285],
  ['Gin­za atelier','teak','#957252','#afac98','#ffefd6','telescope',322,221],
  ['Conference centre','steel','#9ba5aa','#9ca7ab','#f0faff','split',360,282],
  ['Vienna pension','oak','#847455','#a69b80','#ffefbd','telescope',326,219],
  ['Textile mill','steel','#7c8277','#8b9085','#f9eccd','vertical',398,308],
  ['Aquatic centre','ceramic','#b2c6c2','#9fadaa','#eafcfb','split',356,257],
  ['Kyoto ryokan','ash','#b09672','#a99c81','#ffedc5','split',332,237],
];

function random(seed) {
  let x = seed >>> 0;
  return () => ((x = (Math.imul(x,1664525) + 1013904223) >>> 0) / 4294967296);
}

const textures = new Map();
function surface(material) {
  if (textures.has(material)) return textures.get(material);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(192,192);
  const rng = random(131 + material.charCodeAt(0));
  const streak = Array.from({length:192},()=>rng());
  const wood = ['teak','oak','walnut','ash','mahogany'].includes(material);
  for (let y=0;y<192;y++) {
    for (let x=0;x<192;x++) {
      const idx=(192*y+x)*4;
      let value = rng();
      if (wood) {
        const ring=x+3*Math.sin(y*Math.PI/96)+2*Math.sin((x+5*Math.sin(y*Math.PI/96))*Math.PI/32);
        value=.25*value+.35*(.5+.5*Math.sin(ring*Math.PI*.5))+.4*streak[Math.floor(ring+192*2)%192];
      } else if (material==='steel'||material==='brass') value=.3*value+.7*streak[y];
      else if (material==='stone') value=.5*value+.5*(.5+.5*Math.sin(x/18+y/31+2*Math.sin(y/15)));
      const c=value>.52?255:0;
      pixels.data[idx]=pixels.data[idx+1]=pixels.data[idx+2]=c;
      pixels.data[idx+3]=Math.round(Math.abs(value-.52)*(wood?115:material==='rubber'?145:64));
    }
  }
  ctx.putImageData(pixels,0,0);
  const result='url('+canvas.toDataURL()+')';
  textures.set(material,result);
  return result;
}

// A daylight view is baked once for each glazed car. Sliding mullions and
// handrails stay separate from the view so they remain legible at arm's length.
function cityView(seed,garden) {
  const rng=random(seed),canvas=document.createElement('canvas');
  canvas.width=360;canvas.height=192;
  const g=canvas.getContext('2d');
  const sky=g.createLinearGradient(0,0,0,192);
  sky.addColorStop(0,'#94aeb9');sky.addColorStop(.55,'#d5d5c2');sky.addColorStop(1,'#b5b5a0');
  g.fillStyle=sky;g.fillRect(0,0,360,192);
  for (let layer=0;layer<3;layer++) {
    let x=-4;
    while(x<360) {
      const w=8+rng()*25, h=8+rng()*48+layer*6;
      const y=105+layer*20-h;
      g.fillStyle=['#a6b3b2','#9ba6a1','#84928d'][layer];g.fillRect(x,y,w,192-y);
      g.fillStyle='#e2e2cb66';g.fillRect(x,y,w,2);
      for(let i=x+2;i<x+w-2;i+=4) for(let j=y+4;j<192;j+=7) {
        if(rng()>.28){g.fillStyle=rng()>.72?'#d2d5bc':'#626e694f';g.fillRect(i,j,2,3);}
      }
      x+=w+1;
    }
  }
  if(garden) for(let i=0;i<145;i++){
    const hue=80+Math.floor(rng()*33),x=rng()*360,y=72+rng()*113;
    g.fillStyle='hsl('+hue+' 13% '+(38+rng()*23)+'%)';
    g.beginPath();g.arc(x,y,3+rng()*14,0,Math.PI*2);g.fill();
  }
  return canvas.toDataURL();
}

function node(tag,cls,parent,text) {
  const e=document.createElement(tag);
  e.className=cls;
  if (text!==undefined) e.textContent=text;
  parent.append(e);
  return e;
}

export function createCabin(seed=0) {
  seed=Number(seed)>>>0;
  const id=seed%designs.length;
  const [name,material,wall,metal,lamp,mechanism,width,depth]=designs[id];
  const element=document.createElement('div');
  element.className='ec-car ec-'+material+' ec-type-'+id+' ec-'+mechanism;
  const hardware = [2,3,4,12,20].includes(id)?'classic':[7,14,16,21].includes(id)?'utility':[9,11,17,19,22].includes(id)?'modern':'standard';
  element.classList.add('ec-'+hardware);
  for (const [key,value] of Object.entries({wall,metal,lamp,grain:surface(material),brush:surface('steel'),fleck:surface('rubber')})) element.style.setProperty('--ec-'+key,value);
  function plane(cls,w,h,x,y,z,rotate='') {
    const e=node('div','ec-plane '+cls,element);
    Object.assign(e.style,{width:w+'px',height:h+'px',left:-w/2+'px',top:-h/2+'px',transform:'translate3d('+x+'px,'+y+'px,'+z+'px) '+rotate});
    return e;
  }
  const front=-depth/2, rear=depth/2;
  plane('ec-floor',width,depth,0,90,0,'rotateX(90deg)');
  const ceiling=plane('ec-ceiling',width,depth,0,-160,0,'rotateX(90deg)');
  for (const side of ['left','right']) {
    node('i','ec-light ec-light-'+side,ceiling);
    const sign=side==='left'?-1:1;
    for (let segment=0;segment<3;segment++) {
    const length=depth/3;
    const p=plane('ec-wall ec-side',length+.2,250,sign*width/2,-35,front+(segment+.5)*length,'rotateY(-90deg)');
    if (material==='glass') {
      const view=node('div','ec-window',p);
      view.style.backgroundImage='url('+cityView(seed+side.length+segment,id===17)+')';
      node('i','ec-window-frame',view);
    } else if (hardware==='classic') {
      for(let j=0;j<3;j++) node('i','ec-field',p).style.left=(4+j*32)+'%';
    } else if (hardware==='utility') {
      for (const end of ['top','bottom']) node('i','ec-rivets ec-rivets-'+end,p);
      node('i','ec-bumper',p);
    } else if ([1,5,8,22].includes(id)) node('i','ec-stripe',p);
    node('i','ec-skirt',p);
    }
    const rail=plane('ec-rail',depth-33,5,sign*(width/2-6),28,0,'rotateY('+(-90*sign)+'deg)');
    for (const end of ['left','right']) node('i','ec-bracket ec-bracket-'+end,rail);
  }
  const doors=[];
  const panels=[];
  for (const [which,z,direction] of [['front',front,1],['rear',rear,-1]]) {
    const wing=(width-160)/2;
    for (const s of [-1,1]) {
      const p=plane('ec-wall ec-wing',wing,250,s*(80+wing/2),-35,z);
      node('i','ec-skirt',p);
      plane('ec-jamb',5,220,s*81,-20,z+direction*2);
    }
    plane('ec-wall ec-header',width,31,0,-144.5,z);
    plane('ec-jamb ec-lintel',160,4,0,-130,z+direction*2);
    plane('ec-sill',162,5,0,89,z+direction*1);
    let leaves=[];
    for (const s of [-1,1]) {
      const leaf=plane('ec-door ec-leaf-'+(s<0?'left':'right'),80,217,s*40,-20,z-direction*1);
      leaf.dataset.metal=metal;
      leaf.dataset.end=which;
      if ([2,3,8,14,20].includes(id)) node('i','ec-door-window',leaf);
      leaves.push({leaf,s,z:z-direction*1});
    }
    doors.push(leaves);
    if(which==='front') {
      const display=plane('ec-display',58,16,0,-145,z+2);
      const glass=node('div','ec-led',display);
      panels.push(glass);
      const panel=plane('ec-controls',38,82,80+wing*.43,-1,z+3);
      node('i','ec-speaker',panel);
      const grid=node('div','ec-grid',panel);
      for (const f of [7,8,5,6,3,4,1,2]) {
        const b=node('button','ec-button',grid,f);
        b.type='button'; b.dataset.floor=f; b.setAttribute('aria-label',f+'階');
      }
      node('div','ec-capacity',panel,(8+id%5)+' PERSONS');
      const plate=plane('ec-plate',33,10,80+wing*.43,-49,z+2);
      plate.textContent='No. '+String(14+id*3).padStart(3,'0');
    }
  }
  let lastFront,lastRear,lastFloor,lastTarget;
  function setDoors(frontProgress,rearProgress) {
    if(lastFront===frontProgress && lastRear===rearProgress) return;
    lastFront=frontProgress; lastRear=rearProgress;
    [frontProgress,rearProgress].forEach((v,i)=>{
      const t=Math.max(0,Math.min(1,v||0));
      doors[i].forEach(({leaf,s,z})=>{
        let x=s*40,y=-20,scale=1;
        if(mechanism==='vertical') {
          scale=1-t;
          y-=217*t/2;
        } else if(mechanism==='telescope') {
          const shift=s<0?160:80;
          x+=shift*t;
        } else x+=s*80*t;
        leaf.style.transform='translate3d('+x+'px,'+y+'px,'+(z+(i?-1:1)*(s<0?.15:0))+'px) scaleY('+scale+')';
      });
    });
  }
  function setDisplay(floor,target) {
    if(floor===lastFloor && target===lastTarget)return;
    lastFloor=floor;lastTarget=target;
    for (const p of panels) p.textContent=(target!=null && target!==floor?(target>floor?'▴ ':'▾ '):'')+floor;
    element.querySelectorAll('[data-floor]').forEach(b=>b.classList.toggle('ec-selected',Number(b.dataset.floor)===target));
  }
  setDoors(0,0);setDisplay(1,null);
  return {element,depth,setDoors,setDisplay,profile:{id,name,width,depth,material,mechanism,floors:[1,2,3,4,5,6,7,8]}};
}
