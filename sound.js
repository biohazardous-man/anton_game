'use strict';

const Sfx = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const voices = new Set();
  const random = (low,high) => low + Math.random() * (high-low);
  let ctx, master, room, noise, timer, volume = 0, ambient = false;

  function effect(name,output) {
    const now = ctx.currentTime;
    function pulse(delay,duration,level,from,to=from,wave='noise',attack=.002) {
      const start = now + delay, end = start + duration;
      const envelope = ctx.createGain();
      const gain = envelope.gain;
      gain.setValueAtTime(0,start);
      gain.linearRampToValueAtTime(level,start+attack);
      gain.exponentialRampToValueAtTime(level*.01,end);
      envelope.connect(output);

      let source, pitch;
      if (wave==='noise') {
        source = ctx.createBufferSource();
        source.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        pitch = filter.frequency;
        source.connect(filter).connect(envelope);
      } else {
        source = ctx.createOscillator();
        source.type = wave;
        pitch = source.frequency;
        source.connect(envelope);
      }
      pitch.setValueAtTime(from,start);
      pitch.exponentialRampToValueAtTime(to,end);
      voices.add(source);
      source.onended = () => voices.delete(source);
      if (wave==='noise') source.start(start,random(0,noise.duration-duration));
      else source.start(start);
      source.stop(end);
    }

    function knock(delay,level,hz) {
      pulse(delay,.04,level,hz*5,hz*2);
      pulse(delay,.07,level*.48,hz,hz*.7,'triangle');
    }

    switch (name) {
      case 'card':
        pulse(0,.15,.13,random(1800,2500),5500,'noise',.045);
        knock(.09,.06,310);
        break;
      case 'shuffle':
        for (let i=0;i<11;i++) pulse(i*.029,.068,random(.06,.13),3900,random(650,1700));
        knock(.34,.1,250);
        break;
      case 'dice':
        [0,.054,.092,.19,.26,.31,.405,.45].forEach((t,i) =>
          knock(t+random(0,.012),.19-i*.017,random(380,780)));
        break;
      case 'step':
        pulse(0,.14,.12,random(125,155),48,'triangle');
        pulse(.025,.16,.1,1150,400,'noise',.018);
        break;
      case 'door':
        pulse(0,.49,.075,115,68,'triangle',.065);
        for (let i=0;i<6;i++) pulse(i*.057,.13,.033,245+i*24,210+i*20,'triangle',.016);
        knock(.43,.16,145);
        break;
      case 'lock':
        knock(0,.12,1050);
        knock(.075,.17,470);
        pulse(.075,.14,.034,2250,2170,'sine');
        break;
      case 'hit':
        pulse(0,.11,.21,5200,550);
        pulse(0,.21,.15,185,48,'triangle');
        pulse(.006,.37,.056,1540,1480,'sine');
        pulse(.006,.22,.031,2420,2400,'sine');
        break;
      case 'magic':
        pulse(0,.42,.18,550,6200,'noise',.08);
        pulse(.025,.33,.06,260,1310,'sine',.055);
        pulse(.1,.45,.05,940,180,'triangle');
        break;
      case 'speed':
        pulse(0,.23,.22,4200,340,'noise',.065);
        pulse(.05,.17,.13,1800,280,'noise',.038);
        break;
      case 'heal':
        pulse(0,.65,.065,550,930,'sine',.12);
        pulse(.04,.69,.031,1105,1870,'sine',.16);
        break;
      case 'win':
        pulse(0,.9,.13,162,135,'triangle');
        pulse(0,.79,.16,900,5200,'noise',.19);
        for (let i=0;i<9;i++) {
          const hz = random(1300,2900);
          pulse(random(.09,.56),.48,.027,hz,hz*.995,'sine');
        }
        break;
      case 'torch':
        pulse(0,.32,.034,580,180);
        for (let i=0;i<3;i++) pulse(random(0,.18),random(.018,.056),random(.014,.046),3400,700);
        break;
      case 'drop': {
        const hz = random(620,880);
        pulse(0,.11,.022,hz,hz*2,'sine');
        pulse(.21,.17,.007,hz,hz*2,'sine');
        break;
      }
      case 'echo':
        for (let i=0;i<3;i++) pulse(i*.32,.8,.026/(i+1),143,90,'sine',.1);
        break;
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (!ambient || !volume || document.hidden || ctx.state!=='running') return;
    timer = setTimeout(() => {
      const n = Math.random();
      effect(n<.78?'torch':n<.94?'drop':'echo',room);
      schedule();
    },random(420,1650));
  }

  function sync() {
    if (!ctx) return;
    master.gain.value = document.hidden ? 0 : volume;
    room.gain.value = ambient ? 1 : 0;
    if (volume && !document.hidden) {
      // Some browsers require another gesture after an interruption.
      ctx.resume().catch(() => {});
    } else {
      for (const voice of voices) voice.stop();
      voices.clear();
      ctx.suspend().catch(() => {});
    }
    schedule();
  }

  function unlock() {
    if (!Audio || !volume || document.hidden || ctx?.state==='running') return;
    if (!ctx) {
      try { ctx = new Audio(); } catch { return; }
      master = ctx.createGain();
      master.connect(ctx.destination);
      room = ctx.createGain();
      room.connect(master);
      noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i] = random(-1,1);
      ctx.onstatechange = schedule;
    }
    sync();
  }

  document.addEventListener('visibilitychange',sync);
  for (const event of ['pointerdown','pointerup','keydown','keyup']) document.addEventListener(event,unlock,true);
  return {
    set(level,enabled) {
      volume = Math.max(0,Math.min(1,level));
      ambient = enabled;
      sync();
    },
    play(name) {
      if (ctx?.state==='running' && volume && !document.hidden) effect(name,master);
    }
  };
})();
