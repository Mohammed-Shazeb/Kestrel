// The path is driven by swing phase, speed and player input. Every offset passes
// through the same obstruction checks as a manual orbit.
function flightCamera(dt) {
  const a = cam, r = route;
  const reduced = prefs.reducedMotion;
  const view = r.view ??= {
    yaw: r.theta + (a.yaw ?? 0), pitch: a.pitch ?? .2, roll: a.roll ?? 0,
    dist: a.dist ?? 4.9, f: a.f ?? .89, lead: a.lead ?? 0,
    launchYaw: a.yaw ?? 0, launchLead: a.lead ?? 0
  };
  const speed = sweepEase(Math.hypot(p.v, p.vy), 7, 88);
  const pace = sweepEase(p.v, 5, 52);
  const alt = sweepEase(p.y, 13, 145);
  const drop = sweepEase(-p.vy, 0, 67);
  const rise = sweepEase(p.vy, 0, 35);
  const room = sweepEase(p.clearance, 3, 24);
  const lean = clamp((p.bank || 0) * 1.7, -1, 1);
  const steering = Math.max(Math.abs(p.steer || 0), Math.abs(r.rate) * .46);
  const aiming = drag?.look || Math.abs(r.orbitInput) > .01 || Math.abs(r.look) > .08;
  const freedom = reduced || aiming ? 0 : 1 - sweepEase(steering, .1, .86);
  const launch = r.launch === 0 && !ground && !r.diving && !r.zip && !rope
    ? 1 - sweepEase(elapsed, .14, 1.8) : 0;
  const release = elapsed - r.releasedAt;
  const duration = r.flipDuration || .52;
  const phase = release / duration;
  const airborne = !r.water && !rope && !ground && !r.zip && !r.diving && !r.wall && !r.wings;
  const trick = airborne && r.flipDuration && !reduced
    ? sweepEase(phase, 0, .34) * (1 - sweepEase(phase, .51, 1)) : 0;
  const power = trick * r.releasePower * room;
  const opening = launch * freedom;

  // Start lifting the view just before the low point, as the rope swings
  // overhead. A turn, a dive or a manual camera move takes priority.
  let arc = 0, ahead = 0, swingSide = 0;
  if (rope && !rope.corner) {
    const forward = (rope.ax - r.x) * rope.fx + (rope.az - r.z) * rope.fz;
    ahead = clamp((forward - p.v * .12) / Math.max(25, rope.reach), -1, 1);
    arc = sweepEase(rope.age, .015, .32);
    swingSide = rope.s * arc * (1 - sweepEase(ahead, -.33, .54));
  } else if (airborne && r.flipDuration && !reduced) {
    swingSide = r.releaseSide * (1 - sweepEase(phase, .04, .58));
  }
  let pitch = .145 + alt * .235 + drop * .68 - rise * .34;
  const swingPitch = .065 + .068 * alt + .48 * ahead + .15 * drop - .13 * rise;
  pitch = mix(pitch, swingPitch, arc * .91);
  pitch = mix(pitch, .24 + .07 * drop, r.wings);
  if (r.diving) pitch = .68 + .53 * drop;
  if (r.zip) pitch = clamp(.19 - Math.atan2(p.vy, p.v) * .54, -.26, .86);
  pitch = ground ? (r.perched ? .237 : .152) : mix(.145, pitch, room);
  pitch = mix(pitch, -.35, r.wall);
  pitch = reduced ? mix(.2, pitch, .51) : mix(pitch - .19 * power * freedom, .08, opening);

  if (r.water) pitch = .255;
  view.immersion=mix(view.immersion||0,r.water?1:0,1-Math.exp(-dt*10));
  const shoulder = .26 * swingSide + .62 * power * r.releaseSide;
  const skew = lean * .095 + clamp(p.vx * .004, -.09, .09) + shoulder * freedom;
  const orbit = mix(skew, view.launchYaw + .39 * sin(PI * launch), opening);
  const yaw = r.theta + r.orbitInput + (reduced ? 0 : orbit);
  const yawRate = aiming ? 25 : reduced ? 21 : 7.1 + 8.5 * sweepEase(steering, 0, .8);
  a.yaw = settleView(view, 'yaw', yaw, yawRate, dt, true) - r.theta;
  a.pitch = settleView(view, 'pitch', clamp(pitch + r.look, -.67, 1.31),
    r.look ? 17 : r.wall > .18 ? 12 : 6.35, dt);
  const bank = -.138 * lean - clamp(r.rate * .027, -.07, .07)
    + .066 * swingSide + .105 * power * r.releaseSide - .09 * sin(PI * opening);
  a.roll = settleView(view, 'roll', reduced ? 0 : bank*(1-.86*view.immersion), 7.6, dt);

  // Preserve the original gameplay lens and follow distance.
  const impact = 1 - sweepEase(elapsed - (r.caught ?? -10), .02, .62);
  const toss = sweepEase(release,0,.29)*(1-sweepEase(release,.32,1.19))*r.releasePower;
  const outset = r.launch===0 && !ground ? 1-sweepEase(elapsed,0,2.85) : 0;
  const lens = .942-.134*speed-(r.zip?.038:0)-.042*impact+.055*toss;
  a.f = settleView(view,'f',reduced?.889:lens,10.4,dt);
  const cruise = 4.47+clamp((p.v-5)/44)*.57+speed*.61+alt*.42+.46*r.wings;
  const radius = r.water ? 3.8 : ground ? (r.perched?3.85:4.75) : cruise-(reduced?0:.64*toss+.57*outset);
  const aspectScale = clamp(.76*h/w,1,1.67);
  a.dist = settleView(view,'dist',radius*aspectScale,9.3,dt);
  const targetLead = clamp(p.vx * .029 - lean * .35, -.43, .43) * (reduced ? .4 : 1);
  const lead = mix(targetLead - .31 * shoulder * freedom, view.launchLead, opening);
  a.lead = settleView(view, 'lead', lead, 9.8, dt);
  const tilt = a.pitch + mix(.055, .023, pace);
  const behind = -a.dist * cos(tilt);
  a.x = behind * sin(a.yaw) - a.lead * cos(a.yaw);
  a.z = p.z + behind * cos(a.yaw) + a.lead * sin(a.yaw);
  a.y = p.y + sin(tilt) * a.dist - .69*view.immersion;
  if (p.clearance < 4) a.y = Math.max(a.y, p.y + .22 - .24 * p.clearance);
  avoidCamera(a, dt);
}
