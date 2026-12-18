(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }

  /* ---------- 1. BALANCE CENTER ---------- */
  var hub = $('hub'), hubInfo = $('hub-info');
  var MODES = {
    ok: 'All three signals agree. The balance center gets a clear, matching picture of where your head is and how it is moving, so your vision stays steady, your posture adjusts automatically, and you feel solid.',
    neck: 'After a whiplash injury, the sensors in the neck muscles and joints can send a distorted report of where the head is. The inner ear and eyes say one thing, the neck says another. The balance center has to sort out the conflict, and many people describe the result as feeling foggy, off balance or lightheaded, often worse with neck movement.',
    ear: 'If the inner ear sends a wrong signal (for example loose crystals, or inflammation of the balance nerve), it can report spinning when you are still. Because the inner ear is such a strong input, this often causes true vertigo: the room seems to spin.',
    eyes: 'Sitting at a red light when the car beside you rolls forward, your eyes say you are moving, but your inner ear and neck say you are still. That brief lurch is a harmless version of sensory mismatch. Busy patterns, scrolling screens and grocery aisles can trigger the same feeling in someone whose balance system is already struggling.'
  };
  var NODES = {
    eyes: 'Eyes: tell the brain how the world is moving relative to you. Vision is a strong balance input, which is why balance is harder with your eyes closed.',
    ear: 'Inner ear: three fluid-filled canals sense head rotation, and two small chambers (utricle and saccule) sense tilt, gravity and straight-line movement.',
    neck: 'Neck: the joints and small muscles at the top of the neck are rich in position sensors. They tell the brain where the head is relative to the body. Their signals reach the vestibular nuclei directly.',
    hub: 'Balance center (vestibular nuclei): a group of nerve cells in the brainstem that compares all three inputs and works closely with the cerebellum to fine-tune the response.',
    o1: 'Steady vision: the balance center drives eye reflexes that keep the world still when your head moves (see demo 2).',
    o2: 'Upright posture: signals travel down the spinal cord to the muscles of the neck, trunk and legs to keep you upright without thinking about it.',
    o3: 'Feeling steady: information also goes up to the brain areas that create your sense of where you are in space. When the inputs conflict, that sense is what feels "off".'
  };
  var hubMode = 'ok';
  document.querySelectorAll('[data-mode]').forEach(function (b) {
    b.addEventListener('click', function () {
      hubMode = b.getAttribute('data-mode');
      document.querySelectorAll('[data-mode]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      hub.setAttribute('class', 'dz-svg mode-' + hubMode);
      clearSel();
      hubInfo.textContent = MODES[hubMode];
    });
  });
  function clearSel() { hub.querySelectorAll('.sel').forEach(function (n) { n.classList.remove('sel'); }); }
  hub.querySelectorAll('[data-node]').forEach(function (n) {
    function go() { clearSel(); n.classList.add('sel'); hubInfo.textContent = NODES[n.getAttribute('data-node')]; }
    n.addEventListener('click', go);
    n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  hubInfo.textContent = MODES.ok;

  /* ---------- 2. GAZE ---------- */
  var turn = $('gz-turn'), play = $('gz-play'), rbtn = $('gz-reflex');
  var face = $('gz-face'), p1 = $('gz-p1'), p2 = $('gz-p2'), w = $('gz-w'), g1 = $('gz-g1'), g2 = $('gz-g2'), gInfo = $('gz-info');
  var reflex = true, playing = false, t0 = 0, last = 0;
  function drawGaze(deg) {
    var s = Math.sin(deg * Math.PI / 180);
    face.setAttribute('transform', 'translate(' + (s * 70).toFixed(1) + ' 0)');
    var pupil = reflex ? -s * 26 : 0;
    p1.setAttribute('cx', 158 + pupil); p2.setAttribute('cx', 222 + pupil);
    var err = reflex ? 0 : -s * 150;
    var vel = err - last; last = err;
    w.setAttribute('x', 500 + err);
    var ghost = Math.min(1, Math.abs(vel) / 6) * 0.35;
    g1.setAttribute('x', 500 + err - vel * 3); g2.setAttribute('x', 500 + err - vel * 6);
    g1.style.opacity = ghost; g2.style.opacity = ghost * 0.6;
  }
  turn.addEventListener('input', function () { drawGaze(+turn.value); });
  function tick(ts) {
    if (!playing) return;
    if (!t0) t0 = ts;
    var d = Math.sin((ts - t0) / 450) * 30;
    turn.value = Math.round(d);
    drawGaze(d);
    requestAnimationFrame(tick);
  }
  play.addEventListener('click', function () {
    playing = !playing; t0 = 0;
    play.textContent = playing ? 'Stop' : 'Auto turn';
    play.classList.toggle('is-on', playing);
    if (playing) requestAnimationFrame(tick); else drawGaze(+turn.value);
  });
  rbtn.addEventListener('click', function () {
    reflex = !reflex;
    rbtn.setAttribute('aria-pressed', reflex);
    rbtn.classList.toggle('is-on', reflex);
    rbtn.textContent = reflex ? 'Reflex working' : 'Reflex not keeping up';
    gInfo.textContent = reflex
      ? 'The reflex is working: the eyes turn opposite to the head and the word stays still.'
      : 'Reflex not keeping up: the eyes ride along with the head, so the word slides and blurs every time the head moves. People describe this as the world bouncing, trouble reading while moving, or dizziness in busy places.';
    drawGaze(+turn.value);
  });
  drawGaze(0);

  /* ---------- 3. CRYSTALS ---------- */
  var cr = $('cr'), canal = $('cr-canal'), dotsG = $('cr-dots'), cup = $('cr-cup');
  var eyeT = $('cr-eye-t'), spinT = $('cr-spin'), crInfo = $('cr-info');
  var CX = 210, CY = 160, R = 104, SAC = { x: 318, y: 96 };
  var N = 6, phi = 0, crystals = [], state = 'healthy', busy = false, fixStep = 0;
  var NS = 'http://www.w3.org/2000/svg';
  for (var i = 0; i < N; i++) {
    var c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', 5); c.setAttribute('class', 'crys');
    dotsG.appendChild(c);
    crystals.push({ el: c, th: 90, off: (i - N / 2) * 3.2, dr: ((i * 37) % 9) - 4, inSac: true });
  }
  function place() {
    canal.setAttribute('transform', 'rotate(' + phi.toFixed(1) + ' ' + CX + ' ' + CY + ')');
    crystals.forEach(function (k, i) {
      var x, y;
      if (k.inSac) { x = SAC.x + ((i % 3) - 1) * 11; y = SAC.y + (Math.floor(i / 3) - 0.5) * 11; }
      else { var a = (k.th + k.off) * Math.PI / 180, rr = R + k.dr; x = CX + rr * Math.cos(a); y = CY + rr * Math.sin(a); }
      k.el.setAttribute('cx', x.toFixed(1)); k.el.setAttribute('cy', y.toFixed(1));
    });
  }
  function setSpin(on) {
    cr.classList.toggle('spinning', on);
    eyeT.textContent = on ? 'Eyes beating (nystagmus)' : 'Eyes still';
    spinT.textContent = on ? 'The room is spinning!' : ' ';
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function animate(dur, fn) {
    return new Promise(function (res) {
      if (reduce) { fn(1); res(); return; }
      var s = null;
      function f(ts) { if (s === null) s = ts; var t = Math.min(1, (ts - s) / dur); fn(ease(t)); if (t < 1) requestAnimationFrame(f); else res(); }
      requestAnimationFrame(f);
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, reduce ? 0 : ms); }); }
  function rotateTo(target) { var a = phi; return animate(900, function (t) { phi = a + (target - a) * t; place(); }); }
  function settle(spin) {
    var target = 90 - phi;
    var loose = crystals.filter(function (k) { return !k.inSac; });
    var from = loose.map(function (k) { return k.th; });
    if (!loose.length || Math.abs(target - from[0]) < 1) return Promise.resolve();
    return wait(600).then(function () {
      if (spin) setSpin(true);
      return animate(1800, function (t) {
        loose.forEach(function (k, i) { k.th = from[i] + (target - from[i]) * t; });
        cup.setAttribute('transform', 'rotate(' + (Math.sin(t * Math.PI) * 18 * Math.sign(target - from[0])).toFixed(1) + ' 314 160)');
        place();
      });
    }).then(function () { return wait(900); }).then(function () { setSpin(false); });
  }
  function lock(fn) { return function () { if (busy) return; busy = true; Promise.resolve(fn()).then(function () { busy = false; }); }; }

  $('cr-loose').addEventListener('click', lock(function () {
    if (state === 'loose') return;
    state = 'loose'; fixStep = 0;
    var tgt = 90 - phi; while (tgt < 340) tgt += 360;
    crystals.forEach(function (k) { k.inSac = false; k.th = 330; });
    crInfo.textContent = 'A jolt has knocked some crystals into the canal. They sink to the lowest point of the loop. Now tap "Roll over in bed".';
    place();
    return animate(1400, function (t) { crystals.forEach(function (k) { k.th = 330 + (tgt - 330) * t; }); place(); })
      .then(function () { crystals.forEach(function (k) { k.th = ((k.th % 360) + 360) % 360; }); });
  }));
  var rolled = false;
  $('cr-roll').addEventListener('click', lock(function () {
    var target = rolled ? 0 : -100; rolled = !rolled; fixStep = 0;
    if (state !== 'loose') {
      crInfo.textContent = 'Crystals are where they belong, in the utricle, so rolling over moves the fluid normally and nothing spins.';
      return rotateTo(target);
    }
    crInfo.textContent = 'After a short delay the crystals tumble to the new low point, dragging the fluid and bending the sensor (cupula). The canal reports spinning, the eyes beat, and the room seems to spin. As the crystals stop, so does the spinning.';
    return rotateTo(target).then(function () { return settle(true); });
  }));
  var STEPS = [-100, -190, -250];
  $('cr-fix').addEventListener('click', lock(function () {
    if (state !== 'loose') { crInfo.textContent = 'Nothing to reposition. Tap "Knock crystals loose" first.'; return; }
    var go = Promise.resolve();
    if (fixStep === 0 && Math.abs(phi) > 1) { go = rotateTo(0).then(function () { return settle(false); }); rolled = false; }
    return go.then(function () {
      var s = STEPS[fixStep];
      crInfo.textContent = 'Step ' + (fixStep + 1) + ' of 3: each head position lets gravity carry the crystals further around the loop, away from the sensor.' + (fixStep < 2 ? ' Tap again for the next step.' : '');
      return rotateTo(s).then(function () { return settle(fixStep === 0); });
    }).then(function () {
      fixStep++;
      if (fixStep >= 3) {
        crystals.forEach(function (k) { k.inSac = true; });
        place(); state = 'healthy'; fixStep = 0;
        crInfo.textContent = 'The crystals have dropped back into the utricle, where they no longer disturb the canal. Tap "Reset" to start again.';
      }
    });
  }));
  $('cr-reset').addEventListener('click', lock(function () {
    state = 'healthy'; rolled = false; fixStep = 0;
    crystals.forEach(function (k) { k.inSac = true; });
    setSpin(false); cup.removeAttribute('transform');
    crInfo.textContent = 'Healthy ear: the crystals sit in the utricle, outside the loop, so rolling over does nothing. Tap "Knock crystals loose".';
    return rotateTo(0);
  }));
  place();

  /* ---------- 4. LASER ---------- */
  var head = $('ls-head'), beam = $('ls-beam'), dot = $('ls-dot'), marks = $('ls-marks'), lsInfo = $('ls-info');
  var HX = 320, HY = 230, WY = 29, neck = 'ok', lsBusy = false, tries = [];
  var DIST = HY - WY;
  var zone = Math.tan(4.5 * Math.PI / 180) * DIST;
  $('ls-zone').setAttribute('x', (320 - zone).toFixed(1));
  $('ls-zone').setAttribute('width', (2 * zone).toFixed(1));
  function aim(deg) {
    head.setAttribute('transform', 'rotate(' + deg.toFixed(1) + ' ' + HX + ' ' + HY + ')');
    var a = deg * Math.PI / 180;
    var x = HX + Math.tan(a) * DIST;
    var inside = Math.abs(deg) < 60;
    beam.setAttribute('x2', inside ? x.toFixed(1) : (HX + Math.sin(a) * 160).toFixed(1));
    beam.setAttribute('y2', inside ? WY + 7 : (HY - Math.cos(a) * 160).toFixed(1));
    dot.style.opacity = inside && x > 40 && x < 600 ? 1 : 0;
    dot.setAttribute('cx', x.toFixed(1));
  }
  document.querySelectorAll('[data-neck]').forEach(function (b) {
    b.addEventListener('click', function () {
      neck = b.getAttribute('data-neck');
      document.querySelectorAll('[data-neck]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      tries = []; marks.innerHTML = '';
      lsInfo.textContent = neck === 'ok' ? 'Healthy neck selected. Run the test a few times.' : 'Neck injury selected. Run the test a few times and compare the misses.';
    });
  });
  $('ls-run').addEventListener('click', function () {
    if (lsBusy) return; lsBusy = true;
    var side = Math.random() < 0.5 ? -1 : 1;
    var miss = neck === 'ok' ? (0.5 + Math.random() * 2.5) : (4 + Math.random() * 5);
    miss *= Math.random() < 0.75 ? side : -side;
    lsInfo.textContent = 'Eyes closed. Turning away...';
    animate(800, function (t) { aim(side * 55 * t); })
      .then(function () { return wait(500); })
      .then(function () { lsInfo.textContent = 'Now returning to where the head feels "straight ahead"...'; return animate(1000, function (t) { aim(side * 55 + (miss - side * 55) * t); }); })
      .then(function () {
        var m = document.createElementNS(NS, 'circle');
        m.setAttribute('r', 4); m.setAttribute('class', 'mark');
        m.setAttribute('cx', (HX + Math.tan(miss * Math.PI / 180) * DIST).toFixed(1)); m.setAttribute('cy', 29);
        marks.appendChild(m);
        tries.push(Math.abs(miss));
        var avg = tries.reduce(function (a, b) { return a + b; }, 0) / tries.length;
        lsInfo.textContent = 'Missed by ' + Math.abs(miss).toFixed(1) + '\u00b0. Average of ' + tries.length + ' tr' + (tries.length === 1 ? 'y' : 'ies') + ': ' + avg.toFixed(1) + '\u00b0. ' +
          (avg > 4.5 ? 'That is outside the shaded zone, the kind of result that suggests neck position sense is off.' : 'That is inside the shaded zone, a typical result.');
        return wait(700);
      })
      .then(function () { return animate(500, function (t) { aim(miss * (1 - t)); }); })
      .then(function () { lsBusy = false; });
  });
  aim(0);

  /* ---------- 5. SORTER ---------- */
  var OPTS = [
    { k: 'spin', t: 'The room spins, or I feel like I am spinning',
      h: 'Spinning (vertigo)',
      a: 'Usually points to the inner ear or its connections in the brain. Brief spells of spinning when you roll over, lie down or look up are typical of loose crystals (BPPV). Constant spinning for days with nausea suggests inflammation of the balance nerve. Spinning with any stroke warning sign is an emergency.',
      e: 'Positional tests for loose crystals, a careful eye movement exam, a neurological screen, and referral to ENT or neurology when needed.' },
    { k: 'faint', t: 'Lightheaded, like I might faint',
      h: 'Lightheadedness',
      a: 'This is usually not the inner ear. Common causes include a drop in blood pressure when standing, dehydration, low blood sugar, heart rhythm problems and medication side effects. It belongs with your primary care physician, and fainting or chest symptoms need emergency care.',
      e: 'Blood pressure lying and standing, pulse, a medication review, and coordination with your physician.' },
    { k: 'walk', t: 'Off balance or unsteady when I walk',
      h: 'Unsteadiness (disequilibrium)',
      a: 'Balance depends on the inner ear, vision, sensation in the feet, the neck, the cerebellum and muscle strength, so several systems can be involved at once. After an injury, the neck and the inner ear are common contributors, and concussion must be considered.',
      e: 'Balance tests on firm and soft surfaces with eyes open and closed, a neurological exam including sensation and coordination, and neck position sense testing.' },
    { k: 'fog', t: 'Foggy or floaty, worse when I move my neck',
      h: 'Foggy, neck-related dizziness',
      a: 'This pattern is common after whiplash and concussion. It may come from distorted signals from the neck (cervicogenic dizziness), from a concussion, or both. Neck-related dizziness is diagnosed only after inner ear, brain and blood pressure causes have been considered.',
      e: 'Neck position sense testing, smooth pursuit eye testing with the head turned, a concussion screen, a full neck exam, and imaging when the history calls for it.' }
  ];
  var opts = $('so-opts'), out = $('so-out');
  opts.innerHTML = OPTS.map(function (o) { return '<button type="button" class="dz-btn dz-opt" data-k="' + o.k + '">' + o.t + '</button>'; }).join('');
  opts.querySelectorAll('[data-k]').forEach(function (b) {
    b.addEventListener('click', function () {
      var o = OPTS.filter(function (x) { return x.k === b.getAttribute('data-k'); })[0];
      opts.querySelectorAll('[data-k]').forEach(function (x) { x.classList.toggle('is-on', x === b); });
      out.innerHTML = '<h3>' + o.h + '</h3><p><strong>What it often points to:</strong> ' + o.a + '</p><p><strong>What an exam checks:</strong> ' + o.e + '</p>' +
        '<p>Read more: <a href="/blog-dizziness-neck-injury">dizziness after a neck injury</a>.</p>';
    });
  });
  function show(id) { ['so-1', 'so-911', 'so-2'].forEach(function (x) { $(x).hidden = x !== id; }); }
  $('so-yes').addEventListener('click', function () { show('so-911'); });
  $('so-no').addEventListener('click', function () { show('so-2'); });
  function back() { out.innerHTML = ''; opts.querySelectorAll('.is-on').forEach(function (x) { x.classList.remove('is-on'); }); show('so-1'); }
  $('so-back').addEventListener('click', back);
  $('so-back2').addEventListener('click', back);
})();
