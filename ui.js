'use strict';

const $ = selector => document.querySelector(selector);
const modal = $('#modal');
const saveKey = 'dungeon.tomb.v1';
const camera = { zoom:1, x:0, y:0 };
const kinds = {treasure:'Сокровище', boon:'Преимущество', instant:'Мгновенная', curse:'Проклятье', monster:'Монстр', trap:'Ловушка'};
const statIcons = ['sword','magic','speed'];
let g, panel = '', timer, moved = false;
let setup = [intro.hero], includeLegion = false, firstVisit = false;
function toast(text) {
  const el = $('#notice');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => el.hidden = true, 3300);
}
function save() {
  firstVisit=false;
  try { localStorage.setItem(saveKey,JSON.stringify(g)); }
  catch { toast('Браузер не сохранил ход. Проверьте доступ к локальному хранилищу.'); }
}
function load() {
  try {
    const data = JSON.parse(localStorage.getItem(saveKey));
    if (data) {
      delete data.pixelArt;
      return Object.assign(Object.create(Game.prototype), data);
    }
  } catch { toast('Не удалось открыть сохранение.'); }
  firstVisit=true;
  return new Game([intro.hero],true);
}
function btn(action,label,cls='',disabled=false,title='') {
  return `<button type="button" class="${cls}" data-act="${action}" ${disabled?'disabled':''} ${title?`aria-label="${title}" data-tip="${title}"`:''}>${label}</button>`;
}
function image(src,alt='',cls='') { return `<img draggable="false" class="${cls}" src="${src}" alt="${alt}">`; }
function portrait(id) { return image(heroArt(id),'',`portrait ${id}`); }
function artwork(c) { return image(c.photo,'','photo'); }
function cardCaption(id,target=g.target) {
  let text = captions[id];
  if (typeof text==='function') {
    const player = target && adventures[id] && isRisk(id) ? target : g.hero;
    text = text(heroes[player.id].female);
  }
  return text ? `<i class="card-caption">${text}</i>` : '';
}
function badge(id,n) { return `<span class="badge">${icon(id,15)}${n}</span>`; }
function heading(id,text,end='') { return `<h2>${icon(id,21)}${text}${end}</h2>`; }
function stats(p) {
  return `<div class="stats">${statNames.map((name,i)=>`<div data-tip="${name}"><b>${icon(statIcons[i],19)}${g.stat(p,i)}</b><span>${name}</span></div>`).join('')}</div>`;
}
function effect(c) {
  if (c.kind==='monster') return `${statNames[c.attack]} ${c.stats[c.attack]} · ${c.hp} ОЗ`;
  if (c.kind==='trap') return `Скорость ${c.dc}+`;
  if (c.stat!=null) return `+${c.amount} ${['к бою','к магии','к скорости'][c.stat]}`;
  if (c.response) return 'Ответ';
  if (c.attachment) return 'Довесок';
  return c.slot || kinds[c.kind];
}
function hearts(hp,max) {
  const heart=icon('heart',17);
  const points=Array.from({length:max},(_,i)=>`<span${i<hp?'':' class="lost"'}>${heart}</span>`).join('');
  return `<span class="life" role="img" aria-label="Здоровье: ${hp} из ${max}">${points}</span>`;
}
function points(id,name,n) {
  const visible = Math.min(n,10);
  return `<span class="points${n?'':' empty'}" aria-label="${name}: ${n}" data-tip="${name}: ${n}">
    ${icon(id,17).repeat(visible || 1)}${n>visible?`<b>+${n-visible}</b>`:''}</span>`;
}
function dashboard() {
  const p = g.hero, h = heroes[p.id];
  const label = `${h.name} · уровень ${p.level} · здоровье ${p.hp} из ${h.hp} · действия ${g.ap} · слава ${p.glory}${g.solo?'':` · риск ${p.risk}`}`;
  return `<section class="profile">
    ${btn('hero',`${portrait(p.id)}<span class="copy"><strong>${h.name}</strong>
      ${hearts(p.hp,h.hp)}
      <span class="resources">${points('star','Слава',p.glory)}${points('bolt','Действия',g.ap)}
        ${g.solo?'':`<span aria-label="Риск: ${p.risk}" data-tip="Риск: ${p.risk}">${icon('skull',17)}<b>${p.risk}</b></span>`}
      </span></span>`,'identity row',false,label)}
    ${btn('tasks',icon('scroll'),'task-list',false,'Задания')}
  </section>`;
}
function tools() {
  return `<nav aria-label="Игра">
    ${g.solo || g.phase==='pass'?'':partyBar()}
    ${btn('rules',icon('book',19),'',false,'Правила и обучение')}
    ${btn('settings',icon('settings',19),'',false,'Настройки')}
    ${btn('new',icon('plus',19),'',false,'Новая игра')}
  </nav>`;
}
function tileContent(id,pos,boardExits) {
  const r = rooms[id];
  const people = pos ? g.players.filter(p => p.hp && p.pos===pos).sort((a,b)=>(a===g.hero)-(b===g.hero)) : [];
  const hazard = {'!':'Ловушка', '+':'Блок', '#':'Стена'};
  const edges = Array.from(boardExits || (pos?Dungeon.exits(g,pos):r.exits),(symbol,i)=>{
    if (!hazard[symbol] || boardExits && symbol==='#') return '';
    const open = pos && Dungeon.cleared(g,pos,i);
    return `<b class="edge d${i}${open?' opened':''}" title="${open?'Открыто':hazard[symbol]}">${open?icon('check',13):symbol==='#'?'×':symbol}</b>`;
  }).join('');
  const rotate = g.flipped[id] && Dungeon.tunnels.includes(id);
  const upright = rotate && ['r80','r87','r92','r98'].includes(id);
  const scene = image(upright?`art/${id}-turn.webp`:r.photo,'',`landscape photo${rotate && !upright?' rotated':''}`);
  return `${scene}<span class="values">${badge('star',r.glory)}${badge('skull',r.risk)}</span>
    ${people.length?`<span class="pawns n${people.length}">${people.map(p=>`<img draggable="false" data-player="${g.players.indexOf(p)}" class="${p.down?'down':''}" src="${heroArt(p.id)}" alt="${heroes[p.id].name}">`).join('')}</span>`:''}
    ${edges}<strong>${r.name}</strong>`;
}
function mapView() {
  const options = g.phase === 'place' ? g.placements() : [];
  const tile = ([pos,id]) => {
    const [x,y] = coords(pos), here = pos===g.hero.pos, walk = g.canMove(pos);
    const direct = walk && !(id==='r84' && g.hero.glory>=3);
    const label = `${walk?'Перейти: ':''}${rooms[id].name}`;
    const sides = Dungeon.exits(g,pos);
    const paths = neighbors(pos).map((cell,i)=>{
      // Only the south or west room draws a shared connection.
      if (g.board[cell] && i>=2) return '';
      if (sides[i]==='#' || g.board[cell] && Dungeon.exits(g,cell)[i+2]==='#')
        return `<b class="wall d${i}" data-tip="Стена" aria-label="Стена">×</b>`;
      return g.board[cell]?`<i class="path d${i}"></i>`:'';
    }).join('');
    return `<div class="cell" style="--x:${x};--y:${y}">${paths}
      <button type="button" class="tile ${here?'current':walk?'walk':''}" data-pos="${pos}" ${id===entrance?'data-entrance':''} data-act="${direct?'move':'room'}:${pos}" aria-label="${label}">${tileContent(id,pos,sides)}</button></div>`;
  };
  return `<div id="board" aria-label="Карта подземелья" style="--dusk:${-performance.now()}ms">
    <span class="atmosphere" aria-hidden="true"></span>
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
  const controls = Tutorial.active && map.querySelector('.controls');
  const inset = controls ? controls.offsetTop + controls.offsetHeight : 0;
  const w = map.clientWidth, h = map.clientHeight-inset;
  // A wall extends one gap beyond the outer room on each side.
  const spanX=1+dx*1.14+2*.14, spanY=.73+dy*.87+2*.14;
  let width = Math.min(232, (w-16)/spanX, (h-16)/spanY) * camera.zoom;
  let cx = left+dx/2, cy = top+dy/2;
  if (follow===true) {
    const [x,y] = coords(g.hero.pos);
    const clamp = (offset,space) => Math.sign(offset)*Math.min(Math.abs(offset),Math.abs(space)/2);
    camera.x = clamp((cx-x)*width*1.14,w-16-width*spanX);
    camera.y = clamp((cy-y)*width*.87,h-16-width*spanY);
  }
  let {x,y} = camera;
  if (g.battle && !$('.actions.in-battle')) {
    [cx,cy] = coords(g.defender.pos);
    width *= 1.4;
    x = w>640 ? -w*.32 : 0;
    y = 0;
  }
  field.cameraMotion?.cancel();
  field.style.cssText = `--tile:${width}px;left:calc(50% + ${x-cx*width*1.14}px);top:calc(50% + ${y+inset/2-cy*width*.87}px)`;
}
function targetList() {
  return `<div class="targets">${g.rivals.map(p => btn(`target:${g.players.indexOf(p)}`,`${portrait(p.id)}<span class="copy"><strong>${heroes[p.id].name}</strong><small>${icon('heart',14)}${p.hp} ${icon('skull',15)}${p.risk}</small></span>${g.target===p?icon('check'):''}`,`row ${g.target===p?'chosen':''}`,false,`${heroes[p.id].name} · ${p.hp} здоровья · ${p.risk} риска`)).join('')}</div>`;
}
function actions() {
  const p = g.hero;
  if (g.phase==='place') return `${btn('preview',tileContent(g.nextTile),'tile preview')}
    ${btn('random',`${icon('dice',19)} Разместить случайно`,'primary')}`;
  if (g.phase==='evil') return `${heading('skull','Злодеяния')}${targetList()}
    ${btn('advance',(g.tiles.length?'К локациям ':'К подвигам ')+icon('arrow'),'primary')}`;
  if (g.phase==='act') {
    const fights = g.board[p.pos] !== entrance && g.rivals.some(r=>r.pos===p.pos);
    const h = heroes[p.id];
    return `${g.solo && p.done.length===3?'<p>Вернитесь ко входу.</p>':''}
      ${Dungeon.actions(g)}${Missions.actions(g)}
      ${p.down ? btn('stand','Подняться · 1 действие','secondary',!g.ap) : ''}
      ${fights && !p.down && g.ap && !g.attacked ? btn('duel',`${icon('sword')} Вызвать на бой`,'secondary') : ''}
      ${g.tiles.length && g.ap && !p.down ? btn('explore',`${icon('map')} Исследовать <span>1 ${icon('bolt',15)}</span>`,'secondary') : ''}
      ${g.skillLimit()?'':btn('skill',`${h.skill} <span>${p.id==='h103'?`1 ${icon('bolt',15)} `:''}${h.cost} ${icon('star',15)}</span>`,'secondary',false,h.description)}
      ${btn('advance','Закончить подвиги '+icon('arrow',16),'primary')}`;
  }
  if (g.solo) return btn('finish:draw','Взять карту славы','primary')+btn('finish','Не брать карту','secondary');
  return heading('cards','Сбросьте одну карту');
}
function renderTable(preview=false) {
  const table = $('#table');
  if (g.phase==='pass' || g.phase==='over') {
    const pass = g.phase==='pass', id = pass ? g.hero.id : g.winner;
    table.innerHTML = `<section class="curtain">${id?portrait(id):icon('skull',88)}<small>${pass?'Передайте ход':g.winner?'Победа':'Поражение'}</small><h2>${id?heroes[id].name:'Герой пал'}</h2>
      ${g.winner?`<p>${g.solo?'Три задания выполнены. Вы вернулись ко входу.':g.rivals.length && g.hero.done.length===3?'Три задания выполнены.':'Остался один герой.'}</p>`:''}
      ${pass?btn('advance','Начать ход','primary')+tools():results()+btn('new','Новая игра','primary')}</section>`;
  } else {
    const roll = g.battle && (preview || g.solo && g.battle.stage==='ready' && !Combat.responses(g).length);
    const previous=$('.racks'), left=previous?.scrollLeft;
    table.innerHTML = `<div class="center">${mapView()}${hand()}</div>
      <aside class="rail">${dashboard()}<section class="actions${roll?' in-battle':''}">${roll?fightDialog(true):actions()}
        ${firstVisit && !preview?btn('tutorial:table',`${icon('book',16)} Как играть? Учебный поход`,'learn-link'):''}</section>
        <section class="tasks">${Missions.questList(!preview)}</section>${tools()}</aside>`;
    if (preview && $('.actions [data-act="resolve:lair"]')) $('.actions .versus > div:first-child').classList.add('movable-monster');
    const racks=$('.racks');
    if (racks.scrollWidth>racks.clientWidth) {
      racks.scrollLeft=left || 0;
      for (const item of racks.querySelectorAll('.kit-item')) {
        if (previous?.querySelector(`[data-id="${item.dataset.id}"]`)) continue;
        racks.scrollLeft=item.offsetLeft-(racks.clientWidth-item.offsetWidth)/2;
        break;
      }
    }
    positionMap();
  }
}
function render(before) {
  renderTable();
  if (before?.cmd==='protect' && $('.kit-toggle').offsetWidth) HandFX.toggleInventory();
  showDialog(before);
  if (before!==undefined) FX.after(before);
}
