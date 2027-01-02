/** Runs inside the page, after the game has opened with `?manual`. The game's own handle moves it, see `Handle` in src/app/main.ts. */
(() => {
  const SECOND = 1000;
  const radians = Math.PI / 180;
  const next = () => new Promise((go) => requestAnimationFrame(go));
  const middle = (list, part = 0.5) => (list.length ? list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * part))] : null);

  // The game asks the window how large it is, so the window can say anything.
  let size = [innerWidth, innerHeight];
  const say = (name, value) => Object.defineProperty(window, name, { configurable: true, get: value });
  // `dense` is how many of the screen's pixels the window counts as one, as on a laptop, so that Resolution Scale has what to scale.
  const resize = (to, dense = 1) => {
    size = to.map((v) => v / dense);
    say('devicePixelRatio', () => dense);
    say('innerWidth', () => size[0]);
    say('innerHeight', () => size[1]);
  };

  window.ready = async () => {
    while (!window.telepath) await next();
  };

  window.bench = async (load) => {
    const game = window.telepath;
    const gl = game.view.renderer.getContext();
    const timer = load.timer === false ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const out = [];

    const stand = ([x, y, z, yaw, pitch]) => {
      Object.assign(game.world.player, { x, y, z, vx: 0, vy: 0, vz: 0 });
      game.controls.yaw = yaw * radians;
      game.controls.pitch = pitch * radians;
    };

    /** Draws for a while, with time in the game running as it would. */
    const run = async (seconds, each) => {
      const frames = [];
      const script = [];
      const card = [];
      const asked = [];
      let owed = 0;
      let before = await next();
      const began = before;
      const collect = () => {
        if (!timer) return;
        while (asked.length && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) {
          const q = asked.shift();
          if (!gl.getParameter(timer.GPU_DISJOINT_EXT)) card.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
          gl.deleteQuery(q);
        }
      };
      while (before - began < seconds * SECOND) {
        const now = performance.now();
        owed = Math.min(owed + (frames.at(-1) ?? 0) / SECOND, 0.1);
        each?.((before - began) / (seconds * SECOND));
        for (; owed >= 1 / 60; owed -= 1 / 60) game.step(1);
        each?.((before - began) / (seconds * SECOND));
        const q = timer && asked.length < 8 ? gl.createQuery() : null;
        if (q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
        game.draw();
        if (q) {
          gl.endQuery(timer.TIME_ELAPSED_EXT);
          asked.push(q);
        }
        script.push(performance.now() - now);
        collect();
        const after = await next();
        frames.push(after - before);
        before = after;
      }
      for (let i = 0; asked.length && i < 60; i++) {
        await next();
        collect();
      }
      return { frames, script, card };
    };

    const test = async (place, level, to, seconds, each) => {
      const from = Date.now();
      const { frames, script, card } = await run(seconds, each);
      if (gl.isContextLost()) throw new Error('lost');
      const { calls, triangles } = game.stats();
      const { width, height } = game.view.canvas;
      out.push({
        map: load.map, place, level: level.name, size: to, drawn: [width, height], from, to: Date.now(), frames: frames.length,
        fps: (frames.length * SECOND) / frames.reduce((a, b) => a + b, 0), low: SECOND / middle(frames, 0.99), worst: Math.max(...frames),
        script: middle(script), card: middle(card), calls, triangles,
      });
    };

    for (const [nth, to] of load.sizes.entries()) {
      resize(to, load.dense);
      const now = ({ once }) => !once || nth === 0;
      for (const level of load.levels.filter(now)) {
        Object.assign(game.view.settings, level.set);
        if (level.hour !== undefined) game.clock.hour = level.hour;
        for (const { name, at } of load.places.filter(now)) {
          stand(at);
          game.step(2);
          game.draw();
          // What stands here is there at once, as after a journey behind the loading bar.
          game.view.settle();
          await run(1);
          await test(name, level, to, 2.5);
        }
        // One option at a time. What nothing was changed for is measured before and after, since a computer gets slower as it warms up.
        if (nth === 0 && level === load.levels[0]) for (const { name, at, swaps } of load.places) {
          if (!swaps) continue;
          stand(at);
          game.step(2);
          game.draw();
          game.view.settle();
          await run(1);
          const first = out.length;
          const plain = [];
          // Some options let houses or shops be built again, which takes a while in the game and would count for the next one here.
          const ready = async () => {
            game.step(2);
            game.draw();
            game.view.settle();
            await run(0.4);
          };
          const bare = async () => {
            await ready();
            await test(name, level, to, 1.6);
            plain.push(out.pop().fps);
          };
          await bare();
          for (const swap of load.swaps) {
            const old = Object.fromEntries(Object.keys(swap.set).map((k) => [k, game.view.settings[k]]));
            Object.assign(game.view.settings, swap.set);
            const { view } = game, { traffic } = view.stage.city;
            const gone = { lights: traffic.shining, cars: [traffic.group], people: [view.crowd.group, view.crowd.shade] }[swap.hide] ?? [];
            // Hidden by a layer no camera sees, since the game itself switches `visible` all the time.
            const all = gone.flatMap((o) => { const list = []; o.traverse((m) => list.push([m, m.layers.mask])); return list; });
            for (const [m] of all) m.layers.mask = 1 << 30;
            await ready();
            await test(name, level, to, 1.6);
            out.at(-1).swap = swap.name;
            Object.assign(game.view.settings, old);
            for (const [m, mask] of all) m.layers.mask = mask;
          }
          await bare();
          out.slice(first).forEach((t, i, all) => (t.plain = plain[0] + ((plain[1] - plain[0]) * (i + 1)) / (all.length + 1)));
        }
        for (const { name, seconds, path } of load.flights.filter(now)) {
          stand(path[0]);
          game.step(2);
          game.draw();
          game.view.settle();
          await run(1);
          const fly = (t) => {
            const k = Math.min(t, 0.9999) * (path.length - 1);
            const [a, b] = [path[Math.floor(k)], path[Math.floor(k) + 1]];
            stand(a.map((v, i) => v + (b[i] - v) * (k % 1)));
          };
          await test(name, level, to, seconds, fly);
        }
      }
    }
    return out;
  };
})();
