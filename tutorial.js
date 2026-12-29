'use strict';

const Tutorial = (() => {
  const play = id => () => `play:hand:${g.hero.hand.indexOf(id)}`;
  const result = '.actions .versus, .actions .dice-score';
  const glory = '.resources [title="Слава"]';

  // open uses a normal game dialog. cmd requires a table action. A hint hides the answer until requested.
  const chapters = [
    {name:'След у ворот',icon:'user',topic:'Герой, цель и первая локация',steps:[
      {open:'hero',text:'У входа в гробницу вы нашли башмачок пропавшей девушки. На подошве блестит серебряная чешуя. Откройте портрет Тейнин и найдите её скорость.'},
      {text:'Сердца — здоровье. Потеряете последнее — поход закончится. А число действий в начале хода равно скорости. Сколько действий у Тейнин?',
        answers:['1','2','6'],correct:1,why:'Посмотрите на число над словом «Скорость». Не путайте его с боем и здоровьем.'},
      {open:'tasks',text:'Две молнии — два действия. Чтобы победить в соло, выполните три задания и вернитесь к входу. Нажмите на свиток со счётом 0/3.'},
      {open:'quest:q68',text:'Серебряная чешуя — наша первая зацепка. Откройте задание про рыбку. Посмотрите, где её ловить и что должно выпасть на кубике.'},
      {text:'Какую локацию нужно найти, чтобы поймать рыбку?',answers:['Колодец','Мост троллей','Святилище'],correct:1,why:'Место указано под рисунком задания, сразу после слова «Задание».'},
      {cmd:'place:0,-2',text:'Первая локация хода бесплатна. Перетащите мост на плюс над Коридором или нажмите на этот плюс.'}
    ]},
    {name:'Шорох в коридоре',icon:'map',topic:'Движение, слава и риск',steps:[
      {cmd:'move:0,-1',dice:[1,5],text:'Теперь — подвиги. До моста два шага. Перетащите фишку из Преддверия в соседний Коридор или нажмите на Коридор. Переход стоит одну молнию.'},
      {target:glory,text:'За первое посещение комнаты в этом ходу вы получили звезду. Славой платят за карты и умения. Сколько славы у вас теперь?',answers:['1','2','3'],correct:1,why:'При входе у вас была одна звезда. Коридор добавил ещё одну.'},
      {target:'#field .current .values',text:'Череп показывает риск. В соло за каждое очко риска игра бросает кубик. Каждый результат не выше риска вызывает встречу. Выпали 1 и 5. Сколько встреч будет?',answers:['Ни одной','Одна','Две'],correct:1,why:'У Коридора риск 2. Сравните с ним каждый кубик отдельно: 1 ≤ 2, а 5 > 2.'}
    ]},
    {name:'Второй удар',icon:'sword',topic:'Бросок, контратака и сокровища',steps:[
      {cmd:'strike:0',dice:[4,2],text:'Одна встреча — зомби! Обычно сначала действуют проклятья и ловушки, затем монстры. Зомби прибавит к кубику +2 боя, вы +1. Потяните кубик и отпустите или нажмите на бросок.'},
      {target:result,text:'Меньшая сумма означает рану. При ничьей оба целы. Посмотрите на суммы и сердца. Кто получил рану?',answers:['Зомби','Тейнин','Никто'],correct:1,why:'Сравните суммы: у зомби 4 + 2, у Тейнин 2 + 1. Справа разбилось сердце.'},
      {cmd:['strike:0','strike:1'],dice:[2,5],text:'Вы выжили. Потратьте последнюю молнию на контратаку. Выберите характеристику для обоих: зомби сильнее в бою на 1, а магия у обоих равна нулю.'},
      {cmd:play('a50'),text:()=>`${g.battle.rolls.at(-1).stat===1?'Магия: 5 против 2.':'Бой: 6 против 4.'} За рану зомби вы получили 1 славу, за победу — карту. В соло сокровища надевают после боя. Перетащите Пояс силы на Тейнин или нажмите на пояс. Цена — 2 славы.`},
      {open:'gear',text:'Откройте сумку. Проверьте, где теперь лежит пояс и сколько мест для сокровищ вы заняли.'},
      {open:'gearcard:0',text:'Пояс занял одно из трёх мест. Здесь можно настроить и автозащиту от ран. Откройте сам пояс.'},
      {text:'Пока вы носите пояс, к какой характеристике он даёт +1?',answers:['Бой','Магия','Скорость'],correct:0,why:'Прочитайте эффект под названием типа предмета.'},
      {cmd:'advance',text:'Одна молния ушла на шаг, другая — на контратаку. Закончите подвиги. В своей партии можно закончить их и раньше.'},
      {cmd:'finish:draw',text:'В конце хода в соло можно взять карту славы или отказаться. Сбрасывать ничего не нужно. Возьмите карту, чтобы начать следующий ход.'}
    ]},
    {name:'Голос из воды',icon:'scroll',topic:'Проверки, повторная попытка и уровень',steps:[
      {cmd:'place:0,-3',text:'Снова две молнии. За мостом слышен плеск. Присоедините Колодец исцеления к дальнему концу моста.',hint:'Нажмите на плюс над Мостом троллей. Размещение в начале хода бесплатно.'},
      {cmd:'move:0,-2',dice:[3,6],text:'Тролли требуют 3 славы или проверку скорости 5+. У вас только одна звезда. Шагните на мост: к кубику игра прибавит вашу скорость 2.'},
      {cmd:'attempt:q68',dice:[2],text:'3 + 2 = 5. Вы проскочили! Шестёрка выше риска, опасности нет. Попробуйте поймать рыбку. Нужно 5 или 6 без прибавок.'},
      {cmd:'attempt:q68',dice:[5],text:'Двойка! Рыбка сорвалась. Первая попытка в этом ходу была бесплатной. Попробуйте снова, теперь за одно действие.',hint:'Снова нажмите «Бросить кубик» в строке задания. Обратите внимание на новую цену.'},
      {open:'hero',text:'Пятёрка! «Девушка в святилище. Её стережёт Дракоша», — шепчет рыбка. Первое задание вернуло сердце и дало уровень. Проверьте новую скорость Тейнин.',hint:'Откройте портрет героя.'},
      {text:'Сколько действий у вас будет в начале следующего хода?',answers:['2','3','4'],correct:1,why:'Уровень вырос. Проверьте значение скорости в карточке героя.'},
      {cmd:'finish:draw',text:'Выполненное задание сразу завершает подвиги, даже если остались действия. Доберите карту перед походом в святилище.',hint:'Выберите «Взять карту славы».'}
    ]},
    {name:'Логово Дракоши',icon:'skull',topic:'Ловушки, карты с руки и охота',steps:[
      {cmd:'place:0,2',text:'Вместо святилища открылась Библиотека. Пристройте её к Перекрёстку на юге. Идти туда не обязательно.',hint:'Юг — внизу карты. Нужен плюс под Перекрёстком.'},
      {cmd:'explore',text:'Святилища на карте ещё нет. Потратьте одно из трёх действий на исследование, чтобы открыть ещё одну локацию в этом ходу.'},
      {cmd:'place:0,-4',text:'Нашли! Положите Внутреннее святилище за колодцем. От моста останется два шага, ровно на ваши две молнии.',hint:'Нужен плюс над Колодцем исцеления.'},
      {cmd:'move:0,-3',dice:[4,6],text:'Сделайте первый шаг к святилищу. По пути есть колодец. В нём можно вернуть сердце за славу и действие.',hint:'Шагните с моста в Колодец исцеления.'},
      {cmd:'move:0,-4',dice:[5,2,6,1],text:'У святилища 3 риска. На краю «×» означает стену. При выходе «!» грозит раной, «+» — потерей действия. Войдите в святилище с юга.',hint:'Выберите комнату над колодцем.'},
      {target:'.identity .life',text:'Из трёх бросков риска сработала двойка. Отравленные иглы! Для спасения нужно 7+, а выпало 1 + 3 скорости. Сколько сердец осталось?',answers:['4','5','6'],correct:1,why:'Перед ловушкой было шесть сердец. Одно разбилось.'},
      {open:()=>`hand:${g.hero.hand.indexOf('a49')}`,text:'Найдите Зелье жизни на руке. Нажмите на рисунок, чтобы прочитать карту без оплаты.',hint:'Нажмите на рисунок зелья, а не на «Сыграть».'},
      {cmd:[play('a49'),'close'],text:'Зелье вернёт сердце за 2 славы, без траты действий. Мгновенная карта уйдёт в сброс. Сыграйте её или закройте карточку, чтобы приберечь зелье.'},
      {cmd:'attempt:q70',text:()=>`${g.hero.hp===6?'Сердце восстановилось.':'Вы сберегли славу.'} Слышно дыхание Дракоши. Молний нет, но первую попытку в этом ходу вы ещё не тратили. Начните охоту.`,hint:'Выберите «Убить Дракошу» в действиях. Начать бой сейчас можно бесплатно.'},
      {cmd:'strike:0',dice:[4,4],text:'Дракоша атакует. У вас 2 за уровень и ещё 1 за пояс. Контратаки без действий не будет. Бросьте кубики.',hint:'Потяните кубик или нажмите на кнопку броска.'},
      {target:result,text:'На обоих кубиках 4. С поясом вы победили 7:6. Чем закончился бы этот бросок без пояса?',answers:['Победой','Раной','Ничьей'],correct:2,why:'Вычтите бонус пояса из вашей суммы: 7 − 1. Сравните с суммой Дракоши.'},
      {cmd:'resolve',text:'За рану монстру задания славу не дают. Награду принесёт само задание. На этот раз откажитесь от покупки сокровищ.'},
      {cmd:'finish:draw',text:'Второе задание выполнено. Из укрытия выходит девушка. «Я не знаю дороги назад». Доберите карту и приготовьтесь её вывести.',hint:'Возьмите карту славы, чтобы начать новый ход.'}
    ]},
    {name:'Дорога домой',icon:'pin',topic:'Сопровождение, умение и победа',steps:[
      {cmd:'place:2,0',text:'На третьем уровне у вас четыре действия. Прежде чем идти домой, присоедините Казармы с востока.',hint:'Нужен плюс справа от Прохода.'},
      {cmd:'attempt:q62',text:'Возьмите девушку с собой. Её жетон нужно доставить ко входу. Если задержитесь, в начале следующего хода получите на действие меньше.',hint:'Выберите «Дева в беде · Начать сопровождение».'},
      {cmd:'move:0,-3',dice:[3,5],text:'На свитке пока 2 из 3: вы только начали сопровождение. До ворот четыре шага. Найдите обратный путь без подсветки.',hint:'Пройдите из святилища в колодец.'},
      {open:'room:0,-2',text:'Продолжайте путь по дороге, на которой вас ждали тролли.',hint:'Нажмите на мост под колодцем, чтобы выбрать способ перехода.'},
      {cmd:['move:0,-2','mapAction:pay:0,-2'],dice:paid=>paid?[6]:[1,6],text:'У вас 4 скорости. Можно заплатить 3 славы или пройти проверку 5+. Выберите сами.'},
      {cmd:'move:0,-1',dice:[4,6],text:paid=>`${paid?'Вы отдали 3 славы. Можно было сэкономить: даже 1 + 4 достаточно.':'Даже единицы хватило: 1 + 4 = 5. Вы сэкономили 3 славы!'} Сделайте следующий шаг к воротам.`,hint:'Перейдите в Коридор. Он снова даст славу, ведь начался новый ход.'},
      {cmd:'move:0,0',dice:[6],text:'Одна молния до выхода. Приведите девушку туда, где нашли башмачок.',hint:'Сделайте шаг в Преддверие гробницы.'},
      {cmd:play('a23'),text:'У входа в соло можно готовить постоянные преимущества. Подготовьте «Высокую точность». Она даёт +1 к бою за 2 славы. Молнии не нужны.',hint:'Нажмите «Сыграть» под картой или перетащите карту на портрет Тейнин.'},
      {cmd:'skill',text:'Девушка у ворот, но бесплатная попытка ушла на начало сопровождения. Молний больше нет. Добудьте ещё одно действие, не заканчивая ход.',hint:'Примените «Ускорение». Раз в ход Тейнин может обменять 2 славы на одну молнию.'},
      {cmd:'attempt:q62',text:'Теперь у вас есть последнее действие. Верните девушку домой.',hint:'Завершите сопровождение в строке «Дева в беде».'},
      {target:'.score.victor',text:'Девушка узнаёт башмачок. Три задания, и вы у входа. Победа! В своей партии повторяйте: локация → подвиги → добор. Если выполните третье задание вдали от входа, останется вернуться.',next:'Попробовать хотсит',finish:true}
    ]},
    {name:'По другую сторону',icon:'users',topic:'Хотсит: полный ход за одним экраном',steps:[
      {cmd:'advance',text:'Крон встречает вас у ворот: «Спорим, я первым выполню три задания?» Начинаем отдельную партию на двоих. Увидели имя своего героя — берите устройство и начинайте ход.'},
      {open:'tasks',text:'В хотсите побеждает первый, кто выполнит три задания. Возвращаться ко входу не нужно. Можно и остаться последним живым героем. Проверьте список заданий.',hint:'Нажмите на свиток.'},
      {text:'У каждого два личных задания, ещё одно — общее. Какое задание доступно обоим? Ищите значок двух героев.',answers:['Рыбка','Дракоша','Дева в беде'],correct:2,why:'У личных заданий стоит метка места. У общего — два силуэта.'},
      {cmd:'target:1',text:'Перед открытием локации наступает фаза злодеяний. Вместо случайных встреч опасности разыгрывают соперники. У Крона 1 риск. Выберите Крона целью.'},
      {cmd:play('a27'),text:'Зомби стоит 1 риск. Платит Крон своим риском, не вы! Перетащите Зомби на Крона или сыграйте карту с руки.'},
      {cmd:'defend',text:'Ваша рука скрыта. Дайте защитнику возможность сыграть карту ответа. Передайте устройство Крону.'},
      {cmd:'defend',text:'У Крона нет подходящей карты ответа. Если бы она была, вы могли бы сыграть её здесь. Верните устройство Тейнин.'},
      {cmd:'strike:0',dice:[5,2],text:'Теперь вы бросаете за монстра. Попробуйте ранить Крона.',hint:'Бросьте кубики за зомби.'},
      {cmd:'award:1',text:'Зомби выиграл 7:3. Крон теряет сердце. За каждую рану от вашего монстра можно дать 1 риск любому сопернику. Верните риск Крону.'},
      {cmd:'resolve:lair',text:'Зомби выжил. Отправьте его в логово, чтобы снова напасть в другой ход. В логове помещаются три монстра.'},
      {cmd:'advance',text:'Злодеяния можно пропустить. После них ход знакомый: открыть комнату, затем совершить подвиги. Перейдите к локациям.'},
      {cmd:'place:0,-2',text:'Подземелье общее. Положите мост так же, как в начале похода.',hint:'Присоедините мост к Коридору сверху.'},
      {cmd:'move:0,-1',text:'Шагните из Преддверия в сторону моста. В хотсите вместо случайной встречи вы получите риск локации.',hint:'Сделайте шаг в Коридор.'},
      {target:'.resources [title="Риск"]',text:'Теперь Крон сможет сыграть против вас более дорогую карту. Сколько вашего риска он может потратить?',answers:['1','2','3'],correct:2,why:'К начальному риску добавился риск Коридора. Проверьте число у черепа.'},
      {cmd:'advance',text:'Сохраните одну молнию для контратаки в чужой ход. Больше одной сохранить нельзя.',hint:'Закончите подвиги, не тратя последнее действие.'},
      {cmd:'finish:hand:0',text:'Вместо добора одной карты нужно сбросить одну. Сбросьте «Исцеление». Игра пополнит руку до пяти и скроет её.',hint:'Перетащите «Исцеление» в сброс или нажмите «Сбросить» под картой.'},
      {target:'.curtain h2',text:'Теперь передайте устройство Крону. Чередуйте злодеяния, локацию, подвиги и сброс. У каждого героя свой запас славы и риска.',finish:true}
    ]}
  ];
  const story=chapters.flatMap(({steps},chapter)=>steps.map((step,n)=>({...step,chapter,n})));
  const hotseat=story.findIndex(step=>step.chapter===chapters.length-1);
  const coach=document.createElement('aside');
  coach.id='coach';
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
  function menu(origin) {
    const start=`tutorial:${origin}`;
    return dialog('За мостом троллей',`<p>Девушка пропала в гробнице. Помогите Тейнин найти её и вернуться домой. Играйте прямо на столе: нажимайте или перетаскивайте. Позже попробуйте без подсветки. Если застрянете, нажмите «Подсказка».</p>
      ${btn(`${start}:0`,`${icon('tower')} Начать поход`,'primary')}
      <p class="muted">В учебной партии карты и броски заданы заранее. Ваша партия не изменится.</p>
      <h3>Выбрать главу</h3>${chapters.map(({name,icon:symbol,topic},i)=>btn(`${start}:${i}`,`${icon(symbol,20)}<span class="copy"><strong>${i+1}. ${name}</strong><small>${topic}</small></span>${icon('arrow',16)}`,'lesson-topic row')).join('')}`);
  }
  function rollStrip(cmd,dice) {
    const group=(label,values)=>`<span role="img" aria-label="${label}: ${values.join(', ')}">${label}${values.map(DiceFX.dieView).join('')}</span>`;
    if (cmd==='attempt') return group('Задание',dice);
    const bridge=cmd==='move' && g.room.obstacle==='bridge';
    const start=bridge?1:0, end=start+g.room.risk;
    return (bridge?group('Скорость',[dice[0]]):'') + group('Риск',dice.slice(start,end)) +
      (end<dice.length?group('Ловушка',dice.slice(end)):'');
  }
  const resolve=(value,choice)=>typeof value==='function'?value(choice):value;
  function commands(step) {
    const cmd=step.open || step.cmd;
    return Array.isArray(cmd)?cmd.map(c=>resolve(c)):cmd?[resolve(cmd)]:[];
  }
  // Rebuild only the training game on Back. Skipping a decision uses its first choice.
  function go(at,choice) {
    const first=at>=hotseat?hotseat:0;
    if (choice!==undefined) tour.choices[tour.at]=choice;
    let redraw=at<tour.at || first!==tour.first;
    if (redraw) {
      g=expedition(first===hotseat);
      tour.first=tour.at=first;
      resetView();
    }
    const animate=choice!==undefined && at===tour.at+1;
    const actor=g.hero, hp=actor.hp;
    let before, tray='';
    while (tour.at<at) {
      const i=tour.at++, step=story[i], selected=tour.choices[i]??0;
      if (!step.cmd) continue;
      const command=commands(step)[selected];
      if (command==='close') continue;
      const parts=command.split(':'), dice=resolve(step.dice,selected);
      redraw=true;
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
    const delay=before?DiceFX.after(before):0;
    if (animate && actor===g.hero && hp!==actor.hp) FX.animateHearts($('.identity .life'),hp,actor.hp,delay);
    tour.tray=tray;
    tour.peek=false;
    show(resolve(story[at-1]?.open) || '');
  }
  function show(view) {
    HandFX.hide();
    TableDrag.hideTip();
    const step=story[tour.at], chapter=chapters[step.chapter];
    const nav=(key,label,cls='')=>btn('lesson:'+key,label,cls);
    panel=view;
    if (view) {
      showDialog();
      modal.querySelector('.dialog-head').after(coach);
    } else {
      if (modal.open) FX.dismissPopup(true);
      document.body.append(coach);
    }
    const text=resolve(step.text,tour.choices[tour.at-1]);
    const options=step.answers?.map((s,i)=>nav('answer:'+i,s,'secondary')).join('') || '';
    coach.innerHTML=`<section class="lesson" aria-label="Учебный поход">
      ${view?'':`<div class="dialog-head"><h2>${chapter.name}</h2>${btn('lesson:exit',icon('close',18),'',false,'Выйти из обучения')}</div>`}
      <div class="lesson-top">${nav('chapters',`${icon('book',15)} Главы`)}<span>Ход ${g.round} · Шаг ${step.n+1} из ${chapter.steps.length}</span></div>
      <div class="lesson-copy" aria-live="polite">${tour.tray}${text}</div>
      <div class="lesson-note" role="status"></div>
      <div class="lesson-actions">${options}${step.finish?nav('new','Новая игра','primary'):''}${step.next?nav('next',step.next,step.finish?'secondary':'primary'):''}</div>
      <div class="lesson-nav">${tour.at?nav('back','Назад'):''}${view?nav('exit','Выйти'):''}${step.hint&&!tour.peek?nav('hint','Подсказка','lesson-hint'):''}${step.finish?'':nav('skip','Пропустить главу','skip-topic')}</div></section>
      <div class="spotlight" aria-hidden="true"></div>`;
    const root=view?modal:$('#table');
    tour.commands=commands(step);
    tour.targets=step.target?[...root.querySelectorAll(step.target)]:tour.commands.map(cmd=>{
      const selector=`[data-act="${cmd}"]`;
      return root.querySelector('.actions '+selector) || root.querySelector(selector);
    });
    tour.guided=!step.hint || tour.peek;
    if (view) {
      for (const el of tour.targets) el.classList.add('lesson-target');
      modal.scrollTop=0;
    } else {
      position(true);
      FX.animate(coach.firstElementChild,[{opacity:.55},{opacity:1}],160);
    }
    const focus=tour.guided && tour.commands.length?tour.targets[0]:coach.querySelector('.lesson-actions button, .lesson-hint');
    focus.focus({preventScroll:true});
  }
  function position(scroll=false) {
    if (!tour || panel) return;
    const {targets}=tour, target=targets[0];
    const ring=coach.lastElementChild, box=coach.firstElementChild;
    const w=innerWidth, h=innerHeight;
    const fighter=target.matches('.loot-card,[data-act="resolve:lair"]') && $('.actions .versus');
    if (scroll) {
      const block=target.closest('.hand,.curtain')?'end':h>=760 && targets.length===1?'center':'start';
      (fighter || target).scrollIntoView({block:fighter?'start':block,inline:'nearest',behavior:'instant'});
      if (fighter) target.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    const rects=targets.map(el=>el.getBoundingClientRect());
    const left=Math.max(3,Math.min(...rects.map(r=>r.left))-5), top=Math.max(3,Math.min(...rects.map(r=>r.top))-5);
    const right=Math.min(w-3,Math.max(...rects.map(r=>r.right))+5), bottom=Math.min(h-3,Math.max(...rects.map(r=>r.bottom))+5);
    ring.hidden=!tour.guided || left>=right || top>=bottom;
    Object.assign(ring.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});
    const gap=12, width=box.offsetWidth;
    const clamp=(n,max)=>Math.max(gap,Math.min(n,max-gap));
    const side=left>=width+gap*2 || w-right>=width+gap*2;
    let above=top>h-bottom;
    let edge=above?top:bottom;
    if (!side && (fighter || target.matches('.tile.walk,.slot'))) {
      const source=(fighter || $(target.matches('.slot')?'.actions .preview':'.tile.current')).getBoundingClientRect();
      const start=Math.min(top,source.top), end=Math.max(bottom,source.bottom);
      if (Math.max(start,h-end)>=box.scrollHeight+2*gap) {
        above=start>h-end;
        edge=above?start:end;
      }
    }
    box.style.maxHeight=(side?h:above?edge:h-edge)-2*gap+'px';
    const height=box.offsetHeight;
    const x=side?(left>w-right?left-gap-width:right+gap):clamp((left+right-width)/2,w-width);
    const y=side?clamp((top+bottom-height)/2,h-height):above?edge-gap-height:edge+gap;
    box.style.left=clamp(x,w-width)+'px';
    box.style.top=clamp(y,h-height)+'px';
  }
  function help(message) {
    const step=story[tour.at];
    tour.guided=true;
    const note=coach.querySelector('.lesson-note');
    note.textContent=message || step.hint || 'Попробуйте ещё раз. Выполните действие в светлой рамке.';
    if (panel) modal.scrollTop=0;
    else position(true);
    note.scrollIntoView({block:'nearest'});
  }
  function start(origin,chapter) {
    tour={origin,live:g,choices:[],camera:{...camera},x:scrollX,y:scrollY,hand:$('.fan')?.scrollLeft,rail:$('.rail')?.scrollTop};
    FX.dismissPopup(true);
    go(story.findIndex(step=>step.chapter===chapter));
  }
  function leave(action) {
    const saved=tour;
    tour=null;
    coach.remove();
    FX.dismissPopup(true);
    g=saved.live;
    panel='';
    Object.assign(camera,saved.camera);
    renderTable();
    if ($('.fan')) $('.fan').scrollLeft=saved.hand;
    if ($('.rail')) $('.rail').scrollTop=saved.rail;
    window.scrollTo(saved.x,saved.y);
    if (action===saved.origin && action!=='table') {
      panel=action;
      showDialog();
    } else if (action!=='table') act(action);
  }
  // All clicks, drops and die throws pass here before the normal save path.
  function input(action) {
    const {at,origin,commands:allowed}=tour, step=story[at];
    const [cmd,key,index]=action.split(':');
    if (cmd==='lesson') {
      switch (key) {
        case 'exit': return leave(origin);
        case 'chapters': return leave('tutorial:'+origin);
        case 'new': return leave('new');
        case 'back': return go(at-1);
        case 'skip': return step.chapter===chapters.length-1?leave(origin):go(at+chapters[step.chapter].steps.length-step.n);
        case 'hint': return help();
        case 'next': return go(at+1);
        case 'answer': return +index===step.correct?go(at+1):help(step.why);
      }
    }
    if (action==='new' && step.finish) return leave('new');
    if (cmd==='play' && action.endsWith('::'+g.targetIndex)) action=action.split('::')[0];
    const choice=allowed.indexOf(action);
    if (choice>=0) return go(at+1,choice);
    if (action==='close') {
      if (!tour.peek) return go(at-1);
      tour.peek=false;
      return show('');
    }
    if (!panel && (cmd==='hand' && allowed.some(c=>c===`play:hand:${key}` || c===`finish:hand:${key}`) ||
        cmd==='hero' && allowed.includes('skill') || cmd==='quest' && allowed.includes(`attempt:${key}`))) {
      tour.peek=true;
      return show(action);
    }
    if (step.answers) return help('Выберите ответ в подсказке. '+step.why);
    if (step.next || step.finish) return help('Выберите продолжение в окне обучения.');
    if (allowed[0].startsWith('place:')) return help(step.hint || 'Выберите плюс над Коридором, чтобы мост оказался на пути к рыбке.');
    if (cmd==='advance' && step.cmd==='skill') return help('Если закончить ход, девушка задержит вас на следующий ход. Попробуйте «Ускорение».');
    help();
  }
  function resize() {
    positionMap();
    position(true);
  }
  document.addEventListener('keydown',e=>{
    if (tour && !modal.open && !e.defaultPrevented && e.key==='Escape') {
      e.preventDefault();
      leave(tour.origin);
    }
  });
  document.addEventListener('scroll',e=>{
    if (tour && !panel && !coach.contains(e.target)) position();
  },true);
  return {menu,start,input,resize,get active(){return !!tour;}};
})();
