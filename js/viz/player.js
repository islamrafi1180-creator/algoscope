// Plays a list of frames with VCR-style controls.
//
// The player knows nothing about what a frame contains; it just calls
// render(frame, index) whenever the position changes.

import { h, icon, clamp } from '../core/dom.js';

// Delay between frames for each speed setting (1 = slowest, 10 = fastest).
const DELAYS = [1400, 900, 600, 400, 260, 160, 100, 55, 25, 8];

export class Player {
  constructor({ render, speed = 6, onSpeedChange, delays = DELAYS } = {}) {
    this.render = render;
    this.delays = delays;
    this.frames = [];
    this.index = 0;
    this.playing = false;
    this.timer = null;
    this.speed = speed;
    this.onSpeedChange = onSpeedChange;
    this.el = this.#build();
  }

  #build() {
    const btn = (name, label, onclick) => h('button', { class: 'icon-btn ctrl', 'aria-label': label, title: label, onclick }, icon(name, 18));

    this.playBtn = h('button', { class: 'play-btn', 'aria-label': 'Play', title: 'Play (Space)', onclick: () => this.toggle() }, icon('play', 20));
    this.scrubber = h('input', {
      type: 'range',
      class: 'scrubber',
      min: 0,
      max: 0,
      value: 0,
      'aria-label': 'Step',
      oninput: () => {
        this.pause();
        this.seek(Number(this.scrubber.value));
      },
    });
    this.counter = h('span', { class: 'counter mono' }, '0 / 0');
    this.speedInput = h('input', {
      type: 'range',
      min: 1,
      max: 10,
      value: this.speed,
      'aria-label': 'Speed',
      oninput: () => {
        this.speed = Number(this.speedInput.value);
        this.onSpeedChange?.(this.speed);
        if (this.playing) this.#schedule();
      },
    });

    return h(
      'div',
      { class: 'player', role: 'group', 'aria-label': 'Playback controls' },
      h(
        'div',
        { class: 'player-buttons' },
        btn('first', 'Go to start', () => (this.pause(), this.seek(0))),
        btn('prev', 'Step back (←)', () => (this.pause(), this.step(-1))),
        this.playBtn,
        btn('next', 'Step forward (→)', () => (this.pause(), this.step(1))),
        btn('last', 'Go to end', () => (this.pause(), this.seek(this.frames.length - 1))),
      ),
      h('div', { class: 'player-track' }, this.scrubber, this.counter),
      h('label', { class: 'player-speed' }, icon('bolt', 16), h('span', { class: 'sr-only' }, 'Speed'), this.speedInput),
    );
  }

  load(frames, { autoplay = false, at = 0 } = {}) {
    this.pause();
    this.frames = frames;
    this.scrubber.max = Math.max(0, frames.length - 1);
    this.seek(at === 'end' ? frames.length - 1 : at);
    if (autoplay && frames.length > 1) this.play();
  }

  seek(i) {
    if (!this.frames.length) return;
    this.index = clamp(i, 0, this.frames.length - 1);
    this.scrubber.value = this.index;
    this.counter.textContent = `${this.index + 1} / ${this.frames.length}`;
    this.render(this.frames[this.index], this.index);
  }

  step(d) {
    this.seek(this.index + d);
  }

  get atEnd() {
    return this.index >= this.frames.length - 1;
  }

  play() {
    if (this.frames.length < 2) return;
    if (this.atEnd) this.seek(0);
    this.playing = true;
    this.playBtn.replaceChildren(icon('pause', 20));
    this.playBtn.setAttribute('aria-label', 'Pause');
    this.el.classList.add('is-playing');
    this.#schedule();
  }

  pause() {
    this.playing = false;
    clearTimeout(this.timer);
    this.playBtn?.replaceChildren(icon('play', 20));
    this.playBtn?.setAttribute('aria-label', 'Play');
    this.el?.classList.remove('is-playing');
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  #schedule() {
    clearTimeout(this.timer);
    this.timer = setTimeout(
      () => {
        if (!this.playing) return;
        if (this.atEnd) {
          this.pause();
          return;
        }
        this.step(1);
        this.#schedule();
      },
      this.delays[this.speed - 1],
    );
  }

  /** Space / arrows / Home / End while the lesson page is active. */
  handleKey(e) {
    if (e.target.closest('input, textarea, select, [contenteditable], dialog')) return false;
    const map = {
      ' ': () => this.toggle(),
      ArrowRight: () => (this.pause(), this.step(1)),
      ArrowLeft: () => (this.pause(), this.step(-1)),
      Home: () => (this.pause(), this.seek(0)),
      End: () => (this.pause(), this.seek(this.frames.length - 1)),
    };
    const fn = map[e.key];
    if (!fn) return false;
    if (e.target.closest('button') && e.key === ' ') return false; // let buttons handle Space themselves
    e.preventDefault();
    fn();
    return true;
  }

  destroy() {
    this.pause();
  }
}
