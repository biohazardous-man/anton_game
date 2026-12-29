'use strict';

const Tutorial = (() => {
  const topics = [
    ['user','Герой и ресурсы',[
      ['.identity','Сердца показывают здоровье. Нажмите на портрет во время игры, чтобы посмотреть характеристики и умение героя.'],
      ['.resources > div:first-child','Молния — оставшиеся действия. В начале хода герой получает по действию за единицу скорости.'],
      ['.resources > div:nth-child(2)','Звезда — ваша слава. Тратьте её на карты и умения. В первый визит в локацию за ход вы получаете её славу.']
    ]],
    ['map','Локации и движение',[
      ['.actions .preview','Первую локацию за ход вы открываете бесплатно. За одно действие можно исследовать ещё одну.','place'],
      ['#field .slot','В партии нажмите на пустое место с плюсом или перетащите туда локацию. Игра сама подберёт поворот.','place'],
      ['#field .tile.current','Здесь ваш герой. Для перехода перетащите фишку или нажмите на соседнюю комнату. Переход стоит одно действие.'],
      ['#board .controls','Кнопки меняют масштаб и возвращают всю карту в поле зрения. Чтобы сдвинуть поле, потяните за пустое место.']
    ]],
    ['cards','Карты и инвентарь',[
      ['.fan .card','Нажмите на рисунок или удерживайте карту для осмотра. Потяните её на другую карту, чтобы изменить порядок.','hand'],
      ['.fan .card .badge','Это цена карты. Кнопка «Сыграть» сразу оплачивает её. Предмет также можно перетащить на портрет или сумку.','hand'],
      ['.inventory','В сумке находятся подготовленные карты и их жетоны. Здесь можно отключить автоматическую защиту от ран.']
    ]],
    ['scroll','Задания и победа',[
      ['.resources [data-act="tasks"]','Счётчик у свитка показывает выполненные задания. Откройте свиток, чтобы увидеть условия и награды.'],
      ['.stack','Здесь видно, сколько локаций ещё можно открыть. Найдите комнату из задания. Первая попытка обычно бесплатна, повторная стоит действие.'],
      ['#field .tile[data-entrance]','За выполненное задание вы получаете уровень. После трёх заданий в соло вернитесь к этому входу. В хотсите возвращаться не нужно.']
    ]],
    ['sword','Бой и награда',[
      ['.actions .versus','Слева противник, справа защитник. У каждого указано оставшееся здоровье. Перед броском можно сыграть доступную карту ответа.','fight'],
      ['.actions .dice-choice','Обе стороны добавляют к броску одну и ту же характеристику. В игре потяните кубик или нажмите кнопку атаки. Сила броска не влияет на результат.','fight'],
      ['.actions .dice-score','Сравните суммы. Проигравший получает рану, при равенстве ран нет. Рана обычному монстру приносит 1 славу. В соло победа также даёт карту.','roll']
    ]],
    ['skull','Соло: риск и добор',[
      ['#field .tile.current .values .badge:last-child','Череп показывает риск локации. При входе игра бросает по одному кубику за каждое очко риска.'],
      ['.pile-deck','Каждый результат не выше риска вызывает событие из колоды с черепом. Сначала действуют проклятья и ловушки, затем атакуют монстры.','solo'],
      ['.actions [data-act="finish:draw"]','В конце хода можно взять одну карту славы или отказаться. В соло сбрасывать карту не нужно.','draw']
    ]],
    ['users','Хотсит: игра с друзьями',[
      ['.targets .chosen','В фазе злодеяний выберите соперника. Вы оплачиваете монстров его риском, не своим.','evil'],
      ['.fan .card.danger','Перетащите карту с черепом на соперника. При атаке монстра игра скроет вашу руку. Передайте устройство защитнику для ответа.','evil'],
      ['.inventory','Уцелевшего монстра можно отправить в логово. Его карты доступны через сумку. Затем откройте локацию и совершите подвиги.','evil'],
      ['.pile-discard','Перетащите сюда карту или нажмите «Сбросить». Игра пополнит руку до пяти карт. Передавайте устройство, когда появится имя следующего героя.','discard']
    ]]
  ];
  let tour;

  // Preview unavailable phases without drawing from the player's decks.
  function scene(mode) {
    const {base,scenes}=tour;
    if (!mode || mode==='place' && base.phase==='place' || mode==='hand' && base.hero.hand.length ||
        mode==='solo' && base.solo) return base;
    if (scenes[mode]) return scenes[mode];
    if (mode==='draw' && base.solo || mode==='discard' && !base.solo && base.hero.hand.length ||
        mode==='evil' && !base.solo && base.hero.hand.some(isRisk)) {
      const phase=mode==='evil'?'evil':'draw';
      if (base.phase===phase && !base.battle) return base;
      return scenes[mode]=Object.assign(Object.create(base),{phase,battle:null});
    }
    if (mode==='discard') return scenes.discard=Object.assign(Object.create(scene('evil')),{phase:'draw'});
    const game=mode==='evil'?new Game([intro.hero,'h104']):new Game([intro.hero],true);
    game.pixelArt=g.pixelArt;
    scenes[mode]=game;
    // A location that hasn't been revealed yet must stay secret.
    if (mode==='place') return game;
    game.board=base.board;
    game.flipped=base.flipped;
    game.tiles=base.tiles;
    for (const p of game.players) p.pos=base.hero.pos;
    game.phase=mode==='evil' || mode==='draw'?mode:'act';
    if (mode==='evil') {
      game.hero.hand=['a27','a9','a46','a23','a12'];
      game.target.risk=3;
    }
    if (mode==='fight' || mode==='roll') {
      game.fight('risk',game.turn,'a27');
      if (mode==='roll') game.strike(0);
    }
    return game;
  }

  // The regular renderers read g. Bind the preview only for the synchronous draw, never for input or saves.
  function draw(game,redraw) {
    const live=g;
    try {
      g=game;
      if (redraw) renderTable(game!==live);
      else positionMap();
    } finally { g=live; }
  }
  function stop() {
    if (!tour) return;
    modal.classList.remove('tour');
    Object.assign(camera,tour.camera);
    draw(g,tour.display!==g);
    if ($('.fan')) $('.fan').scrollLeft=tour.hand;
    if ($('.rail')) $('.rail').scrollTop=tour.rail;
    window.scrollTo(tour.x,tour.y);
    tour=null;
  }
  function step(origin,topic,number='0') {
    const menu=`tutorial:${origin}`;
    if (topic===undefined) {
      stop();
      return dialog('Обучение',`<p>Нажмите на подсвеченный элемент или «Далее», чтобы перейти к следующему шагу. Партия не изменится.</p>
        ${topics.map(([symbol,name],i)=>btn(`${menu}:${i}`,`${icon(symbol,20)}<strong>${name}</strong>${icon('arrow',16)}`,'lesson-topic row')).join('')}`);
    }
    if (!tour) {
      const base=$('#board')?g:new Game([intro.hero],true);
      if (base!==g) base.pixelArt=g.pixelArt;
      tour={base,display:g,scenes:{},camera:{...camera},x:scrollX,y:scrollY,hand:$('.fan')?.scrollLeft,rail:$('.rail')?.scrollTop};
      resetView();
      modal.classList.add('tour');
    }
    const i=+topic,n=+number,[,name,steps]=topics[i];
    const [selector,text,mode]=steps[n];
    const game=scene(mode);
    if (tour.display!==game || !tour.target) draw(game,tour.display!==game);
    tour.display=game;
    tour.target=$('#table '+selector);
    const last=n===steps.length-1, end=i===topics.length-1;
    const skip=end?'close':`${menu}:${i+1}`;
    const next=last?skip:`${menu}:${i}:${n+1}`;
    const label=last?(end?'Завершить':'Следующая тема'):'Далее';
    return `<section class="lesson">
      ${dialog(name,`<div class="lesson-top">${btn(menu,`${icon('book',15)} Все темы`)}<span>${game===g?'':'Учебный ход · '}${n+1} / ${steps.length}</span></div>
      <p aria-live="polite">${text}</p>
      <div class="lesson-nav">${n?btn(`${menu}:${i}:${n-1}`,'Назад'):''}${last?'':btn(skip,'Пропустить тему','skip-topic')}${btn(next,label,'primary')}</div>`)}
    </section><button type="button" class="spotlight" data-act="${next}" aria-label="${label}"></button>`;
  }
  function position() {
    const {target}=tour;
    const w=modal.clientWidth, h=modal.clientHeight;
    target.scrollIntoView({block:h<560?'start':'center',inline:'nearest',behavior:'instant'});
    const r=target.getBoundingClientRect(), ring=modal.querySelector('.spotlight'), box=modal.querySelector('.lesson');
    const left=Math.max(3,r.left-5), top=Math.max(3,r.top-5), right=Math.min(w-3,r.right+5), bottom=Math.min(h-3,r.bottom+5);
    Object.assign(ring.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
    const gap=12, width=box.offsetWidth;
    const clamp=(n,max)=>Math.max(gap,Math.min(n,max-gap));
    const side=left>=width+gap*2 || w-right>=width+gap*2;
    const above=top>h-bottom;
    box.style.maxHeight=(side?h:Math.max(top,h-bottom))-2*gap+'px';
    const height=box.offsetHeight;
    const x=side?(left>w-right?left-gap-width:right+gap):clamp((left+right-width)/2,w-width);
    const y=side?clamp((top+bottom-height)/2,h-height):above?top-gap-height:bottom+gap;
    box.style.left=x+'px';
    box.style.top=y+'px';
  }
  function resize() {
    if (!tour) return positionMap();
    draw(tour.display,false);
    position();
  }
  return {step,stop,position,resize,get active(){return !!tour;}};
})();
