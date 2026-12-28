'use strict';

const { heroes, rooms, adventures, quests, entrance } = Cards;
const statNames = ['Бой', 'Магия', 'Скорость'];
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
const isRisk = id => ['monster','curse'].includes(adventures[id].kind);
const die = () => 1 + Math.floor(Math.random() * 6);
const at = (x,y) => `${x},${y}`;
const coords = pos => pos.split(',').map(Number);
function neighbors(pos) {
  const [x,y] = coords(pos);
  return directions.map(([dx,dy]) => at(x+dx, y+dy));
}
function shuffle(deck) {
  for (let n = deck.length; n > 1; n--) {
    const i = Math.floor(Math.random() * n);
    [deck[n-1], deck[i]] = [deck[i], deck[n-1]];
  }
  return deck;
}
function take(deck, id) { return deck.splice(deck.indexOf(id), 1)[0]; }

class Game {
  constructor(ids, intro = false) {
    this.solo = ids.length === 1;
    this.round = 1;
    this.turn = this.solo ? 0 : Math.floor(Math.random() * ids.length);
    this.first = this.turn;
    this.log = [];
    this.board = { '0,0': entrance };
    neighbors('0,0').forEach((pos,i) => this.board[pos] = Cards.tunnels[i]);
    this.tiles = shuffle(Object.keys(rooms).filter(id => id !== entrance && !Cards.tunnels.includes(id)));
    this.missions = shuffle(Object.keys(quests));
    const deck = Object.keys(adventures).flatMap(id => Array(adventures[id].copies).fill(id));
    this.deck = shuffle(this.solo ? deck.filter(id => !isRisk(id)) : deck);
    this.danger = this.solo ? shuffle(deck.filter(isRisk)) : [];
    this.discard = [];
    this.spent = [];
    this.encounters = [];
    if (intro) this.tiles.push(take(this.tiles, Cards.intro.room));
    this.players = ids.map(id => ({
      id, pos:'0,0', hp:heroes[id].hp, glory:1, risk:this.solo ? 0 : 1, reserve:0,
      hand: intro ? Cards.intro.hand.map(key => take(this.deck,key)) : this.deck.splice(-5),
      quests: intro ? Cards.intro.quests.map(key => take(this.missions,key)) : this.missions.splice(this.solo ? -3 : -2),
      done:[], gear:[], lair:[], down:false
    }));
    this.common = this.solo ? null : this.missions.pop();
    this.note('Начало приключения', 'flag');
    this.startTurn();
  }
  get hero() { return this.players[this.turn]; }
  get room() { return rooms[this.board[this.hero.pos]]; }
  get nextTile() { return this.tiles[this.tiles.length-1]; }
  get objectives() { return this.common ? [...this.hero.quests, this.common] : this.hero.quests; }
  get rivals() { return this.players.filter(p => p !== this.hero && p.hp > 0); }
  get target() { return this.players[this.targetIndex]; }
  get name() { return heroes[this.hero.id].name; }
  get locationPhase() { return this.tiles.length ? 'place' : 'act'; }
  stat(p, i) {
    const base = heroes[p.id].stats[p.done.length][i];
    return p.gear.reduce((v,id) => v + (adventures[id].stat === i ? adventures[id].amount : 0), base);
  }
  note(text, icon = 'dot') {
    this.log.unshift({text, icon, round:this.round});
    if (this.log.length > 100) this.log.pop();
  }
  draw(risk = false) {
    const deck = risk ? this.danger : this.deck;
    const pile = risk ? this.spent : this.discard;
    if (!deck.length) deck.push(...shuffle(pile.splice(0)));
    return deck.pop();
  }
  drawGlory() {
    const id = this.draw();
    if (!id) return;
    this.hero.hand.push(id);
    this.note(`В руке: ${adventures[id].name}.`, 'cards');
  }
  startTurn() {
    const p = this.hero;
    this.ap = this.stat(p,2);
    p.reserve = 0;
    p.lair.forEach(m => m.used = false);
    this.visited = [p.pos];
    this.attempts = 0;
    this.attacked = this.skillUsed = false;
    this.extra = false;
    this.cleared = this.players.filter(other => other.hp && other.open).map(other => other.open);
    this.returned = [];
    this.targetIndex = this.players.indexOf(this.rivals[0]);
    this.phase = this.solo ? this.locationPhase : 'pass';
    this.note(`${this.name} · ${this.room.name}`, 'pin');
    if (this.phase === 'place') this.note(`Открыта локация «${rooms[this.nextTile].name}».`, 'map');
  }
  placements() {
    const options = new Set();
    const card = rooms[this.nextTile];
    if (!card) return [];
    for (const pos in this.board) {
      for (const cell of neighbors(pos)) {
        if (this.board[cell] || options.has(cell)) continue;
        let connected = false;
        const valid = neighbors(cell).every((adj,i) => {
          const other = rooms[this.board[adj]];
          if (!other) return true;
          const wall = card.exits[i] === '#';
          if (!wall) connected = true;
          return wall === (other.exits[(i+2)%4] === '#');
        });
        if (valid && connected) options.add(cell);
      }
    }
    return [...options];
  }
  explore() {
    if (this.phase !== 'act' || !this.ap || !this.tiles.length || this.hero.down) return;
    this.ap--;
    this.phase = 'place';
    this.extra = true;
  }
  place(pos) {
    if (this.phase !== 'place' || !this.placements().includes(pos)) return;
    const id = this.tiles.pop();
    this.board[pos] = id;
    this.phase = 'act';
    this.note(`На карте: ${rooms[id].name}.`, 'map');
  }
  roll(p,stat,dc) {
    const d = die(), n = stat == null ? 0 : this.stat(p,stat);
    const pass = d+n >= dc;
    this.note(`${stat == null ? 'Шанс' : statNames[stat]}: ${d}${n ? ' + '+n : ''} ${pass ? '≥' : '<'} ${dc}.`, 'dice');
    return pass;
  }
  wound(p) {
    p.hp--;
    this.note(`${heroes[p.id].name} теряет 1 здоровье.`, 'heart');
    if (p.hp) return;
    this.note(`${heroes[p.id].name} выбывает.`, 'skull');
    this.discard.push(...p.hand, ...p.gear, ...p.lair.map(m => m.id));
    p.hand = []; p.gear = []; p.lair = [];
    const alive = this.players.filter(other => other.hp);
    if (alive.length <= 1) this.end(alive[0]);
  }
  end(p) {
    this.phase = 'over';
    this.winner = p?.id || null;
    this.note(p ? `Победа: ${heroes[p.id].name}!` : 'Подземелье победило.', 'flag');
  }
  exit(pos) {
    const i = neighbors(this.hero.pos).indexOf(pos);
    if (i < 0 || !this.board[pos] || rooms[this.board[pos]].exits[(i+2)%4] === '#') return '#';
    return this.cleared.includes(`${this.hero.pos}:${i}`) ? '.' : this.room.exits[i];
  }
  canMove(pos) {
    return this.phase === 'act' && !this.battle && this.ap > 0 && !this.hero.down && this.exit(pos) !== '#';
  }
  collect() {
    const r = this.room;
    this.hero.glory += r.glory;
    if (!this.solo) this.hero.risk += r.risk;
    this.note(`${r.name}: +${r.glory} славы${this.solo ? '' : `, +${r.risk} риска`}.`, 'star');
  }
  move(pos) {
    if (!this.canMove(pos)) return;
    const p = this.hero, exit = this.exit(pos);
    if (exit === '+' || exit === '!') {
      const i = neighbors(p.pos).indexOf(pos);
      const edge = `${p.pos}:${i}`;
      this.cleared.push(edge);
      if (!this.roll(p,exit === '+' ? 0 : 2,5)) {
        if (exit === '!') this.wound(p);
        else if (!--this.ap) {
          p.open = edge;
          this.note('Завал убран. Для перехода нужно ещё 1 действие.', 'map');
          return;
        }
      }
      if (!p.hp) return;
    }
    this.ap--;
    p.open = null;
    p.pos = pos;
    if (!this.visited.includes(pos)) {
      this.visited.push(pos);
      this.collect();
    } else this.note(`Возвращение: ${this.room.name}.`, 'pin');
    if (this.solo && p.done.length === 3 && this.board[pos] === entrance) return this.end(p);
    const r = this.room;
    if (r.obstacle && !this.roll(p,2,5)) {
      if (r.obstacle === 'pit') { p.down = true; this.note('Падение в яму. Нужно подняться.', 'skull'); }
      else this.wound(p);
    }
    if (this.solo && p.hp) this.randomEncounters(r.risk);
  }
  randomEncounters(risk) {
    const rolls = Array.from({length:risk}, die);
    const events = rolls.filter(d => d <= risk).map(() => this.draw(true)).filter(Boolean);
    this.note(`Риск ${risk}: ${rolls.join(', ')}. ${events.length ? 'Событий: '+events.length : 'Путь свободен.'}`, 'dice');
    for (const id of events) {
      if (adventures[id].kind === 'curse') this.curse(id, this.hero);
      else this.encounters.push(id);
      if (!this.hero.hp) return;
    }
    this.nextEncounter();
  }
  nextEncounter() {
    if (this.encounters.length) this.fight('risk', this.turn, this.encounters.shift());
  }
  curse(id,p) {
    const c = adventures[id];
    this.note(`${heroes[p.id].name}: ${c.name}.`, 'skull');
    if (c.effect === 'drain') p.glory = Math.max(0, p.glory-c.amount);
    if (c.effect === 'trap' && !this.roll(p,c.stat,c.dc)) this.wound(p);
    (this.solo ? this.spent : this.discard).push(id);
  }
  healOrAct(c) {
    const p = this.hero;
    if (c.effect === 'heal') p.hp = Math.min(heroes[p.id].hp, p.hp+c.amount);
    else this.ap += c.amount;
  }
  skill() {
    const c = heroes[this.hero.id];
    if (this.phase !== 'act' || this.skillUsed || this.hero.glory < c.cost || (c.effect === 'heal' && this.hero.hp === c.hp)) return;
    this.hero.glory -= c.cost;
    this.skillUsed = true;
    this.healOrAct(c);
    this.note(`${c.skill}: −${c.cost} славы.`, 'star');
  }
  restriction(id, lairIndex = -1) {
    const c = adventures[id], p = this.hero, h = heroes[p.id];
    if (isRisk(id)) {
      if (this.phase !== 'evil') return 'Нужна фаза злодеяний.';
      if (p.lair[lairIndex]?.used) return 'Уже атаковал в этот ход.';
      if (!this.target?.hp || this.target.risk < c.cost) return 'У цели недостаточно риска.';
      return '';
    }
    if (this.phase !== 'act') return 'Нужна фаза подвигов.';
    if (this.solo && c.kind === 'treasure' && this.battle?.stage !== 'result') return 'В соло сокровища доступны при получении награды после боя.';
    if (this.solo && c.kind === 'boon' && this.board[p.pos] !== entrance) return 'В соло преимущества доступны только у входа.';
    if (c.kind === 'treasure' && p.gear.some(key => adventures[key].slot === c.slot)) return `Уже есть предмет: ${c.slot}.`;
    const count = p.gear.filter(key => adventures[key].kind === c.kind).length;
    if (count >= (c.kind === 'boon' ? h.boons : h.treasures) && c.kind !== 'instant') return 'В инвентаре нет места.';
    if (c.effect === 'heal' && p.hp === h.hp) return 'Здоровье уже полное.';
    if (c.cost > p.glory) return 'Недостаточно славы.';
    return '';
  }
  play(index, lair = false) {
    const p = this.hero, m = lair ? p.lair[index] : null;
    const id = lair ? m.id : p.hand[index];
    if (!id || this.restriction(id,lair ? index : -1)) return;
    const c = adventures[id];
    (lair ? p.lair : p.hand).splice(index,1);
    if (isRisk(id)) {
      this.target.risk -= c.cost;
      if (c.kind === 'curse') this.curse(id,this.target);
      else this.fight('evil',this.targetIndex,id,m?.hp);
      if (!this.target.hp) this.targetIndex = this.players.indexOf(this.rivals[0]);
    } else {
      p.glory -= c.cost;
      if (c.kind === 'instant') { this.healOrAct(c); this.discard.push(id); }
      else p.gear.push(id);
      this.note(`${this.name}: ${c.name} (−${c.cost} славы).`, 'cards');
    }
  }
  questLimit(id) {
    const q = quests[id];
    if (this.phase !== 'act') return 'Нужна фаза подвигов.';
    if (this.board[this.hero.pos] !== q.where) return `Перейдите в локацию «${rooms[q.where].name}».`;
    if (this.attempts && (!this.ap || this.hero.down)) return 'Для новой попытки нужно 1 действие.';
    if (q.cost > this.hero.glory) return 'Недостаточно славы.';
    return '';
  }
  attempt(id) {
    if (!this.objectives.includes(id) || this.questLimit(id)) return;
    if (this.attempts++) this.ap--;
    const q = quests[id];
    if (q.type === 'hunt') return this.fight('quest', this.turn, q.mob, undefined, id);
    if (q.type === 'pay') this.hero.glory -= q.cost;
    else if (!this.roll(this.hero,q.stat,q.dc)) {
      this.note(`«${q.name}»: неудача.`, 'scroll');
      return;
    }
    this.complete(id);
  }
  complete(id) {
    const p = this.hero;
    if (id === this.common) this.common = this.missions.pop();
    else take(p.quests,id);
    p.done.push(id);
    p.hp = Math.min(heroes[p.id].hp,p.hp+quests[id].heal);
    this.note(`«${quests[id].name}» выполнено! Уровень ${1+p.done.length}.`, 'flag');
    if (p.done.length === 3) {
      if (!this.solo || this.board[p.pos] === entrance) return this.end(p);
      this.note('Все задания выполнены. Вернитесь ко входу.', 'flag');
    }
    this.phase = 'draw';
  }
  duel(target,stat) {
    const enemy = this.players[target];
    if (this.phase !== 'act' || this.attacked || !this.ap || this.hero.down || !this.rivals.includes(enemy)
      || this.hero.pos !== enemy.pos || this.board[enemy.pos] === entrance) return;
    this.ap--;
    this.attacked = true;
    this.fight('duel',target);
    this.strike(stat);
  }
  fight(source,target,id,hp,quest) {
    this.battle = {source,target,id,hp:hp ?? adventures[id]?.hp,quest,stage:'ready',rolls:[]};
  }
  get defender() { return this.players[this.battle.target]; }
  get canChallenge() {
    const p = this.defender, b = this.battle;
    return p.hp && !p.down && (b.id ? b.hp : this.hero.hp) &&
      (p === this.hero ? this.ap > 0 && !this.attacked : p.reserve > 0);
  }
  strike(stat) {
    const b = this.battle, p = this.defender, m = adventures[b.id];
    const reply = b.stage === 'reply';
    if (reply) {
      if (!this.canChallenge) return;
      if (p === this.hero) { this.ap--; this.attacked = true; }
      else p.reserve--;
    } else if (m) stat = m.attack;
    const a = die(), d = die(), power = m ? m.stats[stat] : this.stat(this.hero,stat), defense = this.stat(p,stat);
    const diff = (d+defense) - (a+power);
    const foe = m ? m.name : this.name, name = heroes[p.id].name;
    b.rolls.push({stat,a,d,power,defense,diff});
    this.note(`${statNames[stat]} · ${foe} ${a+power} : ${d+defense} ${name}.`, 'dice');
    if (diff < 0) {
      this.wound(p);
      if (b.source === 'evil') p.risk++;
    } else if (diff > 0) {
      if (!m) this.wound(this.hero);
      else {
        b.hp--;
        if (!b.quest) p.glory++;
      }
    }
    if (this.phase === 'over') return;
    b.stage = !reply && this.canChallenge ? 'reply' : 'result';
    if (b.source === 'risk' && !b.hp) this.drawGlory();
  }
  finishBattle(destination = 'discard', replace = -1) {
    const b = this.battle, p = this.hero;
    this.battle = null;
    if (b.source === 'evil') {
      if (b.hp && destination === 'lair') {
        if (p.lair.length >= 3) this.discard.push(p.lair.splice(replace,1)[0].id);
        p.lair.push({id:b.id, hp:b.hp, used:true});
      } else if (destination === 'hand' && b.hp === adventures[b.id].hp) this.returned.push(b.id);
      else this.discard.push(b.id);
      if (!this.target.hp) this.targetIndex = this.players.indexOf(this.rivals[0]);
    }
    if (b.source === 'risk') { this.spent.push(b.id); this.nextEncounter(); }
    if (b.quest && !b.hp) this.complete(b.quest);
    if (!p.hp) this.nextPlayer();
  }
  advance() {
    if (this.phase === 'pass') this.phase = 'evil';
    else if (this.phase === 'evil') {
      this.hero.hand.push(...this.returned);
      this.returned = [];
      this.phase = this.locationPhase;
    } else if (this.phase === 'act') this.phase = 'draw';
  }
  finishTurn(zone, index) {
    const p = this.hero;
    if (this.phase !== 'draw') return;
    if (this.solo) {
      if (zone === 'draw') this.drawGlory();
    } else {
      if (p.hand.length) {
        if (!['hand','gear','lair'].includes(zone) || !p[zone][index]) return;
        if (zone === 'gear' && adventures[p.gear[index]].kind !== 'treasure') return;
        const card = p[zone].splice(index,1)[0];
        this.discard.push(zone === 'lair' ? card.id : card);
      }
      p.reserve = this.ap > 0 ? 1 : 0;
      while (p.hand.length < 5) {
        const id = this.draw();
        if (!id) break;
        p.hand.push(id);
      }
    }
    if (this.visited.length === 1) this.collect();
    this.nextPlayer();
  }
  nextPlayer() {
    do {
      this.turn = (this.turn+1)%this.players.length;
      if (this.turn === this.first) this.round++;
    } while (!this.hero.hp);
    this.startTurn();
  }
}
