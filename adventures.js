'use strict';

const Pack = (() => {
  const card = kind => (name,cost,art,text,fields) => ({name,kind,cost,art,text,...fields});
  const boon = card('boon'), instant = card('instant'), curse = card('curse');
  const treasure = (name,cost,slot,art,text,fields) => ({name,kind:'treasure',cost,slot,art,text,...fields});
  const monster = (name,cost,subtype,art,hp,stats,attack,text,fields) => ({
    name,kind:'monster',cost,subtype,art,hp,stats,attack,text,...fields
  });
  const shift = occupied => occupied
    ? curse('Смещение измерений',2,'orb','Переложите локацию вместе с героями на допустимое место. Можно повернуть её на 180°.',{multi:true,occupied})
    : curse('Сдвиг измерений',2,'orb','Переложите свободную локацию на допустимое место. Можно повернуть её на 180°.',{multi:true,occupied});
  const trap = (name,cost,dc,art,penalty) => ({
    name,kind:'trap',cost,art,dc,stat:2,
    text:`Все герои в локации проверяют скорость ${dc}+. Успех: +1 слава. Провал: 1 рана. ${penalty}`
  });
  const giveRisk = 'За каждый провал хозяин ловушки даёт 1 риск любому сопернику.';
  const cards = {
    a2: shift(false),
    a3: shift(true),
    a4: boon('Сотворение тьмы',2,'ghost','Ответ, раз за ход: заплатите 1 славу. У всех монстров в вашей локации −1 к магии на эту битву.'),
    a5: instant('Рокировка',3,'orb','Поменяйтесь местами с любым другим героем.',{multi:true}),
    a6: monster('Скелет на корточках',2,'Нежить','skull',1,[3,0,1],0,'Бой: 1 рана.'),
    a7: treasure('Наёмница Банна',3,'Наёмник','sword','+1 к бою. В любой момент сбросьте наёмницу, чтобы предотвратить 1 рану.',{stat:0,amount:1}),
    a8: monster('Тёмный храмовник',4,'Нежить','skull',2,[1,3,2],1,'При атаке: до конца хода прочая нежить стоит на 1 риск меньше, минимум 1. Магия: 1 рана.'),
    a9: instant('Исцеление',2,'potion','Восстановите 1 здоровье.'),
    a10: boon('Огненный взрыв II',5,'fire','Удар магией наносит 1 дополнительную рану.'),
    a11: monster('Тень смерти',5,'Нежить','ghost',1,[3,0,1],0,'Бой: 1 рана. Цель проверяет бой 4+. При провале теряет 1 уровень.'),
    a12: shift(false),
    a13: curse('Путаница',3,'ring','Выберите подготовленное сокровище соперника. Он снова платит его стоимость или сбрасывает карту.',{affects:'treasure'}),
    a14: curse('Нечестивый гнев',4,'skull','До конца хода монстры получают +1 к атакам боем и магией, а нежить — +2 вместо +1.'),
    a15: shift(true),
    a16: curse('Забытьё',3,'scroll','Выберите подготовленное преимущество соперника. Он снова платит его стоимость или сбрасывает карту.',{affects:'boon'}),
    a17: monster('Могильный нетопырь',1,'Паразит','wolf',1,[0,2,1],1,'Магия: 1 рана.'),
    a18: monster('Могильный призрак',3,'Нежить','ghost',2,[0,3,2],1,'Магия: 1 рана. Цель теряет 1 славу.'),
    a19: trap('Ядовитое облако',1,6,'ghost',giveRisk),
    a20: instant('Отпугивание',3,'shield','Ответ: сбросьте одного атакующего монстра.',{response:true}),
    a21: monster('Мигун',5,'Исчадие','orb',2,[2,4,2],0,'Бой: 2 раны. Магия: 1 рана.',{attacks:[0,1]}),
    a22: monster('Повелитель мёртвых',6,'Нежить','skull',3,[2,5,4],0,'Босс: его нельзя сбросить. Бой: 2 раны. Магия: 1 рана, и цель теряет 2 славы.',{attacks:[0,1],boss:true}),
    a23: boon('Высокая точность',2,'sword','+1 к бою.',{stat:0,amount:1}),
    a24: treasure('Посох телепортации',3,'Посох','orb','3 жетона. Раз за ход в любой момент потратьте жетон или сбросьте посох, чтобы перейти в соседнюю локацию сквозь стены и выходы.',{charges:3}),
    a25: treasure('Кольцо удачи',3,'Кольцо','ring','2 жетона. В любой момент потратьте жетон или сбросьте кольцо, чтобы перебросить свой кубик.',{charges:2}),
    a26: treasure('Кольцо волшебства',3,'Кольцо','ring','1 жетон. В любой момент потратьте жетон или сбросьте кольцо, чтобы предотвратить 1 рану от магии.',{charges:1}),
    a27: monster('Зомби',1,'Нежить','skull',1,[2,0,1],0,'Бой: 1 рана.'),
    a28: curse('Немыслимая кровожадность',3,'wolf','В любой момент: у всех монстров +2 к бою до конца хода.',{any:true}),
    a29: curse('Захват',2,'ghost','Переместите героя на 1 или 2 локации по горизонтали или вертикали. Можно менять направление. Игнорируйте выходы и стены.',{multi:true}),
    a30: curse('Беспечность',2,'ghost','В любой момент: до конца хода угроза скорости на картах ловушек на 1 выше.',{any:true}),
    a31: trap('Отравленные иглы',2,7,'sword',giveRisk),
    a32: boon('Могучий удар II',5,'sword','Удар в ближнем бою наносит 1 дополнительную рану.'),
    a33: trap('Кислотная ванна',3,8,'potion','При провале герой также получает 1 риск.'),
    a34: treasure('15-метровая верёвка',2,'Верёвка','scroll','+2 к проверкам против ям и шипов. В любой момент сбросьте верёвку, чтобы предотвратить 1 рану от карты ловушки.'),
    a35: monster('Ночной хомячок',1,'Паразит','wolf',1,[2,0,1],0,'Бой: 1 рана.'),
    a36: boon('Концентрация',2,'orb','+1 к магии.',{stat:1,amount:1}),
    a37: boon('Обезвреживание',3,'shield','+1 к проверкам на выходах-ловушках. Ответ, раз за ход: заплатите славу по цене карты ловушки, чтобы сбросить её до срабатывания.'),
    a38: monster('Упырь',4,'Нежить','skull',2,[3,1,2],0,'Бой: 1 рана. Цель выбирает и сбрасывает 1 подготовленное преимущество.'),
    a39: instant('Отпугивание нежити',3,'ghost','Ответ: +1 к магии до конца хода. Сбросьте одного атакующего монстра-нежить.',{response:true}),
    a40: monster('Медвежук',3,'Исчадие','wolf',1,[2,0,1],0,'Бой: 1 рана. После поражения наносит всем героям в своей локации по 1 ране от ближнего боя.'),
    a41: treasure('Камень верности',2,'Драгоценность','gem','Довесок: +1 к бою. Если нужно сбросить связанное сокровище, можно сбросить камень вместо него.',{stat:0,amount:1,attachment:true}),
    a42: treasure('Рюкзак',3,'Предел инвентаря','scroll','Пока рюкзак подготовлен, можно носить на 3 сокровища больше.'),
    a43: monster('Демоническая гадюка',2,'Демон','fire',1,[1,2,1],1,'При атаке все герои в локации проверяют бой 4+. Провал: 1 рана. Магия: 1 рана.'),
    a44: treasure('Пресвятой фонарь',4,'Оберег','fire','Против вас нежить стоит на 2 риска больше, остальные монстры — на 1.'),
    a45: monster('Полтергейст',4,'Нежить','ghost',1,[3,1,2],0,'Бой: 1 рана. Цель выбирает и сбрасывает 1 подготовленное сокровище.'),
    a46: treasure('Позолоченный ключ',1,'Ключ','gem','+2 к проверкам на выходах. В любой момент сбросьте ключ, чтобы перебросить свой кубик.'),
    a47: treasure('Железный нагрудник',3,'Доспехи','shield','1 жетон. В любой момент потратьте жетон или сбросьте нагрудник, чтобы предотвратить 1 рану от ближнего боя.',{charges:1}),
    a48: monster('Хохочущая ведьма',4,'Гуманоид','ghost',2,[0,3,2],1,'Магия: 1 рана. Цель выбирает и сбрасывает 1 подготовленное преимущество.'),
    a49: instant('Зелье жизни',2,'potion','В любой момент восстановите 1 здоровье.',{slot:'Зелье',any:true}),
    a50: treasure('Пояс силы',2,'Пояс','shield','+1 к бою.',{stat:0,amount:1}),
    a51: treasure('Деревянный щит',1,'Щит','shield','В любой момент сбросьте щит, чтобы предотвратить 1 рану от ближнего боя.'),
    a52: treasure('Секира плачущих ран',3,'Оружие','sword','При ударе в ближнем бою цель проверяет бой 5+. Провал: 1 дополнительная рана.'),
    a53: treasure('Сапог Ала Хазада',3,'Обувь','boots','+1 к скорости.',{stat:2,amount:1}),
    a54: treasure('Мозг Зума',2,'Мозг','orb','+1 к магии.',{stat:1,amount:1}),
    a55: treasure('Лютокот',3,'Помощник','wolf','+1 к магии. В любой момент сбросьте Лютокота, чтобы предотвратить 1 рану.',{stat:1,amount:1}),
    a56: curse('Пробуждение мёртвых',5,'skull','Постоянно: ваша нежить стоит на 1 риск меньше, минимум 1. Она получает +1 к бою и магии.'),
    a57: instant('Малый телепорт',2,'orb','Переместитесь на 1–3 локации по горизонтали или вертикали. Можно менять направление. Игнорируйте выходы и стены.',{multi:true}),
    a58: monster('Призрак',5,'Нежить','ghost',1,[0,3,1],1,'Магия: 1 рана. Цель проверяет магию 4+. При провале теряет 1 уровень.'),
    a59: boon('Благословение Накари',7,'gem','+1 к бою, магии и скорости.',{bonus:[1,1,1]}),
    a60: curse('Мощный всплеск магии',3,'fire','В любой момент: у всех монстров +2 к магии до конца хода.',{any:true}),
    a61: monster('Легион',4,'Демон','fire',1,[3,0,1],0,'При атаке все герои в локации проверяют магию 4+. Провал: 1 рана. Бой: 1 рана.')
  };

  function destinations(g,pos,range) {
    const found = [pos];
    let next = 0;
    for (let step=0; step<range; step++) {
      const end = found.length;
      while (next < end) {
        for (const cell of neighbors(found[next++])) {
          if (g.board[cell] && !found.includes(cell)) found.push(cell);
        }
      }
    }
    return found.slice(1);
  }

  function* shifts(g,id,from) {
    const occupied = g.players.some(p => p.hp && p.pos===from);
    if (occupied !== cards[id].occupied) return;
    const room = g.board[from], flipped = !!g.flipped[room];
    const test = Object.create(g);
    test.board = {...g.board};
    test.flipped = {...g.flipped};
    delete test.board[from];
    const spaces = new Set();
    for (const pos in test.board) {
      for (const cell of neighbors(pos)) if (!test.board[cell]) spaces.add(cell);
    }
    for (const to of spaces) {
      test.board[to] = room;
      for (const flip of [flipped,!flipped]) {
        if (from===to && flip===flipped) continue;
        test.flipped[room] = flip;
        if (Dungeon.valid(test)) yield {to,flip};
      }
      delete test.board[to];
    }
  }

  function moveRoom(g,from,to,flip) {
    const room = g.board[from], turned = flip !== !!g.flipped[room];
    delete g.board[from];
    g.board[to] = room;
    g.flipped[room] = flip;
    function moveExit(edge) {
      if (!edge?.startsWith(from+':')) return edge;
      const side = Number(edge.split(':')[1]);
      return `${to}:${turned ? (side+2)%4 : side}`;
    }
    for (const p of g.players) {
      if (p.pos===from) p.pos = to;
      p.open = moveExit(p.open);
    }
    g.visited = g.visited.map(pos => pos===from ? to : pos);
    g.cleared = g.cleared.map(moveExit);
    g.note(`${rooms[room].name}: ${from} → ${to}${turned ? ', поворот на 180°' : ''}.`,'map');
  }

  function restriction(g,id,p) {
    const c = cards[id];
    if (c.affects && !p.gear.some(item => cards[item].kind===c.affects)) {
      return c.affects==='boon' ? 'У цели нет преимуществ.' : 'У цели нет сокровищ.';
    }
    if ('occupied' in c && !Object.keys(g.board).some(pos => !shifts(g,id,pos).next().done)) return 'Нет допустимого сдвига.';
    if (id==='a29' && !destinations(g,p.pos,2).length && !destinations(g,g.hero.pos,2).length) return 'Нет доступной локации.';
    return '';
  }

  function addRisk(g,p,n) {
    p.risk += n;
    g.note(`${heroes[p.id].name}: +${n} риска.`,'skull');
  }

  function springTrap(g,id,p) {
    g.onEvent?.('trap',p.pos);
    const room = g.board[p.pos];
    const dc = cards[id].dc + (room==='r80' || room==='r96' ? 2 : 0) + (g.buffs.a30 ? 1 : 0);
    let points = 0;
    for (const victim of g.players) {
      if (!victim.hp || victim.pos!==p.pos) continue;
      g.note(`${heroes[victim.id].name}: ${cards[id].name}.`,'skull');
      if (g.roll(victim,2,dc)) {
        victim.glory++;
        g.note(`${heroes[victim.id].name}: +1 слава.`,'star');
      } else {
        g.wound(victim,'trap');
        if (g.solo) continue;
        if (id==='a33') addRisk(g,victim,1);
        else points++;
      }
    }
    if (points && g.phase!=='over') {
      const rivals = g.rivals;
      if (rivals.length===1) addRisk(g,rivals[0],points);
      else g.riskChoice = {id,points};
    }
  }

  function risk(g,id,p) {
    const c = cards[id];
    g.note(c.name,'skull');
    if (id==='a56') {
      g.hero.curses.push(id);
      return;
    }
    if (id==='a14' || c.any) {
      if (g.solo) g.pendingBuffs.push(id);
      else {
        g.buffs[id] = true;
        g.discard.push(id);
      }
      return;
    }
    (g.solo ? g.spent : g.discard).push(id);
    if (c.kind==='trap') springTrap(g,id,p);
    else if (c.affects) {
      const items = p.gear.filter(item => cards[item].kind===c.affects);
      if (items.length) g.riskChoice = {id,target:g.players.indexOf(p),item:items.length===1 ? items[0] : null};
      else g.note('Нет подходящей карты. Проклятие не действует.');
    } else g.riskChoice = {id,target:g.players.indexOf(p)};
  }

  function riskDialog() {
    const {id,target,item,points,from} = g.riskChoice;
    const c = cards[id], p = g.players[target];
    let html = `<p>${c.text}</p>`;
    if (points) {
      html += `<h3>Кому добавить 1 риск? Осталось: ${points}</h3>`;
      for (const rival of g.rivals) html += btn(`risk:give:${g.players.indexOf(rival)}`,heroes[rival.id].name,'secondary');
    } else if (item) {
      const cost = cards[item].cost;
      html += `<h3>${heroes[p.id].name} · ${p.glory} славы</h3><p>${cards[item].name}</p>`;
      html += btn('risk:pay',`Заплатить ${cost} славы`,'primary',p.glory<cost);
      html += btn('risk:discard','Сбросить карту','secondary');
      if (p.attachment===item) html += btn('risk:gem','Сбросить камень верности вместо карты','secondary');
    } else if (c.affects) {
      html += `<h3>Выберите карту · ${heroes[p.id].name}</h3>`;
      for (const key of p.gear) {
        if (cards[key].kind===c.affects) html += btn(`risk:item:${key}`,`${cards[key].name} · ${cards[key].cost} славы`,'secondary');
      }
    } else if (id==='a29') {
      for (const hero of [p,g.hero]) {
        html += `<h3>${heroes[hero.id].name} · ${rooms[g.board[hero.pos]].name}</h3>`;
        for (const pos of destinations(g,hero.pos,2)) {
          html += btn(`risk:jump:${g.players.indexOf(hero)}:${pos}`,`${rooms[g.board[pos]].name} · ${pos}`,'secondary');
        }
      }
    } else if (from) {
      const room = g.board[from];
      html += `<h3>${rooms[room].name} · ${from}</h3>${btn('risk:back','Выбрать другую локацию','secondary')}`;
      for (const {to,flip} of shifts(g,id,from)) {
        const adj = neighbors(to).find(pos => pos!==from && g.board[pos]);
        const label = `${to} · рядом с «${rooms[g.board[adj]].name}»${flip!==!!g.flipped[room] ? ' · повернуть на 180°' : ''}`;
        html += btn(`risk:move:${to}:${+flip}`,label,'secondary');
      }
    } else {
      html += '<h3>Выберите локацию для сдвига</h3>';
      for (const pos in g.board) {
        if (!shifts(g,id,pos).next().done) html += btn(`risk:from:${pos}`,`${rooms[g.board[pos]].name} · ${pos}`,'secondary');
      }
    }
    return dialog(c.name,html+cardCaption(id),true);
  }

  function act([,command,arg,value]) {
    const choice = g.riskChoice;
    const {target,item,from} = choice, p = g.players[target];
    switch (command) {
      case 'give':
        addRisk(g,g.players[+arg],1);
        if (--choice.points) return;
        break;
      case 'item': choice.item = arg; return;
      case 'pay':
        p.glory -= cards[item].cost;
        g.note(`${heroes[p.id].name} сохраняет «${cards[item].name}»: −${cards[item].cost} славы.`,'star');
        break;
      case 'gem': case 'discard':
        g.discardGear(p,command==='gem' ? 'a41' : item);
        break;
      case 'jump': {
        const hero = g.players[+arg];
        if (hero===g.hero) Dungeon.enter(g,value);
        else {
          hero.open = null;
          hero.pos = value;
          if (g.throne===+arg) g.throne = null;
          g.note(`${heroes[hero.id].name}: ${rooms[g.board[value]].name}.`,'pin');
        }
        break;
      }
      case 'from': choice.from = arg; return;
      case 'back': delete choice.from; return;
      case 'move': moveRoom(g,from,arg,!!+value); break;
    }
    g.riskChoice = null;
    if (!g.hero.hp) g.nextPlayer();
    else if (g.solo) g.nextEncounter();
  }

  return {cards,risk,restriction,destinations,dialog:riskDialog,act};
})();
