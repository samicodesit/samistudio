import { delay, lead, wordTimes } from './timing.mjs';

const $ = id => document.getElementById(id);
const canListen = !!window.AudioContext && !!window.AudioWorkletNode;
const canShare = canListen && !!navigator.mediaDevices?.getDisplayMedia &&
  !!navigator.mediaDevices.getSupportedConstraints().suppressLocalAudioPlayback;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let session, modelPromise, sound = true;

function drawWave() {
  const wave = $('wave');
  const count = Math.floor(wave.clientWidth / (innerWidth > 680 ? 7 : 6));
  const bars = [];
  for (let i = 0; i <= count; i++) {
    const x = i / count;
    const peak = (center, width) => Math.exp(-(((x - center) / width) ** 2));
    const energy = .15 * peak(.095,.023) + .42 * peak(.198,.04) + .19 * peak(.28,.023)
      + .53 * peak(.365,.033) + .48 * peak(.64,.035) + .24 * peak(.73,.022)
      + .36 * peak(.79,.03) + .18 * peak(.9,.021);
    const bar = document.createElement('i');
    bar.style.setProperty('--amp', .022 + energy * (.25 + .75 * Math.cos(i * 42.07 + Math.sin(i)) ** 2));
    bars.push(bar);
  }
  wave.replaceChildren(...bars);
}
new ResizeObserver(drawWave).observe($('wave'));
drawWave();

$('info').onclick = () => {
  $('help').showModal();
  $('help').scrollTop = 0;
};
$('close').onclick = () => $('help').close();
$('help').onclick = e => {
  if (e.target !== $('help')) return;
  const r = e.target.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
};
$('sound').onclick = () => {
  sound = !sound;
  $('sound').setAttribute('aria-pressed', sound);
  $('sound').querySelector('span').textContent = sound ? 'Sound on' : 'Sound off';
  if (session?.bell) session.bell.gain.value = +sound;
  if (!session) reset();
};

function say(title, description, note) {
  $('heading').textContent = title;
  $('description').textContent = description;
  $('note').textContent = note;
}
function controls(active) {
  $('listen').hidden = active || !canListen;
  $('demo').hidden = active;
  $('sound').hidden = !window.AudioContext;
  $('file').hidden = active || !canShare;
  $('private').hidden = !active && canShare;
  $('stop').hidden = !active;
}
function reset(message) {
  const s = session;
  session = null;
  if (s) {
    cancelAnimationFrame(s.frame);
    clearTimeout(s.finish);
    s.stream?.getTracks().forEach(track => track.stop());
    s.recognizer?.remove();
    s.ctx?.close?.();
    if (s.player) {
      s.player.pause();
      s.player.removeAttribute('src');
      s.player.load();
      if (s.url) URL.revokeObjectURL(s.url);
    }
    if ($('stop').matches(':focus-visible')) {
      controls(false);
      s.trigger.focus({preventScroll:true});
    }
  }
  $('instrument').classList.remove('alert');
  $('clock').textContent = '';
  $('progress').style.strokeDashoffset = '';
  $('wave').style.transform = '';
  controls(false);
  say('Trump says “crypto”', 'Get a heads-up five seconds before you hear it.',
    message || (canShare ? 'Plays on a 9-second delay' : 'For live tabs, use desktop Chrome or Edge'));
  document.title = 'Headstart | Trump says “crypto”';
}
function getModel() {
  if (!modelPromise) modelPromise = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    const timer = setTimeout(reject, 120000);
    script.src = '/headstart/vosk.js';
    script.onerror = reject;
    script.onload = () => {
      Vosk.createModel(location.origin + '/headstart/english.tar.gz', -2)
        .then(m => { clearTimeout(timer); resolve(m); },reject);
    };
    document.head.append(script);
  }).catch(() => {
    modelPromise = null;
    throw new Error('Couldn’t load the speech model. Check your connection and retry.');
  });
  return modelPromise;
}

function schedule(s, at) {
  const { ctx } = s;
  if (at <= ctx.currentTime) return;
  s.cues.push(at);
  const start = Math.max(ctx.currentTime, at - lead);
  for (const [offset, frequency] of [[0, 880], [.105, 1174.66]]) {
    const tone = ctx.createOscillator(), envelope = ctx.createGain();
    const t = start + offset;
    tone.frequency.value = frequency;
    envelope.gain.setValueAtTime(0,t);
    envelope.gain.linearRampToValueAtTime(.12,t+.009);
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.48);
    tone.connect(envelope).connect(s.bell);
    tone.start(t);
    tone.stop(t+.5);
  }
}

function display(s) {
  const now = s.ctx.currentTime;
  const left = s.cues[0] - now;
  const alert = left <= lead;
  const count = left > 0 ? Math.ceil(left) : '';
  let title = 'Listening', description = 'Waiting for “crypto” in the audio.';
  if (alert) {
    title = left > 0 ? '“Crypto” coming up' : '“Crypto”';
    description = left > 0 ? 'You’ll hear it in ' + count + (count === 1 ? ' second.' : ' seconds.') : 'There it is.';
    if (left < -.85 || (left <= 0 && s.cues[1] - now < lead)) s.cues.shift();
  } else if (s.demo) {
    title = 'Playing demo';
    description = 'Listen for the word “crypto”.';
  } else if (now < s.ready) {
    title = 'Listening';
    description = 'Playback starts in ' + Math.ceil(s.ready - now) + 's.';
  } else if (now - s.lastAudio > 6 && !s.finish) {
    description = 'No sound yet. Make sure the speech is playing.';
  }
  if ($('description').textContent !== description || $('heading').textContent !== title) {
    say(title, description, s.demo ? 'White House Digital Assets Summit, March 2025' : 'Playing on a 9-second delay');
    document.title = title + ' | Headstart';
  }
  $('instrument').classList.toggle('alert', alert && left > 0);
  const reading = alert ? count : '';
  if ($('clock').textContent !== String(reading)) $('clock').textContent = reading;
  $('progress').style.strokeDashoffset = alert ? 1 - Math.max(0, reduced.matches ? count : left) / lead : .916667;
  if (!s.analyser) {
    s.frame = requestAnimationFrame(() => display(s));
    return;
  }
  s.analyser.getFloatTimeDomainData(s.buffer);
  const volume = s.buffer.reduce((max,v) => Math.max(max, Math.abs(v)), 0);
  if (volume > .001) s.lastAudio = now;
  if (!reduced.matches) $('wave').style.transform = 'scaleY(' + (.4 + Math.min(1.15,volume*4)) + ')';
  s.frame = requestAnimationFrame(() => display(s));
}

function listen(s, model, input) {
  const { ctx } = s;
  const tap = new AudioWorkletNode(ctx,'listener',{ channelCount:1, channelCountMode:'explicit' });
  const rec = s.recognizer = new model.KaldiRecognizer(ctx.sampleRate);
  rec.setWords(true);
  let origin, last = -Infinity;
  rec.on('result', ({ result }) => {
    if (s !== session) return;
    for (const time of wordTimes(result.result || [], last)) {
      last = time;
      schedule(s, origin + time + delay);
    }
  });
  rec.on('error', () => { if (s === session) reset('Speech recognition stopped. Try again.'); });
  tap.port.onmessage = ({ data }) => {
    if (s !== session) return;
    if ('start' in data) {
      origin = data.start;
      s.ready = origin + delay;
    } else {
      rec.acceptWaveformFloat(data.samples,ctx.sampleRate);
      rec.retrieveFinalResult();
    }
  };
  // Keep the tap active through an output of silence, including after a file ends.
  const mixer = ctx.createGain();
  const silent = ctx.createConstantSource();
  silent.offset.value = 0;
  silent.connect(mixer);
  silent.start();
  input.connect(mixer);
  mixer.connect(tap).connect(ctx.destination);
  const delayed = ctx.createDelay(delay + 1);
  delayed.delayTime.value = delay;
  mixer.connect(delayed).connect(s.analyser);
  s.ready = ctx.currentTime + delay;
}

async function begin(kind, file) {
  if (session) return;
  const trigger = document.activeElement;
  const keyboard = trigger.matches(':focus-visible');
  const s = session = { demo:kind === 'demo', cues:[], trigger, lastAudio:0 };
  controls(true);
  if (keyboard) $('stop').focus({preventScroll:true});
  try {
    if (!window.AudioContext && s.demo) {
      s.player = new Audio('/headstart/summit.wav');
      s.ctx = s.player;
      s.cues.push(9.79);
      s.player.onended = () => { if (s === session) reset(); };
      await s.player.play();
      if (s === session) display(s);
      return;
    }
    const ctx = s.ctx = new AudioContext();
    const resume = ctx.resume();
    s.bell = ctx.createGain();
    s.bell.gain.value = +sound;
    s.bell.connect(ctx.destination);
    s.analyser = ctx.createAnalyser();
    s.analyser.fftSize = 512;
    s.buffer = new Float32Array(512);
    s.analyser.connect(ctx.destination);
    if (s.demo) {
      say('Loading demo','Getting the clip ready…','');
      const response = await fetch('/headstart/summit.wav');
      const clip = await ctx.decodeAudioData(await response.arrayBuffer());
      await resume;
      if (s !== session) return;
      const source = ctx.createBufferSource();
      source.buffer = clip;
      source.connect(s.analyser);
      const start = ctx.currentTime + .05;
      schedule(s, start + 9.79);
      source.onended = () => { if (s === session) reset(); };
      source.start(start);
    } else {
      if (kind === 'tab') {
        say('Choose a tab','Select the speech and turn on tab audio.','');
        const stream = await navigator.mediaDevices.getDisplayMedia({
          audio:{ suppressLocalAudioPlayback:true, echoCancellation:false, noiseSuppression:false, autoGainControl:false },
          video:{displaySurface:'browser',frameRate:1}, selfBrowserSurface:'exclude', systemAudio:'exclude',
          monitorTypeSurfaces:'exclude', surfaceSwitching:'exclude'
        });
        if (s !== session) return stream.getTracks().forEach(t => t.stop());
        s.stream = stream;
        if (!stream.getAudioTracks().length || stream.getVideoTracks()[0].getSettings().displaySurface !== 'browser')
          return reset('Choose a browser tab and enable tab audio.');
        if (stream.getAudioTracks()[0].getSettings().suppressLocalAudioPlayback === false)
          return reset('This browser can’t delay tab audio. Try opening a recording.');
        stream.getVideoTracks()[0].enabled = false;
        for (const track of stream.getTracks()) track.onended = () => { if (s === session) reset(); };
      } else {
        s.url = URL.createObjectURL(file);
        s.player = new Audio(s.url);
        // Unlock playback during the file selection gesture on mobile Safari.
        s.player.play().catch(() => {});
        s.player.pause();
        s.player.onerror = () => { if (s === session) reset('Can’t play this file. Try an MP3 or WAV recording.'); };
        s.player.onended = () => {
          s.finish = setTimeout(() => { if (s === session) reset('Recording finished'); }, delay*1000 + 300);
        };
      }
      say('Getting ready',s.player ? 'Loading speech recognition on this device.' : 'Wait for “Listening” before starting the speech.','First download is 41 MB');
      const [model] = await Promise.all([getModel(),ctx.audioWorklet.addModule('/headstart/listener.js'),resume]);
      if (s !== session) return;
      const input = s.player ? ctx.createMediaElementSource(s.player) : ctx.createMediaStreamSource(s.stream);
      listen(s,model,input);
      if (s.player) await s.player.play();
    }
    if (s === session) display(s);
  } catch (error) {
    if (s !== session) return;
    if (error.name === 'NotAllowedError' && kind === 'tab') return reset('Tab sharing cancelled. Choose a tab to try again.');
    reset(error.message?.startsWith('Couldn’t load') ? error.message : 'Playback couldn’t start. Try again in Chrome or Edge.');
  }
}
$('picker').onchange = () => {
  const file = $('picker').files[0];
  $('picker').value = '';
  if (file) begin('file',file);
};
$('file').onclick = () => $('picker').click();
if (!canShare) $('listen').querySelector('span').textContent = 'Open a file';
$('listen').onclick = () => canShare ? begin('tab') : $('picker').click();
$('demo').onclick = () => begin('demo');
$('stop').onclick = () => reset();
window.addEventListener('pagehide', () => reset());
reset();
