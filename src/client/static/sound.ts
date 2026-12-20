// sound.ts - Optional UI sounds

/**
 * UI SOUNDS
 *
 * Synthesized with Web Audio (no audio files), played via <audio>
 * Opt-in: the core doesn't import it
 *
 * Usage:
 *   import { createSound } from './static/sound.js';
 *   class App extends ClientApp { readonly sound = createSound(); }
 *   createSound({ autoplayUnlock: true }); // Safari: allow sounds outside user gestures
 *   this.sound(); // default, short
 *   this.sound({ type: 'success', long: true });
 *   this.sound.enabled = false; // persisted in localStorage
 */

import type { NotificationType } from './client.js';

// ========================================
// TYPES
// ========================================

type SoundType = NotificationType;

/** Sound options */
interface SoundOptions {
    type?: SoundType;
    long?: boolean; // Longer variant
}

/** Sound function with a persisted on/off switch */
interface Sound {
    (options?: SoundOptions): void;
    enabled: boolean;
    dispose(): void;
}

/** Overtones: [frequency ratio, relative gain] */
type Partials = readonly (readonly [number, number])[];

// ========================================
// SYNTH
// ========================================

// Render target: set right before a sound runs (sounds schedule synchronously)
let ac: BaseAudioContext;
let out: AudioNode;

function filter(type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    return f;
}

function osc(at: number, dur: number, freq: number, type: OscillatorType = 'sine'): OscillatorNode {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    o.start(at);
    o.stop(at + dur + 0.05);
    return o;
}

/** Envelope to the output: soft attack, exponential decay (exponential ramps can't reach 0) */
function envelope(at: number, peak: number, attack: number, dur: number, lowpass = 0): GainNode {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    if (lowpass) g.connect(filter('lowpass', lowpass, 0.5)).connect(out);
    else g.connect(out);
    return g;
}

/** Note with overtones; higher ones fade faster */
function note(
    at: number,
    freq: number,
    dur: number,
    gain: number,
    partials: Partials,
    type: OscillatorType = 'sine',
    lowpass = 0
): void {
    for (const [ratio, rel] of [[1, 1] as const, ...partials]) {
        osc(at, dur, freq * ratio, type).connect(envelope(at, gain * rel, 0.006, dur / ratio ** 0.6, lowpass));
    }
}

/** Sine gliding in pitch from `from` to `to` over `glide` seconds */
function pop(
    at: number,
    from: number,
    to: number,
    dur: number,
    gain: number,
    glide = dur * 0.7,
    attack = 0.003,
    lowpass = 0
): void {
    const o = osc(at, dur, from);
    o.frequency.exponentialRampToValueAtTime(to, at + glide);
    o.connect(envelope(at, gain, attack, dur, lowpass));
}

/** Band-passed noise burst */
function click(at: number, gain: number, band: number): void {
    const dur = 0.03;
    const length = Math.ceil(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, length, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.connect(filter('bandpass', band, 1.2)).connect(envelope(at, gain, 0.001, dur));
    source.start(at);
}

/** Low-frequency oscillator scaled to `depth` */
function lfo(at: number, dur: number, depth: number): GainNode {
    const g = ac.createGain();
    g.gain.value = depth;
    osc(at, dur, 5.5).connect(g);
    return g;
}

/** Organ chord: holds, then fades over `release` seconds; vibrato in cents */
function organ(at: number, freqs: readonly number[], dur: number, release: number, vibrato = 0): void {
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(1, at + 0.02);
    env.gain.setValueAtTime(1, at + Math.max(0.02, dur - release));
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    env.connect(filter('lowpass', 1800, 0.5)).connect(out);

    // Tremolo before the envelope, so it fades with the chord
    const tremolo = ac.createGain();
    tremolo.connect(env);
    lfo(at, dur, 0.12).connect(tremolo.gain);
    const pitch = vibrato ? lfo(at, dur, vibrato) : null;

    for (const freq of freqs) {
        for (const [ratio, rel] of DRAWBARS) {
            const o = osc(at, dur, freq * ratio);
            const g = ac.createGain();
            g.gain.value = 0.048 * rel;
            pitch?.connect(o.detune);
            o.connect(g).connect(tremolo);
        }
    }
}

/** Accordion reed: sawtooth through a lowpass and a body resonance; the bellows push a little before the release */
function reed(at: number, freq: number, dur: number, gain: number, lowpass = 2600): void {
    const env = ac.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.linearRampToValueAtTime(gain, at + 0.035);
    env.gain.linearRampToValueAtTime(gain * 1.15, at + Math.max(0.035, dur - 0.09));
    env.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    const body = filter('peaking', 1300, 1.1);
    body.gain.value = 4;
    env.connect(filter('lowpass', lowpass, 0.7)).connect(body).connect(out);
    osc(at, dur, freq, 'sawtooth').connect(env);
}

// ========================================
// SOUNDS
// ========================================

/** Note frequencies, Hz */
// prettier-ignore
const N = {
    G1: 49, C2: 65.4, G2: 98, C3: 130.8, G3: 196,
    C4: 261.6, Db4: 277.2, D4: 293.7, Eb4: 311.1, E4: 329.6, G4: 392,
    C5: 523.3, Ds5: 622.3, E5: 659.3, F5: 698.5, Fs5: 740, G5: 784,
    C6: 1046.5, E6: 1318.5, G6: 1568, C7: 2093,
} as const;

const BEAT = 0.08; // Rhythm step, s
const TWO = 2 * BEAT; // Gap between the notes of a two-note sound
const GLASS: Partials = [
    [2, 0.16],
    [2.76, 0.07],
    [5.4, 0.03],
];
const MARIMBA: Partials = [
    [3.9, 0.12],
    [9.2, 0.03],
];
const DRAWBARS: Partials = [
    [1, 1],
    [2, 0.6],
    [3, 0.35],
    [4, 0.25],
    [6, 0.12],
    [8, 0.08],
];

/** Muted tone */
const dull = (at: number, freq: number, dur: number, gain: number): void =>
    note(at, freq, dur, gain, [[2, 0.08]], 'triangle', 2400);

const tap = (at: number, gain = 0.15): void => pop(at, N.C6, N.F5, 0.035, gain);

/** Drop rising to C, quiet chime */
function drop(at: number, chime: number): void {
    pop(at, N.G5, N.C7, 0.1, 0.2, 0.05, 0.002);
    note(at + 0.05, N.C7, chime, 0.07, GLASS);
}

/** Accordion bass button: the note and an octave below, darker */
function bass(at: number, freq: number, dur: number, gain: number): void {
    reed(at, freq, dur, gain, 900);
    reed(at, freq / 2, dur, gain * 0.7, 700);
}

const chord = (at: number, freqs: readonly number[], dur: number, gain: number): void =>
    freqs.forEach((f) => reed(at, f, dur, gain));

/** Hit with sub-bass; heavy for an accent */
function hit(at: number, heavy: boolean): void {
    if (heavy) {
        pop(at, N.C4, N.G2, 0.14, 0.44);
        click(at, 0.13, 1600);
        pop(at, N.C2, 40, 0.35, 0.3, 0.25);
    } else {
        pop(at, N.G3, 73, 0.12, 0.3);
        click(at, 0.08, 1300);
        pop(at, N.G1, 33, 0.22, 0.14, 0.18);
    }
}

/** [short, long] per type */
// prettier-ignore
const SOUNDS: Record<SoundType, readonly [(t: number) => void, (t: number) => void]> = {
    default: [
        t => tap(t), // tap
        t => { tap(t); tap(t + TWO, 0.11); }, // double tap
    ],
    primary: [
        t => drop(t, 0.32),
        t => { // glass note, then a drop with a long chime
            note(t, N.G6, 0.3, 0.12, GLASS);
            drop(t + TWO, 0.55);
        },
    ],
    success: [
        t => [N.C6, N.E6, N.G6].forEach((f, i) => note(t + i * BEAT, f, i === 2 ? 0.5 : 0.24, 0.11, GLASS)),
        t => { // accordion oom-pa, oom-pa, short tonic with bass
            bass(t, N.C3, 0.14, 0.09);           chord(t + TWO, [N.E4, N.G4, N.C5], 0.1, 0.039);
            bass(t + 2 * TWO, N.G2, 0.14, 0.09); chord(t + 3 * TWO, [N.E4, N.G4, N.C5], 0.1, 0.039);
            bass(t + 4 * TWO, N.C3, 0.24, 0.09); chord(t + 4 * TWO, [N.C4, N.E4, N.G4, N.C5], 0.24, 0.042);
        },
    ],
    warning: [
        t => { dull(t, N.G5, 0.13, 0.19); dull(t + TWO, N.G5, 0.18, 0.17); }, // pulse
        t => { // three marimba hits, the last one rings
            note(t, N.G5, 0.16, 0.2, MARIMBA); note(t + TWO, N.G5, 0.16, 0.19, MARIMBA); note(t + 2 * TWO, N.G5, 0.6, 0.19, MARIMBA);
        },
    ],
    danger: [
        t => { // minor third E-G, then a semitone lower
            dull(t, N.E5, 0.2, 0.13); dull(t, N.G5, 0.2, 0.13);
            dull(t + TWO, N.Ds5, 0.34, 0.12); dull(t + TWO, N.Fs5, 0.34, 0.12);
        },
        t => { // sad trombone on organ, a hit on each note
            [N.Eb4, N.D4, N.Db4].forEach((f, i) => { hit(t + i * 0.3, false); organ(t + i * 0.3, [f, f / 2], 0.27, 0.06); });
            hit(t + 0.9, true);
            pop(t + 0.94, N.C3, 38, 0.8, 0.12, 0.72, 0.02, 800); // falling tail
            organ(t + 0.9, [N.C4, N.C3], 0.9, 0.25, 35);
        },
    ],
};

// ========================================
// PLAYER
// ========================================

/** Output: dry + short noise-impulse reverb -> compressor (evens out peaks of dense sounds) */
function createOutput(ctx: BaseAudioContext): AudioNode {
    const input = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();
    compressor.connect(ctx.destination);
    input.connect(compressor);

    const length = Math.ceil(ctx.sampleRate * 0.6);
    const impulse = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = impulse.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 6;
    const room = ctx.createConvolver();
    const wet = ctx.createGain();
    room.buffer = impulse;
    wet.gain.value = 0.16;
    input.connect(room).connect(wet).connect(compressor);
    return input;
}

const RATE = 44100;
const MAX_SECONDS = 3;
const WARMUP = 0.5; // A fresh compressor starts squeezed and releases within this time: render after silence, cut it from the file

/** 16-bit mono WAV */
function wav(data: Float32Array): Blob {
    const n = data.length;
    const view = new DataView(new ArrayBuffer(44 + n * 2));
    const ascii = (at: number, text: string): void => [...text].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    ascii(0, 'RIFF');
    view.setUint32(4, 36 + n * 2, true);
    ascii(8, 'WAVEfmt ');
    view.setUint32(16, 16, true); // fmt chunk size
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, RATE, true);
    view.setUint32(28, RATE * 2, true); // bytes per second
    view.setUint16(32, 2, true); // bytes per sample
    view.setUint16(34, 16, true); // bits per sample
    ascii(36, 'data');
    view.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i]!)) * 0x7fff, true);
    return new Blob([view], { type: 'audio/wav' });
}

/**
 * Create the sound function; each sound is rendered once, on its first call
 * Played via <audio>, not Web Audio: Safari can silently lose Web Audio output (e.g. after sleep)
 * autoplayUnlock: play silence on the first user gesture so Safari allows sounds outside gestures
 */
function createSound({ autoplayUnlock = false }: { autoplayUnlock?: boolean } = {}): Sound {
    const urls = new Map<string, Promise<string>>();
    // One element for all sounds: iOS grants playback per element, so a new element per sound would need a gesture each time;
    // a new sound cuts the previous one
    const player = new Audio();
    let disposed = false;
    let releaseUnlock: (() => void) | undefined;
    let request = 0;
    let enabled = true;
    try { enabled = localStorage.getItem('sound') !== 'off'; } catch { /* Storage is optional. */ }

    function url(type: SoundType, long: boolean): Promise<string> {
        const key = `${type}${long ? '-long' : ''}`;
        let rendered = urls.get(key);
        if (!rendered) {
            const ctx = new OfflineAudioContext(1, RATE * (WARMUP + MAX_SECONDS), RATE);
            ac = ctx;
            out = createOutput(ctx);
            SOUNDS[type][long ? 1 : 0](WARMUP);
            rendered = ctx.startRendering().then((buffer) => {
                const data = buffer.getChannelData(0).subarray(WARMUP * RATE);
                let n = data.length;
                while (n > 0 && Math.abs(data[n - 1]!) < 1e-4) n--; // Trailing silence
                return URL.createObjectURL(wav(data.subarray(0, n)));
            });
            urls.set(key, rendered);
        }
        return rendered;
    }

    const sound = (({ type = 'default', long = false }: SoundOptions = {}) => {
        // A sound that can't play is skipped: never queued, never thrown into the caller
        try {
            if (sound.enabled) {
                const current = ++request;
                url(type, long)
                    .then((src) => {
                        if (current !== request || !sound.enabled) return;
                        player.src = src;
                        return player.play();
                    })
                    .catch(() => {}); // Rejected play: no user gesture yet
            }
        } catch {
            // No Web Audio
        }
    }) as Sound;
    Object.defineProperty(sound, 'enabled', {
        get: () => enabled && !disposed,
        set: (value: boolean) => {
            if (disposed) return;
            enabled = value;
            if (!enabled) {
                request++;
                player.pause();
            }
            try { localStorage.setItem('sound', value ? 'on' : 'off'); } catch { /* Storage is optional. */ }
        },
    });

    if (autoplayUnlock) {
        // Safari (default autoplay setting) refuses play() outside a user gesture until something has played in one:
        // silence on a gesture lets later sounds play; not every event is a gesture (Esc, a finger's pointerdown),
        // so listening goes on until the silence plays
        const gestures = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'] as const;
        const silence = URL.createObjectURL(wav(new Float32Array(RATE / 20)));
        const unlocked = (): void => {
            releaseUnlock = undefined;
            gestures.forEach((type) => document.removeEventListener(type, unlock, true));
            URL.revokeObjectURL(silence);
        };
        releaseUnlock = unlocked;
        const unlock = (): void => {
            if (!player.paused) return unlocked(); // Already playing: allowed, and silence would cut the sound
            player.src = silence;
            player.play().then(unlocked).catch(() => {});
        };
        gestures.forEach((type) => document.addEventListener(type, unlock, true));
    }
    sound.dispose = () => {
        if (disposed) return;
        disposed = true;
        releaseUnlock?.();
        player.pause();
        player.removeAttribute('src');
        player.load();
        for (const rendered of urls.values()) rendered.then(src => URL.revokeObjectURL(src)).catch(() => {});
        urls.clear();
    };
    return sound;
}

// ========================================
// EXPORTS
// ========================================

export { createSound };

// Export Types
export type { Sound, SoundOptions, SoundType };
