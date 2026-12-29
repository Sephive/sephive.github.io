let audioContext: AudioContext | null = null

function context() {
  const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioContext) audioContext = new Ctor()
  return audioContext
}

export async function unlockAudio() {
  const ctx = context()
  if (ctx?.state === 'suspended') await ctx.resume()
}

export async function playTimeUpChime() {
  const ctx = context()
  if (!ctx) return
  if (ctx.state === 'suspended') await ctx.resume()
  const now = ctx.currentTime
  ;[523.25, 659.25, 783.99].forEach((frequency, index) => {
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'triangle'
    oscillator.frequency.value = frequency
    gain.gain.setValueAtTime(0.0001, now + index * 0.16)
    gain.gain.exponentialRampToValueAtTime(0.18, now + index * 0.16 + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.16 + 0.28)
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start(now + index * 0.16)
    oscillator.stop(now + index * 0.16 + 0.3)
  })
  if (navigator.vibrate) navigator.vibrate([180, 80, 180])
}
