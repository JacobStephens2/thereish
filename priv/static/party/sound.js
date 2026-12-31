// All the sound is made here, in the browser: no files, no licences, no wait.
// A game's music is a small score (see games/README.md); effects have names.
let ctx, master, musicBus, playing = null, muted = false
const hz = n => 440 * 2 ** ((n - 69) / 12)

export function wake() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AC) return
    ctx = new AC()
    master = ctx.createGain(); master.gain.value = muted ? 0 : .8
    const squash = ctx.createDynamicsCompressor()
    master.connect(squash).connect(ctx.destination)
    musicBus = ctx.createGain(); musicBus.gain.value = .32; musicBus.connect(master)
  }
  if (ctx.state === 'suspended') ctx.resume()
  if (wanted) music(wanted)
}
export const mute = v => { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : .8, ctx.currentTime, .02) }
export const isMuted = () => muted
// A screen nobody can see should not play music.
globalThis.document?.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume() })

function tone(at, f, len, {type = 'triangle', gain = .3, to = null, attack = .005, bus = master, cut = 0} = {}) {
  const o = ctx.createOscillator(), a = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f, at)
  if (to) o.frequency.exponentialRampToValueAtTime(to, at + len)
  a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(gain, at + attack)
  a.gain.exponentialRampToValueAtTime(.0008, at + len)
  let end = o.connect(a)
  if (cut) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = cut; end = a.connect(f2) }
  end.connect(bus); o.start(at); o.stop(at + len + .05)
}
let noiseBuf
function hiss(at, len, {gain = .2, freq = 2000, q = 1, to = null, type = 'bandpass', bus = master} = {}) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain()
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, at)
  if (to) f.frequency.exponentialRampToValueAtTime(to, at + len)
  a.gain.setValueAtTime(gain, at); a.gain.exponentialRampToValueAtTime(.0008, at + len)
  s.connect(f).connect(a).connect(bus); s.start(at); s.stop(at + len + .05)
}

const FX = {
  pop: t => tone(t, 420, .09, {type: 'sine', to: 900, gain: .35}),
  tick: t => tone(t, 1300, .035, {type: 'square', gain: .08}),
  join: t => { tone(t, hz(67), .12); tone(t + .09, hz(74), .22) },
  whoosh: t => hiss(t, .4, {freq: 400, to: 3500, gain: .25, q: .8}),
  thunk: t => { tone(t, 170, .16, {type: 'sine', to: 60, gain: .7}); hiss(t, .05, {freq: 1800, gain: .3}) },
  drum: t => { for (let i = 0; i < 22; i++) hiss(t + i * .055, .06, {freq: 260, q: .7, gain: .08 + i * .012}) },
  boom: t => { tone(t, 110, .9, {type: 'sine', to: 32, gain: .9}); hiss(t, .5, {freq: 500, to: 80, gain: .4}) },
  tada: t => [60, 64, 67, 72].forEach((n, i) => tone(t + i * .07, hz(n), .7, {type: 'sawtooth', gain: .13, cut: 2600})),
  win: t => [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => tone(t + i * .09, hz(n), .8, {type: 'sawtooth', gain: .12, cut: 3200})),
  aww: t => [64, 63, 62, 61].forEach((n, i) => tone(t + i * .2, hz(n), i === 3 ? .7 : .22, {type: 'sawtooth', gain: .13, cut: 1200})),
  buzz: t => tone(t, 110, .45, {type: 'sawtooth', gain: .28, cut: 900}),
  honk: t => { tone(t, 330, .12, {type: 'square', gain: .16, cut: 1500}); tone(t + .14, 262, .28, {type: 'square', gain: .16, cut: 1500}) },
  gavel: t => { for (const d of [0, .22]) { tone(t + d, 230, .09, {type: 'square', to: 120, gain: .4, cut: 1400}); hiss(t + d, .04, {freq: 1200, gain: .4}) } },
  knock: t => { for (const d of [0, .2, .4]) tone(t + d, 140, .1, {type: 'sine', to: 80, gain: .8}) },
  creak: t => tone(t, 180, .5, {type: 'sawtooth', to: 260, gain: .08, cut: 700, attack: .1}),
  bell: t => { tone(t, 1046, 1.4, {type: 'sine', gain: .25}); tone(t, 2637, .8, {type: 'sine', gain: .08}) },
  teletype: t => { for (let i = 0; i < 14; i++) hiss(t + i * .06 + (i % 3) * .01, .025, {freq: 2600, gain: .22, q: 2}) },
  splat: t => { hiss(t, .18, {freq: 900, to: 200, gain: .5, q: .6}); tone(t, 200, .2, {type: 'sine', to: 70, gain: .4}) },
  laugh: t => { for (let i = 0; i < 5; i++) tone(t + i * .13, 520 - i * 35, .1, {type: 'triangle', to: 380 - i * 30, gain: .22}) },
  ghost: t => tone(t, 330, 1.6, {type: 'sine', to: 440, gain: .16, attack: .5}),
  siren: t => { for (let i = 0; i < 3; i++) { tone(t + i * .36, 520, .2, {type: 'sawtooth', to: 940, gain: .16, cut: 2400, attack: .02}); tone(t + i * .36 + .18, 940, .2, {type: 'sawtooth', to: 520, gain: .16, cut: 2400, attack: .02}) } },
  glint: t => tone(t, 1320, .5, {type: 'sine', gain: .14, to: 1360}),
  urgent: t => { tone(t, 880, .08, {type: 'square', gain: .1}); tone(t + .14, 880, .08, {type: 'square', gain: .1}) },
}
// A newsreader heard through a wall: a buzz pushed through two vowel shapes,
// one syllable to a word. "anchor7" is a seven word phrase, .3 s a word;
// "anchorloud3" is a three word answer, given all the gravity there is.
const VOWELS = [[700, 1150], [450, 1900], [320, 2300], [520, 900], [380, 1500]]
function babble(t, words, loud) {
  for (let i = 0; i < words; i++) {
    const at = t + i * .3, end = i === words - 1, o = ctx.createOscillator(), mix = ctx.createGain(), len = loud || end ? .27 : .15 + (i * 7 % 4) * .025
    const f = loud ? (end ? 92 : 124) : 108 + (i * 5 + words * 3) % 7 * 5 - i / words * 16
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.06, at); o.frequency.exponentialRampToValueAtTime(f * (end ? .78 : .96), at + len)
    mix.gain.setValueAtTime(0, at); mix.gain.linearRampToValueAtTime(loud ? 1.5 : 1, at + .025); mix.gain.setValueAtTime(loud ? 1.5 : 1, at + len * .6); mix.gain.linearRampToValueAtTime(0, at + len)
    for (const [k, freq] of VOWELS[(i * 3 + words) % VOWELS.length].entries()) {
      const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 5; b.frequency.setValueAtTime(freq * .8, at); b.frequency.linearRampToValueAtTime(freq, at + .06)
      const g = ctx.createGain(); g.gain.value = k ? .5 : .9
      o.connect(b).connect(g).connect(mix)
    }
    mix.connect(master); o.start(at); o.stop(at + len + .03)
    if ((i + words) % 3 === 0) hiss(at - (i ? .03 : 0), .04, {freq: 4200, gain: .05})
  }
}
for (let n = 1; n <= 20; n++) { FX['anchor' + n] = t => babble(t, n); FX['anchorloud' + n] = t => babble(t, n, true) }
export const fxNames = Object.keys(FX)
export const sfx = name => { if (ctx && ctx.state === 'running' && FX[name]) FX[name](ctx.currentTime + .01) }

// A score: {bpm, swing?, voices: [{type, gain, cut, len, notes: '60 . 64 .'}], drums: {kick: 'x...', hat: '..x.', snare: '....x...'}}
// One character or number is a sixteenth note; every part loops at its own length.
let wanted = null
export function music(score) {
  wanted = score
  if (!ctx || ctx.state !== 'running') return
  if (playing?.score === score) return
  stop()
  if (!score) return
  const parts = (score.voices || []).map(v => ({...v, seq: v.notes.trim().split(/\s+/)}))
  const beat = 60 / score.bpm / 4
  const me = playing = {score, i: 0, at: ctx.currentTime + .08, bus: ctx.createGain()}
  me.bus.connect(musicBus)
  me.bus.gain.setValueAtTime(0, ctx.currentTime); me.bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2)
  const pump = () => {
    if (playing !== me) return
    // A tab left in the background owes no missed notes when it comes back.
    if (me.at < ctx.currentTime - .5) me.at = ctx.currentTime + .05
    while (me.at < ctx.currentTime + .25) {
      const at = me.at + (me.i % 2 ? beat * (score.swing || 0) : 0)
      for (const p of parts) {
        const n = p.seq[me.i % p.seq.length]
        if (n !== '.' && n !== '-') for (const k of n.split('+')) tone(at, hz(Number(k)), beat * (p.len || 1.6), {type: p.type || 'triangle', gain: p.gain ?? .2, cut: p.cut || 0, attack: p.attack || .005, bus: me.bus})
      }
      const d = score.drums || {}, hit = s => s && s[me.i % s.length] === 'x'
      if (hit(d.kick)) tone(at, 130, .16, {type: 'sine', to: 45, gain: .8, bus: me.bus})
      if (hit(d.snare)) hiss(at, .12, {freq: 1900, gain: .3, bus: me.bus})
      if (hit(d.hat)) hiss(at, .035, {freq: 8000, gain: .12, type: 'highpass', bus: me.bus})
      if (hit(d.wood)) tone(at, 820, .05, {type: 'triangle', gain: .3, bus: me.bus})
      me.i++; me.at += beat
    }
    me.timer = setTimeout(pump, 60)
  }
  pump()
}
function stop() {
  if (!playing) return
  const old = playing; playing = null
  clearTimeout(old.timer)
  old.bus.gain.cancelScheduledValues(ctx.currentTime)
  old.bus.gain.setTargetAtTime(0, ctx.currentTime, .15)
  setTimeout(() => old.bus.disconnect(), 1200)
}
