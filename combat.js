'use strict';

// Даже при вызове правая сторона броска остаётся героем, который защищался первым.
const Combat = {
  monster(b) {
    return b.mirror || (b.quest ? quests[b.quest].monster : adventures[b.id]);
  },
  start(g,source,target,id,hp,quest) {
    const b = g.battle = {source,target,id,quest,stage:'ready',rolls:[],risk:0};
    const p = g.defender;
    if (source==='mirror') {
      const stats = statNames.map((_,i)=>g.stat(p,i));
      b.mirror = {name:'Двойник',art:'ghost',subtype:'Исчадие',hp:1,stats,attack:stats.indexOf(Math.max(...stats))};
    }
    const m = this.monster(b);
    if (!m) return;
    b.hp = hp ?? m.hp;
    g.note(`${m.name} атакует: ${heroes[p.id].name}.`,'sword');
    if (id==='a8') g.buffs.a8=true;
    if (id==='a43' || id==='a61') {
      for (const other of g.players) {
        if (other.hp && other.pos===p.pos && !g.roll(other,id==='a43'?0:1,4)) g.wound(other,'flame');
      }
      if (!p.hp || !g.hero.hp) b.stage='result';
    }
  },
  power(g,stat,reply=false) {
    const b=g.battle, p=g.defender, m=this.monster(b);
    if (!m) return g.stat(g.hero,stat);
    const room=g.board[p.pos], undead=m.subtype==='Нежить';
    let n=m.stats[stat];
    if (!reply) {
      n+=Missions.attack(g,p,m);
      if (undead && room==='r79') n++;
      if (stat!==2 && g.buffs.a14) n+=undead?2:1;
    }
    if (stat!==2 && undead && g.hero.curses.includes('a56')) n++;
    if (stat===0 && g.buffs.a28 || stat===1 && g.buffs.a60) n+=2;
    if (b.id && (stat===0 && room==='r81' || stat===1 && room==='r93')) n++;
    if (stat===1 && b.darkness) n--;
    return n;
  },
  forms(g) {
    const m=this.monster(g.battle);
    if (!m.attacks) return [m.attack];
    if (!g.solo) return m.attacks;
    return [m.attacks.reduce((a,b)=>this.power(g,a)>=this.power(g,b)?a:b)];
  },
  responses(g) {
    const b=g.battle, p=g.defender, m=this.monster(b), out=[];
    if (b.stage!=='ready' || !m) return out;
    if (p.gear.includes('a4') && !p.darkness && p.glory) out.push(['a4','Сотворение тьмы · 1 слава']);
    if (p.hand.includes('a49') && p.hp<heroes[p.id].hp && p.glory>=2) out.push(['a49','Зелье жизни · 2 славы']);
    if (b.id && !m.boss) {
      for (const id of ['a20','a39']) {
        if (p.hand.includes(id) && p.glory>=adventures[id].cost && (id==='a20' || m.subtype==='Нежить'))
          out.push([id,`${adventures[id].name} · ${adventures[id].cost} славы`]);
      }
    }
    if (p.id==='h102' && !p.skillLost && !p.skillUsed && m.subtype==='Нежить' && b.id && p.glory>=m.cost) {
      out.push(['ignore',`Отвести атаку · ${m.cost} славы`]);
      for (const other of g.players) if (other.hp && other!==p && other.pos===p.pos)
        out.push([other.id,`Направить на ${heroes[other.id].name} · ${m.cost} славы`]);
    }
    return out;
  },
  respond(g,id) {
    if (!this.responses(g).some(([key])=>key===id)) return;
    const b=g.battle,p=g.defender;
    if (id==='a4') {
      p.glory--;
      p.darkness=b.darkness=true;
      g.onEvent?.('item',id,p);
    } else if (adventures[id]) {
      p.glory-=adventures[id].cost;
      g.discard.push(take(p.hand,id));
      if (id==='a49') p.hp++;
      else {
        if (id==='a39') p.mods[1]++;
        b.dismissed=true;
        b.stage='result';
      }
    } else {
      p.skillUsed=true;
      p.glory-=this.monster(b).cost;
      if (id==='ignore') b.stage='result';
      else b.target=g.players.findIndex(o=>o.id===id);
    }
    g.note(`${heroes[p.id].name}: ${adventures[id]?.name || heroes[p.id].skill}.`,'shield');
    b.private=false;
  },
  revenge(g) {
    const p=g.defender;
    return p.id==='h104' && !p.skillLost && !p.skillUsed && p.glory>=2;
  },
  ordinary(g) {
    return g.defender===g.hero ? g.ap>0 && !g.attacked : g.defender.reserve>0;
  },
  canChallenge(g) {
    const b=g.battle,p=g.defender;
    return p.hp && !p.down && (this.monster(b)?b.hp:g.hero.hp) && (this.ordinary(g) || this.revenge(g));
  },
  strike(g,stat) {
    const b=g.battle,p=g.defender,m=this.monster(b), reply=b.stage==='reply';
    if (b.stage!=='ready' && !reply) return;
    const revenge = reply && stat==='revenge';
    if (reply) {
      if (!this.canChallenge(g)) return;
      if (revenge) {
        if (!this.revenge(g)) return;
        p.skillUsed=true;
        p.glory-=2;
        stat=0;
      } else {
        if (!this.ordinary(g) || ![0,1].includes(stat)) return;
        if (p===g.hero) { g.ap--; g.attacked=true; }
        else p.reserve--;
      }
    } else if (m) {
      const forms=this.forms(g);
      if (!forms.includes(stat)) stat=forms[0];
    }
    const power=this.power(g,stat,reply), defense=g.stat(p,stat)+Number(revenge);
    const roll={stat,reply,power,defense,a:g.die(),d:g.die(),used:[]};
    b.rolls.push(roll);
    b.stage='roll';
    this.compare(g);
  },
  rerolls(g) {
    const b=g.battle, roll=b.rolls.at(-1), options=[];
    for (const side of ['d','a']) {
      if (side==='a' && this.monster(b)) continue;
      const p=side==='d'?g.defender:g.hero;
      if (roll.used.includes(p.id)) continue;
      if (roll.stat===1 && p.id==='h106' && !p.skillLost && p.glory) options.push([side,p.id]);
      for (const id of ['a25','a46']) if (p.gear.includes(id)) options.push([side,id]);
    }
    return options;
  },
  reroll(g,side,id) {
    if (g.battle.stage!=='roll' || !this.rerolls(g).some(([s,k])=>s===side && k===id)) return;
    const p=side==='d'?g.defender:g.hero,roll=g.battle.rolls.at(-1);
    if (id==='h106') p.glory--;
    else g.useCharge(p,id);
    roll.used.push(p.id);
    roll[side]=g.die();
    this.compare(g);
  },
  compare(g) {
    const roll=g.battle.rolls.at(-1);
    roll.diff=roll.d+roll.defense-roll.a-roll.power;
    if (!this.rerolls(g).length) this.resolve(g);
  },
  resolve(g) {
    const b=g.battle,p=g.defender,m=this.monster(b),r=b.rolls.at(-1);
    if (b.stage!=='roll') return;
    g.note(`${statNames[r.stat]} · ${m?.name || g.name} ${r.a+r.power} : ${r.d+r.defense} ${heroes[p.id].name}.`,'dice');
    b.stage='result';
    if (!r.diff) return this.afterHit(g);
    if (!m) {
      const loser=r.diff<0?p:g.hero;
      if (loser.tracking.length && (r.diff>0)===r.reply) { b.stage='steal'; return; }
      this.duelHit(g);
    } else if (r.diff<0) this.monsterHit(g,r);
    else {
      const damage=Math.min(b.hp,this.damage(g,p,r.stat,m));
      b.hp-=damage;
      if (!b.hp) {
        p.kills ??= {};
        p.kills[m.name] = (p.kills[m.name] || 0)+1;
      }
      if (!b.quest) p.glory+=damage;
      g.note(`${m.name}: −${damage} здоровья${b.quest?'':` · +${damage} славы`}.`,'sword');
      if (b.id==='a40' && !b.hp) {
        for (const other of g.players) if (other.hp && other.pos===p.pos) g.wound(other,0);
      }
    }
    if (b.stage!=='discard') this.afterHit(g);
  },
  damage(g,winner,stat,enemy) {
    let damage=1;
    const bonus = ['a32','a10'][stat];
    if (bonus && winner.gear.includes(bonus)) {
      g.onEvent?.('item',bonus,winner);
      damage++;
    }
    if (stat===0 && winner.gear.includes('a52')) {
      g.onEvent?.('item','a52',winner);
      const res = enemy.stats ? g.die()+enemy.stats[0]>=5 : g.roll(enemy,0,5);
      if (!res) damage++;
    }
    return damage;
  },
  duelHit(g,id) {
    const b=g.battle, r=b.rolls.at(-1);
    const [winner,loser]=r.diff>0?[g.defender,g.hero]:[g.hero,g.defender];
    if (id) Missions.steal(g,winner,loser,id);
    else {
      const n=this.damage(g,winner,r.stat,loser);
      for (let i=0;i<n && loser.hp;i++) g.wound(loser,r.stat);
    }
  },
  monsterHit(g,r) {
    const b=g.battle,p=g.defender,id=b.id;
    const damage=(id==='a21' || id==='a22') && r.stat===0 ? 2 : 1;
    for (let i=0;i<damage && p.hp;i++) if (g.wound(p,r.stat) && b.source==='evil') b.risk++;
    if (!p.hp || r.stat!==this.monster(b).attack && id!=='a22') return;
    if (id==='a18' || id==='a22' && r.stat===1) p.glory=Math.max(0,p.glory-(id==='a22'?2:1));
    if ((id==='a11' || id==='a58') && !g.roll(p,r.stat,4) && p.level>1) {
      p.level--;
      g.note(`${heroes[p.id].name} теряет уровень.`,'skull');
    }
    const kind = id==='a45'?'treasure':id==='a38' || id==='a48'?'boon':null;
    if (kind && p.gear.some(key=>adventures[key].kind===kind)) {
      b.lose=kind;
      b.stage='discard';
    }
  },
  afterHit(g) {
    const b=g.battle;
    b.stage=!b.rolls.at(-1).reply && this.canChallenge(g)?'reply':'result';
    if (g.solo && b.hp===0 && g.hero.hp) g.drawGlory();
  },
  finish(g,destination,replace) {
    const b=g.battle,p=g.hero;
    if (!b || b.stage!=='result') return;
    if (b.source==='evil') {
      if (b.hp && !b.dismissed && p.hp && destination==='lair') {
        if (p.lair.length>=3) {
          if (!p.lair[replace]) return;
          g.discard.push(p.lair.splice(replace,1)[0].id);
        }
        p.lair.push({id:b.id,hp:b.hp,used:true});
      } else if (p.hp && !b.dismissed && destination==='hand' && b.hp===adventures[b.id].hp) g.returned.push(b.id);
      else g.discard.push(b.id);
      if (b.risk && g.defender.hp) g.defender.risk+=b.risk;
    }
    g.battle=null;
    if (g.phase==='over') return;
    if (!p.hp) return g.nextPlayer();
    if (b.source==='risk') { g.spent.push(b.id); g.nextEncounter(); }
    if (b.source==='mirror' && g.solo) g.randomEncounters(g.room.risk);
    if (b.quest && !b.hp) g.complete(b.quest);
  }
};
