// Original procedural foley. The two outputs can be mixed independently.
// Schedule in audio time, even when the game advances several physics ticks.
function createFoley(ctx, output, city = output) {
  const limit = x => Math.max(0, Math.min(1, x || 0));
  // Keep both texture generation and small variations out of gameplay's RNG.
  let seed = 27613493;
  function random() {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  }
  const noise = ctx.createBuffer(2, 24000 * 5, 24000);
  for (let c = 0; c < 2; ++c) {
    const a = noise.getChannelData(c);
    for (let i = 0; i < a.length; ++i) a[i] = 2 * random() - 1;
  }
  function air(rate, hz, q) {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
    src.buffer = noise; src.loop = true; src.playbackRate.value = rate;
    filter.type = 'bandpass'; filter.frequency.value = hz; filter.Q.value = q;
    src.connect(filter);
    return {src, filter};
  }
  const sources = new Set(), due = Object.create(null);
  let active = false, last, nextCar, nextHorn, water;
  let fx, urban, rush, slip, cloth, wire, traffic, breeze;
  function start(src, t) {
    sources.add(src);
    src.onended = () => sources.delete(src);
    if (src.buffer) src.start(t, random() * noise.duration);
    else src.start(t);
  }
  // A few continuous bands do the work of all possible crossfades between
  // flight states. Separate offsets/rates prevent audible repetition and combs.
  function band(out, rate, hz, q, lag) {
    const {src, filter} = air(rate, hz, q), trim = ctx.createGain();
    trim.gain.value = 0;
    filter.connect(trim).connect(out);
    start(src, ctx.currentTime);
    return (t, freq, gain) => {
      filter.frequency.setTargetAtTime(freq, t, lag);
      trim.gain.setTargetAtTime(gain, t, lag);
    };
  }
  function begin(t) {
    active = true; last = -1;
    nextCar = t + .7; nextHorn = t + 3 + random() * 5;
    fx = ctx.createGain(); fx.connect(output);
    urban = ctx.createGain(); urban.connect(city);
    rush = band(fx, .51, 110, .73, .085);
    slip = band(fx, .98, 700, .75, .065);
    cloth = band(fx, .88, 880, 1.3, .04);
    wire = band(fx, .72, 300, 10, .03);
    traffic = band(urban, .43, 130, .69, .25);
    breeze = band(urban, .81, 580, .82, .19);
  }
  function stop() {
    if (!active) return;
    active = false; water = false;
    const t = ctx.currentTime;
    for (const bus of [fx, urban]) {
      bus.gain.setValueAtTime(1, t);
      bus.gain.linearRampToValueAtTime(0, t + .024);
    }
    for (const src of sources) src.stop(t + .025);
    sources.clear();
    for (const key in due) delete due[key];
  }
  // Each sound combines filtered texture (q > 0) and/or pitched resonances.
  // The decay is exponential for dry hits, linear for pass-bys and swishes.
  function play(t, dest, q, f0, f1, length, attack, volume, soft = false) {
    const trim = ctx.createGain();
    trim.gain.setValueAtTime(0, t);
    trim.gain.linearRampToValueAtTime(volume, t + attack);
    if (soft) trim.gain.linearRampToValueAtTime(0, t + length);
    else trim.gain.exponentialRampToValueAtTime(.00001, t + length);
    trim.connect(dest);
    let src, freq;
    if (q) {
      const a = air(1, f0, q);
      src = a.src; a.filter.connect(trim); freq = a.filter.frequency;
    } else {
      src = ctx.createOscillator(); src.connect(trim); freq = src.frequency;
    }
    freq.setValueAtTime(f0, t);
    freq.exponentialRampToValueAtTime(f1, t + length * (soft ? .9 : .42));
    start(src, t); src.stop(t + length);
  }
  function pan(t, from, to, len) {
    if (!ctx.createStereoPanner) return urban;
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(from, t);
    panner.pan.linearRampToValueAtTime(to, t + len);
    panner.connect(urban);
    return panner;
  }
  function cars(t, mix) {
    if (mix < .1) return;
    if (t > nextCar) {
      const len = 1.6 + random() * 2, side = random() > .5 ? .85 : -.85;
      const dest = pan(t, side, -side, len), hz = 93 + random() * 60;
      play(t, dest, 1, 840, 345, len, len * .43, .053 * mix, true);
      play(t, dest, 3.6, hz, hz * .72, len, len * .48, .15 * mix, true);
      nextCar = t + len + .8 + random() * 3;
    }
    if (t > nextHorn) {
      const side = random() * 1.2 - .6, dest = pan(t, side, side * .85, .64);
      const hz = 345 + random() * 74, short = random() < .36;
      // Paired detuned horns, each with a softer first overtone.
      for (let j = 0; j < (short ? 2 : 1); ++j) {
        for (const f of [hz, hz * 1.214]) {
          const when = t + j * .23, len = short ? .17 : .34;
          play(when, dest, 0, f, f * .987, len, .029, mix * .011, true);
          play(when, dest, 0, 2 * f, 1.97 * f, len, .022, mix * .004, true);
        }
      }
      nextHorn = t + 9 + random() * 14;
    }
  }
  function update(dt, d) {
    const t = ctx.currentTime;
    if (!active) begin(t);
    water = !!d.water;
    if (t - last < .022) return;
    last = t;
    const vy = d.vy || 0;
    const speed = d.arena ? 0 : limit((Math.hypot(d.speed || 0, vy) - 6) / 81);
    const dive = d.arena ? 0 : limit((-vy - 9) / 66);
    const load = limit(d.tension), wings = limit(d.wings);
    const height = Math.max(0, d.altitude || 0);
    const near = d.street && !d.arena && !water ? 1 / (1 + height / 24) : 0;
    const gust = 1 + .12 * Math.sin(t * 4.7) + .09 * Math.sin(t * 8.1);
    const flutter = 1 + .24 * Math.sin(t * 41) + .14 * Math.sin(t * 57);
    rush(t, 95 + speed * 90, (.104 * speed + .043 * dive) * gust);
    slip(t, 555 + speed * 825 + dive * 310, (.058 * speed + .012 * dive) / gust);
    cloth(t, 840 + 620 * speed, wings * (.029 + .024 * speed) * flutter);
    wire(t, 205 + load * 340 + speed * 80, .19 * load * flutter);
    traffic(t, 118 + 67 * near, (.016 + .044 * near) * gust);
    breeze(t, water ? 370 : 520 + 215 * near, (.012 + .014 * near) / gust);
    cars(t, near);
  }
  function hit(name, strength = 1) {
    const t = ctx.currentTime;
    if (t < due[name] || sources.size >= 34) return;
    if (!active) begin(t);
    due[name] = t + (name === 'step' ? .094 : name === 'wing' ? .35 : .075);
    const vol = .27 + .73 * limit(strength), tune = .9 + random() * .2;
    function layer(q, f0, f1, len, attack, gain, soft = false, delay = 0) {
      play(t + delay, fx, q, f0 * tune, f1 * tune, len, attack, gain * vol, soft);
    }
    switch (name) {
      case 'release':
        layer(2, 3500, 650, .139, .009, .385);
        layer(1, 840, 190, .23, .058, .145, true);
        break;
      case 'jump': case 'dodge': case 'boost': {
        const burst = name === 'boost', jump = name === 'jump';
        const len = burst ? .52 : jump ? .19 : .275;
        layer(.73, burst ? 515 : 1300, 164, len, len * .31, burst ? .22 : .175, true);
        layer(1.3, 940, burst ? 3100 : 1990, len * .62, len * .27, .063, true);
        break;
      }
      case 'wing':
        layer(.83, 470, 2180, .184, .115, .125, true);
        layer(.77, 630, 185, .24, .007, .48, false, .136);
        layer(1.8, 2590, 840, .17, .019, .103, true, .143);
        break;
      case 'land': case 'step': {
        const step = name === 'step';
        if (water) {
          layer(.86, 320, 1320, step ? .19 : .43, .047, step ? .08 : .161, true);
          layer(1.4, 3450, 1100, step ? .24 : .51, .014, step ? .12 : .24);
          break;
        }
        layer(0, step ? 152 : 119, 56, step ? .104 : .276, .004, step ? .083 : .26);
        layer(.72, 730, 221, .205, .004, step ? .257 : .52);
        layer(1, 2120, 960, .084, .009, step ? .071 : .15, true, .021);
        if (!step) layer(1.3, 1300, 300, .24, .018, .146, false, .045);
        break;
      }
      case 'punch': case 'hurt': case 'car': {
        const heavy = name !== 'punch';
        layer(0, heavy ? 145 : 199, 49, heavy ? .34 : .205, .003, .225);
        layer(.76, 820, 166, .25, .005, .485);
        layer(1.3, 3020, 625, .116, .002, heavy ? .15 : .26);
        if (name === 'car') {
          layer(0, 312, 265, .49, .004, .076);
          layer(2.5, 2330, 920, .29, .005, .11, false, .076);
        }
        break;
      }
    }
  }
  return {update, hit, stop};
}
