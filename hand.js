'use strict';

const HandFX = (() => {
  const hidden = () => !g.solo && (g.battle || g.riskChoice || g.mapChoice || g.phase==='pass' ||
    g.players.some(p=>p.hp && g.treasures(p).length>g.capacity(p)));
  const discarding = () => !g.solo && g.phase==='draw' && g.hero.hand.length;
  const back = () => `<span class="card-back">${icon('tower',16)}</span>`;

  function marker(discard) {
    const normal = discard ? g.discard : g.deck, risk = discard ? g.spent : g.danger;
    const top = discard && (normal.at(-1) || risk.at(-1));
    const art = top ? `<span class="pile-top ${adventures[top].art}">${artwork(adventures[top])}</span>` : back();
    const html = art+(discard && discarding()?'Сброс':'');
    const cls = `hand-pile${normal.length || risk.length?'':' empty'}`;
    const label = discard?'Сброс':'Колода';
    return discard ? btn('pile',html,`${cls} pile-discard${discarding()?' accepts':''}`,false,label) : `<div class="${cls} pile-deck" role="img" aria-label="${label}" data-tip="${label}">${html}</div>`;
  }
  function pile() {
    function list(ids,title) {
      const rows = ids.slice(-5).reverse().map(id=>{
        const c = adventures[id];
        return `<div class="row quest"><span class="mini ${c.art}">${artwork(c)}</span><span class="copy"><strong>${c.name}</strong>${cardCaption(id,g.hero)}</span></div>`;
      }).join('');
      return `<h3>${title}</h3>${rows || '<p>Пока пусто.</p>'}`;
    }
    return dialog('Сброс · последние карты',list(g.discard,g.solo?'Слава':'Приключения')+(g.solo?list(g.spent,'Риск'):''));
  }
  function option(id,i) {
    if (discarding()) return {limit:g.discardLimit('hand',i)};
    const limit = g.restriction(id);
    if (limit && isRisk(id) && g.rivals.length>1) {
      const other = g.rivals.find(p=>p!==g.target && !g.restriction(id,-1,p));
      if (other) return {limit:'',target:other};
    }
    return {limit:limit || (g.choices(id)?.length===0?'Нет доступной цели.':''),target:g.target};
  }
  function spread(i,count) {
    const x = (2*i+1-count)/Math.max(count-1,4);
    return `--fan-angle:${x*3}deg;--fan-drop:${x*x*4-2}px`;
  }
  function face(c,mark) {
    return `<span class="drawing ${c.art}">${artwork(c)}</span>${mark}<strong>${c.name}</strong>`;
  }
  function card(id,i,ids) {
    const c = adventures[id], risk = isRisk(id), {limit,target} = option(id,i);
    const drop = discarding(), price = g.price(id,target);
    const tag = limit || (drop?'Можно сбросить':'Можно сыграть');
    const choose = !limit && !drop && (g.choices(id) || risk && (target!==g.target || g.phase!=='evil' && g.rivals.length>1));
    const action = drop?`finish:hand:${i}`:choose?`hand:${i}`:`play:hand:${i}`;
    const label = drop?'Сбросить':choose?'Цель…':'Сыграть';
    return `<div class="card ${c.art} ${risk?'danger':''} ${limit?'unavailable':'playable'}" data-id="${id}" data-index="${i}" style="${spread(i,ids.length)}">
      ${face(c,badge(risk?'skull':'star',price))}
      ${btn(`hand:${i}`,'','card-info',false,`${c.name}: ${effect(c)}. ${tag}`)}
      ${limit?'':btn(action,label,'quick',false,drop?`Сбросить «${c.name}» и закончить ход`:`${label} · ${c.name} · ${price} ${risk?'риска':'славы'}`)}
    </div>`;
  }
  function inventory(p) {
    const count=p.gear.length+p.lair.length+p.curses.length;
    let cards='', index=0;
    function item(action,id,mark='') {
      const c=adventures[id];
      if (c.charges) mark=`<span class="badge">${p.charges[id]}</span>`;
      cards+=`<button type="button" class="card kit-item ${c.art}" data-act="${action}" data-id="${id}"
        style="${spread(index++,count)}" ${g.battle?'disabled':''}>${face(c,mark)}</button>`;
    }
    p.gear.forEach((id,i)=>item(`gearcard:${i}`,id));
    p.lair.forEach((m,i)=>item(`laircard:${i}`,m.id,badge('heart',m.hp)));
    p.curses.forEach((id,i)=>item(`curse:${i}`,id));
    const protect=`<button type="button" class="protect" data-act="protect" aria-pressed="${!p.noProtection}"
      aria-label="Автозащита" data-tip="Автозащита: ${p.noProtection?'выкл.':'вкл.'}" ${g.battle?'disabled':''}>${icon('shield',19)}</button>`;
    return `<section class="inventory" aria-label="Инвентарь">
      <button type="button" class="kit-toggle" data-act="inventory" aria-expanded="false" aria-controls="kit-head kit-cards" aria-label="Инвентарь">
        <span>${icon('bag',18)} Инвентарь</span>${icon('close',19)}
      </button>
      <div class="kit-head" id="kit-head">${stats(p)}${protect}</div>
      <div class="racks" id="kit-cards">${cards}</div></section>`;
  }
  function toggleInventory() {
    hide();
    TableDrag.hideTip();
    const button=$('.kit-toggle');
    const open=button.getAttribute('aria-expanded')==='false';
    button.setAttribute('aria-expanded',open);
    button.setAttribute('aria-label',open?'Закрыть инвентарь':'Инвентарь');
    FX.animate($(open?'.racks':'.fan'),[{opacity:0},{opacity:1}],160);
  }
  function inventoryTarget(id) {
    const button=$('.kit-toggle[aria-expanded="false"]');
    if (button?.offsetWidth) return button;
    return id && $(`.kit-item[data-id="${id}"]`) || $('.racks');
  }
  function view() {
    hide();
    const ids=g.hero.hand;
    return `<div class="hand"><div class="hand-cards">
      <div class="hand-head">${marker(false)}${marker(true)}</div>
      <div class="fan">${hidden()?'<p>Карты в руке скрыты</p>':ids.map(card).join('') || '<p>На руке нет карт.</p>'}</div>
      </div>${inventory(g.hero)}</div>`;
  }

  function changes(id,target) {
    const p = g.hero, c = adventures[id];
    const lines = [];
    function change(name,from,to) {
      if (from!==to) lines.push(`<span>${name} ${from} → <b>${to}</b></span>`);
    }
    if (isRisk(id)) {
      if (target && target.risk>=g.price(id,target)) change(`Риск · ${heroes[target.id].name}`,target.risk,target.risk-g.price(id,target));
    } else {
      if (p.glory>=c.cost) change('Слава',p.glory,p.glory-c.cost);
      if (c.kind==='treasure' || c.kind==='boon') {
        const equipped = {...p,gear:[...p.gear,id]};
        statNames.forEach((name,i)=>change(name,g.stat(p,i),g.stat(equipped,i)));
        change('Мест для сокровищ',g.capacity(p),g.capacity(equipped));
      }
      if (id==='a9' || id==='a49') change('Здоровье',p.hp,Math.min(p.hp+1,heroes[p.id].hp));
      if (id==='a39') change('Магия до конца хода',g.stat(p,1),g.stat(p,1)+1);
    }
    return lines.length ? `<div class="hand-changes">${lines.join('')}</div>` : '';
  }

  function questPreview(id,c) {
    const {done,label,mark,tracking} = Missions.status(id);
    const route = c.to && !tracking && !done ? `${label} → ${rooms[c.to].name}` : label;
    const goal = c.monster ? ` Победите монстра «${c.monster.name}».` : '';
    const body = `<p>${c.text || ''}${goal}</p><small class="gold">${Missions.reward(c)}</small>`;
    return {subtitle:icon(mark,15)+route,body};
  }
  function handPreview(id,c,index) {
    const {limit,target} = option(id,index);
    const hint = limit || (discarding()?'Сбросить и закончить ход':isRisk(id)?`Цель: ${heroes[target.id].name}`:'');
    const subtitle = `${kinds[c.kind]} ${badge(isRisk(id)?'skull':'star',g.price(id,target))}`;
    const body = `<p>${c.text}</p>${discarding()?'':changes(id,target)}${hint?`<small class="${limit?'muted':'gold'}">${hint}</small>`:''}`;
    return {subtitle,body,target};
  }
  const questButton = 'button[data-act^="quest:"]';
  let active, look;
  function hide() {
    if (!active) return;
    active.classList.remove('inspected');
    look.remove();
    active = look = null;
  }
  function inspect(el,enlarge=false) {
    if (el===active && !enlarge || !el?.isConnected || document.documentElement.classList.contains('dragging')) return;
    const quest = el.matches(questButton);
    if (quest ? Tutorial.active && !el.classList.contains('lesson-target') : modal.open || hidden()) return;
    hide();
    const id = quest ? el.dataset.act.split(':')[1] : el.dataset.id;
    const c = quest ? quests[id] : adventures[id], monster = c.monster || c;
    const {subtitle,body,target} = quest ? questPreview(id,c) : el.matches('.kit-item') ?
      {subtitle:c.slot || kinds[c.kind],body:`<p>${c.text}</p>`} : handPreview(id,c,+el.dataset.index);
    active = el;
    active.classList.add('inspected');
    look = document.createElement('div');
    look.className = enlarge?'hand-look enlarged':'hand-look';
    look.setAttribute('role','tooltip');
    look.innerHTML = `<div class="row"><span class="mini ${c.art}">${artwork(c)}</span><span class="copy"><strong>${c.name}</strong><small>${subtitle}</small></span></div>
      ${monster.stats?`<div class="hand-changes">${monster.stats.map((n,i)=>badge(statIcons[i],n)).join('')}${badge('heart',monster.hp)}</div>`:''}
      ${body}${cardCaption(id,target)}`;
    (modal.open?modal:document.body).append(look);
    const r = el.getBoundingClientRect(), h = look.offsetHeight, w = look.offsetWidth;
    const side = quest && r.left>=w+24;
    const x = side ? r.left-w-16 : r.left+(r.width-w)/2;
    const above = r.top>=h+24 || quest && r.top>innerHeight-r.bottom;
    const y = side ? r.top+(r.height-h)/2 : above ? r.top-h-16 : r.bottom+10;
    look.style.left = `${Math.max(8,Math.min(innerWidth-w-8,x))}px`;
    look.style.top = `${Math.max(8,Math.min(innerHeight-h-8,y))}px`;
    FX.animate(look,[{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],130);
  }
  document.addEventListener('pointermove',e=>{
    if (e.pointerType!=='mouse' || e.buttons) return;
    const el = e.target.closest(`.hand .card,${questButton}`);
    if (!el) return;
    inspect(el);
    if (active!==el || !FX.speed || !el.classList.contains('card')) return;
    const r = el.getBoundingClientRect(), x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
    el.style.setProperty('--tilt',`rotateX(${(0.5-y)*10}deg) rotateY(${(x-0.5)*13}deg)`);
    el.style.setProperty('--light',`${x*100}% ${y*100}%`);
  });
  document.addEventListener('pointerout',e=>{ if (active && e.pointerType==='mouse' && !active.contains(e.relatedTarget)) hide(); });
  document.addEventListener('focusin',e=>{
    if (e.target.matches(`${questButton}:focus-visible,.kit-item:focus-visible`)) inspect(e.target);
    else if (e.target.matches('.fan .card button:focus-visible')) inspect(e.target.closest('.card'));
  });
  document.addEventListener('focusout',e=>{ if (active?.contains(e.target)) hide(); });
  window.addEventListener('scroll',hide,true);
  window.addEventListener('resize',hide);
  window.addEventListener('blur',hide);

  function center(el) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    return [r.left+r.width/2,r.top+r.height/2];
  }
  function capture(before) {
    hide();
    const fan = $('.fan');
    if (!fan) return;
    before.fanScroll = fan.scrollLeft;
    if (!FX.speed) return;
    if (before.cmd==='sort') before.positions = new Map(Array.from(fan.querySelectorAll('.card'),el=>[el.dataset.id,center(el)[0]]));
    if (before.cmd==='finish') {
      before.piles = [center($('.pile-deck')),center($('.pile-discard'))];
      before.fanPoints = Array.from(fan.querySelectorAll('.card'),center);
    } else if (before.cmd==='play' && before.a==='hand') {
      before.playFrom = center(fan.querySelector(`[data-index="${before.b}"]`));
    }
  }
  function flight(html,frames,ms,delay=0) {
    const el = document.createElement('div');
    el.className = 'hand-flight';
    el.setAttribute('aria-hidden','true');
    el.innerHTML = html;
    (modal.open?modal:document.body).append(el);
    const animation = FX.animate(el,frames,ms,delay);
    if (!animation) el.remove();
    else animation.onfinish = animation.oncancel = ()=>el.remove();
  }
  const atPoint = ([x,y],scale=1,angle=0) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${scale}) rotate(${angle}deg)`;
  function deal(fan,all,old,delay) {
    const from = center($('.pile-deck')), r = fan.getBoundingClientRect();
    for (const el of fan.querySelectorAll('.card')) {
      if (!all && old.includes(el.dataset.id)) continue;
      const to = center(el);
      if (to[0]<r.left || to[0]>r.right || to[1]>innerHeight+60 || to[1]<-60) continue;
      flight(back(),[{transform:atPoint(from,.25,-18)},{transform:atPoint(to,.92)+' rotateY(90deg)'}],240,delay);
      FX.animate(el,[{opacity:0,transform:'rotateY(-85deg)'},{opacity:1,transform:'rotateY(0deg)'}],145,delay+215);
      delay+=62;
    }
  }
  function pass(before,discard) {
    const stack = [innerWidth/2,innerHeight*.83];
    before.fanPoints?.forEach((from,i)=>{
      if (from[0]<0 || from[0]>innerWidth) return;
      const drop = before.a==='hand' && +before.b===i;
      flight(back(),[{transform:atPoint(from)+' rotateY(90deg)'},{transform:atPoint(from,1,6),offset:.28},
        {transform:atPoint(drop?discard:stack,drop ? .26 : .48,Math.random()*18-9),opacity:1,offset:.87},
        {opacity:0,transform:atPoint(drop?discard:stack,.22)}],405,i*30);
    });
    if (before.a==='gear' || before.a==='lair') flight(back(),[{transform:atPoint([innerWidth/2,innerHeight/2])},{transform:atPoint(discard,.25,12),opacity:0}],370);
  }
  function after(before) {
    hide();
    document.querySelectorAll('.hand-flight').forEach(el=>el.remove());
    const fan = $('.fan'), start = !before || before.cmd==='start';
    const opening = start || before.phase==='pass';
    const passing = !start && g.phase==='pass' && before.phase!=='pass';
    const entered = fan && !hidden() && (opening || g.hero.hand.some(id=>!before.hand.includes(id)));
    const played = !start && before.cmd==='play' && before.a==='hand' && !g.hero.hand.includes(before.hand[before.b]) && before.hand[before.b];
    const discarded = !start && (g.discard.length>before.discardSize || g.spent.length>before.spentSize);
    if (fan && !opening) fan.scrollLeft = entered ? fan.scrollWidth : before.fanScroll || 0;
    if (before?.shuffled) Sfx.play('shuffle');
    else if (before && (entered || passing || played || discarded || before.cmd==='sort')) Sfx.play('card');
    if (!FX.speed || !fan && !passing) return;
    const deck = center($('.pile-deck')) || before?.piles?.[0], discard = center($('.pile-discard')) || before?.piles?.[1];
    if (passing && discard) pass(before,discard);
    if (before?.shuffled && deck) {
      for (let i=0;i<4;i++) flight(back(),[{transform:atPoint(discard,.25)},
        {transform:atPoint([(deck[0]+discard[0])/2,deck[1]-45-i*10],.55,i*12-18)},
        {transform:atPoint(deck,.24),opacity:.6}],350,i*48+(passing?300:0));
    }
    if (!fan) return;
    if (entered) deal(fan,opening,before?.hand,before?.shuffled?440:0);
    if (before?.positions) for (const card of fan.querySelectorAll('.card')) {
      const dx=before.positions.get(card.dataset.id)-center(card)[0];
      if (dx) FX.animate(card,[{translate:`${dx}px 0`},{translate:'0 0'}],200);
    }
    if (opening && !g.solo) {
      const pos = [innerWidth/2,innerHeight*.28];
      flight(`<span class="hero-intro">${portrait(g.hero.id)}<strong>${g.name}</strong></span>`,[
        {transform:atPoint(pos,.84),opacity:0},{transform:atPoint(pos),opacity:1,offset:.18},
        {transform:atPoint(pos),opacity:1,offset:.72},{transform:atPoint(pos,1.04),opacity:0}],1050);
    }
    const mid = [innerWidth/2,innerHeight*.44];
    if (played) {
      const c = adventures[played], to = discarded ? discard : center(g.battle?$('.versus'):inventoryTarget(played));
      const face = hidden() ? back() : `<span class="played-face ${c.art}"><span class="drawing">${artwork(c)}</span><strong>${c.name}</strong></span>`;
      flight(face,[{transform:atPoint(before.playFrom || deck,.8,-7)},
        {transform:atPoint(mid,1.24),offset:.38},{transform:atPoint(mid,1.24),offset:.64},
        {transform:atPoint(to,.23,Math.random()*24-12),opacity:0}],570);
    } else if (discarded) {
      flight(back(),[{transform:atPoint(mid,.85,-8)},{transform:atPoint(discard,.26,Math.random()*28-14),opacity:0}],340);
    }
  }
  return {view,pile,inspect,hide,capture,after,toggleInventory,inventoryTarget};
})();

function hand() { return HandFX.view(); }
