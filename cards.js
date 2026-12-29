'use strict';

// Номер после буквы — номер снимка. У каждого экземпляра своя позиция в колоде.
const { rooms, entrance } = Dungeon;
const { quests } = Missions;
const adventures = Pack.cards;
for (const deck of [adventures,quests,rooms]) {
  for (const id in deck) deck[id].photo = `art/${id}.webp`;
}
const isRisk = id => ['monster','curse','trap'].includes(adventures[id].kind);
const intro = {
  hero: 'h105', room: 'r84',
  hand: ['a50','a36','a49','a23','a34'],
  quests: ['q68','q70','q62']
};

function adventureDeck(solo, legion) {
  return Object.keys(adventures).filter(id => (legion || id !== 'a61') && (!solo || !adventures[id].multi));
}
