import { PaperAudioPlayer } from '../paper-audio';

export class PaperAudio extends PaperAudioPlayer {
 constructor() {
  super(() => typeof AudioContext === 'undefined' ? undefined : new AudioContext());
 }
}
