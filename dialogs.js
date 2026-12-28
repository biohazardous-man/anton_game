'use strict';

function dialog(title,body,locked=false) {
  return `<div class="dialog-head"><h2 id="dialog-title">${title}</h2>${locked?'':btn('close',icon('close',20),'',false,'Закрыть')}</div>${body}`;
}
function illustration(c) {
  return `<div class="illustration ${c.art}">${artwork(c)}</div>`;
}
function setupDialog() {
  const solo = setup.length===1;
  return dialog('Новая игра',`<div class="switcher">${btn('mode:1','Соло',solo?'chosen':'')}${[2,3,4].map(n=>btn('mode:'+n,`${n} игрока`,setup.length===n?'chosen':'')).join('')}</div>
    <p>${solo?'Выполните 3 задания и вернитесь ко входу.':'Хотсит на одном устройстве. Выполните 3 задания или останьтесь последним героем.'}</p>
    ${setup.map((key,i)=>`<label class="select-hero">${portrait(key)}<span>${solo?'Герой':`Игрок ${i+1}`}<select data-player="${i}">${Object.entries(heroes).map(([id,h])=>`<option value="${id}" ${id===key?'selected':''}>${h.name} · ${h.role}</option>`).join('')}</select></span></label>`).join('')}
    <p class="muted">${solo?'':'Первый игрок определяется случайно. '}Новая партия заменит текущее сохранение.</p>${btn('start','Начать игру','primary')}`);
}
function rulesDialog() {
  return dialog('Правила игры',`<div class="guide">
    <h3>Цель</h3><p>Выполните три задания. В соло затем вернитесь во Врата замка. В хотсите можно также победить, если все соперники погибли.</p>
    <h3>Ход</h3><ol>
    <li>В начале хода герой получает по действию за единицу скорости.</li>
    <li>В хотсите выберите соперника. Оплатите монстров и проклятья его риском. Разыгрывайте их по одному.</li>
    <li>Положите бесплатную локацию на одну из клеток с плюсом. Карту можно перетаскивать и масштабировать.</li>
    <li>В фазе подвигов переходите в соседние локации и исследуйте новые за 1 действие. Нажмите на карту в руке, чтобы сыграть её за славу. Нажмите на портрет, чтобы применить умение.</li>
    <li>В соло можно взять карту славы. В хотсите сбросьте одну карту и доберите до пяти. Одно неиспользованное действие сохранится для вызова в чужой ход.</li></ol>
    <h3>Локации</h3><p>${icon('star',15)} Славу даёт первое посещение за ход. Если вы не двигались, получите очки в конце хода. ${icon('skull',15)} В хотсите так же копится риск. В соло при каждом переходе за каждое очко риска бросьте кубик. Каждый результат не выше риска вызывает событие. Первыми действуют проклятья.</p>
    <p>Преграды проверяются при входе, выходы — при уходе. Шипы (!) ранят, завал (+) стоит лишнего действия, из ямы нужно подняться. Нажмите на локацию для подробностей, когда она недоступна для перехода.</p>
    <h3>Задания</h3><p>Нажмите на задание, чтобы увидеть условие. Первая попытка за ход бесплатна, повторные стоят по действию. Успех даёт уровень и завершает подвиги. В хотсите общее задание получает первый выполнивший его герой.</p>
    <h3>Бой</h3><p>Обе стороны бросают кубик и прибавляют одну и ту же характеристику своих персонажей. Проигравший получает рану. При равенстве никто не ранен. За действие защитник может вызвать противника на повторный бой и выбрать характеристику.</p>
    <p>Рана обычному монстру приносит 1 славу. В соло победа над ним также даёт карту. Рана героя от чужого монстра добавляет 1 риск. Монстры из заданий не дают таких наград.</p>
    <h3>Карты в соло</h3><p>Преимущества доступны у входа, сокровища — на этапе награды в бою. Мгновенные карты можно разыгрывать в фазе подвигов.</p>
    <p class="muted">Партия сохраняется в этом браузере после каждого действия.</p></div>`);
}
function roomDialog(pos) {
  const id = pos ? g.board[pos] : g.nextTile, r = rooms[id];
  const obstacle = r.obstacle==='pit'?'Яма: скорость 5+ или падение.':r.obstacle==='spikes'?'Шипы: скорость 5+ или 1 рана.':'';
  const exits = [...r.exits].map((e,i)=>e==='.'?'':`${['Север','Восток','Юг','Запад'][i]}: ${{'#':'стена','!':'шипы, скорость 5+ или 1 рана','+':'завал, бой 5+ или ещё 1 действие'}[e]}.`).filter(Boolean);
  return dialog(r.name,`<div class="tile detail">${tileContent(id,pos)}</div>
    ${r.photo?image(r.photo,r.name,'scan'):''}<p>${badge('star',r.glory)} славы · ${badge('skull',r.risk)} риска</p><p>${obstacle} ${exits.join(' ') || 'Все выходы открыты.'}</p>
    ${pos===g.hero.pos?'<p>Вы здесь.</p>':''}${pos&&g.canMove(pos)?btn('move:'+pos,'Перейти · 1 действие','primary'):''}`);
}
function questDialog(id) {
  const q = quests[id], p = g.hero, done = p.done.includes(id);
  const where = Object.values(g.board).includes(q.where), reason = g.questLimit(id);
  return dialog(q.name,`${illustration(q)}<h3>${id===g.common?'Общее задание':g.solo?'Задание':'Личное задание'} · ${rooms[q.where].name}</h3>
    <p>${questText(q)}</p><p class="gold">Награда: +1 уровень, +${q.heal} здоровья.</p>
    ${done?'<p>Задание выполнено.</p>':!where?'<p>Локация ещё не открыта. Продолжайте исследование.</p>':reason?`<p>${reason}</p>`:btn('attempt:'+id,`Попытаться · ${g.attempts?'1 действие':'бесплатно'}`,'primary')}`);
}
function heroDialog() {
  const p = g.hero, h = heroes[p.id];
  const lock = g.phase!=='act' ? 'Нужна фаза подвигов.' : g.skillUsed ? 'Умение уже использовано.' : h.effect==='heal' && h.hp===p.hp ? 'Здоровье уже полное.' : p.glory<h.cost ? 'Недостаточно славы.' : '';
  return dialog(`${h.name} · ${h.role}`,`${h.photo?image(h.photo,h.name,'scan'):portrait(p.id)}${stats(p)}<h3>${h.skill}</h3><p>${effect(h)} за ${h.cost} славы. Один раз за ход.</p>
    <p>Здоровье: ${p.hp} / ${h.hp}. Уровень: ${p.done.length+1}.</p>${lock?`<p class="muted">${lock}</p>`:btn('skill','Применить умение','primary')}`);
}
function cardDialog(zone,index) {
  const lair = zone==='lair', p = g.hero, card = p[zone][index], id = lair ? card.id : card;
  const c = adventures[id], lock = g.restriction(id,lair?index:-1);
  const canDiscard = g.phase==='draw' && !g.solo && p.hand.length && (zone==='hand' || c.kind!=='boon');
  const action = isRisk(id) && g.target ? `Сыграть · цель: ${heroes[g.target.id].name}` : 'Сыграть карту';
  return dialog(c.name,`${illustration(c)}<h3>${kinds[c.kind]}${c.slot?' · '+c.slot:''} · ${badge(isRisk(id)?'skull':'star',c.cost)}</h3>
    <p>${effect(c)}${c.effect==='trap'?' или потеря 1 здоровья.':''}${lair?` · Осталось здоровья: ${card.hp}`:''}</p>
    ${c.stats?`<p>${c.stats.map((n,i)=>`${statNames[i]}: ${n}`).join(' · ')}</p>`:''}
    ${canDiscard ? btn(`finish:${zone}:${index}`,'Сбросить и закончить ход','primary') : zone==='gear' ? '<p>Предмет действует, пока он в инвентаре.</p>' : lock ? `<p class="muted">${lock}</p>` : btn(`play:${zone}:${index}`,action,'primary')}`);
}
function itemRow(zone,idx) {
  const item = g.hero[zone][idx], c = adventures[zone==='lair'?item.id:item];
  return btn(`${zone}card:${idx}`,`<span class="mini ${c.art}">${artwork(c)}</span><span class="copy"><strong>${c.name}</strong><small>${effect(c)}</small></span>${icon('arrow',15)}`,'row quest');
}
function gearDialog() {
  const p = g.hero, h = heroes[p.id], n = p.gear.filter(id=>adventures[id].kind==='boon').length;
  return dialog('Инвентарь',`<p>Преимущества: ${n}/${h.boons} · Сокровища: ${p.gear.length-n}/${h.treasures}</p>
    ${p.gear.map((_,i)=>itemRow('gear',i)).join('') || '<p class="muted">Пока пусто. Сыграйте постоянную карту с руки.</p>'}
    ${g.solo?'':`<h3>Логово · ${p.lair.length}/3</h3>${p.lair.map((_,i)=>itemRow('lair',i)).join('') || '<p>В логове нет монстров.</p>'}`}`);
}
function attackButtons(action) {
  return `<div class="attack">${statNames.map((name,i)=>btn(`${action}:${i}`,icon(statIcons[i])+name,'secondary')).join('')}</div>`;
}
function duelDialog() {
  return dialog('Вызов на бой',g.rivals.filter(p=>p.pos===g.hero.pos).map(p=>`<h3>${heroes[p.id].name} · ${p.hp} здоровья</h3><p>Выберите форму боя. Цена: 1 действие.</p>${attackButtons(`duelTarget:${g.players.indexOf(p)}`)}`).join(''));
}
function fightDialog() {
  const b = g.battle, p = g.defender, m = adventures[b.id], enemy = m ? m.name : g.name;
  const name = heroes[p.id].name;
  let body = `<div class="versus"><div>${m?artwork(m):portrait(g.hero.id)}<strong>${enemy}</strong>${badge('heart',m?b.hp:g.hero.hp)}</div>${icon('sword',27)}<div>${portrait(p.id)}<strong>${name}</strong>${badge('heart',p.hp)}</div></div>`;
  for (const roll of b.rolls) {
    const {stat,a,d,power,defense,diff} = roll;
    body += `<div class="roll"><b>${statNames[stat]}</b><span>${a} + ${power} = <b>${a+power}</b> &nbsp; : &nbsp; <b>${d+defense}</b> = ${d} + ${defense}</span>${diff?`${diff>0?enemy:name}: −1 здоровье`:'Ничья'}</div>`;
  }
  if (b.stage==='ready') {
    body += `<p>${enemy} атакует. ${statNames[m.attack]}: ${m.stats[m.attack]} против ${g.stat(p,m.attack)}.</p>${btn('strike',icon('dice')+' Бросить кубики','primary')}`;
  } else if (b.stage==='reply') {
    body += `<p>${name} может потратить 1 действие на вызов. Выберите форму боя или откажитесь.</p>${attackButtons('strike')}${btn('skip','Без вызова','primary')}`;
  } else {
    if (b.source==='evil' && b.hp) {
      body += '<h3>Куда отправить монстра?</h3>';
      if (g.hero.lair.length<3) body += btn('resolve:lair','В логово','primary');
      else body += g.hero.lair.map((a,i)=>btn('resolve:lair:'+i,`Вместо «${adventures[a.id].name}»`,'secondary')).join('');
      if (b.hp===m.hp) body += btn('resolve:hand','На руку после злодеяний','secondary');
    }
    if (g.solo) {
      if (!b.hp) body += `<p class="gold">${b.quest?'Задание выполнено!':'Монстр побеждён.'}</p>`;
      const loot = g.hero.hand.map((id,i)=>{
        const c = adventures[id];
        if (c.kind!=='treasure') return '';
        const why = g.restriction(id);
        return btn(`play:hand:${i}`,`${c.name} ${badge('star',c.cost)}`,'secondary',!!why,why);
      }).join('');
      if (loot) body += `<h3>Награда · можно надеть сокровища</h3>${loot}`;
    }
    body += btn('resolve',b.source==='evil' && b.hp ? 'В сброс' : 'Продолжить',b.source==='evil' && b.hp?'secondary':'primary');
  }
  return dialog(b.quest?quests[b.quest].name:'Бой',body,true);
}
function showDialog() {
  const [view,arg] = panel.split(':');
  const battle = g.battle && g.phase!=='over';
  if (!view && !battle) { modal.close(); modal.innerHTML=''; return; }
  const views = {
    new:setupDialog, rules:rulesDialog, journal:()=>dialog('Журнал',historyView()),
    room:()=>roomDialog(arg), preview:()=>roomDialog(), tasks:()=>dialog('Задания героя',questList()),
    quest:()=>questDialog(arg), hero:heroDialog, gear:gearDialog, hand:()=>cardDialog('hand',+arg),
    gearcard:()=>cardDialog('gear',+arg), laircard:()=>cardDialog('lair',+arg), duel:duelDialog
  };
  modal.innerHTML = battle ? fightDialog() : views[view]();
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function resetView() { Object.assign(camera,{zoom:1,x:0,y:0}); }
function zoom(step) {
  const prev = camera.zoom;
  camera.zoom = Math.max(.55,Math.min(3,prev*1.22**step));
  camera.x *= camera.zoom/prev;
  camera.y *= camera.zoom/prev;
  positionMap();
}
function act(action) {
  const [cmd,a,b] = action.split(':');
  panel = '';
  switch(cmd) {
    case 'close': return showDialog();
    case 'fit': resetView(); return positionMap();
    case 'zoom': return zoom(+a);
    case 'new': setup = g.players.map(p=>p.id); panel='new'; return showDialog();
    case 'mode':
      setup = [...new Set([...setup,...Object.keys(heroes)])].slice(0,+a);
      panel='new'; return showDialog();
    case 'start': g = new Game(setup); resetView(); break;
    case 'advance': g.advance(); resetView(); break;
    case 'target': g.targetIndex=+a; break;
    case 'finish': g.finishTurn(a,+b); resetView(); break;
    case 'random': {
      const cells = g.placements();
      g.place(cells[Math.floor(Math.random()*cells.length)]); resetView(); break;
    }
    case 'place': g.place(a); resetView(); break;
    case 'move': g.move(a); break;
    case 'explore': g.explore(); resetView(); break;
    case 'stand': g.hero.down=false; g.ap--; g.note(`${g.name} выбирается из ямы.`); break;
    case 'play': g.play(+b,a==='lair'); break;
    case 'skill': g.skill(); break;
    case 'attempt':
      g.attempt(a);
      if (!g.battle && g.phase==='act') toast(`${g.log[0].text} ${g.log[1].text}`);
      break;
    case 'strike': g.strike(+a); break;
    case 'skip': g.battle.stage='result'; break;
    case 'resolve': g.finishBattle(a,+b); break;
    case 'duelTarget': g.duel(+a,+b); break;
    default: panel=action; return showDialog();
  }
  save();
  render();
}
modal.addEventListener('cancel',e=>{
  e.preventDefault();
  if (panel) act('close');
});
modal.addEventListener('change',e=>{
  const i = +e.target.dataset.player, j = setup.indexOf(e.target.value);
  if (j>=0) setup[j] = setup[i];
  setup[i] = e.target.value;
  showDialog();
});
document.addEventListener('click',e=>{
  if (moved && e.detail) return;
  if (e.target===modal && panel) {
    const r = modal.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) act('close');
  }
  const button = e.target.closest('button[data-act]');
  if (button && !button.disabled) act(button.dataset.act);
});
document.addEventListener('pointerdown',e=>{
  moved=false;
  if (e.button===0 && e.target.closest('#board') && !e.target.closest('.controls'))
    drag={x:e.clientX,y:e.clientY,left:camera.x,top:camera.y};
});
document.addEventListener('pointermove',e=>{
  if (!drag) return;
  const x = e.clientX-drag.x, y = e.clientY-drag.y;
  if (!moved && Math.abs(x)+Math.abs(y)<5) return;
  moved=true;
  camera.x=drag.left+x; camera.y=drag.top+y;
  positionMap();
});
for (const event of ['pointerup','pointercancel']) document.addEventListener(event,()=>drag=null);
window.addEventListener('resize',positionMap);
document.addEventListener('wheel',e=>{
  if (!e.target.closest('#board')) return;
  e.preventDefault();
  zoom(-Math.sign(e.deltaY));
},{passive:false});
document.body.style.setProperty('--board',`url(${scenery('board')})`);
g = load();
render();
