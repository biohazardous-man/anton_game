'use strict';

const Sfx = (() => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const soundtrack = document.getElementById('soundtrack');
  const voices = new Set();
  const random = (low,high) => low + Math.random() * (high-low);
  const lines = {a50:['a50-m','a50-f'],a51:'a51',a52:'a52',a53:'a53',a54:'a54'};
  let ctx, master, noise, speech, volume = 0, music = 0;

  function fadeVoice() {
    const line = speech;
    speech = null;
    // A response that arrives after the battle closes must not start playback.
    if (!line?.source) return;
    const now = ctx.currentTime, end = now + .16;
    line.gain.setValueAtTime(line.gain.value,now);
    line.gain.linearRampToValueAtTime(0,end);
    line.source.stop(end);
  }

  async function narrate(line,file) {
    try {
      const response = await fetch(`voice/${file}.mp3`);
      if (!response.ok) throw new Error(`Voice ${file}: HTTP ${response.status}`);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      if (speech!==line) return;
      const source = line.source = ctx.createBufferSource(), gain = ctx.createGain();
      line.gain = gain.gain;
      source.buffer = buffer;
      source.connect(gain).connect(master);
      voices.add(source);
      await new Promise(resolve=>{
        source.onended = resolve;
        source.start();
      });
    } catch (error) {
      console.warn('Не удалось воспроизвести реплику.',error);
    } finally {
      if (line.source) voices.delete(line.source);
      if (speech===line) speech = null;
    }
  }

  function speak(id,hero) {
    const file = lines[id];
    if (!file || !ctx || !volume || document.hidden) return;
    fadeVoice();
    speech = {};
    return narrate(speech,Array.isArray(file)?file[heroes[hero].female?1:0]:file);
  }

  function effect(name) {
    const now = ctx.currentTime;
    function pulse(delay,duration,level,from,to=from,wave='noise',attack=.002) {
      const start = now + delay, end = start + duration;
      const envelope = ctx.createGain();
      const gain = envelope.gain;
      gain.setValueAtTime(0,start);
      gain.linearRampToValueAtTime(level,start+attack);
      gain.exponentialRampToValueAtTime(level*.01,end);
      envelope.connect(master);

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
    }
  }

  function playMusic() {
    if (!music || !soundtrack.paused || soundtrack.error) return;
    soundtrack.play().catch(error=>{
      // A pause can interrupt loading. A touch may not unlock audio until pointerup.
      if (error.name!=='AbortError' && error.name!=='NotAllowedError') console.warn(error);
    });
  }

  function sync() {
    if (!ctx) return;
    master.gain.value = document.hidden ? 0 : volume;
    soundtrack.volume = music*volume;
    if (document.hidden || !volume || !music) soundtrack.pause();
    else playMusic();
    if (volume && !document.hidden) {
      // Some browsers require another gesture after an interruption.
      ctx.resume().catch(() => {});
    } else {
      fadeVoice();
      for (const voice of voices) voice.stop();
      voices.clear();
      ctx.suspend().catch(() => {});
    }
  }

  function unlock() {
    if (!Audio || !volume || document.hidden) return;
    if (ctx?.state==='running') return playMusic();
    if (!ctx) {
      try { ctx = new Audio(); } catch { return; }
      master = ctx.createGain();
      master.connect(ctx.destination);
      noise = ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i=0;i<data.length;i++) data[i] = random(-1,1);
    }
    sync();
  }

  document.addEventListener('visibilitychange',sync);
  for (const event of ['pointerdown','pointerup','keydown','keyup']) document.addEventListener(event,unlock,true);
  return {
    speak,fadeVoice,
    set(level,musicLevel) {
      volume = Math.max(0,Math.min(1,level));
      music = Math.max(0,Math.min(1,musicLevel));
      sync();
    },
    play(name) {
      if (ctx?.state==='running' && volume && !document.hidden) effect(name);
    }
  };
})();
