'use strict';

const FX = (()=>{
  const key = 'dungeon.effects.v1';
  const prefs = {speed:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1,volume:.38,ambient:true};
  function apply() {
    const root=document.documentElement;
    root.classList.toggle('no-motion',!prefs.speed);
    root.style.setProperty('--motion',prefs.speed);
    Sfx.set(prefs.volume,prefs.ambient);
  }
  function init() {
    try { Object.assign(prefs,JSON.parse(localStorage.getItem(key))); }
    catch { toast('Не удалось прочитать настройки эффектов.'); }
    apply();
  }
  function settings() {
    return dialog('Анимации и звук',`<label class="preference">Скорость анимаций<select id="motion">
      ${[[1,'Обычная'],[.55,'Быстрая'],[0,'Без анимаций']].map(([value,label])=>`<option value="${value}" ${value===prefs.speed?'selected':''}>${label}</option>`).join('')}</select></label>
      <label class="preference">Громкость · <output id="volume-value">${Math.round(prefs.volume*100)}%</output>
      <input id="volume" type="range" min="0" max="100" value="${Math.round(prefs.volume*100)}"></label>
      <label class="option"><input id="ambient" type="checkbox" ${prefs.ambient?'checked':''}>Звуки подземелья: факелы, капли и эхо</label>
      <p class="muted">Настройки сохраняются автоматически.</p>`);
  }
  function change(el) {
    if (el.id==='motion') prefs.speed=+el.value;
    else if (el.id==='ambient') prefs.ambient=el.checked;
    else if (el.id==='volume') prefs.volume=+el.value/100;
    else return false;
    apply();
    if (el.id==='volume') Sfx.play('dice');
    try { localStorage.setItem(key,JSON.stringify(prefs)); }
    catch { toast('Браузер не сохранил настройки эффектов.'); }
    return true;
  }
  modal.addEventListener('input',e=>{
    if (e.target.id==='volume') $('#volume-value').value=e.target.value+'%';
  });
  function animate(el,frames,ms,delay=0) {
    if (!prefs.speed || !el) return null;
    return el.animate(frames,{duration:ms*prefs.speed,delay:delay*prefs.speed,fill:'backwards',easing:'ease-out'});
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
    g.onEvent=(event,value,player)=>{
      if (event==='die') old.rolls.push(value);
      if (event==='shuffle') old.shuffled=true;
      if (event==='trap') old.trap=value;
      if (event==='item') old.items.push({id:value,player:player.id});
    };
    HandFX.capture(old);
    BoardFX.capture(old);
    return old;
  }
  function mote(from,to,id,n) {
    if (!from || !to || !prefs.speed) return;
    const start=from.getBoundingClientRect(), end=to.getBoundingClientRect();
    const el=document.createElement('span');
    el.className='reward-mote';
    el.innerHTML=icon(id,20)+'+'+n;
    el.style.left=end.left+'px'; el.style.top=end.top+'px';
    document.body.append(el);
    const x=start.left+start.width/2-end.left,y=start.top+start.height/2-end.top;
    const anim=animate(el,[{transform:`translate(${x}px,${y}px) scale(.5)`,opacity:0},
      {transform:`translate(${x}px,${y-32}px) scale(1.2)`,opacity:1,offset:.3},
      {transform:'none',opacity:1,offset:.88},{transform:'scale(.7)',opacity:0}],750);
    anim.oncancel=anim.onfinish=()=>el.remove();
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
  function feedback(old) {
    const p=g.hero, pulse=[{scale:1},{scale:1.26,filter:'brightness(1.75)'},{scale:1}];
    if (old.ap>g.ap) animate($('.resources .bolt'),[{opacity:1},{opacity:0,scale:.4},{opacity:1}],400);
    for (const [field,id] of [['glory','star'],['risk','skull']]) {
      if (p[field]===old[field]) continue;
      const target=$(`.resources .${id}`);
      const gain=p[field]-old[field];
      if (gain>0) mote($('.tile.current'),target,id,gain);
      animate(target?.parentElement.querySelector('b'),pulse,360,gain>0?570:0);
    }
    if (p.hp!==old.hp) {
      const healed=p.hp>old.hp;
      if (healed) Sfx.play('heal');
      animate($('.life b'),pulse,350);
      for (let i=Math.min(p.hp,old.hp);i<Math.max(p.hp,old.hp);i++) {
        const heart=$(`.life span:nth-child(${i+1})`);
        if (healed) animate(heart,[{clipPath:'inset(100% 0 0)'},{clipPath:'inset(0)'}],460);
        else {
          animate(heart,[{opacity:1,filter:'none',scale:1.25},{opacity:.2,scale:1}],350);
          if (heart && prefs.speed) for (const side of [-1,1]) {
            const half=heart.firstElementChild.cloneNode(true);
            half.style.clipPath=side===1?'inset(0 0 0 50%)':'inset(0 50% 0 0)';
            half.classList.add('heart-half');
            heart.parentNode.append(half);
            half.style.left=heart.offsetLeft+'px';half.style.width=heart.offsetWidth+'px';
            const split=animate(half,[{transform:'none',opacity:1},{transform:`translate(${side*12}px,17px) rotate(${side*30}deg)`,opacity:0}],480);
            split.onfinish=()=>half.remove();
          }
        }
      }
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
    DiceFX.after(old);
    if (!old || old.cmd==='start' || g.phase==='pass') return;
    if (g.phase==='over') {
      if (g.winner && old.phase!=='over') Sfx.play('win');
      animate($('.scoreboard'),[{opacity:0,translate:'0 20px'},{opacity:1,translate:'0 0'}],450);
    } else if (old.hero===g.hero.id && old.phase!=='pass') feedback(old);
  }
  return {get speed(){return prefs.speed;},init,animate,settings,change,capture,after};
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
