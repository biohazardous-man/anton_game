'use strict';

const FX = (()=>{
  const key = 'dungeon.effects.v1';
  const prefs = {speed:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1,volume:.38,music:.32};
  function apply() {
    const root=document.documentElement;
    root.classList.toggle('no-motion',!prefs.speed);
    root.style.setProperty('--motion',prefs.speed);
    Sfx.set(prefs.volume,prefs.music);
  }
  function init() {
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      for (const id in prefs) prefs[id]=saved?.[id] ?? prefs[id];
    } catch { toast('Не удалось прочитать настройки эффектов.'); }
    apply();
  }
  function settings() {
    const slider=(id,label)=>`<label class="preference">${label} · <output id="${id}-value" for="${id}">${Math.round(prefs[id]*100)}%</output>
      <input id="${id}" type="range" min="0" max="100" value="${Math.round(prefs[id]*100)}"></label>`;
    return dialog('Настройки',`<label class="preference">Скорость анимаций<select id="motion">
      ${[[1,'Обычная'],[.55,'Быстрая'],[0,'Без анимаций']].map(([value,label])=>`<option value="${value}" ${value===prefs.speed?'selected':''}>${label}</option>`).join('')}</select></label>
      ${slider('volume','Общая громкость')}
      ${slider('music','Музыка')}`);
  }
  function change(el) {
    if (el.id==='motion') prefs.speed=+el.value;
    else if (el.id==='volume' || el.id==='music') prefs[el.id]=el.value/100;
    else return false;
    apply();
    if (el.id==='volume') Sfx.play('dice');
    try { localStorage.setItem(key,JSON.stringify(prefs)); }
    catch { toast('Браузер не сохранил настройки эффектов.'); }
    return true;
  }
  modal.addEventListener('input',e=>{
    const {id,value}=e.target;
    if (id!=='volume' && id!=='music') return;
    $(`#${id}-value`).value=value+'%';
    prefs[id]=value/100;
    Sfx.set(prefs.volume,prefs.music);
  });
  function animate(el,frames,ms,delay=0) {
    if (!prefs.speed || !el) return null;
    return el.animate(frames,{duration:ms*prefs.speed,delay:delay*prefs.speed,fill:'backwards',easing:'ease-out'});
  }
  let popupMotion;
  function openPopup(previous) {
    if (popupMotion) {
      popupMotion.onfinish=null;
      popupMotion.cancel();
    }
    modal.inert=false;
    const opening=!modal.open;
    if (opening) modal.showModal();
    const lesson=modal.querySelector('.lesson');
    if (!lesson && !opening && previous===$('#dialog-title').textContent) return;
    const start=opening?{opacity:0,translate:'0 9px',scale:.975}:{opacity:.35,translate:'0 5px'};
    // Fixed dice and card effects must keep their viewport coordinates.
    const frames=g.battle || g.riskChoice || g.mapChoice ? [{opacity:0},{opacity:1}] :
      [start,{opacity:1,translate:'none',scale:1}];
    popupMotion=animate(lesson || modal,frames,opening?190:145);
  }
  function dismissPopup(privateTurn) {
    if (!modal.open) return;
    popupMotion?.cancel();
    // Return focus now. The outgoing window must not accept a second action.
    modal.close();
    function clear() {
      modal.inert=false;
      modal.replaceChildren();
      BoardFX.quest(null);
    }
    if (!prefs.speed || privateTurn) return clear();
    modal.inert=true;
    popupMotion=animate(modal,[{opacity:1,translate:'none',scale:1},{opacity:0,translate:'0 7px',scale:.98}],135);
    popupMotion.onfinish=clear;
  }
  // The final value stays in the document even if the player interrupts the animation.
  function counter(el,from,delay=0) {
    if (!prefs.speed || !el) return;
    const number=el.lastChild, up=+number.textContent>from;
    const roll=document.createElement('i');
    roll.className='fx-count';
    roll.innerHTML=`<i aria-hidden="true" data-from="${from}"></i><i></i>`;
    number.replaceWith(roll);
    roll.lastChild.append(number);
    animate(roll.firstChild,[{opacity:1,translate:'none'},{opacity:0,translate:`0 ${up?'-':''}70%`}],185,delay);
    const enter=animate(roll.lastChild,[{opacity:0,translate:`0 ${up?'':'-'}75%`},
      {opacity:1,scale:1.24,filter:'brightness(1.7)',offset:.6},{opacity:1,scale:1,translate:'none'}],340,delay+65);
    enter.onfinish=()=>roll.replaceWith(number);
  }
  function animateHearts(row,from,to,delay) {
    if (!prefs.speed) return;
    const healed=to>from;
    for (let i=0;i<Math.abs(to-from);i++) {
      const point=row.children[healed?from+i:from-1-i];
      const face=point.firstElementChild, start=delay+i*105;
      if (healed) {
        animate(face,[{opacity:.25,filter:'grayscale(1)',scale:.7},
          {opacity:1,filter:'brightness(1.7)',scale:1.55,offset:.55},{opacity:1,scale:1}],540,start);
        continue;
      }
      animate(face,[{opacity:1,filter:'none',scale:1},{opacity:1,filter:'brightness(1.7)',scale:1.35,offset:.55},
        {opacity:.25,filter:'grayscale(1)',scale:1}],165,start);
      for (const side of [-1,1]) {
        const half=face.cloneNode(true);
        half.classList.add('heart-half');
        point.append(half);
        const split=animate(half,[{opacity:0,scale:1.3},{opacity:1,scale:1.3,offset:.04},
          {opacity:1,translate:`${side*5}px -5px`,rotate:`${side*18}deg`,offset:.35},
          {opacity:0,translate:`${side*13}px 17px`,rotate:`${side*65}deg`,scale:.7}],490,start+80);
        split.onfinish=split.oncancel=()=>half.remove();
      }
    }
  }
  function delta(el,n,delay) {
    if (!prefs.speed || !el || !el.offsetWidth) return;
    const tag=document.createElement('i');
    tag.className=`fx-change ${n>0?'gain':'loss'}`;
    tag.dataset.amount=n>0?`+${n}`:`−${-n}`;
    tag.setAttribute('aria-hidden','true');
    el.append(tag);
    const motion=animate(tag,[{opacity:0,translate:'-50% -6px',scale:.8},
      {opacity:1,translate:'-50% 2px',scale:1.14,offset:.24},
      {opacity:1,translate:'-50% 5px',scale:1,offset:.7},
      {opacity:0,translate:'-50% 13px'}],890,delay);
    motion.onfinish=motion.oncancel=()=>tag.remove();
  }
  // The game resolves immediately. Only the presentation uses the old state.
  function capture(cmd,a,b,c) {
    const p=g.hero, fight=g.battle;
    const old={cmd,a,b,c,phase:g.phase,turn:g.turn,hero:p.id,pos:p.pos,hp:p.hp,glory:p.glory,risk:p.risk,
      ap:g.ap,level:p.level,stats:statNames.map((_,i)=>g.stat(p,i)),doneCount:p.done.length,hand:p.hand.slice(),
      board:g.phase==='place'?{...g.board}:null,discardSize:g.discard.length,spentSize:g.spent.length,
      players:g.players.map(({id,pos,hp})=>({id,pos,hp})),battle:fight?{id:fight.id,source:fight.source,target:fight.target,
        stage:fight.stage,hp:fight.hp,count:fight.rolls.length,private:fight.private}:null,
      last:g.log[0],rolls:[],items:[],shuffled:false};
    if (prefs.speed) {
      old.tasksTop=$('.tasks')?.offsetTop;
      old.gearCount=p.gear.length;
    }
    g.onEvent=(event,value,player)=>{
      if (event==='die') old.rolls.push(value);
      if (event==='shuffle') old.shuffled=true;
      if (event==='trap') old.trap=value;
      if (event==='item') {
        old.items.push({id:value,player:player.id});
        Sfx.speak(value,player.id);
      }
    };
    HandFX.capture(old);
    BoardFX.capture(old);
    return old;
  }
  function animatePoints(id,from,to,delay=0,source) {
    if (!prefs.speed || from===to) return;
    const icons=document.querySelectorAll(`.resources .${id}`);
    if (!icons.length) return;
    const gain=to>from, n=Math.abs(to-from), start=source?.getBoundingClientRect();
    const stagger=Math.min(90,360/n);
    for (let i=0;i<n;i++) {
      const point=icons[Math.min(icons.length-1,from+i)];
      const rect=point.getBoundingClientRect();
      const offset=gain?0:Math.min(from,10)-i-icons.length;
      const x=rect.left+rect.width*(.5+Math.max(0,offset)), y=rect.top+rect.height/2;
      const spread=(i-(n-1)/2)*Math.min(24,128/n);
      const dx=start?start.left+start.width/2-x:spread-32, dy=start?start.top+start.height/2-y:58;
      const mote=point.cloneNode(true);
      mote.classList.add('reward-mote');
      mote.style.left=x+'px';
      mote.style.top=y+'px';
      document.body.append(mote);
      const at=delay+i*stagger;
      const flight=animate(mote,gain?[
        {opacity:0,translate:`${dx}px ${dy}px`,scale:.5},
        {opacity:1,translate:`${dx*.7+spread}px ${dy*.7-26}px`,scale:1.6,offset:.3},
        {opacity:1,translate:'-50% -50%',scale:1}
      ]:[
        {opacity:1,translate:'-50% -50%',scale:1.2},
        {opacity:1,translate:`${spread*.4}px -16px`,scale:1.6,offset:.32},
        {opacity:0,translate:`${spread-24}px 42px`,rotate:'-55deg',scale:.35}
      ],gain?520:430,at);
      flight.onfinish=flight.oncancel=()=>mote.remove();
      if (gain && from+i<icons.length) animate(point,[{opacity:0},{opacity:1,scale:1.5},{opacity:1,scale:1}],230,at+460);
    }
  }
  function signal(html) {
    const host=modal.open?modal:document.body;
    const box=document.createElement('div');
    box.className='fx-signal'; box.setAttribute('role','status');
    box.innerHTML=html;
    host.append(box);
    animate(box,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],220);
    setTimeout(()=>box.remove(),2800);
  }
  function interfaceMotion(old) {
    if (!prefs.speed || !old) return;
    const enter=[{opacity:0,translate:'0 9px'},{opacity:1,translate:'none'}];
    if (g.phase==='pass' || old.cmd==='start' || old.phase==='pass') {
      animate($('.curtain') || $('.profile'),enter,260);
    }
    const tasks=$('.tasks');
    if (tasks && old.tasksTop!=null && tasks.offsetTop!==old.tasksTop) {
      animate(tasks,[{translate:`0 ${old.tasksTop-tasks.offsetTop}px`},{translate:'none'}],230);
    }
    if (g.phase!==old.phase || old.cmd==='start' || old.pos!==g.hero.pos || !!old.battle!==!!g.battle) {
      animate($('.actions:not(.in-battle)'),enter,210);
    }
    if (old.cmd==='target') animate($('.targets .chosen'),[{scale:.965},{scale:1}],160);
    if (old.hero!==g.hero.id) return;
    if (old.gearCount!==g.hero.gear.length) {
      animate($('.inventory'),[{boxShadow:'inset 0 0 24px #efc57955'},{boxShadow:'none'}],460);
    }
    document.querySelectorAll('.hand .stats b').forEach((el,i)=>{
      if (+el.textContent!==old.stats[i] && el.offsetWidth) counter(el,old.stats[i]);
    });
  }
  function feedback(old,impact=0) {
    const p=g.hero;
    animatePoints('bolt',old.ap,g.ap);
    animatePoints('star',old.glory,p.glory,impact,old.pos!==p.pos && p.glory>old.glory ? $('.tile.current') : null);
    if (prefs.speed && old.risk!==p.risk && !g.solo) {
      const target=$('.resources .skull');
      delta(target.parentElement,p.risk-old.risk,impact);
      counter(target.nextElementSibling,old.risk,impact);
    }
    if (p.hp!==old.hp) {
      const healed=p.hp>old.hp, delay=healed?0:impact;
      if (healed) Sfx.play('heal');
      const life=$('.identity .life');
      animateHearts(life,old.hp,p.hp,delay);
      delta(life,p.hp-old.hp,delay);
    }
    const messages=[];
    const last=g.log[0];
    if (!prefs.speed && old.ended && old.rolls.length && old.ended.rolls.length) {
      const r=old.ended.rolls.at(-1);
      const enemy=Combat.monster(old.ended)?.name || g.name;
      messages.push(`<strong>${enemy} ${r.a+r.power} : ${r.d+r.defense} ${heroes[g.players[old.ended.target].id].name}</strong>`);
    }
    if (old.last!==last && !g.battle && (last.icon==='skull' || last.icon==='bag' ||
        last.icon==='dice' && !old.ended && (old.cmd==='mission' || old.cmd==='attempt') ||
        last.icon==='map' && old.cmd==='move' && p.pos===old.pos)) {
      messages.push(`<div>${icon(last.icon,16)} ${last.text}</div>`);
    }
    if (old.level!==p.level) {
      const changes=statNames.map((_,i)=>`${icon(statIcons[i],16)} ${old.stats[i]} → ${g.stat(p,i)}`).join('　');
      messages.push(`<strong>Уровень ${old.level} → ${p.level}</strong><div>${changes}</div>`);
    }
    if (old.doneCount<p.done.length) {
      animate($('.quest.done:last-of-type .stamp'),[{scale:2.4,opacity:0},{scale:.92,opacity:1},{scale:1}],380);
      messages.unshift(`<strong>${quests[p.done.at(-1)].name} · выполнено</strong>`);
    }
    for (const item of old.items) {
      const card=adventures[item.id];
      messages.push(`<div class="item-signal"><span class="mini ${card.art}">${artwork(card)}</span>${heroes[item.player].name} · ${card.name}</div>`);
      if (p.id===item.player) animate($('.inventory'),[{boxShadow:'0 0 18px var(--gold)'},{boxShadow:'none'}],640);
    }
    if (messages.length) signal(messages.join(''));
  }
  function after(old) {
    document.querySelectorAll('.fx-signal,.reward-mote').forEach(el=>el.remove());
    BoardFX.after(old);
    HandFX.after(old);
    const impact=DiceFX.after(old);
    interfaceMotion(old);
    if (!old || old.cmd==='start' || g.phase==='pass') return;
    if (g.phase==='over') {
      if (g.winner && old.phase!=='over') Sfx.play('win');
      animate($('.scoreboard'),[{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0'}],450);
    } else if (old.hero===g.hero.id && old.phase!=='pass') feedback(old,impact);
  }
  return {get speed(){return prefs.speed;},init,animate,openPopup,dismissPopup,animateHearts,animatePoints,settings,change,capture,after};
})();

function partyBar() {
  const portraits=g.players.map((p,i)=>p===g.hero?'':`<span data-player="${i}" class="${p.hp?'':'fallen'}" title="${heroes[p.id].name} · ${p.hp} здоровья">${portrait(p.id)}</span>`).join('');
  return btn('party',portraits+icon('users',19),'party-bar',false,'Осмотреть героев');
}
function partyDialog() {
  return dialog('Герои за столом',g.players.map(p=>{
    const items=[...p.gear,...p.curses].map(id=>{
      const c=adventures[id];
      return `<details><summary>${c.name}${c.charges?' · '+p.charges[id]+' жет.':''}</summary><p>${c.text}</p></details>`;
    }).join('');
    const states=[p.down?'На земле':'',p.undead?'Нежить':'',p.skillLost?'Без умения':'',p.mods.some(Boolean)?`Изменения до конца хода: ${p.mods.join(' / ')}`:'',...p.tracking.map(id=>quests[id].name)].filter(Boolean);
    return `<section class="party-player"><div>${portrait(p.id)}<div><strong>${heroes[p.id].name} · Ур. ${p.level}</strong>
      <div>${badge('heart',p.hp)} ${badge('star',p.glory)} ${badge('skull',p.risk)}</div><small>${p.hp?rooms[g.board[p.pos]].name:'Выбыл'}</small></div></div>
      ${p.hp?stats(p)+(states.length?`<p>${states.join(' · ')}</p>`:'')+(items||'<small>Нет подготовленных карт</small>'):''}</section>`;
  }).join(''));
}
function results() {
  const rows=g.players.map(p=>{
    const kills=Object.entries(p.kills||{}), total=kills.reduce((sum,[,n])=>sum+n,0);
    return `<section class="score ${g.winner===p.id?'victor':''}"><strong>${heroes[p.id].name}</strong>
      <div>Уровень ${p.level} · ${badge('heart',p.hp)} ${badge('star',p.glory)}</div>
      <p>Получено ран: ${p.wounds||0}</p><p>Монстры: ${total}${total?' · '+kills.map(([name,n])=>name+(n>1?' ×'+n:'')).join(', '):''}</p>
      <p>Задания: ${p.done.length}${p.done.length?' · '+p.done.map(id=>quests[id].name).join(', '):''}</p></section>`;
  }).join('');
  return `<div class="scoreboard">${rows}</div>`;
}
