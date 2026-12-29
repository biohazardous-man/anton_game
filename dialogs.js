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
    ${setup.map((key,i)=>`<label class="select-hero">${portrait(key)}<span>${solo?'Герой':`Игрок ${i+1}`}<select data-player="${i}">${Object.entries(heroes).map(([id,h])=>`<option value="${id}" ${id===key?'selected':''}>${h.name} · ${h.role}</option>`).join('')}</select></span></label><p class="muted">${heroes[key].skill}: ${heroes[key].description}</p>`).join('')}
    <label class="option"><input type="checkbox" id="legion" ${includeLegion?'checked':''}>Добавить «Легион» в колоду</label>
    <p class="muted">${solo?'Карты переноса и сдвига не участвуют.':'Первый игрок определяется случайно.'} Новая партия заменит текущее сохранение.</p>${btn('start','Начать игру','primary')}`);
}
function rulesDialog() {
  return dialog('Гробница Повелителя Мёртвых',`<div class="guide">
    <label class="option"><input type="checkbox" id="pixelArt" ${g.pixelArt?'checked':''}>Пиксельные иллюстрации вместо рисунков с карт</label>
    <h3>Цель</h3><p>Выполните три задания. В соло затем вернитесь в преддверие гробницы. В хотсите можно также победить, если все соперники погибли.</p>
    <h3>Ход</h3><ol>
    <li>В начале хода герой получает по действию за единицу скорости. Изменения скорости влияют на действия со следующего хода.</li>
    <li>В хотсите выберите соперника. Оплатите монстров и проклятья его риском. Разыгрывайте столкновения по одному.</li>
    <li>Положите бесплатную локацию на одну из клеток с плюсом. Игра сама подбирает поворот на 180°. Карту можно перетаскивать и масштабировать.</li>
    <li>Переход или исследование стоят 1 действие. Нажмите на соседнюю локацию, чтобы перейти. Игра сама проверит выход и препятствия. Если мост можно оплатить, выберите плату или бросок.</li>
    <li>В соло можно взять карту славы. В хотсите сбросьте одну карту и доберите до пяти. Одно неиспользованное действие сохранится для вызова в чужой ход.</li></ol>
    <h3>Управление</h3>
    <p>Нажмите на рисунок карты, чтобы прочитать её. Кнопка под названием сразу разыгрывает или сбрасывает карту. Нажмите на портрет героя, чтобы увидеть его характеристики и умение.</p>
    <p>Потяните локацию на знак «+», фишку в соседнюю комнату, а предмет на свой портрет или инвентарь. В хотсите перетащите монстра на соперника. После боя перетащите уцелевшего монстра на выбранное действие. В конце хода перетащите карту в сброс.</p>
    <p>Чтобы сменить порядок карт, перетащите одну карту на другую. На телефоне удерживайте карту для осмотра, затем потяните. Смахните вбок для прокрутки руки.</p>
    <p>В бою можно бросить кубик движением указателя. Сила броска не влияет на результат. Все действия также доступны по нажатию. Скорость анимаций и звук можно изменить в настройках.</p>
    <h3>Локации</h3><p>Первое посещение за ход приносит славу. Если вы не двигались, получите очки в конце хода. В хотсите так же копится риск. В соло при каждом переходе за каждое очко риска игра бросает кубик. Каждый результат не выше риска вызывает событие. Первыми действуют проклятья.</p>
    <p>× — стена, ! — ловушка, + — блокированный выход. Проверка выхода действует только при уходе. Преграды действуют при входе. Нажмите на локацию для подробностей.</p>
    <h3>Задания</h3><p>Нажмите на задание, чтобы увидеть условие. Первая попытка бесплатна, повторные стоят по действию, если карта не указывает другую цену. Успех даёт уровень и завершает подвиги. Начатое общее сопровождение станет личным. Жетон можно оставить в локации.</p>
    <h3>Бой</h3><p>В ответ на атаку можно применить защиту. Обе стороны бросают кубик и прибавляют одну и ту же характеристику. Проигравший получает рану. При равенстве никто не ранен. За действие защитник может вызвать противника на повторный бой. Скорость доступна героям только для защиты.</p>
    <p>Рана обычному монстру приносит 1 славу. В соло победа также даёт карту. Раны от ваших монстров можно превратить в риск соперников. Монстры из заданий не приносят славу за раны.</p>
    <h3>Инвентарь</h3><p>В соло готовьте постоянные преимущества у входа, а сокровища — на этапе награды в бою. Защита от ран по умолчанию срабатывает автоматически. В инвентаре её можно отключить и настроить переброс неудачной проверки.</p>
    <p class="muted">Все действия сохраняются в этом браузере. Вариант правил: выбор героев, последовательные столкновения и автоматическая защита. ${g.legion?'«Легион» в игре.':'«Легион» исключён из партии.'}</p></div>`);
}
function heroDialog() {
  const p = g.hero, h = heroes[p.id], lock=g.skillLimit();
  return dialog(`${h.name} · ${h.role}`,`${portrait(p.id)}${stats(p)}<h3>${h.skill}</h3><p>${h.description}</p>
    <p>Здоровье: ${p.hp} / ${h.hp}. Уровень: ${p.level}.${p.undead?' Нежить.':''}</p>${lock?`<p class="muted">${lock}</p>`:btn('skill','Применить умение','primary')}`);
}
function destinations(id,action) {
  return g.choices(id).map(key=>{
    const title = id==='a5'?heroes[key].name:id==='a41'?adventures[key].name:`${rooms[g.board[key]].name} · ${key}`;
    return btn(`${action}:${key}`,title,'secondary');
  }).join('');
}
function cardDialog(zone,index) {
  const lair = zone==='lair', p = g.hero, card = p[zone][index], id = lair ? card.id : card;
  const c = adventures[id];
  const price = zone==='gear'?c.cost:g.price(id);
  let body = `${illustration(c)}<h3>${kinds[c.kind]}${c.slot || c.subtype?' · '+(c.slot || c.subtype):''} · ${badge(isRisk(id)?'skull':'star',price)}</h3><p>${c.text}</p>`;
  if (c.stats) body+=`<p>${c.stats.map((n,i)=>`${statNames[i]}: ${n}`).join(' · ')} · Здоровье: ${lair?card.hp:c.hp}</p>`;
  const discard = !g.discardLimit(zone,index);
  if (discard) body+=btn(`finish:${zone}:${index}`,'Сбросить и закончить ход','primary');
  else if (zone==='gear') {
    if (c.charges) body+=`<p>Жетоны: ${p.charges[id]} / ${c.charges}. После последнего жетона можно сбросить предмет для ещё одного применения.</p>`;
    if (id==='a41') body+=`<p>Довесок: ${adventures[p.attachment].name}.</p>`;
    if (id==='a24' && g.phase==='act' && !p.teleported) body+=`<h3>Телепортироваться</h3>${destinations(id,'teleport')}`;
    if (id==='a25' || id==='a46') body+=btn(`rerollCheck:${id}`,p.reroll===id?'Отменить переброс':'Перебросить следующую проваленную проверку','secondary');
  } else {
    const slot=lair?index:-1, lock=g.restriction(id,slot);
    if (isRisk(id) && g.rivals.length>1 && (g.phase==='evil' || c.any && g.phase==='act')) {
      body+='<h3>Против кого сыграть?</h3>'+g.rivals.map(target=>{
        const why=g.restriction(id,slot,target);
        return btn(`play:${zone}:${index}::${g.players.indexOf(target)}`,`${heroes[target.id].name} ${badge('skull',g.price(id,target))}`,'secondary',!!why,why);
      }).join('');
    } else if (lock) body+=`<p class="muted">${lock}</p>`;
    else if (g.choices(id)) body+=`<h3>Выберите цель</h3>${destinations(id,`play:${zone}:${index}`)}`;
    else body+=btn(`play:${zone}:${index}`,isRisk(id)?`Сыграть против ${heroes[g.target.id].name}`:'Сыграть карту','primary');
  }
  if (zone==='hand' && p.hand.length>1) body+=`<div class="order">${btn(`sort:${index}:${index-1}`,'← Левее','',!index)}${btn(`sort:${index}:${index+1}`,'Правее →','',index===p.hand.length-1)}</div>`;
  return dialog(c.name,body);
}
function itemRow(zone,idx) {
  const item = g.hero[zone][idx], c = adventures[zone==='lair'?item.id:item];
  return btn(`${zone}card:${idx}`,`<span class="mini ${c.art}">${artwork(c)}</span><span class="copy"><strong>${c.name}</strong><small>${effect(c)}</small></span>${icon('arrow',15)}`,'row quest');
}
function gearDialog() {
  const p = g.hero, h = heroes[p.id], n = p.gear.filter(id=>adventures[id].kind==='boon').length;
  return dialog('Инвентарь',`<p>Преимущества: ${n}/${h.boons} · Сокровища: ${g.treasures(p).length}/${g.capacity(p)}</p>
    ${p.gear.map((_,i)=>itemRow('gear',i)).join('') || '<p class="muted">Пока пусто. Сыграйте постоянную карту с руки.</p>'}
    ${p.curses.map(id=>`<h3>${adventures[id].name}</h3><p>${adventures[id].text}</p>`).join('')}
    ${btn('protect',`Автозащита: ${p.noProtection?'выкл.':'вкл.'}`,'secondary')}
    ${g.solo?'':`<h3>Логово · ${p.lair.length}/3</h3>${p.lair.map((_,i)=>itemRow('lair',i)).join('') || '<p>В логове нет монстров.</p>'}`}`);
}
function attackButtons(action) {
  return `<div class="attack">${[0,1].map(i=>btn(`${action}:${i}`,icon(statIcons[i])+statNames[i],'secondary')).join('')}</div>`;
}
function duelDialog() {
  return dialog('Вызов на бой',g.rivals.filter(p=>p.pos===g.hero.pos).map(p=>`<h3>${heroes[p.id].name} · ${p.hp} здоровья</h3><p>Выберите форму боя. Цена: 1 действие.</p>${attackButtons(`duelTarget:${g.players.indexOf(p)}`)}`).join(''));
}
function fightResult(b,m) {
  let body='';
  if (b.source==='evil' && b.risk) {
    body+=`<h3>Кому добавить риск? Осталось: ${b.risk}</h3>`;
    for (const p of g.rivals) body+=btn(`award:${g.players.indexOf(p)}`,heroes[p.id].name,'secondary');
    return body+btn('award:skip','Не добавлять риск','primary');
  }
  if (b.source==='evil') {
    body+='<h3>Куда отправить монстра?</h3><p class="muted">Перетащите монстра на один из вариантов или нажмите кнопку.</p>';
    if (g.hero.lair.length<3) body+=btn('resolve:lair','В логово','primary');
    else body+=g.hero.lair.map((a,i)=>btn('resolve:lair:'+i,`Вместо «${adventures[a.id].name}»`,'secondary')).join('');
    if (b.hp===m.hp) body+=btn('resolve:hand','На руку после злодеяний','secondary');
    if (m.boss) return body;
    return body+btn('resolve','В сброс','secondary');
  }
  body+='<h3>Сокровища</h3>';
  g.hero.hand.forEach((id,i)=>{
    const c=adventures[id];
    if (c.kind!=='treasure' || g.restriction(id)) return;
    if (c.attachment) body+=`<h3>${c.name} · ${c.cost} славы. К чему прикрепить?</h3>`+destinations(id,`play:hand:${i}`);
    else body+=btn(`play:hand:${i}`,`<span class="mini ${c.art}">${artwork(c)}</span>${c.name} ${badge('star',c.cost)}`,'secondary loot-card');
  });
  return body+btn('resolve','Больше ничего не брать','secondary');
}
function fightDialog(inline=false) {
  const b=g.battle, p=g.defender, m=Combat.monster(b), enemy=m?m.name:g.name, name=heroes[p.id].name;
  let body=DiceFX.arena();
  if (m?.text) body+=`<p>${m.text}</p>`;
  switch (b.stage) {
    case 'ready': {
      if (g.solo || b.private) {
        const options=Combat.responses(g);
        if (options.length || b.private) body+=`<h3>Ответ · ${name} · ${p.glory} славы</h3>`;
        if (options.length) body+=options.map(([id,text])=>btn('respond:'+id,text,'secondary')).join('');
        else if (b.private) body+='<p>Нет доступных карт ответа.</p>';
        if (b.private) { body+=btn('defend',`Передать обратно · ${g.name}`,'primary'); break; }
      } else body+=btn('defend',`Передать для ответа · ${name}`,'secondary');
      if (!inline) body+=DiceFX.hint;
      for (const i of Combat.forms(g)) body+=DiceFX.choice(`strike:${i}`,`${inline?'Бросить · ':''}${statNames[i]}: ${Combat.power(g,i)} против ${g.stat(p,i)}`,'primary');
      break;
    }
    case 'roll':
      for (const [side,id] of Combat.rerolls(g)) {
        body+=btn(`reroll:${side}:${id}`,`${side==='a'?enemy:name} · ${adventures[id]?.name || 'Переброс за 1 славу'}`,'secondary');
      }
      body+=btn('acceptRoll','Принять бросок','primary');break;
    case 'steal': {
      const victim=b.rolls.at(-1).diff<0?p:g.hero;
      for (const key of victim.tracking) body+=btn(`steal:${key}`,`Отнять жетон: ${quests[key].name}`,'secondary');
      body+=btn('steal','Нанести рану','primary');break;
    }
    case 'discard':
      body+=`<h3>${name}, выберите карту для сброса</h3>`;
      for (const id of p.gear) if (adventures[id].kind===b.lose) body+=btn('lose:'+id,adventures[id].name,'secondary');
      break;
    case 'reply':
      body+=`<h3 class="counterattack">Контратака · ${name}</h3>`+DiceFX.hint;
      if (Combat.ordinary(g)) for (const i of [0,1]) body+=DiceFX.choice(`strike:${i}`,`${icon(statIcons[i])} ${statNames[i]} · 1 действие`,'secondary');
      if (Combat.revenge(g)) body+=DiceFX.choice('strike:revenge','Возмездие · 2 славы','secondary');
      body+=btn('skip','Без вызова','primary');break;
    case 'result': body+=fightResult(b,m);break;
  }
  return inline?body:dialog(b.quest?quests[b.quest].name:'Бой',body,true);
}
const views = {
  new:setupDialog, rules:rulesDialog,
  party:partyDialog, settings:FX.settings, pile:HandFX.pile,
  room:arg=>Dungeon.roomDialog(arg), preview:()=>Dungeon.roomDialog(), tasks:()=>dialog('Задания героя',Missions.questList()),
  quest:arg=>Missions.questDialog(arg), hero:heroDialog, gear:gearDialog, hand:arg=>cardDialog('hand',+arg),
  gearcard:arg=>cardDialog('gear',+arg), laircard:arg=>cardDialog('lair',+arg), duel:duelDialog,
  mapAction:()=>Dungeon.dialog(...panel.split(':').slice(1))
};
function showDialog() {
  HandFX.hide();
  TableDrag.hideTip();
  const [view,arg] = (g.mapChoice || panel).split(':');
  const excess = g.players.find(p=>p.hp && g.treasures(p).length>g.capacity(p));
  let body;
  if (g.phase!=='over') {
    if (g.mapChoice) body=Dungeon.dialog(...g.mapChoice.split(':').slice(1));
    else if (g.riskChoice) body=Pack.dialog();
    else if (excess) body=dialog(heroes[excess.id].name,'<p>После потери рюкзака нужно сбросить лишние сокровища.</p>'+g.treasures(excess).map(id=>btn(`excess:${excess.id}:${id}`,adventures[id].name,'secondary')).join(''),true);
    else if (g.battle && !$('.actions.in-battle')) body=fightDialog();
  }
  if (!body && !view) { BoardFX.quest(null); modal.close(); modal.innerHTML=''; return; }
  modal.innerHTML = body || views[view](arg);
  BoardFX.quest(!body && view==='quest'?arg:null);
  if (modal.querySelector('[data-act^="resolve:lair"]')) modal.querySelector('.versus > div:first-child').classList.add('movable-monster');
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
  const parts=action.split(':'), [cmd,a,b,c] = parts;
  if (cmd!=='target') panel = '';
  if (cmd!=='new' && cmd!=='mapAction' && Object.hasOwn(views,cmd)) {
    panel=action;
    return showDialog();
  }
  switch(cmd) {
    case 'close': return showDialog();
    case 'fit': resetView(); return positionMap();
    case 'zoom': return zoom(+a);
    case 'new': setup=g.players.map(p=>p.id); includeLegion=g.legion; panel='new'; return showDialog();
    case 'mode':
      setup = [...new Set([...setup,...Object.keys(heroes)])].slice(0,+a);
      panel='new'; return showDialog();
  }
  const before = FX.capture(cmd,a,b,c);
  switch(cmd) {
    case 'start': {
      const current = new Game(setup,false,includeLegion);
      current.pixelArt=g.pixelArt;
      g=current;
      resetView();
      break;
    }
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
    case 'stand': Dungeon.stand(g); break;
    case 'mapAction': Dungeon.act(parts); break;
    case 'risk': Pack.act(parts); break;
    case 'mission': Missions.act(parts); break;
    case 'play': g.play(+b,a==='lair',c,parts[4]===undefined?g.targetIndex:+parts[4]); break;
    case 'sort': g.sortHand(+a,+b); break;
    case 'teleport': g.teleport(a); break;
    case 'protect': g.hero.noProtection=!g.hero.noProtection; panel='gear'; break;
    case 'rerollCheck': g.hero.reroll=g.hero.reroll===a?null:a; break;
    case 'skill': g.skill(); break;
    case 'attempt': g.attempt(a); break;
    case 'strike': g.strike(a==='revenge'?a:+a); break;
    case 'skip': g.battle.stage='result'; break;
    case 'defend': g.battle.private=!g.battle.private; break;
    case 'respond': Combat.respond(g,a); break;
    case 'reroll': Combat.reroll(g,a,b); break;
    case 'acceptRoll': Combat.resolve(g); break;
    case 'steal': Combat.duelHit(g,a); Combat.afterHit(g); break;
    case 'lose': g.discardGear(g.defender,a); Combat.afterHit(g); break;
    case 'excess': g.discardGear(g.players.find(p=>p.id===a),b); break;
    case 'award':
      if (a==='skip') g.battle.risk=0;
      else { g.players[+a].risk++; g.battle.risk--; }
      break;
    case 'resolve': g.finishBattle(a,+b); break;
    case 'duelTarget': g.duel(+a,+b); break;
  }
  before.ended=g.settle();
  delete g.onEvent;
  save();
  render(before);
}
modal.addEventListener('cancel',e=>{
  e.preventDefault();
  if (panel) act('close');
});
modal.addEventListener('change',e=>{
  if (FX.change(e.target)) return;
  if (e.target.id==='legion') { includeLegion=e.target.checked; return; }
  if (e.target.id==='pixelArt') { g.pixelArt=e.target.checked; save(); render(); return; }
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
window.addEventListener('resize',positionMap);
document.addEventListener('wheel',e=>{
  if (!e.target.closest('#board')) return;
  e.preventDefault();
  zoom(-Math.sign(e.deltaY));
},{passive:false});
document.body.style.setProperty('--board',`url(${scenery('board')})`);
g = load();
if (g.battle || g.riskChoice || g.phase==='draw') {
  g.settle();
  save();
}
FX.init();
render(null);
