'use strict';

const DiceFX = (() => {
  const angles = [[0,0],[0,90],[90,0],[-90,0],[0,-90],[0,180]];
  const faces = ['5','19','159','1379','13579','134679'].map((dots,i)=>{
    const [x,y]=angles[i];
    const pips=[...dots].map(n=>`<i style="grid-area:${Math.ceil(n/3)}/${(n-1)%3+1}"></i>`).join('');
    return `<span class="d6-face" style="transform:rotateX(${x}deg) rotateY(${y}deg) translateZ(calc(var(--die)/2))">${pips}</span>`;
  }).join('');
  function orientation(n,turns=0) {
    const [x,y]=angles[n-1];
    return `rotateX(-12deg) rotateY(-15deg) rotateY(${turns*360-y}deg) rotateX(${turns*360-x}deg)`;
  }
  function dieView(n) {
    return `<span class="d6" aria-hidden="true" data-value="${n}"><span class="d6-cube" style="transform:${orientation(n)}">${faces}</span></span>`;
  }
  function choice(action,label,cls) {
    return btn(action,`<span class="d6-grip">${dieView(5)}</span>${label}`,`${cls} dice-choice`);
  }
  function sum(n,bonus) {
    return `<span class="dice-add">${n} ${bonus<0?'−':'+'} ${Math.abs(bonus)}</span> <b class="dice-total">= ${n+bonus}</b>`;
  }
  function health(now,max) {
    return `<span class="fighter-life">${badge('heart',now)}<span class="hp-meter" data-max="${max}" style="--hp:${now/max}" aria-hidden="true"><i></i><i></i></span></span>`;
  }
  function arena(b=g.battle,attacker=g.hero) {
    const p=g.players[b.target], m=Combat.monster(b), enemy=m?m.name:heroes[attacker.id].name, name=heroes[p.id].name;
    const art=m?artwork(b.quest?quests[b.quest]:m):portrait(attacker.id);
    const r=b.rolls.at(-1);
    const right=b.private || b.stage==='reply' || b.stage==='discard' || b.stage==='steal' && r.diff>0;
    const turn=right?'right':b.stage==='ready' || b.stage==='steal'?'left':'';
    const hp=m?b.hp:attacker.hp;
    let body=`<div class="versus" data-turn="${turn}">
      <div class="${hp?'':'defeated'}">${art}<strong>${enemy}</strong>${health(hp,m?m.hp:heroes[attacker.id].hp)}</div>
      ${icon(turn?'arrow':'sword',27)}
      <div class="${p.hp?'':'defeated'}">${portrait(p.id)}<strong>${name}</strong>${health(p.hp,heroes[p.id].hp)}</div></div>`;
    if (!r) return body;
    const outcome=r.diff?`Сильнее: ${r.diff>0?name:enemy}`:'Ничья';
    body+=`<div class="roll dice-score"><b>${r.reply?'Контратака · ':''}${statNames[r.stat]}</b>
      <div class="dice-pair"><div>${dieView(r.a)}<span>${sum(r.a,r.power)}</span></div><div>${dieView(r.d)}<span>${sum(r.d,r.defense)}</span></div></div>
      <span class="dice-verdict">${outcome}</span></div>`;
    if (r.reply) {
      const first=b.rolls[0];
      body+=`<small class="dice-first">Первая атака · ${statNames[first.stat]}: ${sum(first.a,first.power)} &nbsp; : &nbsp; ${sum(first.d,first.defense)}</small>`;
    }
    return body;
  }

  let toss;
  document.addEventListener('pointerdown',e=>{
    const grip=e.target.closest('.d6-grip');
    if (!grip || !e.isPrimary || e.button!==0) return;
    const die=grip.firstElementChild, button=grip.closest('button');
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove=move=>{
      if (move.pointerId!==e.pointerId) return;
      const dx=move.clientX-e.clientX, dy=move.clientY-e.clientY;
      if (die.parentNode===grip) {
        if (Math.hypot(dx,dy)<5) return;
        die.classList.add('held');
        (modal.open?modal:document.body).append(die);
      }
      die.style.left=move.clientX+'px';
      die.style.top=move.clientY+'px';
      die.style.transform=`translate(-50%,-50%) rotate(${dx/3}deg) scale(1.2)`;
    };
    grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=up=>{
      if (up.pointerId!==e.pointerId) return;
      grip.onpointermove=grip.onpointerup=grip.onpointercancel=grip.onlostpointercapture=null;
      if (!die.classList.contains('held')) return; // A tap uses the normal button click.
      grip.append(die);
      die.classList.remove('held');
      die.removeAttribute('style');
      if (up.type!=='pointerup') return;
      const x=up.clientX,y=up.clientY;
      toss={x,y,dx:x-e.clientX,dy:y-e.clientY};
      button.onclick=click=>click.stopPropagation();
      try { act(button.dataset.act); } finally { toss=null; }
    };
  });

  function tumble(scene,side=-1,delay=0,thrown=-1) {
    const dice=scene.querySelectorAll('.d6');
    const rects=Array.from(dice,die=>die.getBoundingClientRect());
    dice.forEach((die,i)=>{
      if (side!==-1 && i!==side) return;
      const pos=rects[i], other=rects[i^1], dir=i%2?1:-1;
      const paired=side===-1 && other && Math.abs(other.top-pos.top)<2;
      const contact=paired?(other.left-pos.left)/2+dir*pos.width*.61:-dir*10;
      const hand=i===thrown?toss:null;
      const x=hand?hand.x-pos.left-pos.width/2:dir*26, y=hand?hand.y-pos.top-pos.height/2:12;
      const lift=hand?Math.min(48,Math.hypot(hand.dx,hand.dy)*.26):18;
      const drift=hand?Math.max(-45,Math.min(45,hand.dx*.25)):0;
      const frame=(x,y,offset)=>({transform:`translate(${x}px,${y}px)`,offset});
      FX.animate(die,[frame(x,y,0),frame(x*.6+drift,y*.55-18-lift,.27),frame(contact,0,.54),
        frame(contact*.46,-9-lift*.36,.72),frame(-dir*4,0,.84),frame(dir*2,-4,.92),frame(0,0,1)],610,delay);
      const n=+die.dataset.value;
      FX.animate(die.firstElementChild,[{transform:orientation(n,dir*2)},{transform:orientation(n,dir),offset:.54},{transform:orientation(n)}],610,delay);
    });
  }
  function transient(parent,cls,html,frames,ms,delay=0) {
    const el=document.createElement('span');
    el.className=cls;
    el.innerHTML=html;
    parent.append(el);
    const animation=FX.animate(el,frames,ms,delay);
    if (animation) animation.onfinish=animation.oncancel=()=>el.remove();
    else el.remove();
    return el;
  }
  function overlay(cls,html,duration,delay=0) {
    return transient(modal.open?modal:document.body,cls,html,[{opacity:0},{opacity:1,offset:.04},{opacity:1,offset:.9},{opacity:0}],duration,delay);
  }
  function healthChange(actor,from,to,delay) {
    if (from===to) return;
    const meter=actor.querySelector('.hp-meter'), max=+meter.dataset.max;
    const frames=[from,to].map(n=>({transform:`scaleX(${n/max})`}));
    FX.counter(actor.querySelector('.badge'),from,delay);
    FX.animate(meter.lastChild,frames,260,delay);
    FX.animate(meter.firstChild,frames,420,delay+(to<from?230:0));
    if (to>from) return;
    const damage=from-to, img=actor.querySelector('img');
    FX.animate(actor,[0,-6,5,-4,3,0].map(x=>({transform:`translateX(${x}px)`})),300,delay);
    FX.animate(img,[{filter:'none'},{filter:'sepia(1) saturate(5) hue-rotate(-35deg) brightness(1.6)',offset:.28},{filter:'none'}],260,delay);
    const heart=icon('heart',23);
    const pop=transient(actor,'dice-damage',`−${damage}<span>${heart}${heart}</span>`,[
      {opacity:0,transform:'scale(.55)'},{opacity:1,transform:'translateY(-13px) scale(1.15)',offset:.3},
      {opacity:1,transform:'translateY(-25px)',offset:.77},{opacity:0,transform:'translateY(-34px)'}],690,delay);
    pop.querySelectorAll('svg').forEach((half,i)=>FX.animate(half,[{transform:'none'},{transform:`translate(${i?6:-6}px,4px) rotate(${i?25:-25}deg)`}],400,delay+80));
    if (to) return;
    FX.animate(img,[{opacity:1,filter:'none'},{opacity:.2,filter:'grayscale(1)'}],160,delay+100);
    const pieces=[[-1,-1,'0 0,100% 0'],[1,-1,'100% 0,100% 100%'],[1,1,'100% 100%,0 100%'],[-1,1,'0 100%,0 0']];
    for (const [x,y,edge] of pieces) {
      const shard=transient(actor,'dice-shard',img.outerHTML,[{opacity:0},{opacity:1,offset:.05},
        {opacity:0,transform:`translate(${x*35}px,${32+y*29}px) rotate(${x*y*40}deg)`}],490,delay+100);
      shard.style.clipPath=`polygon(43% 46%,${edge})`;
    }
  }
  function impact(actors,r,delay) {
    const victim=actors[r.diff<0?1:0];
    const sound=['hit','magic','speed'][r.stat];
    if (!delay || !FX.speed) Sfx.play(sound);
    else setTimeout(()=>{ if (victim.isConnected) Sfx.play(sound); },delay*FX.speed);
    if (!FX.speed) return;
    const dir=r.diff<0?1:-1;
    FX.animate(actors[r.diff<0?0:1].querySelector('img'),[{transform:'none'},{transform:`translateX(${dir*20}px) scale(1.1)`},{transform:'none'}],340,delay);
    const from=[`rotate(${dir*-50}deg) scaleX(.1)`,'scale(.12)',`translateX(${-dir*90}px) scaleX(.4)`][r.stat];
    const to=[`rotate(${dir*-50}deg) scaleX(1.25)`,'scale(1.45)',`translateX(${dir*32}px)`][r.stat];
    transient(victim,'dice-impact dice-'+sound,'',[{opacity:0,transform:from},{opacity:1,offset:.35},{opacity:0,transform:to}],400,delay);
  }
  function after(before) {
    if (!before) return;
    document.querySelectorAll('.dice-tray,.dice-ending').forEach(el=>el.remove());
    const b=before.ended || g.battle, prev=before.battle, r=b?.rolls.at(-1);
    const enter=b && (!prev || before.cmd==='resolve' || b.target!==prev.target);
    const fresh=r && b.rolls.length>(prev?.count||0);
    const reroll=before.cmd==='reroll' && before.rolls.length;
    const rolled=fresh || reroll;
    const hit=r?.diff && b.stage!=='roll' && b.stage!=='steal' && (rolled || before.cmd==='acceptRoll' || before.cmd==='steal' && !before.a);
    if (before.rolls.length) Sfx.play('dice');
    if (FX.speed) {
      const skip=fresh?2:reroll?1:0;
      if (before.rolls.length>skip) {
        const tray=overlay('dice-tray',before.rolls.slice(skip).map(dieView).join(''),1450,rolled?740:0);
        tumble(tray,-1,rolled?740:0);
      }
    }
    if (!b || before.ended && !rolled && !hit) return;
    let scene=$('.actions.in-battle') || (modal.open?modal:null);
    if ((before.ended || !scene?.querySelector('.versus')) && FX.speed && (enter || rolled || hit)) {
      scene=overlay('dice-ending',arena(b,g.players[before.turn]),rolled?2000:1300);
    }
    const actors=scene?.querySelectorAll('.versus > div') || [];
    const delay=rolled?940:0;
    if (hit) impact(actors,r,delay);
    if (!FX.speed || !actors.length) return;
    if (enter) actors.forEach((actor,i)=>FX.animate(actor,[{opacity:0,translate:`${i?65:-65}px`},{opacity:1,translate:'0px'}],330));
    if (rolled) {
      const score=scene.querySelector('.dice-score'), side=reroll?Number(before.a==='d'):-1;
      tumble(score,side,0,Number(r.reply));
      ['.dice-add','.dice-total','.dice-verdict'].forEach((selector,i)=>{
        score.querySelectorAll(selector).forEach((el,j)=>{
          if (!reroll || i===2 || j===side) FX.animate(el,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],145,610+i*110);
        });
      });
    }
    const at=hit?delay+120:0;
    if (Combat.monster(b)) {
      if (!enter) healthChange(actors[0],prev.hp,b.hp,at);
    } else healthChange(actors[0],before.hp,g.players[before.turn].hp,at);
    healthChange(actors[1],before.players[b.target].hp,g.players[b.target].hp,at);
    if (b.stage==='reply' || before.cmd==='defend' || before.cmd==='respond') {
      const right=b.private || b.stage==='reply';
      FX.animate(scene.querySelector('.versus > .arrow'),[{opacity:0,translate:`${right?-45:45}px`},{opacity:1,translate:'0px'}],290,delay+150);
      FX.animate(scene.querySelector('.counterattack'),[{opacity:0},{opacity:1}],220,delay+150);
    }
    return at;
  }
  return {arena,choice,after};
})();
