const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { test } = require('node:test');

// A fresh script context keeps dice and decks independent between games.
function game(ids = ['knight']) {
  const math = Object.create(Math);
  math.random = () => .99;
  const world = vm.createContext({Math: math, ids});
  for (const file of ['cards.js','game.js']) vm.runInContext(fs.readFileSync(`${__dirname}/${file}`, 'utf8'),world);
  const g = vm.runInContext('new Game(ids, ids.length === 1)', world);
  g.rollDice = (...values) => { math.random = () => ((values.shift() ?? 6)-1)/6; };
  return g;
}

test('solo: all three quests end their turns, but victory needs the entrance', () => {
  const g = game();
  g.place('1,-1');
  g.move('0,-1');
  g.rollDice(1,6);
  g.attempt('crystal');
  assert.equal(g.ap,2);
  g.attempt('crystal');
  assert.equal(g.ap,1);
  assert.equal(g.phase,'draw');
  g.finishTurn('draw');
  g.place(g.placements()[0]);
  g.move('1,-1');
  g.attempt('depths');
  assert.equal(g.hero.glory,1);
  g.finishTurn();
  g.place(g.placements()[0]);
  g.move('1,0');
  g.attempt('hunter');
  g.rollDice(1,6);
  g.strike();
  g.finishBattle();
  assert.equal(g.hero.done.length,3);
  assert.equal(g.phase,'draw');
  g.finishTurn();
  g.place(g.placements()[0]);
  g.move('0,0');
  assert.equal(g.winner,'knight');
});

test('risk applies curses before monsters; revisiting gives no more glory', () => {
  const g = game();
  g.place('1,-1');
  g.danger.push('thief','wolf');
  g.rollDice(2,1,1,6);
  g.move('0,-1');
  assert.equal(g.hero.glory,0);
  assert.equal(g.battle.id,'wolf');
  g.strike();
  assert.equal(g.hero.hand.length,6);
  g.finishBattle();
  g.move('0,0');
  assert.equal(g.hero.glory,1);
  assert.equal(g.hero.risk,0);
});

test('hotseat: no personal risk spending, private handoff, one discard, survivor wins', () => {
  const g = game(['knight','mage']);
  const first = g.hero, rival = g.target;
  g.advance();
  first.hand[0]='wolf';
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
  rival.hand[0]='wolf';
  g.play(0);
  assert.equal(first.risk,1);
  assert.equal(rival.risk,1);
  g.rollDice(6,1);
  g.strike();
  assert.equal(g.winner,rival.id);
});

test('the last tile and subsequent turns need no draw from an empty map deck', () => {
  const g=game(['knight','mage','warden','ranger']);
  while (g.tiles.length) {
    g.advance(); g.advance();
    const slots=g.placements();
    assert.ok(slots.length);
    g.place(slots[0]);
    g.advance(); g.finishTurn('hand',0);
  }
  g.advance(); g.advance();
  assert.equal(g.phase,'act');
  assert.equal(g.round,5);
});
