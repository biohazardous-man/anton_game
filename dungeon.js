'use strict';

const Dungeon = {
  entrance:'r85',
  tunnels:['r80','r87','r88','r89','r91','r92','r94','r96','r98','r100'],
  // Выходы и пороги скорости: север, восток, юг, запад.
  rooms:{
    r79:{name:'Внешнее святилище', art:'gate', risk:3, glory:2, exits:'.!#+', checks:'0505', text:'Нежить получает +1 ко всем атакам.'},
    r80:{name:'Мрачная развилка', art:'crypt', risk:3, glory:2, exits:'...#', text:'Угроза ловушек-столкновений выше на 2.'},
    r81:{name:'Казармы', art:'fire', risk:4, glory:3, exits:'#...', text:'Монстры с карт столкновений получают +1 к бою.'},
    r82:{name:'Колодец исцеления', art:'water', risk:2, glory:1, exits:'....', text:'Раз в ход можно потратить 1 действие и 1 славу, чтобы восстановить 1 здоровье.'},
    r83:{name:'Логово щупалец', art:'water', risk:3, glory:2, exits:'...#', obstacle:'tentacles', dc:6, text:'Вход: скорость 6+ или падение. Подъём: 1 действие и скорость 4+. Если в начале хода герой ещё лежит здесь, он получает 1 рану.'},
    r84:{name:'Мост троллей', art:'grove', risk:1, glory:0, exits:'.#.#', obstacle:'bridge', dc:5, text:'Чтобы войти, заплатите 3 славы или пройдите проверку скорости 5+. При провале вернитесь в предыдущую локацию.'},
    r85:{name:'Преддверие гробницы', art:'gate', risk:1, glory:1, exits:'....', text:'Вход в подземелье. Здесь нельзя вызывать героев на бой.'},
    r86:{name:'Трон тирании', art:'fire', risk:3, glory:2, exits:'!!!!', checks:'6666', text:'Захват: 1 действие, кубик + уровень 7+ или 1 рана. Герой теряет трон, когда уходит или уступает его другому герою. Тирания завершает ход. При броске 3+ выбранный герой получает 1 рану или выходит из игры.'},
    r87:{name:'Мрачное перепутье', art:'fire', risk:3, glory:2, exits:'#...', obstacle:'spikes', dc:5, text:'Шипы: скорость 5+ или 1 рана.'},
    r88:{name:'Поворот', art:'crypt', risk:2, glory:1, exits:'##..'},
    r89:{name:'Коридор', art:'crystal', risk:2, glory:1, exits:'.#.#'},
    r90:{name:'Комната призываний', art:'fire', risk:3, glory:2, exits:'!.+#', checks:'5060', text:'Демоны стоят на 1 риск меньше, но не меньше 1.'},
    r91:{name:'Перекрёсток', art:'gate', risk:2, glory:1, exits:'....'},
    r92:{name:'Мрачный закоулок', art:'crypt', risk:3, glory:2, exits:'#..#', obstacle:'pit', dc:6, text:'Яма: скорость 6+ или падение. Подъём стоит 1 действие.'},
    r93:{name:'Библиотека', art:'crystal', risk:4, glory:3, exits:'.#.!', checks:'0005', text:'Монстры с карт столкновений получают +1 к магии.'},
    r94:{name:'Проход', art:'grove', risk:2, glory:1, exits:'#.#.'},
    r95:{name:'Склеп', art:'crypt', risk:3, glory:2, exits:'..#.', text:'Нежить стоит на 1 риск меньше, но не меньше 1.'},
    r96:{name:'Мрачный перекрёсток', art:'fire', risk:3, glory:2, exits:'....', text:'Угроза ловушек-столкновений выше на 2.'},
    r97:{name:'Зеркальная комната', art:'crystal', risk:4, glory:3, exits:'..+#', checks:'0050', obstacle:'mirror', text:'При входе атакует двойник — исчадие с 1 здоровьем. Он копирует характеристики героя с модификаторами, выбирает сильнейшую атаку и наносит 1 рану при успехе.'},
    r98:{name:'Мрачное перепутье', art:'crypt', risk:3, glory:2, exits:'#...', obstacle:'pit', dc:7, text:'Яма: скорость 7+ или падение. Подъём стоит 1 действие.'},
    r99:{name:'Внутреннее святилище', art:'crystal', risk:3, glory:2, exits:'#+.+', checks:'0506', text:'Паразиты стоят вдвое меньше риска. Округляйте вверх.'},
    r100:{name:'Угол', art:'grove', risk:2, glory:1, exits:'#..#'}
  },

  setup(g,firstTile) {
    g.board = {'0,0':this.entrance};
    g.flipped = {};
    g.throne = null;
    const deck = shuffle(Object.keys(this.rooms).filter(id=>id!==this.entrance));
    if (firstTile) deck.push(take(deck,firstTile));
    const tunnels = shuffle(this.tunnels.slice());
    const slots = neighbors('0,0');
    const deal = i => {
      if (i===slots.length) {
        const used = Object.values(g.board);
        g.tiles = deck.filter(id=>!used.includes(id));
        return this.continues(g,g.tiles.length);
      }
      for (const id of tunnels) {
        if (id in g.flipped) continue;
        const exits = this.rooms[id].exits;
        const flip = exits[(i+2)%4]==='#';
        if (flip && exits[i]==='#') continue;
        g.flipped[id] = flip;
        g.board[slots[i]] = id;
        if (deal(i+1)) return true;
        delete g.board[slots[i]];
        delete g.flipped[id];
      }
      return false;
    };
    deal(0);
  },

  exits(g,pos) {
    const id = g.board[pos], sides = this.rooms[id].exits;
    return g.flipped[id] ? sides.slice(2)+sides.slice(0,2) : sides;
  },
  check(g,id,i) {
    return Number(this.rooms[id].checks[g.flipped[id] ? (i+2)%4 : i]);
  },
  *openings(g) {
    const seen = new Set();
    for (const pos in g.board) {
      const sides = this.exits(g,pos), cells = neighbors(pos);
      for (let i=0; i<4; i++) {
        const cell = cells[i];
        if (sides[i]==='#' || g.board[cell] || seen.has(cell)) continue;
        seen.add(cell);
        yield cell;
      }
    }
  },
  // Открытый выход не гарантирует, что следующая карта подойдёт. Ищем одно продолжение до конца колоды.
  continues(g,count) {
    for (const pos of this.openings(g)) {
      if (count) {
        if (this.rotation(g,pos,count)!==undefined) return true;
      } else {
        // У каждой карты не менее двух выходов. Проём между тремя стенами не годится.
        let free = 0;
        const cells = neighbors(pos);
        for (let i=0; i<4; i++) {
          if (!g.board[cells[i]] || this.exits(g,cells[i])[(i+2)%4]!=='#') free++;
        }
        if (free>=2) return true;
      }
    }
    return false;
  },
  rotation(g,pos,count) {
    const id = g.tiles[count-1], sides = this.rooms[id].exits;
    const cells = neighbors(pos);
    for (const flip of [false,true]) {
      if (flip && sides.slice(0,2)===sides.slice(2)) break;
      const fits = cells.every((cell,i)=>!g.board[cell] ||
        (this.exits(g,cell)[(i+2)%4]==='#') === (sides[flip ? (i+2)%4 : i]==='#'));
      if (!fits) continue;
      g.flipped[id] = flip;
      g.board[pos] = id;
      const ok = this.continues(g,count-1);
      delete g.board[pos];
      delete g.flipped[id];
      if (ok) return flip;
    }
  },
  placements(g) {
    const choices = [];
    if (g.tiles.length) for (const pos of this.openings(g)) {
      if (this.rotation(g,pos,g.tiles.length)!==undefined) choices.push(pos);
    }
    return choices;
  },
  place(g,pos) {
    if (g.phase!=='place' || !g.tiles.length || g.board[pos]) return;
    for (const cell of this.openings(g)) {
      if (cell!==pos) continue;
      const flip = this.rotation(g,pos,g.tiles.length);
      if (flip===undefined) return;
      const id = g.tiles.pop();
      g.board[pos] = id;
      g.flipped[id] = flip;
      g.phase = 'act';
      g.note(`На карте: ${this.rooms[id].name}${flip?' (поворот на 180°)':''}.`,'map');
      return;
    }
  },
  distances(g) {
    const start = Object.keys(g.board).find(pos=>g.board[pos]===this.entrance);
    const queue = [start], distance = {[start]:0};
    for (const pos of queue) {
      const sides = this.exits(g,pos), cells = neighbors(pos);
      for (let i=0; i<4; i++) {
        const cell = cells[i];
        if (!g.board[cell]) continue;
        const wall = sides[i]==='#';
        if (wall!==(this.exits(g,cell)[(i+2)%4]==='#')) return null;
        if (wall || cell in distance) continue;
        distance[cell] = distance[pos]+1;
        queue.push(cell);
      }
    }
    return distance;
  },
  valid(g) {
    const distances = this.distances(g);
    return !!distances && Object.keys(distances).length===Object.keys(g.board).length && this.continues(g,g.tiles.length);
  },
  between(g) {
    return Math.max(0,this.distances(g)[g.hero.pos]-1);
  },

  cleared(g,pos,i) {
    const edge = `${pos}:${i}`;
    return g.cleared.includes(edge) || g.players.some(p=>p.hp && p.open===edge);
  },
  exit(g,pos) {
    const from = g.hero.pos, i = neighbors(from).indexOf(pos);
    if (i<0 || !g.board[pos] || this.exits(g,pos)[(i+2)%4]==='#') return '#';
    return this.cleared(g,from,i) ? '.' : this.exits(g,from)[i];
  },
  dead(g) {
    if (g.hero.hp) return false;
    if (g.phase!=='over') g.nextPlayer();
    return true;
  },
  startTurn(g) {
    g.wellUsed = false;
    if (g.hero.down && g.board[g.hero.pos]==='r83') {
      g.note('Щупальца сжимают героя.','skull');
      g.wound(g.hero,'tentacles');
      return this.dead(g);
    }
    return false;
  },
  stand(g) {
    const p = g.hero;
    if (g.phase!=='act' || g.battle || !p.down || !g.ap) return;
    g.ap--;
    if (g.board[p.pos]==='r83' && !g.roll(p,2,4)) return;
    p.down = false;
    g.note(`${g.name} поднимается.`,'pin');
  },
  move(g,pos,pay=false) {
    if (!g.canMove(pos)) return;
    const p = g.hero, exit = this.exit(g,pos);
    if (pay && (g.board[pos]!=='r84' || p.glory<3)) return;
    if (exit==='+' || exit==='!') {
      const i = neighbors(p.pos).indexOf(pos), edge = `${p.pos}:${i}`;
      const bonus = (p.gear.includes('a46')?2:0) + (exit==='!' && p.gear.includes('a37')?1:0);
      if (p.gear.includes('a46')) g.onEvent?.('item','a46',p);
      if (exit==='!' && p.gear.includes('a37')) g.onEvent?.('item','a37',p);
      if (!g.roll(p,2,this.check(g,g.board[p.pos],i),bonus)) {
        if (exit==='!') {
          g.wound(p,'exit');
          if (this.dead(g)) return;
        } else if (!--g.ap) {
          p.open = edge;
          g.note('Выход открыт. Для перехода нужно ещё 1 действие.','map');
          return;
        }
      }
      g.cleared.push(edge);
    }
    g.ap--;
    this.enter(g,pos,pay);
  },
  enter(g,pos,pay) {
    const p = g.hero, id = g.board[pos];
    if (!id || pos===p.pos) return;
    if (id==='r84') {
      if (pay===undefined && p.glory>=3) {
        g.mapChoice = `mapAction:bridge:${pos}`;
        return;
      }
      if (pay) {
        p.glory -= 3;
        g.note('Плата троллям: −3 славы.','star');
      } else if (!g.roll(p,2,this.rooms[id].dc)) {
        g.note('Тролли не пропустили героя.','map');
        return;
      }
    }
    p.open = null;
    if (g.throne===g.turn) g.throne = null;
    p.pos = pos;
    if (!g.visited.includes(pos)) {
      g.visited.push(pos);
      g.collect();
    } else g.note(`Возвращение: ${g.room.name}.`,'pin');
    if (g.solo && p.done.length>=3 && id===this.entrance) return g.end(p);
    const {obstacle,dc,risk} = g.room;
    if (obstacle==='mirror') return g.fight('mirror',g.turn,null);
    if (obstacle==='spikes' || obstacle==='pit' || obstacle==='tentacles') {
      const ignore = obstacle==='tentacles' && !p.down && g.objectives.includes('q69');
      const bonus = obstacle!=='tentacles' && p.gear.includes('a34') ? 2 : 0;
      if (bonus) g.onEvent?.('item','a34',p);
      if (!ignore && !g.roll(p,2,dc,bonus)) {
        if (obstacle==='spikes') {
          g.wound(p,'spikes');
          if (this.dead(g)) return;
        } else {
          p.down = true;
          g.note(obstacle==='pit'?'Герой упал в яму.':'Щупальца сбили героя с ног.','skull');
        }
      }
    }
    if (g.solo) g.randomEncounters(risk);
  },

  tyranny(g,target) {
    const victim = g.players[target];
    if (g.phase!=='act' || g.battle || g.throne!==g.turn || g.board[g.hero.pos]!=='r86' || !victim?.hp) return;
    g.note(`Тирания: ${heroes[victim.id].name}.`,'skull');
    if (!g.roll(g.hero,null,3)) {
      g.phase = 'draw';
      return;
    }
    if (target!==g.turn || !g.objectives.includes('q75')) {
      g.mapChoice = `mapAction:victim:${target}`;
      return;
    }
    const wounded = g.wound(victim,'tyranny');
    if (this.dead(g)) return;
    if (wounded!==false) g.complete('q75');
    else g.phase = 'draw';
  },
  actions(g) {
    if (g.phase!=='act' || g.battle) return '';
    const p = g.hero, id = g.board[p.pos];
    if (id==='r82') return btn('mapAction:heal',`Исцеление · 1 ${icon('bolt',15)} 1 ${icon('star',15)}`,'secondary',
      p.down || !g.ap || !p.glory || p.hp>=heroes[p.id].hp || g.wellUsed);
    if (id===this.entrance && !g.solo) return btn('mapAction:exchange',`Сменить задание · 2 ${icon('star',15)}`,'secondary',
      p.glory<2 || !p.quests.length || !g.missions.length);
    if (id==='r86') return g.throne===g.turn ? btn('mapAction:targets','Применить тиранию','secondary') :
      btn('mapAction:claim',`Захватить трон · 1 ${icon('bolt',15)}`,'secondary',p.down || !g.ap);
    return '';
  },
  act([,cmd,arg]) {
    const p = g.hero, id = g.board[p.pos];
    if (g.mapChoice) {
      if (g.mapChoice===`mapAction:bridge:${arg}` && (cmd==='toll' || cmd==='roll')) {
        g.mapChoice = '';
        this.enter(g,arg,cmd==='toll');
      } else if (g.mapChoice===`mapAction:victim:${arg}` && (cmd==='wound' || cmd==='leave')) {
        g.mapChoice = '';
        if (cmd==='leave') g.eliminate(g.players[+arg]);
        else g.wound(g.players[+arg],'tyranny');
        if (!this.dead(g) && g.phase!=='over') g.phase = 'draw';
      }
      return;
    }
    if (g.phase!=='act' || g.battle) return;
    if (cmd==='pay') return this.move(g,arg,true);
    if (id==='r82' && cmd==='heal' && !p.down && g.ap && p.glory && p.hp<heroes[p.id].hp && !g.wellUsed) {
      g.ap--;
      p.glory--;
      p.hp++;
      g.wellUsed = true;
      g.note('Колодец: +1 здоровье, −1 слава.','heart');
    }
    if (id===this.entrance && !g.solo && p.glory>=2 && g.missions.length) {
      if (cmd==='exchange') panel = 'mapAction:exchange';
      if (cmd==='swap' && p.quests.includes(arg)) {
        p.glory -= 2;
        if (p.tracking.includes(arg)) take(p.tracking,arg);
        const next = g.missions.pop();
        p.quests[p.quests.indexOf(arg)] = next;
        g.note(`«${quests[arg].name}» заменено на «${quests[next].name}». −2 славы.`,'scroll');
      }
    }
    if (id!=='r86') return;
    if (cmd==='targets' && g.throne===g.turn) panel = 'mapAction:targets';
    if (cmd==='tyranny') this.tyranny(g,+arg);
    if (cmd==='claim' && g.throne!==g.turn && !p.down && g.ap) {
      g.ap--;
      if (g.roll(p,null,7,p.level+(g.objectives.includes('q75')?1:0))) {
        g.throne = g.turn;
        g.note(`${g.name} захватывает трон.`,'flag');
      } else {
        g.wound(p,'throne');
        this.dead(g);
      }
    }
  },
  dialog(view,arg) {
    if (view==='exchange') return dialog('Сменить задание',`<p>Выберите личное задание. Вы потратите 2 славы и получите новое задание.</p>`+
      g.hero.quests.map(id=>btn(`mapAction:swap:${id}`,quests[id].name,'secondary')).join(''));
    if (view==='targets') return dialog('Тирания',`<p>При броске 3+ выбранный герой должен принять 1 рану или выйти из игры. Ваш ход завершится при любом результате.</p>`+
      g.players.map((p,i)=>p.hp?btn(`mapAction:tyranny:${i}`,heroes[p.id].name+(i===g.turn?' · себе':'')+` · ${p.hp} здоровья`,'secondary'):'').join(''));
    if (view==='victim') {
      const victim = g.players[+arg];
      return dialog('Тирания',`<p>${heroes[victim.id].name}, у вас ${victim.hp} здоровья. Выберите последствие.</p>`+
        btn(`mapAction:wound:${arg}`,'Принять 1 рану','primary')+btn(`mapAction:leave:${arg}`,'Выйти из игры','secondary'),true);
    }
    if (view==='bridge') return dialog(this.rooms.r84.name,`<p>${this.rooms.r84.text}</p>`+
      btn(`mapAction:roll:${arg}`,'Проверить скорость · 5+','primary')+btn(`mapAction:toll:${arg}`,'Заплатить 3 славы','secondary'),true);
  },
  roomDialog(pos) {
    const id = pos ? g.board[pos] : g.nextTile, r = this.rooms[id];
    const sides = pos ? this.exits(g,pos) : r.exits;
    const exits = Array.from(sides,(symbol,i)=>{
      if (symbol==='.') return '';
      const direction = ['Север','Восток','Юг','Запад'][i];
      if (symbol==='#') return `${direction}: стена.`;
      if (pos && this.cleared(g,pos,i)) return `${direction}: открыто.`;
      const trap = symbol==='!';
      return `${direction}: ${trap?'ловушка':'блок'}, скорость ${this.check(g,id,i)}+ или ${trap?'1 рана':'ещё 1 действие'}.`;
    }).filter(Boolean);
    let text = r.text || '', controls = '';
    if (id===this.entrance && !g.solo) text += ' За 2 славы можно заменить личное задание.';
    if (id==='r86' && g.throne!=null && g.players[g.throne].hp) text += ` Трон занимает ${heroes[g.players[g.throne].id].name}.`;
    if (pos===g.hero.pos) controls = '<p>Вы здесь.</p>'+this.actions(g);
    else if (pos && g.canMove(pos)) {
      const exit = this.exit(g,pos);
      if (exit==='!' || exit==='+') {
        const dc = this.check(g,g.board[g.hero.pos],neighbors(g.hero.pos).indexOf(pos));
        controls = `<p>На пути сюда: скорость ${dc}+ или ${exit==='!'?'1 рана':'ещё 1 действие'}.</p>`;
      }
      controls += btn(`move:${pos}`,id==='r84'?'Проверить скорость · 1 действие':'Перейти · 1 действие','primary');
      if (id==='r84') controls += btn(`mapAction:pay:${pos}`,'Заплатить · 3 славы и 1 действие','secondary',g.hero.glory<3);
    }
    return dialog(r.name,`<div class="tile detail">${tileContent(id,pos)}</div>
      <p>${badge('star',r.glory)} славы · ${badge('skull',r.risk)} риска</p>${text?`<p>${text}</p>`:''}
      <p>${exits.join(' ') || 'Все выходы открыты.'}</p>${controls}`);
  }
};
