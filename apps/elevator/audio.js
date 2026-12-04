// ELEVATOR. All sources are synthesized locally and start after a user gesture.
let context, output, noiseBuffer, bed, motor, motorTone, fanFilter, fanNoise
let seed = 0, phase = 'idle', visible = true
const AudioEngine = globalThis.AudioContext || globalThis.webkitAudioContext
const fraction = (v, salt) => {
  let n = Math.imul(v ^ salt, 2654435761) >>> 0
  n ^= n >>> 16
  return (n >>> 0) / 4294967296
}

function tone(freq, type, gain, target) {
  const osc = context.createOscillator(), volume = context.createGain()
  osc.type = type
  osc.frequency.value = freq
  volume.gain.value = gain
  osc.connect(volume).connect(target)
  osc.start()
  return { osc, volume }
}

function build() {
  context = new AudioEngine()
  output = context.createGain()
  output.gain.value = 0.65
  output.connect(context.destination)
  noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate * 1.71), context.sampleRate)
  const channel = noiseBuffer.getChannelData(0)
  let random = 78123
  for (let i = 0; i < channel.length; i++) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0
    channel[i] = random / 2147483648 - 1
  }
  bed = tone(51, 'sine', 0, output)
  motor = tone(80, 'triangle', 0, output)
  motorTone = tone(160, 'sine', 0, output)
  fanFilter = context.createBiquadFilter()
  fanFilter.type = 'lowpass'
  fanFilter.Q.value = 0.55
  fanNoise = context.createGain()
  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  source.loop = true
  source.connect(fanFilter).connect(fanNoise).connect(output)
  source.start()
}

function adjust(parameter, value, speed = 0.18) {
  parameter.setTargetAtTime(value, context.currentTime, speed)
}

function mix() {
  if (!context) return
  const pitch = 43 + 26 * fraction(seed, 1723)
  const riding = phase === 'ride'
  adjust(bed.osc.frequency, pitch)
  adjust(bed.volume.gain, 0.007 + 0.006 * fraction(seed, 91))
  adjust(motor.osc.frequency, pitch * (riding ? 1.91 : 0.95), 0.6)
  adjust(motor.volume.gain, riding ? 0.029 : 0, 0.35)
  adjust(motorTone.osc.frequency, pitch * (riding ? 3.83 : 1.92), 0.52)
  adjust(motorTone.volume.gain, riding ? 0.009 : 0, 0.42)
  adjust(fanFilter.frequency, (riding ? 540 : 290) + fraction(seed, 277) * 560)
  adjust(fanNoise.gain, (riding ? 0.037 : 0.015) + fraction(seed, 311) * 0.009)
}

function burst(duration, center, amplitude, q, start, attack) {
  const source = context.createBufferSource()
  source.buffer = noiseBuffer
  source.loop = true
  const eq = context.createBiquadFilter(), envelope = context.createGain()
  eq.type = 'bandpass'
  eq.frequency.value = center
  eq.Q.value = q
  envelope.gain.setValueAtTime(0.00001, start)
  envelope.gain.exponentialRampToValueAtTime(amplitude, start + attack)
  envelope.gain.exponentialRampToValueAtTime(0.00001, start + duration)
  source.connect(eq).connect(envelope).connect(output)
  source.start(start)
  source.stop(start + duration + 0.015)
  source.onended = () => { source.disconnect(); eq.disconnect(); envelope.disconnect() }
}

function door() {
  const t = context.currentTime, color = fraction(seed, 1201)
  const duration = 0.8 + color * 0.54
  burst(duration, 360 + color * 780, 0.19, 0.8, t, 0.15)
  burst(0.12, 188 + 120 * color, 0.095, 1.25, t + duration - 0.07, 0.008)
}

function partial(hz, amplitude, decay) {
  const t = context.currentTime
  const osc = context.createOscillator(), envelope = context.createGain()
  osc.frequency.value = hz
  envelope.gain.setValueAtTime(0.00001, t)
  envelope.gain.exponentialRampToValueAtTime(amplitude, t + 0.019)
  envelope.gain.exponentialRampToValueAtTime(0.00001, t + decay)
  osc.connect(envelope).connect(output)
  osc.start(t)
  osc.stop(t + decay + 0.01)
  osc.onended = () => { osc.disconnect(); envelope.disconnect() }
}

export const sound = {
  unlock() {
    if (!AudioEngine || document.hidden) return
    visible = true
    try {
      if (!context) build()
      if (context.state !== 'running') context.resume().catch(() => {})
      mix()
    } catch { /* A missing audio device leaves the visual experience available. */ }
  },
  set(nextSeed, nextPhase) {
    const changed = phase !== nextPhase
    seed = nextSeed >>> 0
    phase = nextPhase
    if (!context || document.hidden) return
    if (!visible) {
      visible = true
      context.resume().catch(() => {})
    }
    mix()
    if (changed && (phase === 'opening' || phase === 'closing')) door()
  },
  chime() {
    if (!context || document.hidden) return
    partial(659.25, 0.19, 1.65)
    partial(1318.5, 0.032, 0.94)
    partial(1977.75, 0.009, 0.4)
  },
  click() {
    if (!context || document.hidden) return
    burst(0.055, 900 + 1750 * fraction(seed, 973), 0.24, 0.95, context.currentTime, 0.003)
  },
  suspend() {
    visible = false
    if (context && context.state !== 'closed') context.suspend().catch(() => {})
  }
}
