'use strict';

const Missions = {
  quests: {
    q62: {name:'Дева в беде', art:'ring', where:'r99', to:'r85', glory:3, risk:0, heal:1,
      text:'Пока дева с вами, в начале своего хода вы получаете на 1 действие меньше.'},
    q63: {name:'Хитрая загадка', art:'orb', where:'r97', glory:1, risk:0, heal:1,
      text:'Загадайте число от 1 до 6. Оно должно выпасть хотя бы на одном из двух кубиков. За 2 славы можно добавить третий кубик. Каждая попытка стоит 1 действие.'},
    q64: {name:'Освобождение души Кэдмана', art:'ghost', where:'r95', to:'r85', glory:1, risk:0, heal:1,
      text:'Пока душа Кэдмана с вами, нежить получает +1 к атакам против вас.'},
    q65: {name:'Злобный помощник', art:'skull', where:'r93', glory:2, risk:0, heal:1,
      monster:{name:'Помощник', art:'skull', subtype:'Демон', stats:[3,2,1], attack:1, hp:1}},
    q66: {name:'Пронзить Владимира', art:'ghost', where:'r95', glory:2, risk:0, heal:1,
      monster:{name:'Владимир', art:'ghost', subtype:'Нежить', stats:[2,2,0], attack:1, hp:1}},
    q67: {name:'Заблудший маг', art:'scroll', where:'r79', to:'r93', glory:1, risk:0, heal:1,
      text:'Пока вы сопровождаете мага, у вас −1 к ближнему бою.'},
    q68: {name:'Ловля волшебной рыбки', art:'gem', where:'r84', glory:1, risk:0, heal:1,
      text:'Выбросьте 5 или 6. За 2 славы можно бросить два кубика и выбрать лучший результат. Каждая повторная попытка стоит 1 действие.'},
    q69: {name:'Зловещий артефакт', art:'orb', where:'r83', glory:2, risk:0, heal:1,
      text:'Пройдите проверку скорости 6+. При провале все герои в локации падают. Для новой попытки поднимитесь и потратьте ещё 1 действие. Пока задание у вас и вы не упали, при входе можно игнорировать щупальца.'},
    q70: {name:'Убить Дракошу', art:'fire', where:'r99', glory:2, risk:0, heal:1,
      monster:{name:'Дракоша', art:'fire', subtype:'Дракон', stats:[2,2,3], attack:0, hp:1}},
    q71: {name:'Проклятие Ригга', art:'skull', where:'r82', glory:0, risk:2, heal:1,
      text:'Сбросьте одно постоянное преимущество из инвентаря или навсегда откажитесь от особого умения героя.'},
    q72: {name:'Сделка с дьяволом', art:'fire', where:'r90', glory:0, risk:5, heal:1,
      text:'Потратьте 4 славы плюс ещё 1 за каждый свой уровень. Пока задание у вас или оно общее, демоны получают +1 к атакам против вас.'},
    q73: {name:'Нард', art:'wolf', where:'r81', glory:2, risk:0, heal:1,
      monster:{name:'Нард', art:'wolf', subtype:'Паразит', stats:[1,1,1], attack:0, hp:2}},
    q74: {name:'Шерак-убийца', art:'sword', where:null, glory:2, risk:0, heal:1,
      text:'В любом помещении потратьте 1 действие на поиск. Нужно 7+ на кубике с прибавкой за каждую локацию между вами и ближайшим входом. В новый ход повторите поиск.',
      monster:{name:'Шерак', art:'sword', subtype:'Гуманоид', stats:[3,3,3], attack:2, hp:1}},
    q75: {name:'Жертвоприношение', art:'potion', where:'r86', glory:0, risk:2, heal:0,
      text:'Захватите трон. Пока у вас это задание, вы получаете +1 к проверке захвата. Примените тиранию к себе: на 3+ получите 1 рану. Тирания завершает ход.'}
  },

  stat(g,p,i) {
    return i===0 && p.tracking.includes('q67') ? -1 : 0;
  },
  attack(g,p,m) {
    if (m.subtype==='Нежить' && p.tracking.includes('q64')) return 1;
    if (m.subtype==='Демон' && (g.common==='q72' || p.quests.includes('q72'))) return 1;
    return 0;
  },
  destination(g,id) {
    const q = this.quests[id];
    return g.droppedEscorts?.[id] || (g.hero.tracking.includes(id) ? q.to : q.where);
  },
  matches(g,id) {
    const here = g.board[g.hero.pos];
    return id==='q74' ? !Dungeon.tunnels.includes(here) : this.destination(g,id)===here;
  },
  searching(g) {
    const p = g.hero;
    return p.sherak?.round!==g.round || p.sherak.room!==g.board[p.pos];
  },
  cost(g,id) {
    if (g.droppedEscorts?.[id] || id==='q75') return 0;
    return id==='q63' || (id==='q74' && this.searching(g)) || g.attempts ? 1 : 0;
  },
  limit(g,id) {
    const p = g.hero;
    if (!g.objectives.includes(id) && !g.droppedEscorts?.[id]) return 'Задание недоступно.';
    if (g.phase!=='act' || g.battle) return 'Нужна фаза подвигов.';
    if (!this.matches(g,id)) {
      const target = this.destination(g,id);
      if (!target) return 'Для поиска перейдите из тоннеля в помещение.';
      if (!Object.values(g.board).includes(target)) return 'Локация ещё не открыта. Продолжайте исследование.';
      return `Перейдите в локацию «${rooms[target].name}».`;
    }
    if (this.cost(g,id)) {
      if (p.down) return 'Сначала поднимитесь.';
      if (!g.ap) return 'Для попытки нужно 1 действие.';
    }
    if (id==='q71' && p.skillLost && !p.gear.some(key=>adventures[key].kind==='boon')) return 'Нужно постоянное преимущество в инвентаре.';
    if (id==='q72' && p.glory<4+p.level) return `Нужно ${4+p.level} славы.`;
    if (id==='q75' && g.throne!==g.turn) return 'Сначала захватите трон в этой локации.';
    return '';
  },

  drop(g,p,id) {
    take(p.quests,id);
    take(p.tracking,id);
    (g.droppedEscorts ??= {})[id] = g.board[p.pos];
    g.note(`«${this.quests[id].name}»: жетон остался в локации «${rooms[g.board[p.pos]].name}».`, 'pin');
  },
  dropAll(g,p) {
    while (p.tracking.length) this.drop(g,p,p.tracking[p.tracking.length-1]);
  },
  steal(g,attacker,victim,id) {
    if (!victim.tracking.includes(id)) return;
    take(victim.tracking,id);
    take(victim.quests,id);
    attacker.quests.push(id);
    attacker.tracking.push(id);
    g.note(`${heroes[attacker.id].name} перехватывает сопровождение: «${this.quests[id].name}».`, 'scroll');
  },
  attempt(g,id,choice,extra=false) {
    if (this.limit(g,id)) return;
    const p = g.hero, q = this.quests[id];
    if (id==='q75') return Dungeon.tyranny(g,g.turn);
    if (id==='q63' && !/^[1-6]$/.test(choice)) return;
    if (id==='q71' && (choice==='skill' ? p.skillLost : !p.gear.includes(choice) || adventures[choice].kind!=='boon')) return;
    if (extra && (p.glory<2 || (id!=='q63' && id!=='q68'))) return;
    if (g.droppedEscorts?.[id]) {
      delete g.droppedEscorts[id];
      p.quests.push(id);
      p.tracking.push(id);
      g.note(`${g.name} подбирает жетон: «${q.name}».`, 'scroll');
      return;
    }
    g.ap -= this.cost(g,id);
    g.attempts++;
    if (q.to) {
      if (!p.tracking.includes(id)) {
        if (id===g.common) {
          g.common = g.missions.pop();
          p.quests.push(id);
        }
        p.tracking.push(id);
        g.note(`«${q.name}»: сопровождение началось. Цель: ${rooms[q.to].name}. ${q.text}`, 'scroll');
        return;
      }
      take(p.tracking,id);
    } else if (q.monster) {
      if (id==='q74' && this.searching(g)) {
        if (!g.roll(p,null,7,Dungeon.between(g))) return;
        p.sherak = {round:g.round, room:g.board[p.pos]};
      }
      return g.fight('quest',g.turn,null,undefined,id);
    } else if (id==='q63' || id==='q68') {
      if (extra) p.glory -= 2;
      const rolls = [g.die()];
      if (id==='q63') rolls.push(g.die());
      if (extra) rolls.push(g.die());
      const success = id==='q63' ? rolls.includes(+choice) : Math.max(...rolls)>=5;
      g.note(`«${q.name}» · цель: ${id==='q63'?choice:'5+'}. Выпало: ${rolls.join(', ')}. ${success?'Успех!':'Неудача.'}`, 'dice');
      if (!success) return;
    } else if (id==='q69') {
      if (!g.roll(p,2,6)) {
        for (const other of g.players) if (other.hp && other.pos===p.pos) other.down = true;
        g.note('Щупальца повалили всех героев в локации.', 'skull');
        return;
      }
    } else if (id==='q71') {
      if (choice==='skill') {
        p.skillLost = true;
        g.note(`${g.name} навсегда теряет особое умение.`, 'skull');
      } else g.discardGear(p,choice);
    } else if (id==='q72') p.glory -= 4+p.level;
    g.complete(id);
  },

  act([,cmd,id,choice,extra]) {
    if (cmd==='attempt') this.attempt(g,id,choice,extra==='extra');
    if (cmd==='drop' && g.hero.tracking.includes(id) && !g.battle && g.phase!=='over') this.drop(g,g.hero,id);
  },
  actions(g) {
    let html = '';
    for (const id in g.droppedEscorts) {
      if (this.matches(g,id)) html += btn(`attempt:${id}`,`${icon('scroll')} Подобрать жетон: ${this.quests[id].name}`,'secondary');
    }
    for (const id of g.objectives) {
      if (!this.matches(g,id) || this.limit(g,id)) continue;
      const q = this.quests[id];
      if (q.monster || q.to || id==='q68' && g.hero.glory<2) html += this.choices(g,id,true);
      else html += btn(`quest:${id}`,`${icon('scroll')} ${q.name}`,'secondary accent');
    }
    return html;
  },
  questList(compact=false) {
    const p = g.hero;
    const rows = [...g.objectives,...Object.keys(g.droppedEscorts || {}),...p.done].map(id=>{
      const q = this.quests[id], done = p.done.includes(id), target = this.destination(g,id);
      const label = done ? 'Выполнено' : target ? rooms[target].name : 'Любое помещение';
      const mark = done ? 'check' : id===g.common ? 'users' : 'pin';
      const state = done ? 'done' : this.matches(g,id) ? 'here' : '';
      const prefix = g.droppedEscorts?.[id] ? 'Жетон: ' : p.tracking.includes(id) ? 'В пути: ' : '';
      return btn(`quest:${id}`,`<span class="mini ${q.art}">${artwork(q)}</span><span class="copy"><strong>${q.name}</strong><small>${icon(mark,13)}${prefix}${label}</small></span>${done?'<span class="stamp">Готово</span>':icon('arrow',15)}`,`quest row ${state}`);
    }).join('');
    if (compact) return rows;
    if (g.solo) return rows + `<p class="goal ${p.done.length===3?'here':''}">${icon('flag',16)}${p.done.length===3?'Вернитесь ко входу!':'После 3 заданий вернитесь ко входу.'}</p>`;
    return rows + (g.common ? `<p class="goal">${icon('users',16)}Общее задание доступно всем.</p>` : '');
  },
  choices(g,id,quick=false) {
    const p = g.hero, q = this.quests[id], cost = this.cost(g,id) ? '1 действие' : 'бесплатно';
    if (g.droppedEscorts?.[id]) return btn(`attempt:${id}`,'Подобрать жетон · бесплатно','primary');
    if (id==='q63') {
      const numbers = extra=>`<div class="switcher">${[1,2,3,4,5,6].map(n=>btn(`mission:attempt:q63:${n}${extra?':extra':''}`,n,'secondary',extra && p.glory<2,`Загадать ${n} · ${extra?'три кубика за 2 славы':'два кубика'}`)).join('')}</div>`;
      return `<h3>Загадайте число · 1 действие</h3><p>Два кубика</p>${numbers(false)}<p>Три кубика · 2 славы</p>${numbers(true)}`;
    }
    if (id==='q71') {
      const boons = p.gear.filter(key=>adventures[key].kind==='boon');
      return `<h3>Выберите жертву · ${cost}</h3>` + boons.map(key=>btn(`mission:attempt:q71:${key}`,`Сбросить «${adventures[key].name}»`,'secondary')).join('') +
        (p.skillLost ? '' : btn('mission:attempt:q71:skill',`Навсегда потерять умение «${heroes[p.id].skill}»`,'secondary'));
    }
    if (id==='q68' && !quick) return btn('attempt:q68',`Один кубик · ${cost}`,'primary') + btn('mission:attempt:q68::extra',`Два кубика · ${g.attempts?'1 действие и ':''}2 славы`,'secondary',p.glory<2);
    if (id==='q75') return btn('attempt:q75','Применить тиранию к себе','primary');
    let label = id==='q68'?'Бросить кубик':'Попытаться';
    if (q.to) label = p.tracking.includes(id) ? 'Завершить сопровождение' : 'Начать сопровождение';
    if (q.monster) label = id==='q74' && this.searching(g) ? `Искать · кубик + ${Dungeon.between(g)}` : 'Начать бой';
    if (id==='q72') label = `Потратить ${4+p.level} славы`;
    return btn(`attempt:${id}`,`${quick?q.name+' · ':''}${label} · ${cost}`,quick?'secondary accent':'primary');
  },
  questDialog(id) {
    const q = this.quests[id], p = g.hero, m = q.monster, done = p.done.includes(id);
    const kind = g.droppedEscorts?.[id] ? 'Оставленный жетон' : id===g.common ? 'Общее задание' : g.solo ? 'Задание' : 'Личное задание';
    const route = q.where ? rooms[q.where].name + (q.to ? ` → ${rooms[q.to].name}` : '') : 'Любое помещение';
    let body = `${illustration(q)}<h3>${kind} · ${route}</h3>`;
    if (q.to) body += `<p>Возьмите жетон в первой локации и доставьте его во вторую. Оставленный жетон может подобрать любой герой.</p>`;
    if (q.text) body += `<p>${q.text}</p>`;
    if (m) body += `<p>Победите монстра «${m.name}» (${m.subtype}). Он атакует первым: ${statNames[m.attack].toLowerCase()}, 1 рана.</p><p>${m.stats.map((n,i)=>`${statNames[i]}: ${n}`).join(' · ')} · Здоровье: ${m.hp}</p>`;
    const rewards = ['+1 уровень'];
    if (q.glory) rewards.push(`+${q.glory} славы`);
    if (q.risk && !g.solo) rewards.push(`+${q.risk} риска`);
    if (q.heal) rewards.push('+1 здоровья');
    body += `<p>Награда: ${rewards.join(', ')}.</p>`;
    if (done) return dialog(q.name,body+'<p>Задание выполнено.</p>');
    const reason = this.limit(g,id);
    body += reason ? `<p class="muted">${reason}</p>` : this.choices(g,id);
    if (p.tracking.includes(id)) body += btn(`mission:drop:${id}`,`Оставить жетон · ${g.room.name}`,'secondary');
    return dialog(q.name,body);
  }
};
