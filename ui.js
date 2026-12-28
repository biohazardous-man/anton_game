'use strict';

const $ = selector => document.querySelector(selector);
const modal = $('#modal');
const saveKey = 'dungeon.table.v1';
const camera = { zoom:1, x:0, y:0 };
const kinds = {treasure:'Сокровище', boon:'Преимущество', instant:'Мгновенная', curse:'Проклятье', monster:'Монстр'};
const statIcons = ['sword','magic','speed'];
let g, panel = '', timer, drag, moved = false;
let setup = ['knight'];
function toast(text) {
  const el = $('#notice');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => el.hidden = true, 3300);
}
function save() {
  try { localStorage.setItem(saveKey,JSON.stringify(g)); }
  catch { toast('Браузер не сохранил ход. Проверьте доступ к локальному хранилищу.'); }
}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey));
    if (data) return Object.assign(Object.create(Game.prototype), data);
  } catch { toast('Не удалось открыть сохранение.'); }
  return new Game([Cards.intro.hero],true);
}
function btn(action,label,cls='',disabled=false,title='') {
  return `<button type="button" class="${cls}" data-act="${action}" ${disabled?'disabled':''} ${title?`aria-label="${title}" title="${title}"`:''}>${label}</button>`;
}
function image(src,alt='',cls='') { return `<img draggable="false" class="${cls}" src="${src}" alt="${alt}">`; }
function portrait(id) { return image(heroes[id].photo || heroArt(id),'',`portrait ${id}`); }
function artwork(c) { return image(c.photo || itemArt(c.art),'',c.photo ? 'photo' : ''); }
function badge(id,n) { return `<span class="badge">${icon(id,15)}${n}</span>`; }
function heading(id,text,end='') { return `<h2>${icon(id,21)}${text}${end}</h2>`; }
function stats(p) {
  return `<div class="stats">${statNames.map((name,i)=>`<div><b>${icon(statIcons[i],19)} ${g.stat(p,i)}</b>${name}</div>`).join('')}</div>`;
}
function effect(c) {
  if (c.effect === 'heal') return `+${c.amount} здоровья`;
  if (c.effect === 'ap') return `+${c.amount} ${c.amount===1?'действие':'действия'}`;
  if (c.effect === 'drain') return `−${c.amount} славы`;
  if (c.effect === 'trap') return `${statNames[c.stat]} ${c.dc}+`;
  if (c.kind === 'monster') return `${statNames[c.attack]} ${c.stats[c.attack]} · ${c.hp} ОЗ`;
  return `+${c.amount} ${['к бою','к магии','к скорости'][c.stat]}`;
}
function questText(q) {
  if (q.type === 'pay') return `Пожертвуйте ${q.cost} славы.`;
  if (q.type === 'hunt') return `Победите монстра «${adventures[q.mob].name}». Он атакует первым.`;
  if (q.type === 'chance') return `Выбросьте на кубике ${q.dc} или больше.`;
  return `Бросьте кубик и прибавьте значение характеристики «${statNames[q.stat]}». Нужно ${q.dc} или больше.`;
}
function questList() {
  const p = g.hero;
  return [...g.objectives,...p.done].map(id => {
      const q = quests[id], done = p.done.includes(id), active = !done && q.where===g.board[p.pos];
      return btn(`quest:${id}`,`<span class="mini ${q.art}">${artwork(q)}</span><span class="copy"><strong>${q.name}</strong><small>${icon(done?'check':id===g.common?'users':'pin',13)}${done?'Выполнено':rooms[q.where].name}</small></span>${icon('arrow',15)}`,`quest row ${done?'done':active?'here':''}`);
    }).join('') + (g.solo ? `<p class="goal ${p.done.length===3?'here':''}">${icon('flag',16)}${p.done.length===3?'Вернитесь ко входу!':'После 3 заданий вернитесь ко входу.'}</p>` : '<p class="goal">'+icon('users',16)+'Общее задание доступно всем.</p>');
}
function dashboard() {
  const p = g.hero, h = heroes[p.id];
  const hearts = Array.from({length:h.hp},(_,i)=>`<span class="${i<p.hp?'':'lost'}">${icon('heart',21)}</span>`).join('');
  return `<aside class="left rail"><section class="profile">
    ${btn('hero',`${portrait(p.id)}<span class="copy"><strong>${h.name}</strong><small>${h.role} <i>·</i> Ур. ${p.done.length+1}</small></span>${icon('arrow',17)}`,'identity row')}
    <div class="life" title="Здоровье">${hearts}<b>${p.hp}<em> / ${h.hp}</em></b></div>
    ${stats(p)}
    <div class="resources">
      <div>${icon('bolt',19)}<span>Действия</span><b>${g.ap}<em> / ${g.stat(p,2)}</em></b></div>
      <div>${icon('star',19)}<span>Слава</span><b>${p.glory}</b></div>
      <div title="${g.solo?'По одному броску за каждое очко риска при входе':'Соперники тратят ваш риск на злодеяния'}">${icon('skull',19)}<span>${g.solo?'Риск локации':'Риск'}</span><b>${g.solo?g.room.risk:p.risk}</b></div>
    </div>
    ${btn('gear',`${icon('bag')}Инвентарь <span>${p.gear.length}</span>${icon('arrow',15)}`,'inventory')}
    ${btn('tasks',`${icon('scroll')} ${p.done.length}/3`,'mobile')}
    </section><section class="tasks">${heading('scroll','Задания',`<span class="count">${p.done.length} / 3</span>`)}${questList()}</section></aside>`;
}
function tileContent(id,pos) {
  const r = rooms[id];
  const people = pos ? g.players.filter(p => p.hp && p.pos===pos).sort((a,b)=>(a===g.hero)-(b===g.hero)) : [];
  const hazard = {'!':'Шипы', '+':'Завал'};
  const edges = Array.from(r.exits,(symbol,i)=>hazard[symbol]?`<b class="edge d${i}" title="${hazard[symbol]}">${symbol}</b>`:'').join('');
  return `${image(r.photo || scenery(r.art),'','landscape')}<span class="values">${badge('star',r.glory)}${badge('skull',r.risk)}</span>
    ${people.length?`<span class="pawns n${people.length}">${people.map(p=>image(heroArt(p.id,true),heroes[p.id].name,p.down?'down':'')).join('')}</span>`:''}
    ${edges}<strong>${r.name}</strong>`;
}
function mapView() {
  const options = g.phase === 'place' ? g.placements() : [];
  const tile = ([pos,id]) => {
    const [x,y] = coords(pos), here = pos===g.hero.pos, walk = g.canMove(pos);
    const hint = g.exit(pos);
    const direct = walk && hint === '.' && !rooms[id].obstacle;
    const label = `${walk?'Перейти: ':''}${rooms[id].name}`;
    const paths = neighbors(pos).map((cell,i) => i<2 && g.board[cell] && rooms[id].exits[i] !== '#' ? `<i class="path d${i}"></i>`:'').join('');
    return `<div class="cell" style="--x:${x};--y:${y}">${paths}${btn(`${direct?'move':'room'}:${pos}`,tileContent(id,pos),`tile ${here?'current':walk?'walk':''}`,false,label)}</div>`;
  };
  return `<div id="board" aria-label="Карта подземелья"><div id="field">
    ${Object.entries(g.board).map(tile).join('')}
    ${options.map(pos=>{
      const [x,y] = coords(pos);
      return `<div class="cell" style="--x:${x};--y:${y}">${btn(`place:${pos}`,icon('plus',30),'slot',false,`Разместить: ${rooms[g.nextTile].name} (${x}, ${y})`)}</div>`;
    }).join('')}
    </div><div class="stack" title="Осталось локаций">${icon('deck')} ${g.tiles.length}</div>
    <div class="controls">${btn('zoom:1',icon('plus',17),'',false,'Приблизить')}${btn('zoom:-1',icon('minus',17),'',false,'Отдалить')}${btn('fit',icon('focus',18),'',false,'Показать всю карту')}</div>
  </div>`;
}
function positionMap() {
  const field = $('#field');
  if (!field) return;
  const map = $('#board');
  const cells = Object.keys(g.board);
  if (g.phase === 'place') cells.push(...g.placements());
  const points = cells.map(coords), xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
  const left = Math.min(...xs), top = Math.min(...ys), dx = Math.max(...xs)-left, dy = Math.max(...ys)-top;
  const width = Math.min(232, (map.clientWidth-24)/(1.25+dx*1.14), (map.clientHeight-24)/(.76+dy*.87)) * camera.zoom;
  field.style.cssText = `--tile:${width}px;left:calc(50% + ${camera.x-(left+dx/2)*width*1.14}px);top:calc(50% + ${camera.y-(top+dy/2)*width*.87}px)`;
}
function hand() {
  const cards = g.hero.hand;
  const hidden = g.battle && !g.solo;
  return `<div class="hand"><div class="divider"><span>${icon('cards',17)}Карты в руке <b>${cards.length}</b></span></div>
    <div class="fan ${cards.length>5?'wide':''}">${hidden ? '<p>Идёт бой</p>' : cards.map((id,i)=>{
      const c = adventures[id];
      return btn(`hand:${i}`,`<span class="drawing ${c.art}">${artwork(c)}</span>${badge(isRisk(id)?'skull':'star',c.cost)}<strong>${c.name}</strong><small>${effect(c)}</small>`,`card ${c.art} ${isRisk(id)?'danger':''}`,false,`${c.name}: ${effect(c)}`);
    }).join('') || '<p>На руке нет карт.</p>'}</div></div>`;
}
function targetList() {
  return `<div class="targets">${g.rivals.map(p => btn(`target:${g.players.indexOf(p)}`,`${portrait(p.id)}<span class="copy"><strong>${heroes[p.id].name}</strong><small>${icon('heart',14)}${p.hp} ${icon('skull',15)}${p.risk}</small></span>${g.target===p?icon('check'):''}`,`row ${g.target===p?'chosen':''}`)).join('')}</div>`;
}
function actions() {
  const p = g.hero;
  if (g.phase==='place') return `${heading('map',g.extra?'Исследование':'Фаза локаций')}
    ${btn('preview',tileContent(g.nextTile),'tile preview')}
    <p>Выберите на карте клетку с <b class="gold">+</b> для новой локации.</p>
    ${btn('random',`${icon('dice',19)} Разместить случайно`,'primary')}`;
  if (g.phase==='evil') return `${heading('skull','Фаза злодеяний')}<p>Выберите цель. Сыграйте карты риска с руки или из логова.</p>${targetList()}
    ${p.lair.length ? btn('gear',`Логово · ${p.lair.length}`,'secondary'):''}${btn('advance',(g.tiles.length?'К локациям ':'К подвигам ')+icon('arrow'),'primary')}`;
  if (g.phase==='act') {
    const fights = g.board[p.pos] !== entrance && g.rivals.some(r=>r.pos===p.pos);
    const tasks = g.objectives.filter(id => quests[id].where===g.board[p.pos]);
    return `${heading('bolt','Фаза подвигов')}
      <div class="location">${icon('pin',16)}${g.room.name}</div>
      <p>${p.down?'Вы в яме. Потратьте действие, чтобы подняться.':g.solo && p.done.length===3?'Вернитесь во Врата замка.':g.ap?'Выберите соседнюю локацию для перехода или сыграйте карту с руки.':'Действия закончились. Можно сыграть карту или выполнить задание.'}</p>
      ${p.down ? btn('stand','Подняться · 1 действие','secondary',!g.ap) : ''}
      ${tasks.map(id=>btn(`quest:${id}`,`${icon('scroll')} ${quests[id].name}`,'secondary accent')).join('')}
      ${fights ? btn('duel',`${icon('sword')} Вызвать на бой`,'secondary',p.down || !g.ap || g.attacked) : ''}
      ${g.tiles.length ? btn('explore',`${icon('map')} Исследовать <span>1 ${icon('bolt',15)}</span>`,'secondary',!g.ap || p.down) : ''}
      ${btn('hero',`${icon('star')} ${heroes[p.id].skill} <span>${heroes[p.id].cost} ${icon('star',15)}</span>`,'secondary',g.skillUsed)}
      ${btn('advance','Закончить подвиги '+icon('arrow',16),'primary')}`;
  }
  if (g.solo) return `${heading('cards','Добор карт')}<p>Можно взять одну карту славы. Сбрасывать карты не нужно.</p>${btn('finish:draw','Взять карту и закончить ход','primary',!g.deck.length&&!g.discard.length)}${btn('finish','Не брать карту','secondary')}`;
  return `${heading('cards','Сброс и добор')}<p>${p.hand.length?'Сбросьте карту с руки, сокровище или монстра из логова. Рука пополнится до пяти карт.':'Рука пуста. Возьмите пять карт.'}</p>${p.hand.length?btn('gear','Выбрать из инвентаря','secondary',!p.lair.length&&!p.gear.some(id=>adventures[id].kind==='treasure')):btn('finish','Завершить ход','primary')}`;
}
function historyView() {
  return `<ol class="history">${g.log.map((e,i)=>`${g.log[i-1]?.round!==e.round?`<li class="round">Ход ${e.round}</li>`:''}<li>${icon(e.icon,16)}<span>${e.text}</span></li>`).join('')}</ol>`;
}
function render() {
  $('#top').innerHTML = `<div class="brand">${icon('tower',34)}<h1>Подземелье</h1></div>
    <div class="mode">${icon(g.solo?'user':'users')} ${g.solo?'Соло':'Хотсит'}<i></i>${icon('hour',16)} Ход ${g.round}</div>
    <nav>${btn('rules',`${icon('book')}<span>Правила</span>`,'rules',false,'Правила')}${btn('new',`${icon('plus')}<span>Новая игра</span>`,'new',false,'Новая игра')}</nav>`;
  const table = $('#table');
  if (g.phase==='pass' || g.phase==='over') {
    const pass = g.phase==='pass', id = pass ? g.hero.id : g.winner;
    table.innerHTML = `<section class="curtain">${id?portrait(id):image(itemArt('skull'))}<small>${pass?'Передайте ход':g.winner?'Победа':'Поражение'}</small><h2>${id?heroes[id].name:'Герой пал'}</h2>
      <p>${pass?'Остальные игроки не должны видеть вашу руку.':g.winner?g.solo?'Три задания выполнены. Вы вернулись ко входу.':g.rivals.length && g.hero.done.length===3?'Три задания выполнены.':'Остался один герой.':'Подземелье забрало ещё одного героя.'}</p>
      ${pass?btn('advance','Начать ход','primary'):btn('new','Новая игра','primary')}${!pass?btn('journal','Журнал партии','secondary'):''}</section>`;
  } else {
    table.innerHTML = `${dashboard()}<div class="center">${mapView()}${hand()}</div>
      <aside class="right rail"><section class="actions">${actions()}</section><section class="journal">${heading('log','Журнал',btn('journal',icon('expand',16),'',false,'Открыть журнал'))}${historyView()}</section></aside>`;
    positionMap();
  }
  showDialog();
}
