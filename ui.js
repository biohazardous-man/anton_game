'use strict';

const $ = selector => document.querySelector(selector);
const modal = $('#modal');
const saveKey = 'dungeon.tomb.v1';
const camera = { zoom:1, x:0, y:0 };
const kinds = {treasure:'Сокровище', boon:'Преимущество', instant:'Мгновенная', curse:'Проклятье', monster:'Монстр', trap:'Ловушка'};
const statIcons = ['sword','magic','speed'];
let g, panel = '', timer, moved = false;
let setup = [intro.hero], includeLegion = false;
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
  return new Game([intro.hero],true);
}
function btn(action,label,cls='',disabled=false,title='') {
  return `<button type="button" class="${cls}" data-act="${action}" ${disabled?'disabled':''} ${title?`aria-label="${title}" data-tip="${title}"`:''}>${label}</button>`;
}
function image(src,alt='',cls='') { return `<img draggable="false" class="${cls}" src="${src}" alt="${alt}">`; }
function portrait(id) { return image(heroArt(id),'',`portrait ${id}`); }
function artwork(c) { return c.photo && !g.pixelArt ? image(c.photo,'','photo') : image(itemArt(c.art)); }
function badge(id,n) { return `<span class="badge">${icon(id,15)}${n}</span>`; }
function heading(id,text,end='') { return `<h2>${icon(id,21)}${text}${end}</h2>`; }
function stats(p) {
  return `<div class="stats">${statNames.map((name,i)=>`<div><b>${icon(statIcons[i],19)} ${g.stat(p,i)}</b>${name}</div>`).join('')}</div>`;
}
function effect(c) {
  if (c.kind==='monster') return `${statNames[c.attack]} ${c.stats[c.attack]} · ${c.hp} ОЗ`;
  if (c.kind==='trap') return `Скорость ${c.dc}+`;
  if (c.stat!=null) return `+${c.amount} ${['к бою','к магии','к скорости'][c.stat]}`;
  if (c.response) return 'Ответ';
  if (c.attachment) return 'Довесок';
  return c.slot || kinds[c.kind];
}
function dashboard() {
  const p = g.hero, h = heroes[p.id];
  const hearts = Array.from({length:h.hp},(_,i)=>`<span class="${i<p.hp?'':'lost'}">${icon('heart',21)}</span>`).join('');
  return `<aside class="left rail"><section class="profile">
    ${btn('hero',`${portrait(p.id)}<span class="copy"><strong>${h.name}</strong><small>${h.role} <i>·</i> Ур. ${p.level}</small></span>${icon('arrow',17)}`,'identity row')}
    <div class="life" title="Здоровье">${hearts}<b>${p.hp}<em> / ${h.hp}</em></b></div>
    ${stats(p)}
    <div class="resources">
      <div>${icon('bolt',19)}<span>Действия</span><b>${g.ap}<em> / ${g.stat(p,2)}</em></b></div>
      <div>${icon('star',19)}<span>Слава</span><b>${p.glory}</b></div>
      <div title="${g.solo?'По одному броску за каждое очко риска при входе':'Соперники тратят ваш риск на злодеяния'}">${icon('skull',19)}<span>${g.solo?'Риск локации':'Риск'}</span><b>${g.solo?g.room.risk:p.risk}</b></div>
    </div>
    ${btn('gear',`${icon('bag')}Инвентарь <span>${p.gear.length}</span>${icon('arrow',15)}`,'inventory')}
    ${btn('tasks',`${icon('scroll')} ${p.done.length}/3`,'mobile')}
    </section><section class="tasks">${heading('scroll','Задания',`<span class="count">${p.done.length} / 3</span>`)}${Missions.questList()}</section></aside>`;
}
function tileContent(id,pos) {
  const r = rooms[id];
  const people = pos ? g.players.filter(p => p.hp && p.pos===pos).sort((a,b)=>(a===g.hero)-(b===g.hero)) : [];
  const hazard = {'!':'Ловушка', '+':'Блок', '#':'Стена'};
  const edges = Array.from(pos?Dungeon.exits(g,pos):r.exits,(symbol,i)=>{
    if (!hazard[symbol]) return '';
    const open = pos && Dungeon.cleared(g,pos,i);
    return `<b class="edge d${i}${open?' opened':''}" title="${open?'Открыто':hazard[symbol]}">${open?icon('check',13):symbol==='#'?'×':symbol}</b>`;
  }).join('');
  const rotate = g.flipped[id] && Dungeon.tunnels.includes(id);
  const upright = rotate && ['r80','r87','r92','r98'].includes(id);
  const scene = g.pixelArt ? image(scenery(r.art),'','landscape') :
    image(upright?`art/${id}-turn.webp`:r.photo,'',`landscape photo${rotate && !upright?' rotated':''}`);
  const flames = g.pixelArt && pos ? BoardFX.torches(r.art) : '';
  return `${scene}${flames}<span class="values">${badge('star',r.glory)}${badge('skull',r.risk)}</span>
    ${people.length?`<span class="pawns n${people.length}">${people.map(p=>`<img draggable="false" data-player="${g.players.indexOf(p)}" class="${p.down?'down':''}" src="${heroArt(p.id)}" alt="${heroes[p.id].name}">`).join('')}</span>`:''}
    ${edges}<strong>${r.name}</strong>`;
}
function mapView() {
  const options = g.phase === 'place' ? g.placements() : [];
  const tile = ([pos,id]) => {
    const [x,y] = coords(pos), here = pos===g.hero.pos, walk = g.canMove(pos);
    const hint = g.exit(pos);
    const direct = walk && hint === '.' && !rooms[id].obstacle;
    const label = `${walk?'Перейти: ':''}${rooms[id].name}`;
    const sides = Dungeon.exits(g,pos);
    const paths = neighbors(pos).map((cell,i) => i<2 && g.board[cell] && sides[i]!=='#' && Dungeon.exits(g,cell)[i+2]!=='#' ? `<i class="path d${i}"></i>`:'').join('');
    return `<div class="cell" style="--x:${x};--y:${y}">${paths}
      <button type="button" class="tile ${here?'current':walk?'walk':''}" data-pos="${pos}" data-act="${direct?'move':'room'}:${pos}" aria-label="${label}">${tileContent(id,pos)}</button></div>`;
  };
  return `<div id="board" aria-label="Карта подземелья" style="--dusk:${-performance.now()}ms">
    <span class="atmosphere" aria-hidden="true">${BoardFX.torches('board')}</span>
    <div id="field">
    ${Object.entries(g.board).map(tile).join('')}
    ${options.map(pos=>{
      const [x,y] = coords(pos);
      return `<div class="cell" style="--x:${x};--y:${y}">${btn(`place:${pos}`,icon('plus',30),'slot',false,`Разместить: ${rooms[g.nextTile].name} (${x}, ${y})`)}</div>`;
    }).join('')}
    </div><div class="stack" title="Осталось локаций">${icon('deck')} ${g.tiles.length}</div>
    <div class="controls">${btn('zoom:1',icon('plus',17),'',false,'Приблизить')}${btn('zoom:-1',icon('minus',17),'',false,'Отдалить')}${btn('fit',icon('focus',18),'',false,'Показать всю карту')}</div>
  </div>`;
}
function positionMap(follow=false) {
  const field = $('#field');
  if (!field) return;
  const map = $('#board');
  const cells = Object.keys(g.board);
  for (const slot of field.querySelectorAll('.slot')) cells.push(slot.dataset.act.slice(6));
  const points = cells.map(coords), xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
  const left = Math.min(...xs), top = Math.min(...ys), dx = Math.max(...xs)-left, dy = Math.max(...ys)-top;
  const w = map.clientWidth, h = map.clientHeight;
  let width = Math.min(232, (w-24)/(1.25+dx*1.14), (h-24)/(.76+dy*.87)) * camera.zoom;
  let cx = left+dx/2, cy = top+dy/2;
  if (follow===true) {
    const [x,y] = coords(g.hero.pos);
    const clamp = (offset,space) => Math.sign(offset)*Math.min(Math.abs(offset),Math.abs(space)/2);
    camera.x = clamp((cx-x)*width*1.14,w-24-width*(1+dx*1.14));
    camera.y = clamp((cy-y)*width*.87,h-24-width*(.73+dy*.87));
  }
  let {x,y} = camera;
  if (g.battle) {
    [cx,cy] = coords(g.defender.pos);
    width *= 1.4;
    x = w>640 ? -w*.32 : 0;
    y = 0;
  }
  field.cameraMotion?.cancel();
  field.style.cssText = `--tile:${width}px;left:calc(50% + ${x-cx*width*1.14}px);top:calc(50% + ${y-cy*width*.87}px)`;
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
    const tasks = g.objectives.filter(id => Missions.matches(g,id));
    return `${heading('bolt','Фаза подвигов')}
      <div class="location">${icon('pin',16)}${g.room.name}</div>
      <p>${p.down?'Вы упали. Чтобы двигаться, сначала поднимитесь.':g.solo && p.done.length===3?'Вернитесь в преддверие гробницы.':g.ap?'Выберите соседнюю локацию для перехода или сыграйте карту с руки.':'Действия закончились. Можно сыграть карту или выполнить задание.'}</p>
      ${Dungeon.actions(g)}${Missions.actions(g)}
      ${p.down ? btn('stand','Подняться · 1 действие','secondary',!g.ap) : ''}
      ${tasks.map(id=>btn(`quest:${id}`,`${icon('scroll')} ${quests[id].name}`,'secondary accent')).join('')}
      ${fights ? btn('duel',`${icon('sword')} Вызвать на бой`,'secondary',p.down || !g.ap || g.attacked) : ''}
      ${g.tiles.length ? btn('explore',`${icon('map')} Исследовать <span>1 ${icon('bolt',15)}</span>`,'secondary',!g.ap || p.down) : ''}
      ${p.skillLost || !['h103','h105'].includes(p.id) ? '' : btn('hero',`${icon('star')} ${heroes[p.id].skill} <span>${heroes[p.id].cost} ${icon('star',15)}</span>`,'secondary',p.skillUsed)}
      ${btn('advance','Закончить подвиги '+icon('arrow',16),'primary')}`;
  }
  if (g.solo) return `${heading('cards','Добор карт')}<p>Можно взять одну карту славы. Сбрасывать карты не нужно.</p>${btn('finish:draw','Взять карту и закончить ход','primary',!g.deck.length&&!g.discard.length)}${btn('finish','Не брать карту','secondary')}`;
  return `${heading('cards','Сброс и добор')}<p>${p.hand.length?'Сбросьте карту с руки, сокровище или монстра из логова. Рука пополнится до пяти карт.':'Рука пуста. Возьмите пять карт.'}</p>${p.hand.length?btn('gear','Выбрать из инвентаря','secondary',!p.lair.length&&!p.gear.some(id=>adventures[id].kind==='treasure')):btn('finish','Завершить ход','primary')}`;
}
function historyView() {
  return `<ol class="history">${g.log.map((e,i)=>`${g.log[i-1]?.round!==e.round?`<li class="round">Ход ${e.round}</li>`:''}<li class="entry log-${e.icon}">${icon(e.icon,16)}<span>${e.text}</span></li>`).join('')}</ol>`;
}
function render(before) {
  $('#top').innerHTML = `<div class="brand">${icon('tower',34)}<h1>Подземелье</h1></div>
    <div class="mode">${icon(g.solo?'user':'users')} ${g.solo?'Соло':'Хотсит'}<i></i>${icon('hour',16)} Ход ${g.round}</div>
    <nav>${g.solo || g.phase==='pass' || g.phase==='over'?'':partyBar()}
      ${btn('settings',icon('settings',20),'settings',false,'Анимации и звук')}
      ${btn('rules',`${icon('book')}<span>Правила</span>`,'rules',false,'Правила')}${btn('new',`${icon('plus')}<span>Новая игра</span>`,'new',false,'Новая игра')}</nav>`;
  const table = $('#table');
  if (g.phase==='pass' || g.phase==='over') {
    const pass = g.phase==='pass', id = pass ? g.hero.id : g.winner;
    table.innerHTML = `<section class="curtain">${id?portrait(id):image(itemArt('skull'))}<small>${pass?'Передайте ход':g.winner?'Победа':'Поражение'}</small><h2>${id?heroes[id].name:'Герой пал'}</h2>
      <p>${pass?'Остальные игроки не должны видеть вашу руку.':g.winner?g.solo?'Три задания выполнены. Вы вернулись ко входу.':g.rivals.length && g.hero.done.length===3?'Три задания выполнены.':'Остался один герой.':'Подземелье забрало ещё одного героя.'}</p>
      ${pass?btn('advance','Начать ход','primary'):results()+btn('new','Новая игра','primary')+btn('journal','Журнал партии','secondary')}</section>`;
  } else {
    table.innerHTML = `${dashboard()}<div class="center">${mapView()}${hand()}</div>
      <aside class="right rail"><section class="actions">${actions()}</section><section class="journal">${heading('log','Журнал',btn('journal',icon('expand',16),'',false,'Открыть журнал'))}${historyView()}</section></aside>`;
    positionMap();
  }
  showDialog();
  if (before!==undefined) FX.after(before);
}
