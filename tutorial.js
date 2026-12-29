'use strict';

const Tutorial = (() => {
  const play = id => () => `play:hand:${g.hero.hand.indexOf(id)}`;
  const chapters = [
    {name:'След у ворот',icon:'user',topic:'Герой, цель и первая локация',steps:[
      {open:'hero',text:'У входа в гробницу вы нашли башмачок пропавшей девушки. На подошве блестит серебряная чешуя. Нажмите на портрет Тейнин.'},
      {cmd:'close',text:'Сердца показывают здоровье. Потеряете последнее — поход закончится. Скорость Тейнин равна 2, поэтому каждый ход начинается с двух действий. Закройте карточку крестиком.'},
      {open:'quest:q68',text:()=>panel==='tasks'?'Серебряная чешуя — наша первая зацепка. Нажмите на задание «Ловля волшебной рыбки».':'Серебряная чешуя — наша первая зацепка. Наведите курсор на задание про рыбку, чтобы увидеть цель и награду. Нажмите на задание.'},
      {cmd:'close',text:'Рыбка водится под Мостом троллей. Чтобы поймать её, нужно выбросить 5 или 6. В соло для победы выполните три задания и вернитесь ко входу. Закройте задание крестиком.'},
      {cmd:'place:0,-2',text:'Первая локация хода бесплатна. Перетащите мост на подсвеченный плюс над Коридором или нажмите на плюс.'}
    ]},
    {name:'Шорох в коридоре',icon:'map',topic:'Движение, слава и риск',steps:[
      {cmd:'move:0,-1',dice:[1,5],text:'Под сердцами два ряда: звёзды — слава, молнии — действия. Потратьте одну молнию: перетащите фишку в Коридор или нажмите на него.'},
      {open:'room:0,-1',text:'За первый вход в Коридор в этом ходу вы получили звезду. Теперь у вас 2 славы. Ею платят за карты и умения. Нажмите на Коридор под фишкой.'},
      {cmd:'close',text:'Череп показывает риск 2. В соло игра бросает два кубика. Каждый результат не выше риска вызывает встречу. Выпали 1 и 5 — из темноты вышел один зомби. Закройте окно крестиком.'}
    ]},
    {name:'Второй удар',icon:'sword',topic:'Бросок, контратака и сокровища',steps:[
      {cmd:'strike:0',dice:[4,2],text:'После проклятий и ловушек атакуют монстры. Зомби прибавит 2 к фиолетовому кубику, вы — 1 к жёлтому. Бросьте свой кубик в сторону бойцов или нажмите на бросок.'},
      {cmd:['strike:0','strike:1'],dice:[2,5],text:'Зомби выиграл 6:3. Тейнин потеряла сердце. При ничьей оба целы. Потратьте последнюю молнию на контратаку: нажмите «Бой» или «Магия». Выбранную характеристику применят оба.'},
      {cmd:play('a50'),text:()=>`${g.battle.rolls.at(-1).stat===1?'Магия 5:2':'Бой 6:4'}! Награда — звезда и карта. Перетащите пояс в инвентарь или нажмите на него. Цена — 2 славы.`},
      {open:'gearcard:0',text:'В соло сокровища надевают после боя. Над картами инвентаря видны бой, магия и скорость. Бой вырос с 1 до 2. Нажмите на Пояс силы.'},
      {cmd:'close',text:'Пояс занимает одно из трёх мест для сокровищ. Щит рядом с характеристиками включает и выключает автозащиту от ран. Закройте карточку крестиком.'},
      {cmd:'advance',text:'Одна молния ушла на шаг, другая — на контратаку. Нажмите «Закончить подвиги». В своей партии можно закончить их и раньше.'},
      {cmd:'finish:draw',text:'В конце хода в соло можно взять карту славы или отказаться. Сбрасывать ничего не нужно. Нажмите «Взять карту славы».'}
    ]},
    {name:'Голос из воды',icon:'scroll',topic:'Проверки, повторная попытка и уровень',steps:[
      {cmd:'place:0,-3',text:'За мостом слышен плеск. Перетащите Колодец исцеления на плюс над мостом или нажмите на плюс.'},
      {cmd:'move:0,-2',dice:[3,6],text:'Тролли требуют 3 славы или проверку скорости 5+. У вас только одна звезда. Нажмите на мост: к кубику игра прибавит вашу скорость 2.'},
      {cmd:'attempt:q68',dice:[2],text:'3 + 2 = 5. Вы проскочили! Шестёрка выше риска, опасности нет. Чтобы поймать рыбку, нужно 5 или 6 без прибавок. Нажмите «Бросить кубик».'},
      {cmd:'attempt:q68',dice:[5],text:'Двойка! Рыбка сорвалась. Первая попытка в этом ходу была бесплатной. Снова нажмите «Бросить кубик» — теперь за одно действие.'},
      {open:'hero',text:'Пятёрка! «Девушка в святилище. Её стережёт Дракоша», — шепчет рыбка. Первое задание вернуло сердце и дало уровень. Откройте портрет Тейнин.'},
      {cmd:'close',text:'На втором уровне скорость Тейнин выросла до 3. Следующий ход вы начнёте с тремя действиями. Закройте карточку крестиком.'},
      {cmd:'finish:draw',text:'Выполненное задание сразу завершает подвиги, даже если остались действия. Нажмите «Взять карту славы».'}
    ]},
    {name:'Логово Дракоши',icon:'skull',topic:'Ловушки, карты с руки и охота',steps:[
      {cmd:'place:0,2',text:'Вместо святилища открылась Библиотека. Нажмите на плюс под Перекрёстком. Идти туда не обязательно.'},
      {cmd:'explore',text:'Святилища на карте ещё нет. Нажмите «Исследовать», чтобы за одно из трёх действий открыть ещё одну локацию.'},
      {cmd:'place:0,-4',text:'Нашли! Поставьте Внутреннее святилище на плюс над Колодцем исцеления. От моста останется два шага, ровно на ваши две молнии.'},
      {cmd:'move:0,-3',dice:[4,6],text:'Шагните с моста в Колодец исцеления. Здесь можно вернуть сердце за славу и действие.'},
      {cmd:'move:0,-4',dice:[5,2,6,1],text:'У святилища 3 риска. На краю «×» означает стену. При выходе «!» грозит раной, «+» — потерей действия. Нажмите на святилище над колодцем.'},
      {open:()=>`hand:${g.hero.hand.indexOf('a49')}`,text:'Двойка вызвала ловушку! Против игл нужно 7+, а выпало 1 + 3 скорости. Осталось пять сердец. Нажмите на рисунок Зелья жизни, чтобы открыть карту без оплаты.'},
      {cmd:[play('a49'),'close'],text:'Зелье вернёт сердце за 2 славы без траты действий и уйдёт в сброс. Нажмите «Сыграть карту» или закройте её крестиком, чтобы приберечь зелье.'},
      {cmd:'attempt:q70',text:()=>`${g.hero.hp===6?'Сердце восстановилось.':'Вы сберегли славу.'} Слышно дыхание Дракоши. Молний нет, но первая попытка в этом ходу бесплатна. Нажмите «Убить Дракошу» в действиях.`},
      {cmd:'strike:0',dice:[4,4],text:'Дракоша атакует. У вас 2 за уровень и ещё 1 за пояс. Контратаки без действий не будет. Потяните кубик или нажмите на бросок.'},
      {cmd:'resolve',text:'Оба выбросили 4. Пояс превратил ничью в победу 7:6! За рану монстру задания славу не дают. Награду принесёт само задание. Нажмите «Больше ничего не брать».'},
      {cmd:'finish:draw',text:'Второе задание выполнено. Из укрытия выходит девушка. «Я не знаю дороги назад». Возьмите карту славы, чтобы начать новый ход.'}
    ]},
    {name:'Дорога домой',icon:'pin',topic:'Сопровождение, умение и победа',steps:[
      {cmd:'place:2,0',text:'Третий уровень — четыре действия. Поставьте Казармы справа от Прохода.'},
      {cmd:'attempt:q62',text:'Нажмите «Начать сопровождение» в строке «Дева в беде». Её жетон нужно доставить ко входу. Пока девушка с вами, в начале хода вы получаете на действие меньше.'},
      {cmd:'move:0,-3',dice:[3,5],text:'Два задания выполнены. До ворот четыре шага. Перетащите фишку из святилища в колодец или нажмите на колодец.'},
      {open:'room:0,-2',text:'Тролли снова преградили дорогу. Нажмите на мост под колодцем, чтобы выбрать способ перехода.'},
      {cmd:['move:0,-2','mapAction:pay:0,-2'],dice:paid=>paid?[6]:[1,6],text:'Теперь у Тейнин 4 скорости. Нажмите «Проверить скорость» для проверки 5+ или заплатите 3 славы за проход.'},
      {cmd:'move:0,-1',dice:[4,6],text:paid=>`${paid?'Вы отдали 3 славы. Можно было сэкономить: даже 1 + 4 достаточно.':'Даже единицы хватило: 1 + 4 = 5. Вы сэкономили 3 славы!'} Перейдите в Коридор. Он снова даст славу, ведь начался новый ход.`},
      {cmd:'move:0,0',dice:[6],text:'Одна молния до выхода. Нажмите на Преддверие гробницы, где вы нашли башмачок.'},
      {cmd:play('a23'),text:'В соло у входа можно готовить постоянные преимущества. Перетащите «Высокую точность» в инвентарь или нажмите «Сыграть». Получите +1 к бою за 2 славы.'},
      {cmd:'skill',text:'Бесплатная попытка ушла на начало сопровождения. Молний больше нет. Нажмите «Ускорение»: раз в ход Тейнин может обменять 2 славы на одно действие.'},
      {cmd:'attempt:q62',text:'Теперь у вас есть последнее действие. Нажмите «Завершить сопровождение», чтобы вернуть девушку домой.'},
      {target:'.score.victor',text:'Девушка узнаёт башмачок. Три задания, и вы у входа. Победа! В своей партии повторяйте: локация → подвиги → добор. Если выполните третье задание вдали от входа, останется вернуться.',next:'Попробовать хотсит',finish:true}
    ]},
    {name:'По другую сторону',icon:'users',topic:'Хотсит: полный ход за одним экраном',steps:[
      {cmd:'advance',text:'Крон встречает вас у ворот: «Спорим, я первым выполню три задания?» Начинаем партию на двоих. Увидели имя своего героя — берите устройство и нажмите «Начать ход».'},
      {open:'quest:q62',text:'У каждого два личных задания, ещё одно — общее. Его отмечают два силуэта. Откройте общее задание «Дева в беде».'},
      {cmd:'close',text:'За девушку может взяться любой герой. В хотсите побеждает первый, кто выполнит три задания. Возвращаться ко входу не нужно. Можно и остаться последним живым героем. Закройте задание крестиком.'},
      {cmd:'target:1',text:'Перед открытием локации наступает фаза злодеяний. Вместо случайных встреч опасности разыгрывают соперники. У Крона 1 риск. Нажмите на его портрет в списке целей.'},
      {cmd:play('a27'),text:'Зомби стоит 1 риск. Платит Крон своим риском, не вы! Перетащите Зомби на Крона или нажмите «Сыграть» под картой.'},
      {cmd:'defend',text:'Ваша рука скрыта. Дайте защитнику возможность сыграть карту ответа. Нажмите «Передать для ответа» и передайте устройство Крону.'},
      {cmd:'defend',text:'У Крона нет подходящей карты ответа. Нажмите «Передать обратно» и верните устройство Тейнин.'},
      {cmd:'strike:0',dice:[5,2],text:'Теперь вы бросаете за зомби. Его кубик фиолетовый, а у Крона — жёлтый. Потяните фиолетовый кубик или нажмите на бросок.'},
      {cmd:'award:1',text:'Зомби выиграл 7:3. Крон теряет сердце. За каждую рану от вашего монстра можно дать 1 риск сопернику. Нажмите на имя Крона.'},
      {cmd:'resolve:lair',text:'Зомби выжил. Перетащите его в логово или нажмите «В логово», чтобы снова напасть в другой ход. В логове помещаются три монстра.'},
      {cmd:'advance',text:'Зомби теперь в логове. В следующий ход откройте его карту в инвентаре, чтобы напасть снова. Сейчас нажмите «К локациям».'},
      {cmd:'place:0,-2',text:'Подземелье общее. Поставьте мост на плюс над Коридором.'},
      {cmd:'move:0,-1',text:'Шагните из Преддверия в Коридор. В хотсите вместо случайной встречи вы получите риск локации.'},
      {cmd:'advance',text:'Теперь у вас 3 риска. Крон сможет сыграть против вас более дорогую карту. Нажмите «Закончить подвиги», чтобы сохранить одну молнию для контратаки в чужой ход.'},
      {cmd:'finish:hand:0',text:'Перетащите «Исцеление» в сброс или нажмите «Сбросить» под картой. Игра пополнит руку до пяти карт и скроет её.'},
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
    return dialog('За мостом троллей',`<p>Девушка пропала в гробнице. Помогите Тейнин найти её и вернуться домой. Нажимайте на элементы в светлой рамке. Если видите стрелку, можно перетащить предмет по ней.</p>
      ${btn(`${start}:0`,`${icon('tower')} Начать поход`,'primary')}
      <p class="muted">В учебной партии карты и броски заданы заранее. Ваша партия не изменится.</p>
      <h3>Выбрать главу</h3>${chapters.map(({name,icon:symbol,topic},i)=>btn(`${start}:${i}`,`${icon(symbol,20)}<span class="copy"><strong>${i+1}. ${name}</strong><small>${topic}</small></span>${icon('arrow',16)}`,'lesson-topic row')).join('')}`);
  }
  function rollStrip(cmd,dice) {
    const group=(label,values)=>`<span role="img" aria-label="${label}: ${values.join(', ')}">${label}${values.map(n=>DiceFX.dieView(n)).join('')}</span>`;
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
    if (!animate) Sfx.fadeVoice();
    const actor=g.hero, hp=actor.hp, glory=actor.glory, ap=g.ap, pos=actor.pos;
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
      const ended=playAction(parts,animate);
      if (dice && parts[0]!=='strike' && i===at-1) tray=`<div class="lesson-dice">${rollStrip(parts[0],dice)}</div>`;
      delete g.onEvent;
      delete g.die;
      if (before) before.ended=ended;
    }
    if (redraw) renderTable(true);
    const delay=before?DiceFX.after(before):0;
    tour.tray=tray;
    tour.peek=false;
    show(resolve(story[at-1]?.open) || '');
    if (animate && actor===g.hero) {
      if (hp!==actor.hp) FX.animateHearts($('.identity .life'),hp,actor.hp,delay);
      FX.animatePoints('bolt',ap,g.ap);
      FX.animatePoints('star',glory,actor.glory,delay,pos!==actor.pos && actor.glory>glory ? $('.tile.current') : null);
    }
  }
  function dragPair(button) {
    if (button.matches('.slot')) return [$('.actions .preview'),button];
    if (button.matches('.tile.walk[data-act^="move:"]')) return [$(`.current .pawns [data-player="${g.turn}"]`),button];
    if (button.matches('.loot-card')) return [button,HandFX.inventoryTarget()];
    if (button.matches('.dice-choice')) return [button,$('.actions .versus')];
    if (button.matches('[data-act="resolve:lair"]')) return [$('.movable-monster'),button];
    if (button.matches('.quick')) {
      const card=button.closest('.card');
      const to=button.dataset.act.startsWith('finish:')?$('.pile-discard'):isRisk(card.dataset.id)?$('.targets .chosen'):HandFX.inventoryTarget();
      return [card,to];
    }
  }
  const shade=`<svg class="lesson-shade" width="100%" height="100%" aria-hidden="true">
    <defs>
      <mask id="lesson-mask"><rect width="100%" height="100%" fill="white"/><use href="#lesson-spots" fill="black"/></mask>
      <marker id="lesson-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 10 5 0 10 2 5Z" fill="#ffdc93"/></marker>
    </defs>
    <rect width="100%" height="100%" fill="#03060e9c" mask="url(#lesson-mask)"/>
    <g fill="none" stroke="#ffdc93" stroke-width="2"><g id="lesson-spots"><rect rx="9"/><rect rx="9"/></g></g>
    <path class="lesson-link" marker-end="url(#lesson-arrow)"/>
  </svg>`;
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
    tour.commands=commands(step);
    const listFirst=!view && tour.commands[0]?.startsWith('quest:') && $('.task-list').offsetWidth;
    const inventoryFirst=!view && tour.commands[0]?.startsWith('gearcard:') && !$('.racks').offsetWidth;
    if (listFirst) tour.commands=['tasks'];
    if (inventoryFirst) tour.commands=['inventory'];
    const text=listFirst?'Нажмите на свиток справа от портрета, чтобы открыть задания.':
      inventoryFirst?'Пояс теперь в инвентаре. Нажмите «Инвентарь» над картами, чтобы осмотреть его.':resolve(step.text,tour.choices[tour.at-1]);
    coach.innerHTML=`<section class="lesson" aria-label="Учебный поход">
      ${view?'':`<div class="dialog-head"><h2>${chapter.name}</h2>${btn('lesson:exit',icon('close',18),'',false,'Выйти из обучения')}</div>`}
      <div class="lesson-top">${nav('chapters',`${icon('book',15)} Главы`)}<span>Ход ${g.round} · Шаг ${step.n+1} из ${chapter.steps.length}</span></div>
      <div class="lesson-copy" aria-live="polite">${tour.tray}${text}</div>
      <div class="lesson-note" role="status"></div>
      ${step.finish?`<div class="lesson-actions">${nav('new','Новая игра','primary')}${step.next?nav('next',step.next,'secondary'):''}</div>`:''}
      <div class="lesson-nav">${tour.at?nav('back','Назад'):''}${view?nav('exit','Выйти'):''}${step.finish?'':nav('skip','Пропустить главу','skip-topic')}</div></section>
      ${view?'':shade}`;
    const root=view?modal:$('#table');
    for (const el of tour.targets || []) el.classList.remove('lesson-target');
    tour.targets=step.target?[...root.querySelectorAll(step.target)]:tour.commands.map(cmd=>{
      const selector=`[data-act="${cmd}"]`;
      return root.querySelector('.actions '+selector) || root.querySelector(selector);
    });
    if (tour.targets[0].matches('.kit-item')) tour.targets.push($('.kit-head .stats'));
    for (const el of tour.targets) el.classList.add('lesson-target');
    tour.pair=!view && tour.commands.length===1 ? dragPair(tour.targets[0]) : null;
    if (view) {
      // Keep both choices beside the instruction, even above a tall illustration.
      coach.after(...tour.targets.filter(el=>el.matches('#modal > .primary,#modal > .secondary')));
      modal.scrollTop=0;
      tour.targets[0].scrollIntoView({block:'nearest',behavior:'instant'});
    } else {
      position(true);
      FX.animate(coach.firstElementChild,[{opacity:.55},{opacity:1}],160);
    }
    const focus=step.finish?coach.querySelector('.lesson-actions button'):tour.targets[0];
    focus.focus({preventScroll:true});
  }
  // Choose a free strip on either side of the screen, including the space between the two controls.
  function dock(box,spots) {
    const gap=12, width=box.offsetWidth, sorted=spots.toSorted((a,b)=>a.top-b.top);
    let room=0, left=gap, top=gap;
    function fit(x,y,end) {
      if (end-y<=room) return;
      room=end-y;
      left=x;
      top=y;
    }
    for (const x of [gap,innerWidth-width-gap]) {
      let y=gap;
      for (const r of sorted) {
        if (r.right+gap<=x || x+width+gap<=r.left) continue;
        fit(x,y,r.top-gap);
        y=Math.max(y,r.bottom+gap);
      }
      fit(x,y,innerHeight-gap);
    }
    Object.assign(box.style,{left:left+'px',top:top+'px',maxHeight:room+'px'});
  }
  function connect(line,a,b,box) {
    if ([a,b].some(r=>r.right<=r.left || r.bottom<=r.top)) {
      line.removeAttribute('d');
      return;
    }
    const x=(a.left+a.right)/2, y=(a.top+a.bottom)/2;
    const dx=(b.left+b.right)/2-x, dy=(b.top+b.bottom)/2-y;
    const edge=r=>.5/Math.max(Math.abs(dx)/(r.right-r.left),Math.abs(dy)/(r.bottom-r.top));
    const start=edge(a), end=1-edge(b);
    let path=`M${x+dx*start} ${y+dy*start} L${x+dx*end} ${y+dy*end}`;
    if (Math.abs(dx)>=Math.abs(dy) && (end-start)*Math.abs(dx)<40) {
      const bend=Math.min(a.top,b.top)-44;
      path=`M${x} ${a.top} C${x} ${bend} ${x+dx} ${bend} ${x+dx} ${b.top}`;
    } else if ((end-start)*Math.abs(dy)<20 && Math.abs(dx)<Math.abs(dy) && Math.max(a.right,b.right)+40<innerWidth) {
      // A straight arrow would disappear between adjacent rooms.
      const bend=Math.max(a.right,b.right)+40;
      path=`M${a.right} ${y} C${bend} ${y} ${bend} ${y+dy} ${b.right} ${y+dy}`;
    } else if (box.top>Math.min(a.bottom,b.bottom) && box.bottom<Math.max(a.top,b.top)) {
      const side=box.left>innerWidth-box.right?box.left-7:box.right+7;
      const first=dy>0?a.bottom:a.top, last=dy>0?b.top:b.bottom;
      path=`M${x} ${first} Q${side} ${first} ${side} ${first+Math.sign(dy)*12} V${last-Math.sign(dy)*12} Q${side} ${last} ${x+dx} ${last}`;
    }
    line.setAttribute('d',path);
  }
  function position(scroll=false) {
    if (!tour || panel) return;
    const {targets,pair}=tour, target=targets[0], elements=pair || targets;
    const box=coach.firstElementChild, w=innerWidth, h=innerHeight;
    if (scroll) {
      const block=target.matches('.slot') || target.closest('.hand,.curtain')?'end':pair?'nearest':h>=760 && targets.length===1?'center':'start';
      elements[0].scrollIntoView({block,inline:'nearest',behavior:'instant'});
      elements[1]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    }
    const rings=coach.querySelectorAll('#lesson-spots rect');
    const spots=elements.map((el,i)=>{
      const r=el.getBoundingClientRect(), ring=rings[i];
      const left=Math.max(3,r.left-5), top=Math.max(3,r.top-5), right=Math.min(w-3,r.right+5), bottom=Math.min(h-3,r.bottom+5);
      ring.setAttribute('x',left);
      ring.setAttribute('y',top);
      ring.setAttribute('width',Math.max(0,right-left));
      ring.setAttribute('height',Math.max(0,bottom-top));
      return {left,top,right,bottom};
    });
    if (pair) {
      dock(box,spots);
      connect(coach.querySelector('.lesson-link'),spots[0],spots[1],box.getBoundingClientRect());
      return;
    }
    const left=Math.min(...spots.map(r=>r.left)), top=Math.min(...spots.map(r=>r.top));
    const right=Math.max(...spots.map(r=>r.right)), bottom=Math.max(...spots.map(r=>r.bottom));
    const gap=12, width=box.offsetWidth;
    const clamp=(n,max)=>Math.max(gap,Math.min(n,max-gap));
    const side=left>=width+gap*2 || w-right>=width+gap*2;
    const above=top>h-bottom;
    box.style.maxHeight=(side?h:above?top:h-bottom)-2*gap+'px';
    const height=box.offsetHeight;
    const x=target.closest('.tasks')?gap:side?(left>w-right?left-gap-width:right+gap):clamp((left+right-width)/2,w-width);
    const y=side?clamp((top+bottom-height)/2,h-height):above?top-gap-height:bottom+gap;
    box.style.left=clamp(x,w-width)+'px';
    box.style.top=clamp(y,h-height)+'px';
  }
  function help(message) {
    const note=coach.querySelector('.lesson-note');
    note.textContent=message || (tour.pair?'Перетащите по стрелке или нажмите, как указано выше.':'Нажмите на элемент в светлой рамке.');
    if (panel) modal.scrollTop=0;
    else position(true);
    note.scrollIntoView({block:'nearest'});
  }
  function start(origin,chapter) {
    tour={origin,live:g,choices:[],camera:{...camera},x:scrollX,y:scrollY,hand:$('.fan')?.scrollLeft,inventory:$('.racks')?.scrollLeft,rail:$('.rail')?.scrollTop};
    FX.dismissPopup(true);
    go(story.findIndex(step=>step.chapter===chapter));
  }
  function leave(action) {
    Sfx.fadeVoice();
    const saved=tour;
    tour=null;
    coach.remove();
    FX.dismissPopup(true);
    g=saved.live;
    panel='';
    Object.assign(camera,saved.camera);
    renderTable();
    if ($('.fan')) $('.fan').scrollLeft=saved.hand;
    if ($('.racks')) $('.racks').scrollLeft=saved.inventory;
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
    const [cmd,key]=action.split(':');
    if (cmd==='lesson') {
      switch (key) {
        case 'exit': return leave(origin);
        case 'chapters': return leave('tutorial:'+origin);
        case 'new': return leave('new');
        case 'back': return go(at-1);
        case 'skip': return step.chapter===chapters.length-1?leave(origin):go(at+chapters[step.chapter].steps.length-step.n);
        case 'next': return go(at+1);
      }
    }
    if (action==='new' && step.finish) return leave('new');
    if (cmd==='play' && action.endsWith('::'+g.targetIndex)) action=action.split('::')[0];
    const choice=allowed.indexOf(action);
    if (choice>=0 && action==='inventory') {
      HandFX.toggleInventory();
      return show('');
    }
    if (choice>=0 && action==='tasks') {
      tour.peek=true;
      return show('tasks');
    }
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
    if (step.finish) return help('Выберите продолжение в окне обучения.');
    if (cmd==='advance' && step.cmd==='skill') return help('Если закончить ход, девушка задержит вас на следующий ход. Попробуйте «Ускорение».');
    help();
  }
  function resize() {
    positionMap();
    if (tour && !panel && (!tour.targets[0].offsetWidth || tour.pair && !tour.pair[1].offsetWidth)) return show('');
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
