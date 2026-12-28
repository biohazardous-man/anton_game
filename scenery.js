'use strict';

// Draw at the native pixel size. All copies of a scene share the same image.
const scenery = (() => {
  const cache = new Map();
  function paint(scene) {
    const board = scene === 'board';
    const canvas = document.createElement('canvas');
    const w = canvas.width = board ? 560 : 144, h = canvas.height = board ? 400 : 104;
    const ctx = canvas.getContext('2d');
    let seed = 1931;
    function rand(n) {
      seed = Math.imul(seed,1664525) + 1013904223 >>> 0;
      return Math.floor(seed / 4294967296 * n);
    }
    function box(x,y,a,b,color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x),Math.floor(y),Math.floor(a),Math.floor(b));
    }
    function glow(x,y,r,color) {
      const g = ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
      box(x-r,y-r,2*r,2*r,g);
    }
    function sky(colors) {
      const g = ctx.createLinearGradient(0,0,0,h);
      colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
      box(0,0,w,h,g);
    }
    function line(x,y,x2,y2,c,b=1) {
      const n = Math.max(Math.abs(x2-x),Math.abs(y2-y),1);
      for (let i=0;i<=n;i++) box(x+(x2-x)*i/n,y+(y2-y)*i/n,b,b,c);
    }
    function dots(n,x,y,a,b,c) {
      for (let i=0;i<n;i++) box(x+rand(a),y+rand(b),1,1,c);
    }
    function stone(x,y,width,height,base,light) {
      box(x,y,width,height,base);
      box(x+1,y,width-2,1,light);
      box(x,y+1,1,height-2,'#acbeef16');
      box(x+1,y+height-1,width-1,1,'#00020b55');
      for (let i=0;i<width/4;i++) box(x+rand(width-2),y+rand(height-1),2,1,'#00002126');
    }
    function column(x,y,bottom,width,base,light) {
      for (let i=y;i<bottom;i+=6) stone(x,i,width,6,base,light);
      box(x+2,y,1,bottom-y,light);
      box(x+width-3,y,3,bottom-y,'#070b1f70');
      for (const a of [y,bottom-5]) {
        stone(x-1,a,width+2,4,base,light);
        stone(x-3,a+(a===y?-2:4),width+6,3,base,light);
      }
    }
    function arch(x,y,r,base,light) {
      for (let i=0;i<18;i++) {
        const a = i*Math.PI/17;
        const dx = Math.round(r*Math.cos(a)), dy = Math.round(r*Math.sin(a));
        stone(x+dx-r/7,y-dy-r/7,Math.ceil(r/3),Math.ceil(r/3),base,light);
      }
    }
    function steps(y,x,width,base,light) {
      for (let i=0;i<8;i++) {
        const left=x-width/2-4*i;
        stone(left,y+i*4,width+i*8,4,base,light);
        box(left+rand(width),y+i*4,rand(10),1,'#ffffff55');
      }
    }
    function flame(x,y,size) {
      glow(x,y,size*4,'#ff6300b0');
      for (let i=-size;i<=size;i++) {
        const f = rand(size) + (size-Math.abs(i));
        box(x+i,y-f,1,f,'#fb4a13');
        box(x+i,y-Math.ceil(f*.68),1,Math.ceil(f*.68),'#ffae22');
        if (Math.abs(i) < size*.72) box(x+i,y-Math.ceil(f*.4),1,Math.ceil(f*.4),'#ffffa8');
      }
      dots(size*2,x-size,y-size*3,size*2,size*2,'#ffca60');
      box(x-size-1,y,2*size+3,2,'#9b4a2d');
      box(x-size,y+2,2*size+1,2,'#371f2d');
    }
    function cave(color,n,limit) {
      for (let i=0;i<n;i++) {
        const x=rand(w), length=rand(limit)+Math.abs(x-72)*.32;
        const size=rand(7)+2;
        for (let j=0;j<size;j++) box(x+j,0,1,length*(1-j/size)+rand(4),color);
      }
    }
    function ripples(y,base,shine) {
      box(0,y,w,h-y,base);
      for (let i=0;i<350;i++) {
        const x=rand(w), d=rand(h-y);
        box(x,y+d,rand(11)+1,1,rand(3) ? '#06091e55' : shine);
      }
    }
    function rubble(color,light,margin) {
      for (let i=0;i<110;i++) {
        const x=rand(148)-4, y=84+rand(22)-Math.max(0,margin-Math.min(x,w-x))*.65;
        stone(x,y,rand(10)+4,rand(8)+4,color,light);
      }
    }
    function gem(x,y,dx,dy,size) {
      for (let i=0;i<dy;i++) {
        const f=Math.min(1,(dy-i)*4/dy), a=Math.ceil(size*f), k=x+dx*i/dy;
        box(k-a,y-i,a*2,1,'#2074cc');
        box(k-a,y-i,Math.ceil(a*.83),1,'#50dafa');
        box(k+a*.48,y-i,Math.ceil(a*.44),1,'#164797');
        box(k-a,y-i,1,1,'#e1ffff');
        if (i>dy*.75) box(k-a,y-i,Math.ceil(a*1.35),1,'#beffff');
        if (i<dy*.45) box(k-a,y-i,a*2,1,'#19368d60');
      }
      line(x+dx,y-dy,x+dx*.75+size*.3,y-dy*.75,'#ffffff');
    }
    function leaves(x,y,n,base,light) {
      for (let i=0;i<n;i++) {
        const a=x+rand(26)-13, b=y+rand(14)-7;
        box(a,b,rand(6)+2,rand(5)+2,base);
        box(a+rand(3),b+rand(2),rand(4)+1,1,light);
      }
    }
    if (board) {
      sky(['#090f19','#192232','#090e18']);
      for (let y=-5;y<h;y+=13) for (let x=rand(28)-28;x<w;x+=28) {
        stone(x,y,27,12,['#151e2b','#131c29','#121925','#141b27'][rand(4)],'#283343');
        if (!rand(4)) line(x+12,y,x+17,y+rand(9),'#081220');
      }
      box(0,0,w,h,'#070c16ad');
      glow(w/2,h/2,250,'#2c486b52');
      for (const x of [-10,w-21]) {
        for (let i=-12;i<h;i+=79) {
          stone(x,i,31,76,'#101722','#1d2634');
          for (let j=0;j<3;j++) stone(x-3,i+j*6,37,6,'#151c28','#242c38');
        }
        for (const y of [114,277]) {
          const a = x < 0 ? 18 : w-19;
          box(a-3,y,7,17,'#070a12');
          box(a-1,y,2,13,'#5d4035');
          glow(a,y,54,'#c45f1e4a');
          flame(a,y,5);
        }
      }
      dots(420,w*.05,h*.06,w*.9,h*.88,'#d7e9ed30');
      dots(87,0,0,w,h,'#ffd27969');
    } else if (scene === 'gate') {
      sky(['#172139','#384059','#151429']);
      for (let y=0;y<76;y+=7) for (let x=-(y%2)*8;x<w;x+=16)
        stone(x,y,15,7,'#303044','#52506a');
      glow(72,52,54,'#ef762eac');
      for (let i=-22;i<=22;i++) {
        const top=42-Math.sqrt(484-i*i);
        box(72+i,top,1,76-top,'#ff9337');
        box(72+i,top+6,1,70-top,'#ffce60');
      }
      glow(72,60,25,'#fff5a8');
      for (let x=53;x<96;x+=6) box(x,23,2,rand(8)+9,'#321b24');
      arch(72,43,26,'#594038','#d88b51');
      stone(67,12,10,12,'#8e5839','#ffbf5d');
      for (const x of [38,93]) {
        column(x,42,76,13,'#513335','#bb7246');
        column(x===38?14:116,18,77,14,'#352837','#755052');
        const a=x===38?29:106;
        box(a,12,10,32,'#821f2d');
        box(a+2,12,5,34,'#c53236');
        box(a,12,10,2,'#f2973e');
        line(a+1,30,a+5,35,'#ffc272'); line(a+5,35,a+8,30,'#ffc272');
        const b=x===38?37:107;
        flame(b,57,4);
        column(b-3,60,75,7,'#633733','#eca14c');
      }
      steps(70,72,48,'#713e34','#ffbd5b');
      rubble('#191729','#51313a',25);
    } else if (scene === 'crystal' || scene === 'water') {
      const lake = scene === 'water';
      sky(lake ? ['#0c1730','#238a96','#052038'] : ['#11143b','#2059ab','#111735']);
      glow(74,54,49,lake?'#6effdf':'#38dfff');
      cave(lake?'#155069':'#203f85',40,24);
      if (lake) {
        for (const [x,b] of [[33,12],[53,3],[81,21],[114,6]]) {
          for (let i=0;i<b;i++) {
            box(x+i,10,1,54,['#64d6d5','#9affef','#43bbcd','#a2e8ee'][rand(4)]);
            box(x+i,rand(55),1,rand(14),'#ffffff50');
          }
          glow(x,62,20,'#a1fdfb');
        }
      } else {
        for (let x=12;x<w;x+=rand(13)+5) gem(x,68,rand(14)-7,rand(21)+7,rand(4)+2);
        glow(69,45,34,'#00cbffb3');
        for (const args of [[70,69,7,53,9],[65,71,-12,39,7],[78,70,21,32,6],[59,71,-23,18,6],[85,70,1,21,5]]) gem(...args);
      }
      ripples(68,lake?'#156184':'#14428a','#83f7ff99');
      glow(75,70,26,'#3fefff95');
      cave('#0c204c',62,12); cave('#090f28',48,7);
      for (let i=0;i<25;i++) {
        const x=rand(23);
        for (const a of [x,w-x-4]) stone(a,rand(60)+12,rand(11)+5,rand(20)+3,'#0e1b3b','#1b3660');
      }
      if (!lake) for (const x of [18,25,123,128]) gem(x,77,rand(15)-8,rand(19)+10,4);
      rubble('#0b1128','#213158',31);
      dots(74,0,0,w,78,'#b3faff');
    } else if (scene === 'fire') {
      sky(['#280e28','#e3471c','#ff9217']);
      glow(71,57,42,'#ffcb41');
      for (let x=0;x<w;x+=9) {
        const y=rand(21)+28;
        box(x,y,7,42,'#722331');
        box(x,y,7,2,'#ff6033');
      }
      for (let i=0;i<3;i++) arch(19+i*53,43,26,'#4e1b29','#a03128');
      cave('#381429',34,11);
      ripples(66,'#fe4c0b','#ffea58');
      for (const x of [19,42,93,116]) {
        column(x,rand(16),74,11,'#431622','#a13224');
        box(x+11,13,1,59,'#ff6717');
      }
      for (let i=0;i<12;i++) stone(37+i*6,60,6,6,'#421423','#ff8637');
      for (const x of [25,118]) { column(x-5,57,79,10,'#48212b','#ff6821'); flame(x,52,7); }
      stone(58,54,27,6,'#481c27','#ffa023');
      box(65,49,12,5,'#40182a'); box(60,45,21,5,'#29132a'); box(60,45,21,1,'#ffc561');
      for (let x=54;x<99;x+=28) line(x,2,x+7,37,'#27122b',2);
      dots(126,0,17,w,66,'#ffd64b');
      rubble('#180e22','#70252a',22);
    } else if (scene === 'grove') {
      sky(['#12353b','#86bb50','#0b3836']);
      glow(79,35,47,'#d7ff89');
      for (let x=5;x<140;x+=9) {
        const a = x+rand(12)-6;
        line(x,0,a,62,'#1c5a4755',rand(5)+2);
        line(a,30,x-8,20,'#24573e6b');
      }
      for (let i=0;i<15;i++) line(87+i,2,45+i,82,'#e9ffad40');
      steps(64,72,29,'#275041','#85b851');
      for (const x of [17,44,90,116]) {
        const y=rand(16)+19;
        column(x,y,70,10,'#234241','#6c9954');
        leaves(x+3,y,19,'#2b7037','#87bc38');
        for (let k=0;k<8;k++) box(x+rand(15),y,1,rand(25),'#3c8636');
      }
      arch(72,41,23,'#285546','#78a854');
      for (let x=0;x<144;x+=6) {
        const y=rand(13)+Math.abs(72-x)*.28-7;
        leaves(x,y,30,'#133d31','#246837');
        if (rand(2)) box(x,y,1,rand(34),'#164635');
      }
      for (const x of [8,25,119,135]) {
        line(x,8,x+rand(20)-10,80,'#0d302d',7);
        leaves(x,57,35,'#104832','#3d872f');
        leaves(x,68,29,'#246037','#8eb834');
      }
      rubble('#09232a','#215132',31);
      dots(84,4,16,130,65,'#dcff61');
    } else {
      sky(['#191239','#663787','#221e42']);
      glow(72,49,44,'#e27aff');
      for (let x=14;x<145;x+=29) {
        column(x,8,66,5,'#312052','#532978');
        arch(x+17,30,14,'#342253','#4d2b69');
      }
      steps(67,72,46,'#30244a','#9d50c2');
      for (const x of [17,110]) column(x,6,74,16,'#241d40','#533865');
      arch(72,45,35,'#272043','#703781');
      stone(54,48,36,19,'#473260','#c183de');
      stone(50,45,44,5,'#5f3d71','#f4acff');
      box(65,29,14,13,'#baa3cd'); box(61,32,22,9,'#b09acd'); box(63,39,18,4,'#926caa');
      for (const x of [65,74]) { box(x,35,5,4,'#291733'); box(x+1,36,3,2,'#fc5fff'); glow(x+2,37,7,'#fc26ffaa'); }
      box(71,39,2,2,'#513056');
      for (let x=66;x<79;x+=3) box(x,42,2,3,'#bc9dda');
      for (const x of [42,101]) {
        column(x-4,56,74,8,'#30254c','#9e5eae');
        glow(x,49,25,'#c131ff');
        for (let i=0;i<9;i++) box(x+rand(9)-4,53,1,-rand(13),'#ff9bff');
        box(x-2,48,5,5,'#ffe8ff');
      }
      for (const x of [10,23,37,107,128]) { box(x,61,5,26,'#171631'); box(x-5,67,15,4,'#171631'); }
      rubble('#17142e','#3d2c53',22);
      dots(52,0,30,144,46,'#f48bff');
    }
    if (!board) {
      const shade=ctx.createRadialGradient(72,49,29,72,49,83);
      shade.addColorStop(0,'#03061200'); shade.addColorStop(1,'#020514b0');
      box(0,0,w,h,shade);
    }
    return canvas.toDataURL();
  }
  return scene => {
    if (!cache.has(scene)) cache.set(scene, paint(scene));
    return cache.get(scene);
  };
})();
