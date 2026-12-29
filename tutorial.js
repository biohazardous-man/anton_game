'use strict';

const Tutorial = (() => {
  const action = cmd => `.actions [data-act="${cmd}"]`;
  const tile = pos => `#field .tile[data-pos="${pos}"]`;
  const slot = pos => `#field [data-act="place:${pos}"]`;
  const play = id => () => `play:hand:${g.hero.hand.indexOf(id)}`;
  const scroll = '.resources [data-act="tasks"]';
  const points = '.resources [title="Действия"]';
  const glory = '.resources [title="Слава"]';
  const result = '.actions .versus, .actions .dice-score';

  // Each step names a table target, a prompt and one or more choices [label, game action, dice].
  const chapters = [
    {name:'След у ворот',icon:'user',topic:'Герой, цель и первая локация',steps:[
      ['.identity','Вы играете за Тейнин Легкоступ. У входа в гробницу лежит башмачок пропавшей девушки. На подошве блестит серебряная чешуя.',['Осмотреть героя']],
      ['.identity .life',()=>`Каждая рана разбивает одно сердце. Потеряете последнее — поход закончится. На портрете можно посмотреть умение и характеристики героя.${stats(g.hero)}`,['Узнать цель']],
      [tile('0,0'),'Ваша фишка стоит у входа. Чтобы победить в одиночку, выполните три задания и вернитесь сюда живой.',['Где задания?']],
      [scroll,'Свиток показывает, сколько заданий вы выполнили. Пока счёт 0 из 3. Откройте список.',['Посмотреть задания']],
      ['.tasks [data-act="quest:q68"]','Волшебная рыбка! Похоже, мы знаем, чья это чешуя. Под названием задания указан Мост троллей. На карте его пока нет.',['Найти мост']],
      ['.actions .preview','В начале каждого хода вы бесплатно открываете одну локацию. Сегодня это как раз мост. Выберите для него место на карте.',['К карте']],
      [slot('0,-2'),'Плюсы показывают, куда подходит карта. Положите мост над Коридором. Игра совместит проходы. Знак × на краю означает стену.',['Положить мост','place:0,-2']]
    ]},
    {name:'Шорох в коридоре',icon:'map',topic:'Движение, слава и риск',steps:[
      [points,'Начались подвиги — часть хода, когда вы сами решаете, куда идти и что делать. Молнии показывают запас действий. В начале хода он равен скорости героя. У вас два действия.',['Наметить путь']],
      [tile('0,-1'),'До моста две комнаты. За одно действие перейдите в соседний Коридор. Нажмите на него. В партии можно и перетащить фишку.',['Шагнуть','move:0,-1',[1,5]]],
      [glory,'За первый визит в Коридор в этом ходу вы получили 1 славу. Теперь у вас 2. Славой платят за карты и умения.',['Что за шум?']],
      ['#field .current .values','Звезда — слава комнаты, череп — риск. В соло игра бросает по кубику за каждое очко риска. Здесь риск 2. Из бросков 1 и 5 только единица не выше риска. Значит, нас ждёт одна опасность.',['Кто там?']],
      ['.actions .versus','Из темноты вышел зомби! В соло опасности приходят из колоды риска. Если их несколько, сначала действуют проклятья, затем ловушки и только потом монстры.',['Встретить атаку']]
    ]},
    {name:'Второй удар',icon:'sword',topic:'Бросок, контратака и сокровища',steps:[
      [action('strike:0'),'Зомби атакует первым. Каждый бросает кубик и прибавляет свой бой: у зомби +2, у вас +1. Нажмите на бросок. В партии кубик можно потянуть.',['Бросить','strike:0',[4,2]]],
      [result,'Зомби слева набрал 6, вы справа — 3. Кто набрал меньше, получает рану. При ничьей никто не ранен. Вы оба живы, а у вас осталась одна молния.',['Ответить']],
      ['.actions .dice-choice','За одно действие можно контратаковать. Теперь вы выбираете, какую характеристику прибавят обе стороны. В бою зомби сильнее на 1. Магия у вас обоих равна нулю. Чем ответите?',['Боем','strike:0',[2,5]],['Магией','strike:1',[2,5]]],
      [result,()=>g.battle.rolls.at(-1).stat===1?'Магия: 5 против 2 в вашу пользу. Зомби потерял последнее сердце. За рану обычному монстру вы получили 1 славу, за победу в соло — карту.':'Бой: 5 + 1 против 2 + 2. Вы рискнули и победили! За рану обычному монстру вы получили 1 славу, за победу в соло — карту.',['К добыче']],
      [action('play:hand:0'),'Среди ваших карт есть Пояс силы. В соло сокровища можно надеть только после боя. Заплатите 2 из 3 славы: пояс даст +1 к бою.',['Надеть пояс',play('a50')]],
      ['.inventory','Пояс теперь в сумке. Снаряжение действует, пока вы его носите. У Тейнин три места для сокровищ. В сумке также можно настроить автоматическую защиту от ран.',['Вернуться к ходу']],
      [action('advance'),'Обе молнии потрачены: одна на шаг, другая на контратаку. Когда больше нечего делать, закончите подвиги. Не обязательно тратить все действия.',['Закончить','advance']],
      [action('finish:draw'),'Последняя фаза — добор. В соло можно взять одну карту славы или отказаться. Сбрасывать ничего не нужно. Возьмите карту и начните новый ход.',['Взять карту','finish:draw']]
    ]},
    {name:'Голос из воды',icon:'scroll',topic:'Проверки, повторная попытка и уровень',steps:[
      [slot('0,-3'),'Новый ход вернул две молнии. За мостом слышен плеск. Присоедините Колодец исцеления к дальнему концу моста бесплатно.',['Положить колодец','place:0,-3']],
      [tile('0,-2'),'Тролли требуют 3 славы или проверку скорости 5+. У вас только 1 слава. Чтобы проскочить, к броску прибавьте скорость 2. Нужно хотя бы 3.',['На мост','move:0,-2',[3,6]]],
      [action('attempt:q68'),'3 + 2 скорости = 5. Вы прошли! Шестёрка выше риска моста, опасности нет. В воде сверкнула чешуя. Для ловли нужно 5 или 6 без прибавок.',['Закинуть сеть','attempt:q68',[2]]],
      [action('attempt:q68'),'Двойка. Рыбка выскользнула! Обычно первая попытка за ход бесплатна, а каждая следующая стоит одно действие. Условия бывают разными — проверьте текст задания.',['Ещё раз','attempt:q68',[5]]],
      [scroll,()=>`Пятёрка! «Девушка в святилище, её стережёт Дракоша», — шепчет рыбка. Первое задание вернуло сердце и дало уровень. Скорость выросла до 3.${stats(g.hero)}`,['Что дальше?']],
      [action('finish:draw'),'Выполненное задание сразу завершает подвиги, даже если оставались действия. Доберите карту перед походом в святилище.',['Взять карту','finish:draw']]
    ]},
    {name:'Логово Дракоши',icon:'skull',topic:'Ловушки, карты с руки и охота',steps:[
      [slot('0,2'),'Вместо святилища открылась Библиотека. Пристройте её к Перекрёстку на юге. Вам не обязательно идти в новую комнату.',['Открыть библиотеку','place:0,2']],
      [action('explore'),'До святилища пока не добраться. Чтобы не ждать следующего хода, потратьте одно из трёх действий на исследование. Вы откроете ещё одну локацию.',['Исследовать','explore']],
      [slot('0,-4'),'Нашли! Положите Внутреннее святилище за колодцем. От моста останется два шага, ровно на ваши две молнии.',['Открыть святилище','place:0,-4']],
      [tile('0,-3'),'Идите к колодцу. В этой комнате можно восстановить сердце за славу и действие. Сейчас вы здоровы, поэтому идём дальше.',['К колодцу','move:0,-3',[4,6]]],
      [tile('0,-4'),'В святилище 2 славы и 3 риска. Знаки на выходах действуют при уходе: «!» грозит раной, «+» — потерей действия. Нам нужен свободный южный проход.',['Войти с юга','move:0,-4',[5,2,6,1]]],
      ['.identity .life','Из трёх бросков риска сработала двойка. Отравленные иглы! Последний кубик — проверка ловушки. Нужно 7+, а выпало 1 + 3 скорости. Вы потеряли сердце.',['К картам']],
      ['.fan [data-id="a49"]','На руке есть Зелье жизни. Число у звезды — цена. В партии нажмите на рисунок, чтобы прочитать карту без оплаты. Зелье восстанавливает одно сердце.',['Как сыграть?']],
      ['.fan [data-id="a49"] .quick','У вас 5 славы. Можно выпить зелье за 2 или оставить на потом. Зелье — мгновенная карта: после применения она уходит в сброс. Действия на неё не нужны.',['Выпить',play('a49')],['Приберечь']],
      [action('attempt:q70'),()=>`${g.hero.hp===6?'Сердце восстановилось.':'Вы решили поберечь славу.'} За дверью слышно дыхание Дракоши. Действий нет, но вы в нужной комнате и ещё не брались за задание в этот ход. Начните охоту бесплатно.`,['Начать бой','attempt:q70']],
      [action('strike:0'),'Дракоша атакует в ближнем бою. У вас теперь 2 за уровень и ещё 1 за пояс. Контратаковать без действий нельзя. Всё решит этот бросок.',['Бросить','strike:0',[4,4]]],
      [result,'На обоих кубиках 4. Без пояса была бы ничья, но вы победили 7:6. За раны монстру задания славу не дают. Награду принесёт само задание.',['К награде']],
      [action('resolve'),'Покупать сокровище после боя необязательно. Сохраните славу для обратного пути.',['Не покупать','resolve']],
      [action('finish:draw'),'Второе задание выполнено. Из укрытия выходит девушка. «Я не знаю дороги назад». Доберите карту и приготовьтесь её вывести.',['Взять карту','finish:draw']]
    ]},
    {name:'Дорога домой',icon:'pin',topic:'Сопровождение, умение и победа',steps:[
      [slot('2,0'),'У вас третий уровень, а значит, четыре действия. Сначала откройте Казармы на востоке. Потом отправимся домой.',['Открыть казармы','place:2,0']],
      [action('attempt:q62'),'Возьмите девушку с собой. Её жетон нужно доставить ко входу. Если задержитесь, в начале следующего хода получите на действие меньше.',['Сопровождать','attempt:q62']],
      [tile('0,-3'),'На свитке по-прежнему 2 из 3: вы только начали сопровождение. До ворот четыре шага. Ведите девушку по знакомому пути через колодец.',['К колодцу','move:0,-3',[3,5]]],
      [tile('0,-2'),'Тролли снова требуют плату. Можно отдать 3 славы или пройти проверку 5+. У вас теперь 4 скорости. Какой способ выгоднее?',['Бросить','move:0,-2',[1,6]],['Отдать 3 славы','mapAction:pay:0,-2',[6]]],
      [tile('0,-1'),paid=>`${paid?'Вы отдали 3 славы. Можно было сэкономить: даже 1 + 4 скорости достаточно.':'Даже единицы хватило: 1 + 4 скорости = 5. Вы сэкономили 3 славы!'} В Коридоре вы снова получите славу, ведь начался новый ход.`,['В Коридор','move:0,-1',[4,6]]],
      [tile('0,0'),'Одна молния до выхода. Сделайте последний шаг в Преддверие гробницы.',['К воротам','move:0,0',[6]]],
      ['.fan [data-id="a23"] .quick','У входа в соло можно готовить постоянные преимущества. «Высокая точность» стоит 2 славы и даёт +1 к бою, пока карта в сумке. Действия на неё не нужны.',['Подготовить',play('a23')]],
      [points,'Девушка у ворот, но задание надо сдать. Бесплатную попытку вы потратили, когда взяли жетон. Молний нет. Как получить ещё одно действие?',['Проверить умение']],
      [action('skill'),'Умение Тейнин «Ускорение» один раз за ход даёт действие за 2 славы. Другие герои умеют другое. Их способности описаны в окне выбора героя.',['Ускориться','skill']],
      [action('attempt:q62'),'Теперь доступно завершение сопровождения. Потратьте полученную молнию и верните девушку домой.',['Завершить','attempt:q62']],
      ['.score.victor','Девушка узнаёт свой башмачок. Три задания, и вы у входа. Победа! В своей партии повторяйте: локация → подвиги → добор. Если выполните третье задание вдали от входа, останется вернуться.',['Как играть вдвоём']]
    ]},
    {name:'По другую сторону',icon:'users',topic:'Хотсит: полный ход за одним экраном',steps:[
      ['.curtain [data-act="advance"]','У ворот вас встречает Крон: «Спорим, я первым выполню три задания?» Начинается новая партия. В хотсите 2–4 человека играют по очереди. Увидели своё имя — берите устройство.',['Начать ход','advance']],
      [scroll,'У каждого два личных задания, ещё одно общее. Кто первым выполнит три, победит без возврата ко входу. Можно и остаться последним живым героем.',['К сопернику']],
      ['.targets .chosen','До открытия локации наступает фаза злодеяний. Вместо случайных встреч опасности разыгрывают соперники. У Крона 1 риск, отмеченный черепом. Выберите его целью.',['Цель — Крон','target:1']],
      ['.fan [data-id="a27"]','Зомби стоит 1 риск. Платит Крон своим риском, не вы! В партии перетащите карту на соперника или нажмите «Сыграть».',['Атаковать',play('a27')]],
      [action('defend'),'Ваша рука скрыта. До броска дайте защитнику возможность сыграть карту ответа. Передайте устройство Крону.',['Передать','defend']],
      [action('defend'),'Подходящего ответа у Крона нет. Если бы он был, здесь появились бы варианты. Верните устройство Тейнин.',['Вернуть','defend']],
      [action('strike:0'),'Теперь вы бросаете за монстра. Чем выше сумма на стороне зомби, тем больше у него шансов ранить Крона.',['Бросить','strike:0',[5,2]]],
      [result,'Зомби выиграл 7:3. Крон теряет сердце. За каждую рану, которую нанёс ваш монстр, вы можете добавить 1 риск любому сопернику.',['Кому дать риск?']],
      [action('award:1'),'Верните Крону 1 риск. Теперь у вас снова хватит его риска на карту стоимостью 1.',['Добавить риск','award:1']],
      [action('resolve:lair'),'Зомби выжил. Отправьте его в логово. В сумке он останется до следующей атаки. В логове помещаются три монстра.',['В логово','resolve:lair']],
      [action('advance'),'Злодеяния можно пропустить. После них ход знакомый: открыть комнату, затем совершить подвиги.',['К локациям','advance']],
      [slot('0,-2'),'Положите мост над Коридором. Подземелье общее: другие герои тоже смогут по нему пройти.',['Положить','place:0,-2']],
      [tile('0,-1'),'Войдите в Коридор. Теперь череп не вызывает встречу. Его значение прибавится к вашему риску.',['Шагнуть','move:0,-1']],
      ['.resources [title="Риск"]','Риск вырос с 1 до 3. Теперь Крон сможет сыграть против вас более дорогую карту. Если окажетесь в одной комнате вне входа, сможете вызвать его на дуэль за действие.',['К концу хода']],
      [action('advance'),'Оставьте одну молнию. Она сохранится для контратаки в чужой ход. Больше одной сохранить нельзя.',['Закончить','advance']],
      ['.fan [data-id="a9"] .quick','Вместо добора одной карты нужно сбросить одну. Сбросьте «Исцеление». Игра пополнит руку до пяти и скроет её.',['Сбросить','finish:hand:0']],
      ['.curtain h2','Теперь передайте устройство Крону. В своей партии чередуйте злодеяния, локацию, подвиги и сброс. У каждого героя свой запас славы и риска.']
    ]}
  ];
  const story=chapters.flatMap(chapter=>chapter.steps);
  const hotseat=story.indexOf(chapters.at(-1).steps[0]);
  let tour;

  function expedition(multi) {
    const game=multi?new Game([intro.hero,'h104']):new Game([intro.hero],true);
    game.board={'0,0':entrance,'0,-1':'r89','1,0':'r94','0,1':'r91','-1,0':'r96'};
    game.flipped={};
    game.tiles=['r81','r99','r93','r82','r84'];
    if (multi) {
      game.turn=game.first=0;
      game.hero.hand=['a27','a9','a46','a23','a12'];
      game.players[1].hand=['a6','a7','a19','a34','a36'];
      game.deck=adventureDeck(false,false).filter(id=>!game.players.some(p=>p.hand.includes(id)));
      game.hero.quests=['q68','q70'];
      game.players[1].quests=['q65','q66'];
      game.common='q62';
      game.startTurn();
    } else {
      for (const id of ['a10','a55','a4','a37','a9']) game.deck.push(take(game.deck,id));
      for (const id of ['a31','a27']) game.danger.push(take(game.danger,id));
    }
    return game;
  }

  // Use only the training game for the synchronous turn and draw. Never save a lesson.
  function onTable(fn) {
    const live=g;
    try { g=tour.game; return fn(); }
    finally { g=live; }
  }
  function rollStrip(cmd,dice) {
    const group=(label,values)=>`<span role="img" aria-label="${label}: ${values.join(', ')}">${label}${values.map(DiceFX.dieView).join('')}</span>`;
    if (cmd==='attempt') return group('Задание',dice);
    const bridge=cmd==='move' && g.room.obstacle==='bridge';
    const start=bridge?1:0, end=start+g.room.risk;
    return (bridge?group('Скорость',[dice[0]]):'') + group('Риск',dice.slice(start,end)) +
      (end<dice.length?group('Ловушка',dice.slice(end)):'');
  }
  function showStep(entry,answer) {
    const at=story.indexOf(entry), first=at>=hotseat?hotseat:0;
    if (answer!==undefined) tour.answers[tour.at]=+answer;
    // Replay the same moves on Back. Use the first choice for skipped decisions.
    let redraw=!tour.game || at<tour.at || first!==tour.first;
    if (redraw) {
      tour.game=expedition(first===hotseat);
      tour.first=tour.at=first;
    }
    return onTable(()=>{
      const animate=answer!==undefined && at===tour.at+1;
      const actor=g.hero, hp=actor.hp;
      let before, tray='';
      while (tour.at<at) {
        const i=tour.at++;
        const [,command,dice]=story[i][2+(tour.answers[i]??0)];
        if (!command) continue;
        redraw=true;
        const parts=(typeof command==='function'?command():command).split(':');
        if (animate && parts[0]==='strike') before=FX.capture(...parts);
        if (dice) {
          let index=0;
          g.die=()=>{
            const n=dice[index++];
            g.onEvent?.('die',n);
            return n;
          };
        }
        const ended=playAction(parts);
        if (dice && parts[0]!=='strike' && i===at-1) tray=`<div class="lesson-dice">${rollStrip(parts[0],dice)}</div>`;
        delete g.onEvent;
        delete g.die;
        if (before) before.ended=ended;
      }
      if (redraw) renderTable(true);
      const [selector,text]=entry;
      tour.targets=$('#table').querySelectorAll(selector);
      const delay=before?DiceFX.after(before):0;
      if (animate && actor===g.hero && hp!==actor.hp) FX.animateHearts($('.identity .life'),hp,actor.hp,delay);
      const message=typeof text==='function'?text(tour.answers[at-1]):text;
      return tray+message;
    });
  }
  function stop() {
    if (!tour) return;
    modal.classList.remove('tour');
    Object.assign(camera,tour.camera);
    renderTable();
    if ($('.fan')) $('.fan').scrollLeft=tour.hand;
    if ($('.rail')) $('.rail').scrollTop=tour.rail;
    window.scrollTo(tour.x,tour.y);
    tour=null;
  }
  function step(origin,topic,number='0',answer) {
    const menu=`tutorial:${origin}`;
    if (topic===undefined) {
      stop();
      return dialog('За мостом троллей',`<p>Девушка пропала в гробнице. Помогите Тейнин найти её и вернуться домой. Нажимайте на подсвеченные места или на кнопки в подсказках.</p>
        ${btn(`${menu}:0`,`${icon('tower')} Начать поход`,'primary')}
        <p class="muted">В учебной партии карты и броски заданы заранее. Ваша партия не изменится.</p>
        <h3>Выбрать главу</h3>${chapters.map(({name,icon:symbol,topic},i)=>btn(`${menu}:${i}`,`${icon(symbol,20)}<span class="copy"><strong>${i+1}. ${name}</strong><small>${topic}</small></span>${icon('arrow',16)}`,'lesson-topic row')).join('')}`);
    }
    if (!tour) {
      tour={answers:[],camera:{...camera},x:scrollX,y:scrollY,hand:$('.fan')?.scrollLeft,rail:$('.rail')?.scrollTop};
      resetView();
      modal.classList.add('tour');
    }
    const i=+topic,n=+number,{name,steps}=chapters[i];
    const entry=steps[n], options=entry.slice(2), text=showStep(entry,answer);
    const last=n===steps.length-1, finish=last && (tour.game.phase==='over' || !options.length);
    const skip=i===chapters.length-1?'close':`${menu}:${i+1}`;
    const next=last?`${skip}:0`:`${menu}:${i}:${n+1}`;
    const back=n?`${menu}:${i}:${n-1}`:i?`${menu}:${i-1}:${chapters[i-1].steps.length-1}`:'';
    const buttons=options.map(([label],k)=>btn(`${next}:${k}`,label,k || finish?'secondary':'primary')).join('');
    const links=options.slice(0,tour.targets.length);
    const focus=links.map(([label],k)=>`<button type="button" data-act="${next}:${k}" aria-label="${label}" tabindex="-1"></button>`).join('');
    return `<section class="lesson">${dialog(name,`<div class="lesson-top">${btn(menu,`${icon('book',15)} Главы`)}<span>Ход ${tour.game.round} · Шаг ${n+1} из ${steps.length}</span></div>
      <div class="lesson-copy" aria-live="polite">${text}</div>
      <div class="lesson-actions">${finish?btn(origin==='new'?'close':'new','Новая игра','primary'):''}${buttons}</div>
      <div class="lesson-nav">${back?btn(back,'Назад'):''}${last?'':btn(skip,'Пропустить главу','skip-topic')}</div>`)}</section>
      <div class="spotlight" aria-hidden="true">${focus}</div>`;
  }
  function position() {
    const {targets}=tour;
    const w=modal.clientWidth, h=modal.clientHeight;
    const target=targets[0], end=targets[targets.length-1];
    const block=target!==end?'start':h>=760?'center':target.closest('.hand,.curtain')?'end':'start';
    target.scrollIntoView({block,inline:'nearest',behavior:'instant'});
    const r=target.getBoundingClientRect(), ring=modal.querySelector('.spotlight'), box=modal.querySelector('.lesson');
    const left=Math.max(3,r.left-5), top=Math.max(3,r.top-5), right=Math.min(w-3,r.right+5), bottom=Math.min(h-3,end.getBoundingClientRect().bottom+5);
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
    onTable(positionMap);
    position();
  }
  return {step,stop,position,resize,get active(){return !!tour;}};
})();
