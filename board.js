'use strict';

const BoardFX = (() => {
  const tile = pos => $(`#field .tile[data-pos="${pos}"]`);
  const lights = {
    board:[[18,114,5],[541,114,5],[18,277,5],[541,277,5]],
    gate:[[37,57,4],[107,57,4]], fire:[[25,52,7],[118,52,7]], crypt:[[42,53,5],[101,53,5]]
  };
  function torches(scene) {
    if (!lights[scene]) return '';
    const [w,h] = scene==='board' ? [560,400] : [144,104];
    return lights[scene].map(([x,y,r])=>`<i class="torch ${scene}" aria-hidden="true" style="left:${100*x/w}%;top:${100*y/h}%;width:${200*r/w}%;height:${200*r/h}%;--lag:${-x*y%2300}ms"></i>`).join('');
  }

  function exitCheck(from,i) {
    const symbol = Dungeon.exits(g,from)[i];
    if ((symbol!=='!' && symbol!=='+') || Dungeon.cleared(g,from,i)) return;
    const trap = symbol==='!', gear = g.hero.gear;
    const bonus = (gear.includes('a46')?2:0) + (trap && gear.includes('a37')?1:0);
    return {i,trap,dc:Dungeon.check(g,g.board[from],i),bonus,name:trap?'Ловушка на выходе':'Блок',fail:trap?'1 рана':'ещё 1 действие'};
  }
  function entryCheck(pos,down) {
    const {obstacle,dc} = rooms[g.board[pos]];
    if (!obstacle || (obstacle==='tentacles' && !down && g.objectives.includes('q69'))) return;
    if (obstacle==='mirror') return {name:'Бой с двойником'};
    if (obstacle==='bridge') return {name:'Мост',dc,bonus:0,fail:'возврат',pay:true};
    const bonus = obstacle!=='tentacles' && g.hero.gear.includes('a34') ? 2 : 0;
    const name = {tentacles:'Щупальца',spikes:'Шипы',pit:'Яма'}[obstacle];
    return {name,dc,bonus,fail:obstacle==='spikes'?'1 рана':'падение'};
  }
  function describe(check) {
    if (!check.dc) return check.name;
    const mod = g.stat(g.hero,2)+check.bonus;
    return `${check.name}: скорость ${check.dc}+ (кубик + ${mod}), иначе ${check.fail}${check.pay?'. Вместо проверки — 3 славы':''}`;
  }

  // Each crossing costs one action if all checks succeed.
  function pathTo(goals) {
    const start = g.hero.pos, queue = [start], prev = {[start]:null};
    for (const pos of queue) {
      if (goals.includes(pos)) {
        const path = [];
        for (let p=pos;p;p=prev[p]) path.push(p);
        return path.reverse();
      }
      const sides = Dungeon.exits(g,pos), cells = neighbors(pos);
      for (let i=0;i<4;i++) {
        const next = cells[i];
        if (next in prev || !g.board[next] || sides[i]==='#' || Dungeon.exits(g,next)[(i+2)%4]==='#') continue;
        prev[next] = pos;
        queue.push(next);
      }
    }
    return [];
  }
  function cost(path) {
    const n = path.length-1;
    const wall = neighbors(path[0]).includes(path[n]) && g.exit(path[n])==='#';
    return `${wall?'Стена. В обход':'Путь'}: ${n} ${n===1 || n===21?'действие':n<5?'действия':'действий'}`;
  }
  function checks(path) {
    const lines = [];
    if (g.hero.down) lines.push('Сначала подъём: ещё 1 действие'+(g.room.obstacle==='tentacles'?' и скорость 4+':'')+'.');
    for (let n=1;n<path.length;n++) {
      const from = path[n-1], to = path[n];
      const tests = [exitCheck(from,neighbors(from).indexOf(to)),entryCheck(to,false)].filter(Boolean);
      if (tests.length) lines.push((path.length>2?`Шаг ${n}. `:'')+tests.map(describe).join('. ')+'.');
    }
    return lines.join(' ');
  }
  // The field lives for one render. Hover and drag use the same path as the tooltip.
  function preview(pos) {
    const field = $('#field');
    if (field.preview?.pos!==pos) field.preview = {pos,path:pathTo([pos])};
    return field.preview;
  }
  function route(pos) {
    if (!g.board[pos]) return '';
    if (pos===g.hero.pos) return 'Вы здесь.';
    const plan = preview(pos);
    if (!plan.path.length) return 'Нет прохода.';
    return plan.text ??= `${cost(plan.path)}. ${checks(plan.path)}`.trimEnd();
  }

  function clear() {
    for (const el of document.querySelectorAll('#field .trail, #field .waypoint, #field .quest-pin')) el.classList.remove('trail','waypoint','quest-pin');
  }
  function trace(path) {
    for (let n=1;n<path.length;n++) {
      const from = path[n-1], to = path[n], i = neighbors(from).indexOf(to);
      const start = tile(from), end = tile(to);
      end.classList.add(n===path.length-1?'waypoint':'trail');
      start.querySelector(`.edge.d${i}`)?.classList.add('trail');
      (i<2?start:end).parentElement.querySelector(`.path.d${i%2}`)?.classList.add('trail');
    }
  }
  function highlight(pos) {
    clear();
    if (pos && g.board[pos] && pos!==g.hero.pos) trace(preview(pos).path);
  }
  function markQuest(id) {
    clear();
    const q = quests[id], target = Missions.destination(g,id), goals = [];
    for (const pos in g.board) {
      const room = g.board[pos];
      const matches = target ? room===target : !Dungeon.tunnels.includes(room);
      if (matches) goals.push(pos);
      if (matches || room===q.to) tile(pos).classList.add('quest-pin');
    }
    if (!goals.length || g.hero.done.includes(id)) return;
    const path = pathTo(goals);
    trace(path);
    return path;
  }
  function quest(id) {
    modal.querySelector('.quest-route')?.remove();
    modal.classList.toggle('board-quest',!!id);
    if (!id || !$('#field')) return clear();
    const path = markQuest(id);
    if (path?.length>1) {
      const names = path.map(p=>rooms[g.board[p]].name).join(' → ');
      modal.insertAdjacentHTML('beforeend',`<details class="quest-route"><summary>${cost(path)}</summary><p>${names}</p>${checks(path)}</details>`);
    }
  }
  const hoverTarget = '#field .tile[data-pos],button[data-act^="quest:"]';
  for (const event of ['pointerover','pointerout','focusin','focusout']) document.addEventListener(event,e=>{
    if (e.pointerType==='touch' || document.documentElement.classList.contains('dragging') || modal.classList.contains('board-quest')) return;
    const el = e.target.closest(hoverTarget);
    if (!el || el.contains(e.relatedTarget)) return;
    if (event.endsWith('out')) clear();
    else if (el.dataset.pos) highlight(el.dataset.pos);
    else markQuest(el.dataset.act.split(':')[1]);
  });

  function frame() {
    const board = $('#board').getBoundingClientRect(), field = $('#field').getBoundingClientRect();
    return {x:field.left-board.left,y:field.top-board.top,width:$('#field .cell').getBoundingClientRect().width};
  }
  function animateFrame(old,next,ms) {
    const field=$('#field');
    field.cameraMotion=FX.animate(field,[
      {transform:`translate(${old.x-next.x}px,${old.y-next.y}px) scale(${old.width/next.width})`},
      {transform:'none'}
    ],ms);
  }
  function reframe() {
    const old=FX.speed && frame();
    positionMap();
    if (old) animateFrame(old,frame(),210);
  }
  function pawnBox(img) {
    const box = img.getBoundingClientRect(), field = $('#field').getBoundingClientRect();
    return {x:box.left+box.width/2-field.left,y:box.top+box.height/2-field.top,size:box.width};
  }
  function capture(before) {
    if (!$('#field') || before.cmd==='start') return;
    const {cmd,a,b,c} = before;
    const walk = cmd==='move' ? a : cmd==='mapAction' && a==='pay' ? b : null;
    if (walk && g.canMove(walk)) before.edge = exitCheck(g.hero.pos,neighbors(g.hero.pos).indexOf(walk));
    if (!FX.speed) return;
    before.frame = frame();
    if (!['move','mapAction','teleport','play','risk'].includes(cmd)) return;
    before.pawns = {};
    for (const img of document.querySelectorAll('#field .pawns img[data-player]')) before.pawns[img.dataset.player] = pawnBox(img);
    let dest;
    if (cmd==='move' || cmd==='teleport') dest = a;
    if (cmd==='mapAction' && a==='roll') dest = b;
    if (cmd==='risk' && a==='jump' && +b===g.turn) dest = c;
    if (cmd==='play' && a==='hand') {
      if (g.hero.hand[b]==='a57') dest = c;
      if (g.hero.hand[b]==='a5') dest = g.rivals.find(p=>p.id===c)?.pos;
    }
    if (g.board[dest]) {
      before.dest = dest;
      before.entry = entryCheck(dest,g.hero.down);
    }
    if (before.edge || before.entry?.dc) {
      before.speed = g.stat(g.hero,2);
      before.reroll = g.hero.reroll;
    }
  }
  function glide(img,old,scale) {
    const box = pawnBox(img), pawn = document.createElement('span');
    pawn.className = 'pawns in-flight';
    pawn.setAttribute('aria-hidden','true');
    pawn.style.cssText = `width:${img.offsetWidth}px;height:${img.offsetHeight}px;left:${box.x-img.offsetWidth/2}px;top:${box.y-img.offsetHeight/2}px`;
    const copy = img.cloneNode();
    copy.removeAttribute('data-player');
    pawn.append(copy);
    $('#field').append(pawn);
    const dx = old.x/scale-box.x, dy = old.y/scale-box.y;
    const animation = FX.animate(pawn,[
      {transform:`translate(${dx}px,${dy}px) scale(${old.size/scale/box.size})`},
      {transform:`translate(${dx*.4}px,${dy*.4-box.size*.28}px) scale(1.13)`},
      {transform:'none'}
    ],360);
    if (!animation) return pawn.remove();
    img.style.opacity = '0';
    animation.onfinish = animation.oncancel = ()=>{ pawn.remove(); img.style.opacity=''; };
  }
  function hazards(before) {
    let n = 0, reroll = before.reroll;
    function failed(test) {
      const need = test.dc-test.bonus-before.speed;
      let roll = before.rolls[n++];
      if (roll<need && reroll) {
        reroll = null;
        roll = before.rolls[n++];
      }
      return roll<need;
    }
    if (before.edge && before.rolls.length) {
      const edge = tile(before.pos).querySelector(`.edge.d${before.edge.i}`);
      edge.classList.add(before.edge.trap?'sprung':'unlock',failed(before.edge)?'failed':'passed');
    }
    if (before.entry?.dc && n<before.rolls.length) {
      tile(before.dest).classList.add('tested',failed(before.entry)?'failed':'passed');
    }
    if (before.trap) tile(before.trap).classList.add('trap-card');
  }
  function after(before) {
    const field = $('#field');
    if (!field || !before || before.cmd==='start') return;
    const placed = before.phase==='place' && g.phase==='act' && Object.keys(g.board).find(p=>!before.board[p]);
    const moved = g.players.some((p,i)=>p.hp && p.pos!==before.players[i].pos);
    if (before.hero===g.hero.id && before.pos!==g.hero.pos) positionMap(true);
    if (placed || before.cmd==='move' || (before.cmd==='mapAction' && before.a==='pay')) Sfx.play(before.edge && !before.edge.trap?'lock':'door');
    if (moved) Sfx.play('step');
    if (!FX.speed || !before.frame) return;
    if (moved || placed || before.battle?.target!==g.battle?.target) {
      const old = before.frame, next = frame(), scale = old.width/next.width;
      if (moved) for (const img of field.querySelectorAll('.pawns img[data-player]')) {
        const i = img.dataset.player;
        if (before.players[i].pos!==g.players[i].pos) glide(img,before.pawns[i],scale);
      }
      animateFrame(old,next,440);
    }
    if (placed) tile(placed).parentElement.classList.add('landed');
    hazards(before);
  }
  return {after,capture,route,highlight,quest,torches,reframe};
})();
