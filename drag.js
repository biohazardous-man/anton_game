'use strict';

// A drop uses the same action as a click. No turn state changes during a gesture.
const TableDrag=(()=>{
  const root=document.documentElement;
  const tip=document.createElement('div');
  tip.className='table-tip';
  tip.setAttribute('role','tooltip');
  let pointer, frame, hoverTimer, hover;
  function hideTip() {
    clearTimeout(hoverTimer);
    hover=null;
    tip.remove();
  }
  function hint(text,x,y) {
    if (!text) return hideTip();
    if (text!==tip.textContent) tip.textContent=text;
    if (!tip.isConnected) (modal.open?modal:document.body).append(tip);
    tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,x+15))+'px';
    tip.style.top=Math.max(6,y+tip.offsetHeight+32<innerHeight?y+22:y-tip.offsetHeight-16)+'px';
  }
  function tooltip(e) {
    if (e.pointerType==='touch' || Tutorial.active) return;
    const el=e.target.closest('.pawns img,.party-bar [data-player],.tile[data-pos],.quest,[data-tip],.edge,.preview');
    if (!el || el.closest('.card,button[data-act^="quest:"]')) return hideTip();
    if (el===hover) {
      if (tip.isConnected) hint(tip.textContent,e.clientX,e.clientY);
      return;
    }
    hideTip();
    hover=el;
    hoverTimer=setTimeout(()=>{
      if (!el.isConnected) return;
      const p=g.players[el.dataset.player];
      let label=el.title || el.dataset.tip || el.getAttribute('aria-label');
      if (p) label=`${heroes[p.id].name} · ${p.hp} здоровья${g.solo?'':` · ${p.risk} риска`}`;
      else if (el.dataset.pos) label=BoardFX.route(el.dataset.pos);
      else if (el.matches('.preview')) label=rooms[g.nextTile].text;
      else if (el.matches('.identity')) label=heroes[g.hero.id].description;
      if (label) hint(label,e.clientX,e.clientY);
    },260);
  }
  function targets(d) {
    const zones=new Map();
    function add(el,action,label,reason='') {
      zones.set(el,{action:reason?'':action,label:reason||label});
      el.classList.add(reason?'drop-no':'drop-ok');
    }
    const all=selector=>document.querySelectorAll(selector);
    if (d.kind==='room') {
      d.message='Перетащите локацию на клетку с плюсом.';
      for (const slot of all('#board .slot')) add(slot,slot.dataset.act,'Разместить локацию');
    } else if (d.kind==='pawn') {
      d.message=g.hero.down?'Сначала поднимитесь.':!g.ap?'Не осталось действий.':'Нужна соседняя комната с открытым проходом.';
      for (const tile of all('#board .tile[data-pos]')) {
        const pos=tile.dataset.pos;
        if (pos===g.hero.pos) continue;
        add(tile,tile.dataset.act,BoardFX.route(pos),g.canMove(pos)?'':d.message);
      }
    } else if (d.kind==='loot') {
      d.message=modal.open?'Перетащите предмет на портрет героя.':'Перетащите предмет в инвентарь или на портрет героя.';
      add(d.source.closest('.actions,dialog').querySelector('.versus > div:last-child'),d.source.dataset.act,'Надеть предмет');
      if (!modal.open) add($('.inventory'),d.source.dataset.act,'Надеть предмет');
    } else if (d.kind==='monster') {
      d.message='Выберите, куда отправить монстра.';
      for (const el of d.source.closest('.actions,dialog').querySelectorAll('[data-act^="resolve"]')) add(el,el.dataset.act,el.textContent);
      if (!modal.open && $('.actions [data-act="resolve:lair"]')) add($('.inventory'),'resolve:lair','В логово');
    } else {
      const i=+d.source.dataset.index, id=g.hero.hand[i], c=adventures[id];
      const play=`play:hand:${i}`;
      const lock=g.restriction(id);
      const choices=g.choices(id);
      d.message=g.phase==='draw'&&!g.solo?'Перетащите карту в сброс.':lock || (isRisk(id)?'Выберите соперника.':'Выберите подходящую цель карты.');
      for (const el of all('.fan .card')) {
        if (el!==d.source) add(el,`sort:${i}:${el.dataset.index}`,'Переместить карту в руке');
      }
      for (const el of all('.pile-discard')) add(el,`finish:hand:${i}`,'Сбросить и закончить ход',g.discardLimit('hand',i));
      if (isRisk(id) || id==='a5') {
        for (const el of all('.pawns img[data-player],.party-bar [data-player],.targets button[data-act^="target:"]')) {
          const j=+(el.dataset.player??el.dataset.act.split(':')[1]), p=g.players[j];
          const why=id==='a5'?lock || (!choices.includes(p.id)?'Выберите героя в другой комнате.':''):g.restriction(id,-1,p);
          add(el,id==='a5'?`${play}:${p.id}`:`${play}::${j}`,`${heroes[p.id].name} · ${g.price(id,p)} ${isRisk(id)?'риска':'славы'}`,why);
        }
      } else if (id==='a57') {
        for (const el of all('#board .tile[data-pos]')) {
          const pos=el.dataset.pos;
          add(el,`${play}:${pos}`,rooms[g.board[pos]].name,lock||(!choices.includes(pos)?'Локация вне досягаемости.':''));
        }
      } else {
        const action=choices?(choices.length===1?`${play}:${choices[0]}`:`hand:${i}`):play;
        for (const el of all(`.identity,.inventory,.pawns img[data-player="${g.turn}"],.party-bar [data-player="${g.turn}"]`)) {
          add(el,action,`${c.name} · ${c.cost} славы`,lock);
        }
      }
    }
    return zones;
  }
  function start(d) {
    HandFX.hide();
    root.classList.add('dragging');
    d.bounds=d.source.getBoundingClientRect();
    d.zones=targets(d);
    d.ghost=d.source.cloneNode(true);
    const scale=Math.min(1,150/d.bounds.width);
    d.ghost.removeAttribute('data-act');
    d.ghost.setAttribute('aria-hidden','true');
    d.ghost.classList.add('drag-copy','drag-'+d.kind);
    d.w=d.bounds.width*scale; d.h=d.bounds.height*scale;
    Object.assign(d.ghost.style,{width:d.w+'px',height:d.h+'px'});
    (modal.open?modal:document.body).append(d.ghost);
    d.source.classList.add('drag-source');
  }
  function aim(d,x,y) {
    let el=document.elementFromPoint(x,y);
    while (el && !d.zones.has(el)) el=el.parentElement;
    if (!el && d.kind==='room') {
      for (const slot of d.zones.keys()) {
        const box=slot.getBoundingClientRect();
        if (x>box.left-9 && x<box.right+9 && y>box.top-9 && y<box.bottom+9) {el=slot;break;}
      }
    }
    const zone=d.zones.get(el);
    if (d.over!==el) {
      d.over?.classList.remove('drop-here');
      d.over=el;
      if (zone?.action) el.classList.add('drop-here');
      if (d.kind==='pawn') BoardFX.highlight(el?.dataset.pos||null);
    }
    if (el && d.kind==='room') {
      const rect=el.getBoundingClientRect();
      x=rect.left+rect.width/2; y=rect.top+rect.height/2;
      d.ghost.style.width=rect.width+'px'; d.ghost.style.height=rect.height+'px';
    } else {
      d.ghost.style.width=d.w+'px'; d.ghost.style.height=d.h+'px';
    }
    d.ghost.style.left=x+'px'; d.ghost.style.top=y+'px';
    if (zone) hint(zone.label,x,y); else hideTip();
    return zone;
  }
  function autoScroll() {
    const d=pointer;
    if (!d?.ghost) return;
    const scroller=modal.open?modal:document.scrollingElement;
    const {top,bottom}=modal.open?modal.getBoundingClientRect():{top:0,bottom:innerHeight};
    const by=d.y<top+32?-9:d.y>bottom-32?9:0;
    const fan=d.source.parentElement;
    let dx=0;
    if (d.kind==='card' && fan.scrollWidth>fan.clientWidth) {
      const box=fan.getBoundingClientRect();
      if (d.y>=box.top && d.y<=box.bottom) dx=d.x<box.left+24?-7:d.x>box.right-24?7:0;
    }
    if (by) scroller.scrollTop+=by;
    if (dx) fan.scrollLeft+=dx;
    if (by || dx) aim(d,d.x,d.y);
    frame=requestAnimationFrame(autoScroll);
  }
  function down(e) {
    if (!e.isPrimary || e.button!==0 || pointer) return;
    hideTip(); moved=false;
    $('#notice').hidden=true;
    const source=e.target.closest('.fan .card,.actions .preview,#board .pawns img,.movable-monster,.loot-card:enabled');
    const board=e.target.closest('#board');
    let kind;
    if (source?.matches('.card')) kind='card';
    else if (source?.matches('.preview')) kind='room';
    else if (source?.matches('.movable-monster')) kind='monster';
    else if (source?.matches('.loot-card')) kind='loot';
    else if (source && +source.dataset.player===g.turn && g.phase==='act') kind='pawn';
    else if (board && !Tutorial.active && !e.target.closest('.controls')) kind='pan';
    else return;
    const d=pointer={source:source||board,kind,id:e.pointerId,x0:e.clientX,y0:e.clientY,left:camera.x,top:camera.y};
    if (kind==='card') {
      d.scroll=source.parentElement.scrollLeft;
      d.hold=setTimeout(()=>{d.held=true; moved=true; HandFX.inspect(source,true);},420);
    }
  }
  function move(e) {
    const d=pointer;
    if (!d) return tooltip(e);
    if (d.id!==e.pointerId) return;
    const dx=e.clientX-d.x0, dy=e.clientY-d.y0;
    if (!d.started) {
      if (Math.abs(dx)+Math.abs(dy)<7) return;
      clearTimeout(d.hold);
      if (!d.source.isConnected) return cancel();
      d.started=moved=true;
      d.source.setPointerCapture(e.pointerId);
      if (d.kind==='card' && !d.held && e.pointerType==='touch' && Math.abs(dx)>Math.abs(dy)*3 &&
          d.source.parentElement.scrollWidth>d.source.parentElement.clientWidth && !d.source.querySelector('.lesson-target')) d.kind='swipe';
      if (d.kind!=='pan' && d.kind!=='swipe') {
        start(d);
        // The tutorial already brings both ends of the drag into view.
        if (!Tutorial.active) frame=requestAnimationFrame(autoScroll);
      }
    }
    if (d.kind==='pan') {
      camera.x=d.left+dx; camera.y=d.top+dy; positionMap();
    } else if (d.kind==='swipe') d.source.parentElement.scrollLeft=d.scroll-dx;
    else aim(d,d.x=e.clientX,d.y=e.clientY);
  }
  function end(e) {
    const d=pointer;
    if (!d || e && d.id!==e.pointerId) return;
    pointer=null;
    clearTimeout(d.hold);cancelAnimationFrame(frame);
    if (d.held) HandFX.hide();
    if (!d.ghost) return;
    const target=e && aim(d,e.clientX,e.clientY);
    d.source.classList.remove('drag-source');
    root.classList.remove('dragging');
    for (const el of d.zones.keys()) el.classList.remove('drop-ok','drop-no','drop-here');
    if (d.kind==='pawn') BoardFX.highlight(null);
    hideTip();
    if (target?.action && d.source.isConnected) {
      d.ghost.remove();
      act(target.action);
    } else {
      const box=d.source.getBoundingClientRect();
      const anim=FX.animate(d.ghost,[{},{left:box.left+box.width/2+'px',top:box.top+box.height/2+'px',opacity:.1}],190);
      if (anim) anim.onfinish=()=>d.ghost.remove(); else d.ghost.remove();
      if (e) {
        if (modal.open) { hint(target?.label||d.message,e.clientX,e.clientY); hoverTimer=setTimeout(hideTip,1600); }
        else toast(target?.label||d.message);
      }
    }
  }
  function cancel() { end(null); hideTip(); }
  document.addEventListener('pointerdown',down);
  document.addEventListener('pointermove',move);
  document.addEventListener('pointerup',end);
  document.addEventListener('pointercancel',cancel);
  document.addEventListener('pointerleave',hideTip);
  document.addEventListener('keydown',e=>{if (e.key==='Escape' && pointer) {e.preventDefault();cancel();}});
  document.addEventListener('contextmenu',e=>{if (pointer) e.preventDefault();});
  window.addEventListener('blur',cancel);
  return {hideTip};
})();
