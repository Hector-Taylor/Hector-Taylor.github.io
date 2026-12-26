(() => {
      const figure = document.currentScript.closest('figure');
      const get = selector => figure.querySelector(selector);
      const plot = get('.trace-plot'), svg = get('svg'), handle = get('.trace-handle');
      const signal = get('.trace-signal');
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const rows = ['a','b'].map((id, i) => {
        const group = get('g.trace-' + id);
        const [label, key] = group.querySelectorAll('text');
        return {start: i ? 45 : 11, curve: group.querySelector('path'), label, key,
                bar: group.querySelector('rect'), dot: signal.querySelector('.trace-' + id)};
      });
      const set = (el, attrs) => {
        for (const key in attrs) el.setAttribute(key, attrs[key]);
      };
      // A rapid rise followed by a slower decay. The time axis is dimensionless.
      const rise = 1.15;
      const decay = 24;
      let peak = rise * Math.log(1 + decay / rise);
      const shape = age => age <= 0 ? 0 : -Math.expm1(-age / rise) * Math.exp(-age / decay);
      let amplitude = shape(peak);
      const value = (row, t) => shape(t - row.start) / amplitude;
      let w, height, base, span, t = 53, frame = 0, dragged = null, played = false;
      const x = time => 8 + span * time / 100;
      const strength = n => n === 0 ? 'none' : n < .1 ? 'very small' : n < .35 ? 'small' : n < .7 ? 'moderate' : 'large';
      function draw(time) {
        t = Math.min(100, Math.max(0, time));
        const position = x(t);
        set(signal, {transform:'translate(' + position + ' 0)'});
        set(signal.querySelector('text'), {x:Math.max(45, Math.min(span + 8 - 45, position)) - position});
        const changes = rows.map(row => {
          const n = value(row, t), h = n * height;
          set(row.bar, {height:h, y:base - h});
          set(row.dot, {cy:base - h, visibility:n ? 'visible' : 'hidden'});
          return strength(n);
        });
        const when = t < 11 ? 'Before A' : t === 11 ? 'At A' : t < 45 ? 'Between A and B' : t === 45 ? 'At B' : 'After B';
        set(handle, {'aria-valuenow':Math.round(t), 'aria-valuetext':when + '. Change at A, ' + changes[0] + '. Change at B, ' + changes[1] + '.'});
      }
      function layout() {
        const width = Math.round(plot.getBoundingClientRect().width);
        if (!width || width === w) return;
        w = width;
        const bars = Math.max(66, w * .18), gap = Math.max(16, w * .065);
        const mid = w - bars / 2;
        span = w - bars - gap - 8;
        height = Math.min(146, Math.round(74 + w * .11));
        base = height + 40;
        set(svg, {class:w < 350 ? 'trace-small' : 'trace-wide', viewBox:'0 0 ' + w + ' ' + (base + 45), height:base + 45});
        handle.style.width = x(100) + 7 + 'px';
        handle.style.height = base + 45 + 'px';
        set(get('.trace-axes'), {d:'M8 ' + base + 'h' + span + 'm' + gap + ' 0h' + bars});
        set(get('.trace-change'), {x:mid, y:22});
        rows.forEach((row, i) => {
          const center = mid + (i ? 1 : -1) * bars * .215;
          const points = [];
          for (let j = row.start; j <= 100; j += .125) {
            points.push(x(j).toFixed(2) + ' ' + (base - height * value(row, j)).toFixed(2));
          }
          set(row.curve, {d:'M' + points.join('L') + 'V' + base});
          set(row.label, {x:Math.max(31,x(row.start + peak)) + (i && w < 315 ? 5 : 0), y:22});
          set(row.key, {x:center, y:base + 36});
          set(row.bar, {x:center - bars * .12, width:bars * .24});
        });
        set(signal.querySelector('path'), {d:'M0 32V' + (base + 8)});
        set(signal.lastElementChild, {y:base + 36});
        set(signal.querySelector('circle:last-of-type'), {cy:base + 8});
        draw(t);
      }
      function stop() {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      function interrupt() {
        played = true;
        stop();
      }
      const move = e => draw(Math.round(100 * (e.clientX - svg.getBoundingClientRect().left - 8) / span));
      handle.addEventListener('pointerdown', e => {
        if (e.button !== 0 || !e.isPrimary) return;
        interrupt();
        dragged = e.pointerId;
        handle.setPointerCapture(dragged);
        move(e);
      });
      handle.addEventListener('pointermove', e => { if (dragged === e.pointerId) move(e); });
      handle.addEventListener('lostpointercapture', () => { dragged = null; });
      handle.addEventListener('keydown', e => {
        const keys = {Home:0, End:100, ArrowLeft:t-1, ArrowRight:t+1, ArrowUp:t+1,
                      ArrowDown:t-1, PageUp:t+10, PageDown:t-10};
        if (!Object.hasOwn(keys,e.key)) return;
        e.preventDefault();
        interrupt();
        draw(Math.round(keys[e.key]));
      });
      function finish() {
        if (!frame) return;
        stop();
        draw(53);
      }
      function play() {
        layout();
        if (played || !w || document.hidden || motion.matches) return;
        played = true;
        draw(17);
        const start = performance.now();
        function sweep(now) {
          const u = Math.max(0, Math.min(1, (now - start - 420) / 3300));
          draw(17 + 36 * u * u * (3 - 2 * u));
          frame = u < 1 ? requestAnimationFrame(sweep) : 0;
        }
        frame = requestAnimationFrame(sweep);
      }
      plot.hidden = false;
      layout();
      new ResizeObserver(layout).observe(plot);
      new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= .55) play();
          if (!entry.isIntersecting) finish();
        }
      }, {threshold:[0,.55]}).observe(plot);
      figure.closest('details')?.addEventListener('toggle', e => e.target.open ? layout() : finish());
      handle.addEventListener('focus', interrupt);
      motion.addEventListener('change', finish);
      document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); });
    })();
