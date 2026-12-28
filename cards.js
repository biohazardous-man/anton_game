'use strict';

// К любой карте можно добавить photo: 'photos/имя.jpg'. Ключ карты связывает её с партией и заданиями.
// Для новой карты скопируйте запись своего типа. У приключений copies задаёт число экземпляров.
const Cards = {
  // Только для первой партии. В новой партии игра перемешивает все колоды.
  intro: {
    hero: 'knight', room: 'falls',
    hand: ['potion','sword','boots','orb','shield'],
    quests: ['crystal','hunter','depths']
  },
  // Характеристики каждого уровня: бой, магия, скорость.
  heroes: {
    knight: { name: 'Эйрик', role: 'Рыцарь', hp: 6, stats: [[3,1,3],[4,2,3],[4,2,4],[5,3,4]],
      treasures: 3, boons: 2, skill: 'Перевязка', effect: 'heal', cost: 2, amount: 1 },
    mage: { name: 'Мира', role: 'Чародейка', hp: 6, stats: [[1,4,3],[2,4,3],[2,5,4],[3,6,4]],
      treasures: 2, boons: 3, skill: 'Поток времени', effect: 'ap', cost: 2, amount: 2 },
    ranger: { name: 'Ива', role: 'Следопыт', hp: 5, stats: [[2,2,4],[3,2,4],[3,3,5],[4,4,5]],
      treasures: 2, boons: 3, skill: 'Лесной сбор', effect: 'heal', cost: 3, amount: 2 },
    warden: { name: 'Бром', role: 'Страж', hp: 8, stats: [[4,1,2],[4,2,3],[5,2,3],[5,3,4]],
      treasures: 3, boons: 2, skill: 'Рывок', effect: 'ap', cost: 1, amount: 1 }
  },
  // Выходы: север, восток, юг, запад. . — проход, # — стена, ! — шипы, + — завал.
  // Четыре стартовых тоннеля указаны по часовой стрелке от севера.
  entrance: 'gate',
  tunnels: ['moon', 'garden', 'crypt', 'forge'],
  rooms: {
    gate:   { name: 'Врата замка', art: 'gate', glory: 1, risk: 1, exits: '....' },
    moon:   { name: 'Лунный грот', art: 'crystal', glory: 1, risk: 2, exits: '#...' },
    garden: { name: 'Сад теней', art: 'grove', glory: 2, risk: 1, exits: '.#..' },
    crypt:  { name: 'Старый склеп', art: 'crypt', glory: 2, risk: 2, exits: '..#.' },
    forge:  { name: 'Кузница', art: 'fire', glory: 1, risk: 1, exits: '...#' },
    falls:  { name: 'Подземное озеро', art: 'water', glory: 2, risk: 2, exits: '....' },
    tower:  { name: 'Дозорная башня', art: 'gate', glory: 2, risk: 2, exits: '.+..' },
    moss:   { name: 'Зелёный алтарь', art: 'grove', glory: 2, risk: 1, exits: '....' },
    tomb:   { name: 'Усыпальница', art: 'crypt', glory: 3, risk: 2, exits: '!...' },
    reef:   { name: 'Хрустальный риф', art: 'crystal', glory: 3, risk: 2, exits: '....', obstacle: 'pit' },
    lava:   { name: 'Река лавы', art: 'fire', glory: 3, risk: 3, exits: '..!.' },
    hall:   { name: 'Тронный зал', art: 'gate', glory: 2, risk: 1, exits: '...+' },
    well:   { name: 'Глубокий колодец', art: 'water', glory: 2, risk: 2, exits: '....', obstacle: 'pit' },
    mine:   { name: 'Копи', art: 'crystal', glory: 1, risk: 1, exits: '....' },
    rift:   { name: 'Разлом', art: 'fire', glory: 2, risk: 2, exits: '....', obstacle: 'spikes' },
    roots:  { name: 'Зал корней', art: 'grove', glory: 1, risk: 1, exits: '..+.' },
    jail:   { name: 'Темница', art: 'crypt', glory: 2, risk: 2, exits: '.!..' },
    spring: { name: 'Источник', art: 'water', glory: 2, risk: 1, exits: '....' },
    vault:  { name: 'Сокровищница', art: 'gate', glory: 3, risk: 2, exits: '...!' },
    abyss:  { name: 'Бездна', art: 'crypt', glory: 3, risk: 3, exits: '....', obstacle: 'pit' },
    shrine: { name: 'Храм звёзд', art: 'crystal', glory: 2, risk: 1, exits: '....' },
    cave:   { name: 'Пещера духов', art: 'grove', glory: 2, risk: 2, exits: '....' }
  },
  adventures: {
    potion: { name: 'Зелье жизни', art: 'potion', kind: 'instant', cost: 1, effect: 'heal', amount: 2, copies: 6 },
    sword:  { name: 'Меч льда', art: 'sword', kind: 'treasure', cost: 3, slot: 'оружие', stat: 0, amount: 2, copies: 4 },
    boots:  { name: 'Сапоги ветра', art: 'boots', kind: 'instant', cost: 2, effect: 'ap', amount: 2, copies: 5 },
    orb:    { name: 'Сфера магии', art: 'orb', kind: 'boon', cost: 1, stat: 1, amount: 1, copies: 4 },
    shield: { name: 'Щит солнца', art: 'shield', kind: 'treasure', cost: 2, slot: 'щит', stat: 0, amount: 1, copies: 4 },
    rune:   { name: 'Руна пути', art: 'scroll', kind: 'boon', cost: 3, stat: 2, amount: 1, copies: 3 },
    ring:   { name: 'Кольцо бурь', art: 'ring', kind: 'treasure', cost: 2, slot: 'кольцо', stat: 1, amount: 2, copies: 4 },
    light:  { name: 'Искра', art: 'fire', kind: 'instant', cost: 0, effect: 'ap', amount: 1, copies: 3 },
    wolf:   { name: 'Лютоволк', art: 'wolf', kind: 'monster', cost: 2, stats: [3,0,2], attack: 0, hp: 1, copies: 5 },
    ash:    { name: 'Пепельник', art: 'skull', kind: 'monster', cost: 3, stats: [4,1,1], attack: 0, hp: 2, copies: 4 },
    wisp:   { name: 'Дух грота', art: 'ghost', kind: 'monster', cost: 2, stats: [0,2,2], attack: 1, hp: 1, copies: 5 },
    frost:  { name: 'Хладозуб', art: 'wolf', kind: 'monster', cost: 3, stats: [1,1,4], attack: 2, hp: 1, copies: 4 },
    thief:  { name: 'Забвение', art: 'orb', kind: 'curse', cost: 1, effect: 'drain', amount: 2, copies: 5 },
    flames: { name: 'Круг огня', art: 'fire', kind: 'curse', cost: 2, effect: 'trap', stat: 2, dc: 6, copies: 4 }
  },
  // where — ключ локации. mob — ключ монстра из adventures. heal — лечение при успехе.
  quests: {
    crystal: { name: 'Сердце луны', art: 'gem', where: 'moon', type: 'test', stat: 1, dc: 5, heal: 2 },
    hunter:  { name: 'Охота на волка', art: 'wolf', where: 'garden', type: 'hunt', mob: 'wolf', heal: 1 },
    depths:  { name: 'Тайна глубин', art: 'scroll', where: 'falls', type: 'pay', cost: 3, heal: 2 },
    spirits: { name: 'Тихий обряд', art: 'ghost', where: 'crypt', type: 'hunt', mob: 'wisp', heal: 2 },
    hammer:  { name: 'Древний горн', art: 'fire', where: 'forge', type: 'test', stat: 0, dc: 7, heal: 1 },
    crown:   { name: 'Дар королю', art: 'ring', where: 'hall', type: 'pay', cost: 4, heal: 3 },
    guard:   { name: 'Страж у ворот', art: 'shield', where: 'tower', type: 'test', stat: 0, dc: 6, heal: 1 },
    wish:    { name: 'Монета удачи', art: 'ring', where: 'well', type: 'chance', dc: 4, heal: 2 },
    flower:  { name: 'Цветок теней', art: 'potion', where: 'moss', type: 'test', stat: 2, dc: 7, heal: 2 },
    rite:    { name: 'Свет во тьме', art: 'fire', where: 'tomb', type: 'test', stat: 1, dc: 5, heal: 1 },
    key:     { name: 'Ключ от оков', art: 'skull', where: 'jail', type: 'chance', dc: 5, heal: 2 },
    run:     { name: 'На тонком льду', art: 'wolf', where: 'reef', type: 'hunt', mob: 'frost', heal: 2 },
    salt:    { name: 'Глубокая жила', art: 'gem', where: 'mine', type: 'test', stat: 0, dc: 6, heal: 2 },
    call:    { name: 'Зов звёзд', art: 'scroll', where: 'shrine', type: 'pay', cost: 3, heal: 1 }
  }
};
