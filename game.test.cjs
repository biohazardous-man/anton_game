const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

const scripts = ['heroes','dungeon','missions','adventures','cards','combat','game'].map(name=>
  new vm.Script(fs.readFileSync(`${__dirname}/${name}.js`,'utf8'),{filename:name+'.js'}));
function game(ids=['h105'], tutorial=false, legion=false) {
  const math=Object.create(Math);
  math.random=()=>.99;
  const world=vm.createContext({Math:math,ids,tutorial,legion});
  for (const script of scripts) script.runInContext(world);
  const g=vm.runInContext('new Game(ids,tutorial,legion)',world);
  const {Dungeon,Missions,Combat,Pack}=vm.runInContext('({Dungeon,Missions,Combat,Pack})',world);
  const dice=(...values)=>{ math.random=()=>((values.shift() ?? 6)-1)/6; };
  return {g,dice,Dungeon,Missions,Combat,Pack};
}
function fixedMap(g,board) {
  g.board={'0,0':'r85',...board};
  g.tiles=[];
  g.flipped={};
  g.phase='act';
}

test('a fight without loot continues to the next monster, not past the next roll',()=>{
  const {g,dice}=game();
  fixedMap(g,{});
  g.hero.hand=['a42'];
  g.deck=['a32'];
  g.encounters=['a27','a35'];
  g.nextEncounter();
  dice(1,6);
  g.strike(0);
  const first=g.settle();
  assert.equal(first.id,'a27');
  assert.equal(g.hero.glory,2);
  assert.equal(g.spent.at(-1),'a27');
  assert.equal(g.battle.id,'a35');
  assert.equal(g.battle.stage,'ready');
  assert.equal(g.hero.hand.at(-1),'a32');
});

test('solo loot is optional until the last legal purchase',()=>{
  const {g,dice}=game();
  fixedMap(g,{});
  g.hero.hand=['a46','a42'];
  g.deck=['a32'];
  g.fight('risk',g.turn,'a27');
  dice(1,6);
  g.strike(0);
  g.settle();
  assert.equal(g.battle.stage,'result');
  assert.equal(g.hero.glory,2);
  g.play(0);
  g.settle();
  assert.equal(g.battle,null);
  assert.equal(g.hero.gear[0],'a46');
  assert.equal(g.hero.glory,1);
});

test('a curse skips forced loss, but does not choose payment or a substitute',()=>{
  const {g}=game(['h103','h104']);
  const p=g.target;
  p.gear=['a42','a41'];
  p.attachment='a42';
  g.riskCard('a13',p);
  g.settle();
  assert.equal(g.riskChoice.item,null);
  g.riskChoice.item='a42';
  g.settle();
  assert.equal(g.riskChoice.item,'a42');
  p.glory=3;
  g.discardGear(p,'a41');
  g.settle();
  assert.equal(g.riskChoice.item,'a42');
  p.glory=2;
  g.settle();
  assert.equal(g.riskChoice,null);
  assert.equal(p.gear.length,0);
  assert.equal(p.glory,2);
});

test('a mandatory monster hit still leaves risk and lair choices to the player',()=>{
  const {g,dice}=game(['h104','h103']);
  g.advance();
  const p=g.target;
  p.gear=['a42'];
  g.fight('evil',g.targetIndex,'a45');
  dice(6,1);
  g.strike(0);
  g.settle();
  assert.equal(p.gear.length,0);
  assert.equal(g.battle.risk,1);
  g.battle.risk=0;
  g.settle();
  assert.equal(g.battle.stage,'result');
  g.finishBattle('lair');
  assert.equal(g.hero.lair[0].id,'a45');
});

test('an empty hand ends a hotseat draw behind the pass screen',()=>{
  const {g}=game(['h104','h103']);
  const p=g.hero;
  g.phase='draw';
  g.settle();
  assert.equal(g.phase,'draw');
  p.hand.length=0;
  g.settle();
  assert.equal(g.phase,'pass');
  assert.notEqual(g.hero,p);
  assert.equal(p.hand.length,5);
});

test('solo: repeat a chance quest, defeat two hunt monsters and return alive',()=>{
  const {g,dice}=game();
  const p=g.hero;
  fixedMap(g,{'0,-1':'r84','1,0':'r93','0,1':'r95'});
  p.quests=['q68','q65','q66'];
  g.move('0,-1');
  dice(1,5);
  g.attempt('q68');
  assert.equal(g.ap,1);
  assert.equal(g.phase,'act');
  g.attempt('q68');
  assert.equal(g.ap,0);
  assert.equal(g.phase,'draw');
  g.finishTurn('draw');
  for (const [pos,id] of [['1,0','q65'],['0,1','q66']]) {
    g.move('0,0');
    g.move(pos);
    g.attempt(id);
    dice(1,6);
    g.strike();
    g.finishBattle();
    assert.equal(g.phase,'draw');
    g.finishTurn();
  }
  assert.equal(p.level,4);
  assert.equal(p.done.length,3);
  assert.equal(g.winner,undefined);
  g.move('0,0');
  assert.equal(g.winner,p.id);
});

test('solo: resolve curses before monsters and never collect twice for a revisit',()=>{
  const {g,dice,Combat}=game();
  fixedMap(g,{'0,-1':'r89'});
  g.hero.hand=[];
  g.danger.push('a28','a27');
  dice(1,1,1,6);
  g.move('0,-1');
  assert.equal(g.battle.id,'a27');
  assert.equal(Combat.power(g,0),4);
  g.strike();
  assert.equal(g.hero.hand.length,1);
  g.finishBattle();
  const glory=g.hero.glory;
  g.move('0,0');
  assert.equal(g.hero.glory,glory);
  assert.equal(g.hero.risk,0);
});

test('hotseat: no personal risk spending, private handoff, one discard, survivor wins',()=>{
  const {g,dice}=game(['h103','h105']);
  const first=g.hero, rival=g.target;
  assert.equal(g.phase,'pass');
  g.advance();
  first.hand=['a6','a7','a9','a14','a51'];
  first.risk=2;
  g.play(0);
  assert.equal(rival.risk,1);
  assert.equal(first.hand.length,5);
  g.advance();
  g.place(g.placements()[0]);
  g.move('0,-1');
  g.advance();
  g.finishTurn('hand',0);
  assert.equal(first.hand.length,5);
  assert.equal(g.phase,'pass');
  assert.equal(g.hero,rival);
  assert.equal(first.reserve,1);
  g.advance();
  first.hp=1;
  rival.hand=['a6'];
  const risk=first.risk;
  g.play(0);
  assert.equal(first.risk,risk-2);
  assert.equal(rival.risk,1);
  dice(6,1);
  g.strike();
  assert.equal(g.winner,rival.id);
});

test('a full hotseat table stays connected after all 17 placements',()=>{
  const {g,Dungeon}=game(['h103','h104','h105','h106']);
  while (g.tiles.length) {
    g.advance();g.advance();
    const slots=g.placements();
    assert.ok(slots.length);
    g.place(slots[0]);
    g.advance();g.finishTurn('hand',g.hero.hand.findIndex(id=>id!=='a22'));
  }
  assert.equal(Object.keys(Dungeon.distances(g)).length,22);
  g.advance();g.advance();
  assert.equal(g.phase,'act');
  assert.equal(g.round,5);
});

test('the last action opens a blocked exit for next turn; destination traps do not fire on entry',()=>{
  const {g,dice}=game();
  fixedMap(g,{'1,0':'r79'});
  g.move('1,0');
  assert.equal(g.hero.hp,6);
  dice(1);
  g.move('0,0');
  assert.equal(g.hero.pos,'1,0');
  assert.equal(g.ap,0);
  g.advance();g.finishTurn();
  assert.equal(g.exit('0,0'),'.');
  g.move('0,0');
  assert.equal(g.hero.pos,'0,0');
  assert.equal(g.ap,1);
});

test('claim, drop and transfer a common escort without cloning the quest',()=>{
  const {g,Missions}=game(['h103','h105']);
  fixedMap(g,{'0,-1':'r99'});
  const first=g.hero, second=g.target;
  first.quests=[];second.quests=[];
  g.missions=['q74'];g.common='q62';
  first.pos='0,-1';
  g.attempt('q62');
  assert.equal(g.common,'q74');
  assert.deepEqual([...first.tracking],['q62']);
  Missions.drop(g,first,'q62');
  g.attempt('q62');
  Missions.steal(g,second,first,'q62');
  assert.equal(first.quests.length,0);
  g.nextPlayer();g.advance();g.advance();
  assert.equal(g.ap,1);
  g.attempt('q62');
  assert.equal(second.done[0],'q62');
  assert.equal(second.tracking.length,0);
  assert.equal(second.glory,4);
});

test('prepared gear grants a bonus only while worn; attachment follows the host',()=>{
  const {g}=game(['h101','h104']);
  const p=g.hero;
  g.phase='act';p.glory=10;p.hand=['a50','a41','a53'];
  assert.equal(g.stat(p,0),1);
  g.play(0);g.play(0,false,'a50');g.play(0);
  assert.equal(g.stat(p,0),3);
  assert.equal(g.stat(p,2),3);
  assert.equal(g.ap,2);
  g.discardGear(p,'a50');
  assert.equal(g.stat(p,0),1);
  assert.deepEqual([...p.gear],['a53']);
});

test('no transfers in solo; base play omits Legion; an opted-in attack tests every hero there',()=>{
  const {g}=game(['h105'],true);
  const ids=[...g.deck,...g.danger,...g.hero.hand];
  assert.ok(['a5','a2','a29','a57','a61'].every(id=>!ids.includes(id)));
  const {g:table,dice}=game(['h103','h102','h104'],false,true);
  assert.equal(new Set([...table.deck,...table.players.flatMap(p=>p.hand)]).size,60);
  table.advance();table.hero.hand=['a61'];table.target.risk=4;
  dice(1,6,1);
  table.play(0);
  assert.deepEqual(Array.from(table.players,p=>p.hp),[5,6,5]);
});

test('a solo reflection copies modified stats and resumes room risk only after combat',()=>{
  const {g,dice,Combat}=game();
  fixedMap(g,{'0,-1':'r97'});
  g.hero.gear=['a36','a54'];
  g.move('0,-1');
  assert.equal(Combat.monster(g.battle).attack,1);
  assert.equal(g.encounters.length,0);
  dice(1,6);
  g.strike();g.finishBattle();
  assert.equal(g.battle,null);
  assert.match(g.log[0].text,/Риск 4/);
});

test('staff equip needs no target, then permits one free teleport through a wall per turn',()=>{
  const {g}=game(['h103','h105']);
  fixedMap(g,{'1,0':'r89'});
  const p=g.hero;
  p.glory=3;
  p.hand=['a24'];
  g.play(0);
  assert.equal(p.charges.a24,3);
  assert.equal(g.canMove('1,0'),false);
  g.teleport('1,0');
  g.teleport('0,0');
  assert.equal(p.pos,'1,0');
  assert.equal(p.charges.a24,2);
  assert.equal(g.ap,2);
});

test('a lethal trap can eliminate its owner and pass play to the next surviving player',()=>{
  const {g,dice}=game(['h103','h105','h106']);
  const p=g.hero,next=g.players[(g.turn+1)%3];
  p.hp=1;
  p.hand=['a33'];
  g.target.risk=3;
  g.advance();
  dice(1,1,1);
  g.play(0);
  assert.equal(p.hp,0);
  assert.equal(g.phase,'pass');
  assert.equal(g.hero,next);
  assert.equal(g.hero.hp,5);
});

test('Raka returns as undead but cannot revive again without glory',()=>{
  const {g}=game(['h101']);
  const p=g.hero;
  p.hp=1;p.glory=5;p.level=3;
  g.wound(p,0);
  assert.equal(p.hp,1);
  assert.equal(p.undead,true);
  assert.equal(p.glory,0);
  assert.equal(p.hand.length,0);
  assert.equal(p.level,1);
  g.wound(p,0);
  assert.equal(g.phase,'over');
  assert.equal(g.winner,null);
});

test('a new order in the hand persists and cannot change the turn or a hidden hand',()=>{
  const {g}=game(['h103','h105']);
  const p=g.hero;
  p.hand=['a51','a14','a27'];
  g.sortHand(2,0);
  assert.deepEqual([...p.hand],['a51','a14','a27']);
  g.advance();
  g.sortHand(2,0);
  g.sortHand(0,3);
  assert.deepEqual([...p.hand],['a27','a51','a14']);
  assert.equal(g.phase,'evil');
  assert.equal(g.ap,2);
  assert.equal(p.glory,1);
});

test('a targeted play charges the dropped opponent, not the previously selected one',()=>{
  const {g}=game(['h103','h105','h106']);
  g.advance();
  const [original,other]=g.rivals;
  const index=g.players.indexOf(other);
  g.hero.hand=['a6'];
  original.risk=4;
  g.play(0,false,'',index);
  assert.equal(g.target,original);
  assert.equal(g.hero.hand.length,1);
  assert.equal(other.risk,1);
  other.risk++;
  g.play(0,false,'',index);
  assert.equal(g.defender,other);
  assert.equal(original.risk,4);
  assert.equal(other.risk,0);
  assert.equal(g.hero.hand.length,0);
});

test('the last wound credits the defender, even if a different player controls the monster',()=>{
  const {g,dice}=game(['h103','h104']);
  const defender=g.target;
  defender.reserve=1;
  g.fight('evil',g.targetIndex,'a6');
  dice(6,1,1,6);
  g.strike(0);
  assert.equal(defender.wounds,1);
  g.strike(0);
  assert.equal(Object.values(defender.kills).reduce((a,b)=>a+b),1);
  assert.equal(g.hero.kills,undefined);
  g.finishBattle();
  const saved=JSON.parse(JSON.stringify(g)).players[g.targetIndex];
  assert.equal(saved.wounds,1);
  assert.equal(Object.values(saved.kills)[0],1);
});

test('an automatic shield stops a hit without adding a wound to the final score',()=>{
  const {g}=game();
  g.hero.gear=['a51'];
  g.wound(g.hero,0);
  assert.equal(g.hero.hp,6);
  assert.equal(g.hero.wounds||0,0);
  g.wound(g.hero,0);
  assert.equal(g.hero.wounds,1);
});

test('drawing from an empty pile recycles only the matching cards',()=>{
  const {g}=game();
  g.deck=[];g.danger=[];g.spent=['a27'];g.discard=['a50','a7'];
  g.advance();
  assert.equal(g.draw(true),'a27');
  assert.equal(g.draw(),'a7');
  assert.equal(g.draw(),'a50');
  assert.equal(g.draw(),undefined);
  assert.equal(g.spent.length+g.discard.length,0);
});

test('a magic reroll is paid once, before applying wounds',()=>{
  const {g,dice,Combat}=game(['h106']);
  g.fight('risk',0,'a17');
  dice(3,1,6);
  g.strike();
  assert.equal(g.hero.hp,6);
  assert.equal(g.battle.stage,'roll');
  Combat.reroll(g,'d','h106');
  assert.equal(g.hero.hp,6);
  assert.equal(g.hero.glory,1);
  assert.equal(g.battle.hp,0);
  assert.equal(g.battle.stage,'result');
});
