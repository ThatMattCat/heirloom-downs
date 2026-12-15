// Every effect is synthesized locally. Short impacts use damped resonances,
// transient noise and simulated surface friction. No samples are fetched.
const { sin, exp, min, max, PI, random } = Math,
  TAU = 2 * PI;
const clamp = (n) => max(0, min(1, n));
const rnd = (a, b) => a + (b - a) * random();
const hz = 24000,
  dt = 1 / hz;
function soundBank(ac) {
  const bank = {};
  const sine = Float32Array.from({ length: 8192 }, (_, i) => sin((TAU * i) / 8192));
  function sample(id, seconds, build, channels = 1, loop = false) {
    const N = Math.ceil(seconds * hz),
      buf = ac.createBuffer(channels, N, hz);
    for (let c = 0; c < channels; c++) {
      const a = buf.getChannelData(c);
      build(a, c);
      if (!loop) for (let i = 0; i < 100; i++) a[N - 1 - i] *= i / 100;
    }
    bank[id] = buf;
  }
  // A grain of colored noise with attack, exponential decay and two lowpasses.
  function grain(a, start, gain, attack, decay, low, high) {
    const si = Math.round(start * hz),
      count = Math.min(a.length - si, Math.ceil((attack + 5 * decay) * hz)),
      lo = 1 - exp(-TAU * low * dt),
      hi = 1 - exp(-TAU * high * dt);
    let x = 0,
      y = 0,
      level = gain;
    const fall = exp(-dt / decay),
      rise = 1 / (hz * attack);
    for (let i = 0; i < count; i++) {
      x += hi * (random() * 2 - 1 - x);
      y += lo * (x - y);
      a[i + si] += (x - y) * (i * rise < 1 ? gain * i * rise : level);
      if (i * rise >= 1) level *= fall;
    }
  }
  // One damped mode of a striking object, with a rapidly falling impact pitch.
  function impact(a, start, gain, decay, freq, drop = 0, attack = 0.001) {
    const si = Math.round(start * hz),
      count = min(a.length - si, Math.ceil(6 * decay * hz));
    let phi = 0,
      level = gain,
      bend = drop;
    const fall = exp(-dt / decay),
      glide = exp(-90 * dt),
      rise = 1 / (hz * attack);
    for (let i = 0; i < count; i++) {
      phi += 8192 * dt * (freq + bend);
      a[si + i] += level * sine[phi & 8191] * min(1, i * rise);
      level *= fall;
      bend *= glide;
    }
  }
  for (let k = 0; k < 12; k++) {
    const dirt = k >= 6,
      f = rnd(0.9, 1.13),
      echo = rnd(0.006, 0.014);
    sample('hoof' + k, 0.25, (a) => {
      // Heel, toe, concussion in the soil and a short scatter of clods.
      impact(a, 0, 0.46, 0.055, 68 * f, 64, 0.004);
      impact(a, 0.002, 0.23, 0.034, 128 * f, 77);
      impact(a, 0, 0.27, 0.019, 385 * f, 71);
      impact(a, echo, 0.35, 0.021, 298 * f, 26);
      impact(a, echo, 0.14, 0.015, 681 * f, 92);
      impact(a, echo, 0.12, 0.012, 1193 * f, 112);
      grain(a, 0, 0.55, 0.001, 0.011, 120, dirt ? 3900 : 2100);
      grain(a, echo, 0.28, 0.002, 0.01, 340, dirt ? 5500 : 2600);
      grain(a, 0.007, 0.73, 0.014, 0.044, 56, 410);
      grain(a, 0.012, dirt ? 0.14 : 0.055, 0.018, 0.034, 950, 5300);
      for (let j = 0; j < 7; j++)
        grain(a, rnd(0.014, 0.1), rnd(0.015, 0.081), 0.0008, 0.005, 1300, 7900);
    });
  }
  sample('click', 0.115, (a) => {
    grain(a, 0, 0.41, 0.0008, 0.008, 340, 4100);
    impact(a, 0, 0.32, 0.011, 360, 270);
    impact(a, 0.006, 0.12, 0.009, 795, 44);
  });
  sample('tick', 0.25, (a) => {
    impact(a, 0, 0.32, 0.044, 940, 68);
    impact(a, 0, 0.22, 0.016, 3127, 107);
    grain(a, 0, 0.48, 0.001, 0.009, 300, 3500);
  });
  sample('crunch', 0.45, (a) => {
    grain(a, 0, 0.24, 0.019, 0.11, 130, 1200);
    for (let j = 0; j < 26; j++) {
      const t = rnd(0.005, 0.17);
      grain(a, t, rnd(0.08, 0.28), 0.001, 0.009, 600, 4000);
      impact(a, t, 0.1, 0.009, rnd(251, 540), 104);
    }
  });
  // Breathy exhalation with an uneven flutter at the nostrils.
  sample('snort', 0.83, (a) => {
    grain(a, 0, 0.77, 0.042, 0.27, 61, 941);
    grain(a, 0.015, 0.38, 0.061, 0.22, 411, 2612);
    grain(a, 0.09, 0.37, 0.126, 0.2, 71, 400);
    let phi = 0;
    for (let i = 0; i < a.length; i++) {
      const t = i * dt,
        f = 39 - 26 * t + 4.3 * sin(19 * t);
      phi += f * 8192 * dt;
      const flutter = 0.5 + 0.5 * sine[phi & 8191];
      a[i] *= 0.21 + 0.79 * flutter * flutter;
      a[i] += 0.13 * min(1, t * 18) * exp(-4.5 * t) * flutter * sine[(4 * phi) & 8191];
    }
  });
  sample('snap', 0.34, (a) => {
    impact(a, 0, 0.32, 0.033, 152, 190);
    grain(a, 0, 0.73, 0.002, 0.02, 170, 4000);
    grain(a, 0.01, 0.24, 0.005, 0.07, 810, 5000);
    for (let j = 0; j < 4; j++) impact(a, 0.006, rnd(0.045, 0.17), rnd(0.017, 0.065), rnd(480, 2800));
  });
  sample('metal', 0.36, (a) => {
    grain(a, 0, 0.49, 0.0005, 0.007, 700, 7500);
    for (let j = 0; j < 5; j++) impact(a, 0, rnd(0.055, 0.12), rnd(0.026, 0.092), rnd(1900, 6600));
  });
  sample(
    'gate',
    0.89,
    (a) => {
      grain(a, 0.016, 0.63, 0.001, 0.043, 200, 3200);
      grain(a, 0.04, 0.7, 0.058, 0.09, 54, 530);
      for (let j = 0; j < 6; j++) {
        const t = [0, 0.042, 0.069, 0.172, 0.21, 0.42][j],
          m = [0.6, 1, 0.4, 0.76, 0.33, 0.13][j];
        impact(a, t, 0.49 * m, 0.046, rnd(60, 112), 126);
        grain(a, t, 0.76 * m, 0.001, 0.027, 580, 5900);
        for (let u = 0; u < 6; u++) impact(a, t, 0.12 * m, rnd(0.04, 0.14), rnd(230, 3170));
      }
    },
    2,
  );
  sample(
    'gust',
    1.13,
    (a) => {
      grain(a, 0, 0.91, 0.125, 0.26, 74, 558);
      grain(a, 0.025, 0.2, 0.116, 0.17, 524, 4906);
      grain(a, 0.022, 0.48, 0.081, 0.14, 27, 161);
    },
    2,
  );
  // Individual small bird calls with a rapid natural bend and tremolo.
  for (let k = 0; k < 4; k++)
    sample('bird' + k, 0.22, (a) => {
      const length = rnd(0.07, 0.175),
        start = rnd(2700, 4470),
        glide = rnd(-1350, 1250);
      let phi = 0;
      for (let i = 0; i < length * hz; i++) {
        const t = i * dt,
          u = t / length;
        phi += TAU * dt * (start + glide * u + 440 * sin(PI * u) + 82 * sin(t * TAU * 31));
        const v = sin(PI * u);
        a[i] = v * v * (0.31 + 0.044 * sin(TAU * 38 * t)) * (sin(phi) + 0.19 * sin(2 * phi));
      }
    });
  sample(
    'noise',
    4.3,
    (a) => {
      for (let i = 0; i < a.length; i++) a[i] = random() * 2 - 1;
    },
    2,
    true,
  );
  // A loop of scattered applause and vowel-like, irregular spectator calls.
  sample(
    'stand',
    5.87,
    (a) => {
      const n = a.length;
      for (let j = 0; j < 360; j++) {
        const t = rnd(0, 5.82);
        grain(a, t, rnd(0.022, 0.09), 0.001, 0.014, 450, rnd(2500, 4900));
        grain(a, t + 0.002, rnd(0.07, 0.17), 0.001, 0.011, 180, 950);
      }
      for (let j = 0; j < 61; j++) {
        const len = hz * rnd(0.19, 0.81),
          f = rnd(184, 482),
          up = rnd(-69, 148),
          offset = Math.floor(random() * n),
          v = rnd(0.005, 0.036);
        let phi = 0,
          pitch = f,
          p = offset;
        for (let i = 0; i < len; i++) {
          const u = i / len,
            envelope = u * (1 - u) * 4;
          pitch += 0.04 * (f + up * envelope + (random() - 0.5) * 154 - pitch);
          phi += 8192 * pitch * dt;
          a[p++] +=
            v *
            envelope *
            (sine[phi & 8191] +
              0.67 * sine[(2 * phi) & 8191] +
              0.4 * sine[(3 * phi) & 8191] +
              0.25 * sine[(4 * phi) & 8191]);
          if (p === n) p = 0;
        }
      }
    },
    2,
    true,
  );
  return bank;
}

export class Sounds {
  constructor() {
    this.scene = 'silent';
    this.muted = false;
    this.race = {};
    this.next = [0, 0, 0];
    this.birds = 0;
  }
  async unlock() {
    try {
      if (!this.ac) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return;
        const ac = (this.ac = new C({ latencyHint: 'interactive' }));
        const ready = ac.resume();
        this.master = this._gain(ac.destination, this.muted ? 0 : 0.77);
        this.bus = ac.createDynamicsCompressor();
        this.bus.threshold.value = -15;
        this.bus.knee.value = 9;
        this.bus.ratio.value = 3.6;
        this.bus.attack.value = 0.003;
        this.bus.release.value = 0.16;
        this.bus.connect(this.master);
        this.bank = soundBank(ac);
        this.track = this._gain(this.bus, 0);
        this.idle = this._gain(this.bus, 0);
        this.air = this._loop('noise', this.bus, 32, 516);
        this.leaves = this._loop('noise', this.idle, 860, 3900);
        this.rush = this._loop('noise', this.track, 115, 2190);
        this.pack = ac.createBiquadFilter();
        this.pack.type = 'lowpass';
        this.pack.frequency.value = 887;
        this.pack.Q.value = 0.6;
        this.pack.connect(this.track);
        this.crowd = this._loop('stand', this.bus);
        this.murmur = this._loop('noise', this.bus, 223, 1190);
        this.mode(this.scene);
        this.timer = setInterval(() => this._schedule(), 67);
        await ready;
      } else if (this.ac.state !== 'running') await this.ac.resume();
    } catch (e) {
      /* A blocked sound context should never delay gameplay. */
    }
  }
  _gain(out, v) {
    const g = this.ac.createGain();
    g.gain.value = v;
    g.connect(out);
    return g;
  }
  _loop(id, out, low, high) {
    const ac = this.ac,
      s = ac.createBufferSource(),
      g = this._gain(out, 0);
    s.buffer = this.bank[id];
    s.loop = true;
    let node = s;
    if (low)
      for (const [type, f] of [
        ['highpass', low],
        ['lowpass', high],
      ]) {
        const b = ac.createBiquadFilter();
        b.type = type;
        b.frequency.value = f;
        b.Q.value = 0.61;
        node.connect(b);
        node = b;
      }
    node.connect(g);
    s.start(0, random() * s.buffer.duration);
    return g;
  }
  _set(g, v, t = 0.07) {
    if (g) g.gain.setTargetAtTime(v, this.ac.currentTime, t);
  }
  _play(id, v, at, rate = 1, pan = 0, out = this.bus) {
    if (!this.bank || this.muted) return;
    const ac = this.ac,
      src = ac.createBufferSource(),
      g = this._gain(out, v);
    src.buffer = this.bank[id];
    src.playbackRate.value = rate;
    if (pan && ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = pan;
      src.connect(p);
      p.connect(g);
    } else src.connect(g);
    src.start(max(ac.currentTime, at));
  }
  mute(flag) {
    this.muted = !!flag;
    this._set(this.master, this.muted || this.scene === 'silent' ? 0 : 0.77, 0.013);
    if (!this.muted && this.ac?.state === 'suspended') this.unlock();
  }
  mode(name) {
    this.scene = name;
    if (!this.bank || this.active === name) return;
    this.active = name;
    const race = name === 'race',
      stable = name === 'stable',
      result = name === 'results';
    if (!race) this.race = {};
    this.next.fill(0);
    this.birds = this.ac.currentTime + 0.9;
    this.snort = this.ac.currentTime + rnd(7, 14);
    this._set(this.master, this.muted || name === 'silent' ? 0 : 0.77, 0.018);
    this._set(this.track, +race, 0.025);
    this._set(this.idle, +stable, 0.06);
    this._set(this.air, race ? 0.043 : stable ? 0.062 : result ? 0.028 : 0, 0.15);
    this._set(this.leaves, stable ? 0.012 : 0, 0.1);
    this._set(this.crowd, result ? 0.3 : race ? 0.26 : 0, 0.14);
    this._set(this.murmur, result ? 0.038 : race ? 0.029 : 0, 0.14);
    this._set(this.rush, 0, 0.05);
  }
  step(state) {
    this.race = state;
  }
  _schedule() {
    if (!this.bank || this.muted || this.ac.state !== 'running') return;
    const now = this.ac.currentTime;
    if (this.scene === 'stable') {
      if (now >= this.snort) {
        this._play('snort', 0.19, now, rnd(0.92, 1.05), -0.11, this.idle);
        this.snort = now + rnd(22, 44);
      }
      if (now >= this.birds) {
        const p = rnd(-0.84, 0.84),
          bird = Math.floor(random() * 4),
          n = Math.floor(rnd(1, 5));
        for (let i = 0; i < n; i++)
          this._play(
            'bird' + bird,
            rnd(0.044, 0.089),
            now + i * rnd(0.14, 0.21),
            rnd(0.91, 1.07),
            p,
            this.idle,
          );
        this.birds = now + rnd(3.2, 9);
        this._set(this.leaves, rnd(0.005, 0.013), 0.8);
      }
      this._set(this.air, 0.047 + 0.018 * sin(0.76 * now) + 0.012 * sin(1.71 * now), 0.28);
      return;
    }
    if (this.scene !== 'race') return;
    const { speed = 0, effort = 0, crowd = 0, nearby = 0, surface = 'Turf' } = this.race;
    const v = clamp(speed / 21),
      c = clamp(crowd),
      neighbours = clamp(nearby / 7);
    this._set(this.rush, (0.031 + 0.011 * sin(3.25 * now)) * v * v + 0.014 * effort * v, 0.12);
    this._set(this.air, 0.034 + 0.114 * v * v, 0.14);
    this._set(this.crowd, 0.084 + 0.89 * c, 0.16);
    this._set(this.murmur, 0.017 + 0.083 * c, 0.17);
    if (speed < 0.6) {
      this.next.fill(0);
      return;
    }
    // Footfall offsets match the four contacts of the animated gallop.
    const base = surface === 'Dirt' ? 6 : 0;
    for (let h = 0; h < 3; h++) {
      if (h !== 0 && nearby < h) {
        this.next[h] = 0;
        continue;
      }
      if (this.next[h] > now + 0.11) continue;
      const a = (this.next[h] = max(now + 0.003, this.next[h] || now + h * 0.139));
      const stride = (1 / (1.4 + 0.06 * min(22, speed))) * (h === 1 ? 1.043 : h === 2 ? 0.957 : 1);
      const power =
        (h ? 0.065 + 0.043 * neighbours : 0.299 + 0.117 * v + 0.037 * effort) *
        (0.45 + 0.55 * clamp(speed / 8));
      for (let i = 0; i < 4; i++) {
        const delay = [0, 0.115, 0.31, 0.425][i] * stride;
        this._play(
          'hoof' + (base + Math.floor(random() * 6)),
          power * [0.86, 0.53, 1, 0.67][i] * rnd(0.88, 1.1),
          a + delay + rnd(-0.003, 0.003),
          rnd(0.91, 1.08) * [0.86, 0.94, 1.1, 1][i],
          (h === 1 ? -0.49 : h === 2 ? 0.49 : 0) + (i % 2 ? 0.12 : -0.12),
          h ? this.pack : this.track,
        );
      }
      this.next[h] = a + stride * rnd(0.985, 1.015);
    }
  }
  fx(name) {
    if (!this.bank || this.muted) return;
    const t = this.ac.currentTime;
    const hit = (id, v, delay = 0, rate = 1, pan = 0) => this._play(id, v, t + delay, rate, pan);
    switch (name) {
      case 'click':
        hit('click', 0.3, 0, rnd(0.94, 1.08));
        break;
      case 'feed':
        hit('snort', 0.23);
        hit('crunch', 0.21, 0.21, 0.84);
        hit('crunch', 0.15, 0.44, 0.79, 0.09);
        break;
      case 'train':
        hit('hoof0', 0.29);
        hit('hoof3', 0.23, 0.087, 1.03, 0.12);
        hit('gust', 0.14, 0.012, 1.52);
        break;
      case 'reward':
        hit('snap', 0.19);
        for (let j = 0; j < 5; j++) hit('metal', 0.19, j * 0.032, rnd(0.74, 1.07), rnd(-0.3, 0.3));
        break;
      case 'gate':
        hit('gate', 0.48);
        hit('snap', 0.29, 0.074, 0.7, 0.47);
        break;
      case 'countdown':
        hit('tick', 0.27);
        break;
      case 'finish': {
        hit('snap', 0.33);
        hit('gust', 0.28, 0.016, 0.84);
        const s = this.ac.createBufferSource(),
          g = this._gain(this.bus, 0);
        s.buffer = this.bank.stand;
        g.gain.linearRampToValueAtTime(0.92, t + 0.24);
        g.gain.setTargetAtTime(0, t + 0.82, 0.61);
        s.connect(g);
        s.start(t);
        s.stop(t + 4.4);
        break;
      }
      case 'burst':
        hit('gust', 0.43);
        hit('snap', 0.15, 0.013, 0.68);
        break;
    }
  }
}
