'use strict';

const statNames = ['Бой', 'Магия', 'Скорость'];
const directions = [[0,-1],[1,0],[0,1],[-1,0]];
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
function take(deck,id) {
  const i = deck.indexOf(id);
  if (i !== -1) return deck.splice(i,1)[0];
}

class Game {
  constructor(ids, tutorial=false, legion=false) {
    this.solo = ids.length===1;
    this.legion = legion;
    this.round = 1;
    this.turn = this.solo ? 0 : Math.floor(Math.random()*ids.length);
    this.first = this.turn;
    this.log = [];
    Dungeon.setup(this,tutorial?intro.room:null);
    this.missions = shuffle(Object.keys(quests));
    const deck = adventureDeck(this.solo,legion);
    this.deck = shuffle(this.solo ? deck.filter(id=>!isRisk(id)) : deck);
    this.danger = this.solo ? shuffle(deck.filter(isRisk)) : [];
    this.discard = [];
    this.spent = [];
    this.encounters = [];
    this.pendingBuffs = [];
    this.players = ids.map(id=>({
      id, pos:'0,0', level:1, hp:heroes[id].hp, glory:1, risk:this.solo?0:1, reserve:0,
      hand:tutorial ? intro.hand.map(key=>take(this.deck,key)) : this.deck.splice(-5),
      quests:tutorial ? intro.quests.map(key=>take(this.missions,key)) : this.missions.splice(this.solo?-3:-2),
      done:[], gear:[], lair:[], curses:[], charges:{}, tracking:[], mods:[0,0,0], down:false
    }));
    this.common = this.solo ? null : this.missions.pop();
    this.note('Гробница Повелителя Мёртвых', 'flag');
    this.startTurn();
  }
  get hero() { return this.players[this.turn]; }
  get room() { return rooms[this.board[this.hero.pos]]; }
  get nextTile() { return this.tiles[this.tiles.length-1]; }
  get objectives() { return this.common ? [...this.hero.quests,this.common] : this.hero.quests; }
  get rivals() { return this.players.filter(p=>p!==this.hero && p.hp); }
  get target() { return this.players[this.targetIndex]; }
  get name() { return heroes[this.hero.id].name; }
  get locationPhase() { return this.tiles.length ? 'place' : 'act'; }
  stat(p,i) {
    let n = heroes[p.id].stats[p.level-1][i] + p.mods[i] + Missions.stat(this,p,i);
    for (const id of p.gear) {
      const c = adventures[id];
      n += c.bonus ? c.bonus[i] : c.stat===i ? c.amount : 0;
    }
    return n;
  }
  note(text,icon='dot') {
    this.log.unshift({text,icon,round:this.round});
    if (this.log.length>100) this.log.pop();
  }
  die() {
    const n = 1 + Math.floor(Math.random() * 6);
    this.onEvent?.('die',n);
    return n;
  }
  draw(risk=false) {
    const deck = risk ? this.danger : this.deck;
    const pile = risk ? this.spent : this.discard;
    if (!deck.length && pile.length) {
      deck.push(...shuffle(pile.splice(0)));
      this.onEvent?.('shuffle');
    }
    return deck.pop();
  }
  drawGlory() {
    const id = this.draw();
    if (!id) return;
    this.hero.hand.push(id);
    this.note(`В руке: ${adventures[id].name}.`,'cards');
  }
  startTurn() {
    const p = this.hero;
    for (const other of this.players) {
      other.mods.fill(0);
      other.skillUsed = other.darkness = other.disarmed = other.teleported = false;
    }
    this.ap = Math.max(0,this.stat(p,2)-Number(p.tracking.includes('q62')));
    p.reserve = 0;
    p.lair.forEach(m=>m.used=false);
    this.visited = [p.pos];
    this.attempts = 0;
    this.attacked = false;
    this.buffs = {};
    this.cleared = [];
    this.returned = [];
    this.targetIndex = this.players.indexOf(this.rivals[0]);
    this.phase = this.solo ? this.locationPhase : 'pass';
    this.note(`${this.name} · ${this.room.name}`,'pin');
    if (Dungeon.startTurn(this)) return;
    if (this.phase==='place') this.note(`Открыта локация «${rooms[this.nextTile].name}».`,'map');
  }
  placements() { return Dungeon.placements(this); }
  place(pos) { if (this.phase==='place') Dungeon.place(this,pos); }
  exit(pos) { return Dungeon.exit(this,pos); }
  canMove(pos) {
    return this.phase==='act' && !this.battle && this.ap>0 && !this.hero.down && this.exit(pos)!=='#';
  }
  move(pos) { Dungeon.move(this,pos); }
  explore() {
    if (this.phase!=='act' || !this.ap || !this.tiles.length || this.hero.down || this.battle) return;
    this.ap--;
    this.phase = 'place';
  }
  collect() {
    const r = this.room;
    this.hero.glory += r.glory;
    if (!this.solo) this.hero.risk += r.risk;
    this.note(`${r.name}: +${r.glory} славы${this.solo?'':`, +${r.risk} риска`}.`,'star');
  }
  roll(p,stat,dc,bonus=0) {
    const n = (stat==null?0:this.stat(p,stat))+bonus;
    let d = this.die();
    if (d+n<dc && p.reroll) {
      this.note(`Неудача (${d}). Переброс: ${adventures[p.reroll].name}.`,'dice');
      this.useCharge(p,p.reroll);
      p.reroll = null;
      d = this.die();
    }
    const pass = d+n>=dc;
    this.note(`${stat==null?'Шанс':statNames[stat]}: ${d}${n?' + '+n:''} ${pass?'≥':'<'} ${dc}.`,'dice');
    return pass;
  }
  wound(p,kind) {
    if (!p.hp) return false;
    if (!p.noProtection && kind!=='sacrifice') {
      const protect = kind===0 ? ['a47','a51'] : kind===1 ? ['a26'] : kind==='trap' ? ['a34'] : [];
      const id = [...protect,'a7','a55'].find(id=>p.gear.includes(id));
      if (id) {
        this.note(`${adventures[id].name}: рана предотвращена.`,'shield');
        this.useCharge(p,id);
        return false;
      }
    }
    p.hp--;
    p.wounds = (p.wounds||0)+1;
    this.note(`${heroes[p.id].name} теряет 1 здоровье.`,'heart');
    if (!p.hp) {
      if (p.id==='h101' && !p.skillLost && p.glory>=5) {
        p.glory-=5;
        this.discard.push(...p.hand.splice(0));
        p.level = p.hp = 1;
        p.undead = true;
        this.note('Несмерть: Рака сбрасывает руку и возвращается как нежить.','skull');
      } else this.eliminate(p);
    }
    return true;
  }
  eliminate(p) {
    p.hp = 0;
    Missions.dropAll(this,p);
    this.note(`${heroes[p.id].name} выбывает.`,'skull');
    this.discard.push(...p.hand.splice(0),...p.gear.splice(0),...p.lair.splice(0).map(m=>m.id),...p.curses.splice(0));
    if (this.throne===this.players.indexOf(p)) this.throne = null;
    const alive = this.players.filter(o=>o.hp);
    if (alive.length<=1) this.end(alive[0]);
    else if (!this.target?.hp) this.targetIndex = this.players.indexOf(this.rivals[0]);
  }
  end(p) {
    this.phase = 'over';
    this.winner = p?.id || null;
    this.note(p ? `Победа: ${heroes[p.id].name}!` : 'Подземелье победило.','flag');
  }
  randomEncounters(risk) {
    const rolls = Array.from({length:risk},()=>this.die());
    const events = rolls.filter(d=>d<=risk).map(()=>this.draw(true)).filter(Boolean);
    const priority = {curse:0,trap:1,monster:2};
    this.encounters.push(...events.sort((a,b)=>priority[adventures[a].kind]-priority[adventures[b].kind]));
    this.note(`Риск ${risk}: ${rolls.join(', ')}. ${events.length?'Событий: '+events.length:'Путь свободен.'}`,'dice');
    this.nextEncounter();
  }
  nextEncounter() {
    while (this.hero.hp && this.encounters.length && !this.riskChoice && !this.battle) {
      const id = this.encounters.shift(), c = adventures[id];
      if (c.kind!=='curse') {
        this.pendingBuffs = this.pendingBuffs.filter(key=>{
          if ((key==='a30')!==(c.kind==='trap')) return true;
          this.buffs[key] = true;
          this.spent.push(key);
          return false;
        });
      }
      if (c.kind==='monster') return this.fight('risk',this.turn,id);
      this.riskCard(id,this.hero);
    }
  }
  riskCard(id,p) {
    const c = adventures[id];
    if (c.kind==='trap' && !p.disarmed && p.gear.includes('a37') && p.glory>=c.cost && !p.noProtection) {
      p.disarmed = true;
      this.onEvent?.('item','a37',p);
      p.glory -= c.cost;
      (this.solo?this.spent:this.discard).push(id);
      this.note(`Обезвреживание: ловушка сброшена за ${c.cost} славы.`,'shield');
      return;
    }
    Pack.risk(this,id,p);
    if (!this.hero.hp && !this.riskChoice) this.nextPlayer();
  }
  skillLimit() {
    const p=this.hero,h=heroes[p.id];
    if (p.skillLost) return 'Умение утрачено.';
    if (!['h103','h105'].includes(p.id)) return 'Умение действует при указанном условии.';
    if (p.skillUsed) return 'Умение уже использовано.';
    if (this.phase!=='act' || this.battle) return 'Нужна фаза подвигов.';
    if (p.glory<h.cost) return 'Недостаточно славы.';
    if (p.id==='h103' && p.hp===h.hp) return 'Здоровье уже полное.';
    if (p.id==='h103' && (!this.ap || p.down)) return 'Нужно 1 действие на ногах.';
    return '';
  }
  skill() {
    if (this.skillLimit()) return;
    const p=this.hero,h=heroes[p.id];
    p.glory -= h.cost;
    p.skillUsed = true;
    if (p.id==='h103') { this.ap--; p.hp++; }
    else this.ap++;
    this.note(`${h.skill}: −${h.cost} славы.`,'star');
  }
  capacity(p) { return heroes[p.id].treasures+(p.gear.includes('a42')?3:0); }
  treasures(p) { return p.gear.filter(id=>id!=='a41' && adventures[id].kind==='treasure'); }
  discardGear(p,id) {
    if (!take(p.gear,id)) return;
    this.discard.push(id);
    delete p.charges[id];
    if (p.reroll===id) p.reroll = null;
    if (id===p.attachment) this.discardGear(p,'a41');
    if (id==='a41') p.attachment = null;
    this.note(`${heroes[p.id].name}: сброшено «${adventures[id].name}».`,'bag');
  }
  useCharge(p,id) {
    this.onEvent?.('item',id,p);
    if (p.charges[id]) p.charges[id]--;
    else this.discardGear(p,id);
  }
  price(id,p=this.target) {
    const c = adventures[id];
    if (!p || c.kind!=='monster') return c.cost;
    let cost = c.cost;
    const room = this.board[p.pos], undead = c.subtype==='Нежить';
    if (p.gear.includes('a44')) cost += undead?2:1;
    if (undead) cost -= Number(room==='r95')+Number(!!this.buffs.a8)+Number(this.hero.curses.includes('a56'));
    if (c.subtype==='Демон' && room==='r90') cost--;
    if (c.subtype==='Паразит' && room==='r99') cost = Math.ceil(cost/2);
    return Math.max(1,cost);
  }
  restriction(id,lairIndex=-1,target=this.target) {
    const c = adventures[id], p = this.hero;
    if (isRisk(id)) {
      if (this.battle || !(this.phase==='evil' || c.any && this.phase==='act')) return 'Нужна фаза злодеяний.';
      if (p.lair[lairIndex]?.used) return 'Уже атаковал в этот ход.';
      if (!target?.hp || target===p) return 'Выберите живого соперника.';
      if (target.risk<this.price(id,target)) return 'У цели недостаточно риска.';
      return Pack.restriction(this,id,target);
    }
    if (id==='a20' || id==='a39') return 'Сыграйте в ответ на атаку монстра.';
    if (this.battle && !(this.solo && this.battle.stage==='result' && c.kind==='treasure')) return 'Дождитесь конца боя.';
    if (this.phase!=='act' && !(id==='a49' && this.phase==='evil')) return 'Нужна фаза подвигов.';
    if (this.solo && c.kind==='treasure' && id!=='a41' && !this.battle) return 'В соло сокровища доступны на этапе награды в бою.';
    if (this.solo && c.kind==='boon' && this.board[p.pos]!==entrance) return 'В соло преимущества доступны только у входа.';
    if (c.kind==='treasure') {
      if (id==='a41' && !this.treasures(p).length) return 'Сначала подготовьте сокровище.';
      if (p.gear.some(key=>adventures[key].slot===c.slot)) return `Уже есть предмет: ${c.slot}.`;
      if (!['a41','a42'].includes(id) && this.treasures(p).length>=this.capacity(p)) return 'Нет места для сокровищ.';
    }
    if (c.kind==='boon' && p.gear.filter(key=>adventures[key].kind==='boon').length>=heroes[p.id].boons) return 'Нет места для преимуществ.';
    if ((id==='a9' || id==='a49') && p.hp===heroes[p.id].hp) return 'Здоровье уже полное.';
    if (id==='a5' && !this.rivals.some(r=>r.pos!==p.pos)) return 'Нет героя для обмена местами.';
    if (c.cost>p.glory) return 'Недостаточно славы.';
    return '';
  }
  choices(id) {
    if (id==='a5') return this.rivals.filter(p=>p.pos!==this.hero.pos).map(p=>p.id);
    if (id==='a41') return this.treasures(this.hero);
    if (id==='a57' || id==='a24' && this.hero.gear.includes(id)) return Pack.destinations(this,this.hero.pos,id==='a57'?3:1);
    return null;
  }
  play(index,lair=false,choice,targetIndex=this.targetIndex) {
    const p = this.hero, m = lair ? p.lair[index] : null;
    const id = lair ? m?.id : p.hand[index];
    const target = this.players[targetIndex];
    if (!id || isRisk(id) && !target || this.restriction(id,lair?index:-1,target)) return;
    const options = this.choices(id);
    if (options && !options.includes(choice)) return;
    const c = adventures[id];
    (lair?p.lair:p.hand).splice(index,1);
    if (isRisk(id)) {
      this.targetIndex = targetIndex;
      target.risk -= this.price(id,target);
      if (c.kind==='monster') this.fight('evil',this.targetIndex,id,m?.hp);
      else this.riskCard(id,target);
      return;
    }
    p.glory -= c.cost;
    this.note(`${this.name}: ${c.name} (−${c.cost} славы).`,'cards');
    if (c.kind!=='instant') {
      p.gear.push(id);
      if (id==='a41') p.attachment = choice;
      if (c.charges) p.charges[id] = c.charges;
      return;
    }
    this.discard.push(id);
    if (id==='a5') {
      const other = this.rivals.find(r=>r.id===choice),dest=other.pos;
      other.pos=p.pos;
      other.open=null;
      if (this.throne===this.players.indexOf(other)) this.throne=null;
      Dungeon.enter(this,dest);
    } else if (id==='a57') Dungeon.enter(this,choice);
    else p.hp++;
  }
  teleport(pos) {
    const p=this.hero;
    if (this.phase!=='act' || p.teleported || !p.gear.includes('a24') || !this.choices('a24').includes(pos)) return;
    this.useCharge(p,'a24');
    p.teleported=true;
    Dungeon.enter(this,pos);
  }
  attempt(id) { Missions.attempt(this,id); }
  complete(id) {
    const p = this.hero, q = quests[id];
    if (id===this.common) this.common = this.missions.pop();
    else if (!take(p.quests,id)) return;
    p.done.push(id);
    p.level = Math.min(4,p.level+1);
    p.hp = Math.min(heroes[p.id].hp,p.hp+q.heal);
    p.glory += q.glory;
    if (!this.solo) p.risk += q.risk;
    this.note(`«${q.name}» выполнено! Уровень ${p.level}.`,'flag');
    if (p.done.length===3) {
      if (!this.solo || this.board[p.pos]===entrance) return this.end(p);
      this.note('Все задания выполнены. Вернитесь ко входу.','flag');
    }
    this.phase = 'draw';
  }
  duel(target,stat) {
    const enemy = this.players[target];
    if (this.phase!=='act' || this.attacked || !this.ap || this.hero.down || !this.rivals.includes(enemy)
      || this.hero.pos!==enemy.pos || this.board[enemy.pos]===entrance || ![0,1].includes(stat)) return;
    this.ap--;
    this.attacked=true;
    this.fight('duel',target);
    this.strike(stat);
  }
  fight(source,target,id,hp,quest) { Combat.start(this,source,target,id,hp,quest); }
  get defender() { return this.players[this.battle.target]; }
  get canChallenge() { return Combat.canChallenge(this); }
  strike(stat) { Combat.strike(this,stat); }
  finishBattle(destination='discard',replace=-1) { Combat.finish(this,destination,replace); }
  hasLoot() {
    return this.hero.hand.some(id=>adventures[id].kind==='treasure' && !this.restriction(id));
  }
  // Only skip mandatory steps. Each encounter can start another one.
  settle() {
    let ended;
    while (this.phase!=='over' && !this.mapChoice) {
      const b=this.battle, c=this.riskChoice, p=this.hero;
      if (c) {
        const owner=this.players[c.target];
        if (!c.item || owner.glory>=adventures[c.item].cost || owner.attachment===c.item) break;
        this.discardGear(owner,c.item);
        this.riskChoice=null;
        if (this.solo) this.nextEncounter();
      } else if (b?.stage==='discard') {
        const items=this.defender.gear.filter(id=>adventures[id].kind===b.lose);
        if (items.length!==1) break;
        this.discardGear(this.defender,items[0]);
        Combat.afterHit(this);
      } else if (b) {
        if (b.stage!=='result' || b.risk) break;
        const keep=b.source==='evil' && b.hp && !b.dismissed && p.hp;
        if (keep && (!adventures[b.id].boss || b.hp===adventures[b.id].hp || p.lair.length>=3)) break;
        if (this.solo && this.hasLoot()) break;
        ended=b;
        this.finishBattle(keep?'lair':'discard');
      } else {
        if (this.phase==='draw' && (this.solo?!this.deck.length && !this.discard.length:!p.hand.length)) this.finishTurn();
        break;
      }
    }
    return ended;
  }
  advance() {
    if (this.battle || this.mapChoice || this.riskChoice) return;
    if (this.phase==='pass') this.phase = 'evil';
    else if (this.phase==='evil') {
      this.hero.hand.push(...this.returned.splice(0));
      this.phase = this.locationPhase;
    } else if (this.phase==='act') this.phase = 'draw';
  }
  sortHand(from,to) {
    const hand = this.hero.hand;
    if (this.battle || this.mapChoice || this.riskChoice || this.phase==='pass' || this.phase==='over') return;
    if (from!==to && hand[from] && hand[to]) hand.splice(to,0,hand.splice(from,1)[0]);
  }
  discardLimit(zone,index) {
    const p = this.hero;
    if (this.phase!=='draw' || this.solo || !p.hand.length) return 'Сброс доступен в конце хода в хотсите.';
    if (!['hand','gear','lair'].includes(zone) || !p[zone][index]) return 'Выберите карту для сброса.';
    const id = zone==='lair'?p.lair[index].id:p[zone][index];
    if (adventures[id].boss && p.hand.some(key=>!adventures[key].boss)) return 'Нельзя сбросить босса, пока есть другие карты.';
    if (zone==='gear' && (adventures[id].kind!=='treasure' || id==='a41')) return 'Выберите сокровище без свойства «Довесок».';
    return '';
  }
  finishTurn(zone,index) {
    const p = this.hero;
    if (this.phase!=='draw') return;
    if (this.solo) {
      if (zone==='draw') this.drawGlory();
    } else {
      if (p.hand.length) {
        if (this.discardLimit(zone,index)) return;
        if (zone==='gear') {
          this.discardGear(p,p.gear[index]);
        } else {
          const card = p[zone].splice(index,1)[0];
          this.discard.push(zone==='lair'?card.id:card);
        }
      }
      p.reserve = this.ap>0?1:0;
      while (p.hand.length<5) {
        const id=this.draw();
        if (!id) break;
        p.hand.push(id);
      }
    }
    if (this.visited.length===1) this.collect();
    this.nextPlayer();
  }
  nextPlayer() {
    if (this.phase==='over') return;
    do {
      this.turn = (this.turn+1)%this.players.length;
      if (this.turn===this.first) this.round++;
    } while (!this.hero.hp);
    this.startTurn();
  }
}
