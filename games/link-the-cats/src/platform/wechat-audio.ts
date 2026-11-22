import type { SoundName } from '../render/types.ts';

export function createWechatSound(makeContext?: () => AudioContext) {
  const buffers = new Map<string, AudioBuffer>();
  const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const fixed = { tap: 392, reveal: 460, bell:1318.51, invalid: 185, stage: 523.25, win: 659.25, timeout: 246.94 };
  let context: AudioContext | undefined;
  let unavailable = false;
  return {
    play(name: SoundName, combo: number) {
      if (!makeContext || unavailable) return;
      try {
        context ??= makeContext();
        if (context.state === 'suspended') void context.resume()?.catch(() => {});
        const frequency = name === 'match' ? notes[Math.min(5, Math.max(0, combo - 1))] : fixed[name];
        const key = name + frequency;
        let buffer = buffers.get(key);
        if (!buffer) {
          const duration = name === 'bell' ? .43 : name === 'win' ? .36 : name === 'reveal' ? .19 : name === 'match' ? .13 : .09;
          const sampleRate = 22050;
          buffer = context.createBuffer(1, Math.ceil(sampleRate * duration), sampleRate);
          const samples = buffer.getChannelData(0);
          for (let i = 0; i < samples.length; i++) {
            const t = i / sampleRate;
            const cycles=frequency*t-(name==='reveal'?540*t*t:0);
            samples[i] = .09 * Math.min(1, t / .006) * Math.exp(-6 * t / duration) * Math.sin(2 * Math.PI * cycles);
          }
          buffers.set(key, buffer);
        }
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = () => source.disconnect();
        source.start();
      } catch { unavailable = true; }
    },
    pause() { if (context?.state === 'running') void context.suspend()?.catch(() => {}); },
  };
}
