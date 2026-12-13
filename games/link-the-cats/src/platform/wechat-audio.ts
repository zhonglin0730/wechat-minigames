import {matchPitch,paperNote,rushNotes,playRush,dashSound} from './paper-sound.ts';
import type { SoundName } from '../render/types.ts';

export function createWechatSound(makeContext?: () => AudioContext) {
  const buffers = new Map<string, AudioBuffer>();
  const fixed = { tap: 392, reveal: 460, bell:1318.51, invalid: 185, stage: 523.25, win: 659.25, timeout: 246.94 };
  let context: AudioContext | undefined;
  let unavailable = false;
  return {
    play(name: SoundName, combo: number) {
      if (!makeContext || unavailable) return;
      try {
        context ??= makeContext();
        if (context.state === 'suspended') void context.resume()?.catch(() => {});
        if(dashSound(context,name,combo))return;
        const chord=rushNotes(name,combo);
        if(chord){
          const note=buffers.get('impact')??paperNote(context,392,true);
          buffers.set('impact',note);
          return playRush(context,note,chord);
        }
        const frequency = name === 'match' ? matchPitch(combo) : fixed[name as keyof typeof fixed];
        const key = name + frequency;
        let buffer = buffers.get(key);
        if (!buffer && name==='match') {
          buffer=paperNote(context,frequency);
          buffers.set(key,buffer);
        } else if (!buffer) {
          const duration = name === 'bell' ? .43 : name === 'win' ? .36 : name === 'reveal' ? .19 : .09;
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
