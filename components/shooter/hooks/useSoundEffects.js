'use client';

import { useEffect, useRef } from 'react';

const VOLUME = 0.8;
const SILENT = 0.0001; // exponential ramps can't reach 0

// Plays a game's sound effects with the Web Audio API, while `enabled`. sounds: its recipes, by name
// (shooter/sounds.js says how one is written); soundFor(event): the name for one of its events.
// Browsers only let a page make sound after the user does something on it, so the audio starts in
// unlock(), called from a click or key press (Start, Resume, turning the sound on: so it doesn't
// wait for `enabled`, which only turns true on the next render); until then play() is silent.
// play(event) takes one of the engine's events.
export function useSoundEffects(enabled, { sounds, soundFor }) {
  const audio = useRef(null); // { context, master, noise } once unlocked

  useEffect(() => () => {
    audio.current?.context.close();
    audio.current = null;
  }, []);

  const unlock = () => {
    if (!audio.current) {
      const context = new AudioContext();
      const master = context.createGain();
      master.gain.value = VOLUME;
      master.connect(context.destination);
      // One second of white noise, looped by every explosion that needs it.
      const noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      audio.current = { context, master, noise };
    }
    if (audio.current.context.state === 'suspended') audio.current.context.resume();
  };

  const play = (event) => {
    if (!enabled || audio.current?.context.state !== 'running') return;
    const { context, master, noise } = audio.current;
    for (const layer of sounds[soundFor(event)]) {
      const now = context.currentTime + (layer.at ?? 0);
      const end = now + layer.duration;
      const gain = context.createGain();
      gain.gain.setValueAtTime(layer.volume, now);
      gain.gain.exponentialRampToValueAtTime(SILENT, end);
      gain.connect(master);
      let source;
      if (layer.wave === 'noise') {
        source = context.createBufferSource();
        source.buffer = noise;
        source.loop = true;
        const filter = context.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(layer.from, now);
        filter.frequency.exponentialRampToValueAtTime(layer.to, end);
        source.connect(filter).connect(gain);
      } else {
        source = context.createOscillator();
        source.type = layer.wave;
        source.frequency.setValueAtTime(layer.from, now);
        source.frequency.exponentialRampToValueAtTime(layer.to, end);
        source.connect(gain);
      }
      source.start(now);
      source.stop(end); // its nodes are freed once it stops
    }
  };

  return { unlock, play };
}
