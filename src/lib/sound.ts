interface Tone {
  freq: number;
  type?: OscillatorType;
  delay?: number;
  duration?: number;
  gain?: number;
}

const C3 = 130.81;
const F3 = 174.61;
const G3 = 196.0;
// 8拍でひと回りする伴奏の根音
const ROOTS = [C3, C3, F3, F3, G3, G3, C3, C3];
const MAJOR_TRIAD = [1, 1.26, 1.498];

// カウントの音と伴奏をWeb Audioで合成し、運動の名前を音声合成で読み上げる
export class Sound {
  enabled = true;
  private ctx: AudioContext | null = null;

  // ブラウザは操作なしの発音を止めるので、ボタンを押した時の処理の中で呼ぶ
  unlock(): void {
    if (!this.ctx) this.ctx = new AudioContext();
    void this.ctx.resume();
  }

  beat(kind: 'intro' | 'active', index: number, last: boolean): void {
    if (kind === 'intro') {
      this.tone({ freq: last ? 1320 : 880, duration: 0.06, gain: 0.12 });
      return;
    }
    const step = index % 8;
    const root = ROOTS[step];
    this.tone({ freq: step === 0 ? 1320 : 990, duration: 0.05, gain: step === 0 ? 0.12 : 0.07 });
    if (step % 2 === 0) {
      this.tone({ freq: root, type: 'triangle', duration: 0.32, gain: 0.3 });
    } else {
      for (const ratio of MAJOR_TRIAD) {
        this.tone({ freq: root * 2 * ratio, type: 'triangle', duration: 0.2, gain: 0.1 });
      }
    }
  }

  check(): void {
    this.tone({ freq: 1568, duration: 0.12, gain: 0.1 });
    this.tone({ freq: 2093, delay: 0.08, duration: 0.2, gain: 0.1 });
  }

  ready(): void {
    [523.25, 659.25, 783.99].forEach((freq, i) =>
      this.tone({ freq, type: 'triangle', delay: i * 0.1, duration: 0.25, gain: 0.18 })
    );
  }

  fanfare(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) =>
      this.tone({ freq, type: 'triangle', delay: i * 0.14, duration: i === 3 ? 0.7 : 0.22, gain: 0.2 })
    );
  }

  speak(text: string): void {
    if (!this.enabled || !('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ja-JP';
    utterance.rate = 1.15;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  silence(): void {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }

  private tone({ freq, type = 'sine', delay = 0, duration = 0.15, gain = 0.2 }: Tone): void {
    const ctx = this.ctx;
    if (!this.enabled || !ctx || ctx.state !== 'running') return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, start);
    amp.gain.linearRampToValueAtTime(gain, start + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(amp).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }
}
