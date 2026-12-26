// A day at the booth in a few minutes. Somebody who presses the button at random plays run after
// run on a fast clock, with the crowd's screen open, and nothing may grow: not the memory, not the
// page, not the time that a frame takes.
//
//   npm run build && node scripts/marathon.ts [hours] [msedge|chrome]
import { pathToFileURL } from 'node:url';
import { type Page, chromium } from 'playwright-core';

const hours = Number(process.argv[2] ?? 1);
const browser = await chromium.launch({ channel: process.argv[3] ?? 'chrome', args: ['--mute-audio'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
await context.addInitScript(() => {
  Object.assign(window, { realNow: performance.now.bind(performance) });
});
await context.clock.install();
const booth = await context.newPage();
const errors: string[] = [];
context.on('weberror', (e) => errors.push(e.error().message));
await booth.goto(pathToFileURL('dist/index.html').href);
await booth.waitForSelector('#app[data-screen=title]');
await booth.click('#setup-open');
const [crowd] = await Promise.all([context.waitForEvent('page'), booth.click('#crowd')]);
await crowd.waitForSelector('#app[data-screen=crowd]', { state: 'attached' });

/** The visitors: they come in with the button or with the mouse, hold, tap, forget to let go, walk away in the middle and leave the results on. */
await booth.evaluate(() => {
  const app = document.getElementById('app')!;
  const press = (type: 'keydown' | 'keyup', code: string) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  const click = (id: string) => document.getElementById(id)!.click();
  const tally = { runs: 0, rounds: 0, left: 0, frames: 0, busy: 0, worst: 0 };
  Object.assign(window, { tally });
  const down = new Set<string>();
  let before = '';
  let next = 0;
  let gone = 0;
  const visitor = (now: number) => {
    requestAnimationFrame(visitor);
    const screen = app.dataset.screen!;
    if (screen !== before) {
      if (screen === 'reveal') tally.rounds++;
      if (screen === 'over') tally.runs++;
      if (screen === 'title' && before === 'brief') tally.left++;
      before = screen;
      next = now + 300 + Math.random() * 1500;
    }
    if (now < next || now < gone) return;
    next = now + 60 + Math.random() ** 2 * 2200;
    if (Math.random() < 0.004) gone = now + 70_000;
    const withMouse = Math.random() < 0.5;
    if (screen === 'title' && withMouse) click(Math.random() < 0.75 ? 'solo' : 'duel');
    else if (screen === 'over' && withMouse) click(Math.random() < 0.6 ? 'again' : 'home');
    else {
      const two = app.hasAttribute('data-duel') || (screen === 'title' && Math.random() < 0.4);
      const keys = two ? ['KeyA', 'KeyL'] : ['Space'];
      const code = keys[Math.floor(Math.random() * keys.length)]!;
      press(down.has(code) ? 'keyup' : 'keydown', code);
      if (!down.delete(code)) down.add(code);
    }
  };
  requestAnimationFrame(visitor);
  // How long the game itself takes in every frame, on the real clock
  const ask = window.requestAnimationFrame.bind(window);
  const { realNow } = window as unknown as { realNow: () => number };
  window.requestAnimationFrame = (run) =>
    ask((now) => {
      const start = realNow();
      run(now);
      const took = realNow() - start;
      tally.frames++;
      tally.busy += took;
      tally.worst = Math.max(tally.worst, took);
    });
});

async function weigh(page: Page): Promise<{ mb: number; nodes: number; listeners: number }> {
  const cdp = await context.newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  await cdp.send('Performance.enable');
  const { metrics } = await cdp.send('Performance.getMetrics');
  await cdp.detach();
  const of = (name: string) => metrics.find((m) => m.name === name)!.value;
  return { mb: of('JSHeapUsedSize') / 2 ** 20, nodes: of('Nodes'), listeners: of('JSEventListeners') };
}

console.log(' minute  runs  rounds  left |  booth MB  nodes  listeners  frame ms  worst |  crowd MB  nodes');
const slice = 5;
for (let minute = 0; minute <= hours * 60; minute += slice) {
  const b = await weigh(booth);
  const c = await weigh(crowd);
  const t = await booth.evaluate(() => {
    const { tally } = window as unknown as { tally: Record<'runs' | 'rounds' | 'left' | 'frames' | 'busy' | 'worst', number> };
    const now = { ...tally };
    Object.assign(tally, { frames: 0, busy: 0, worst: 0 });
    return now;
  });
  const cell = (x: number, width: number, digits = 0) => x.toFixed(digits).padStart(width);
  console.log(
    cell(minute, 7), cell(t.runs, 5), cell(t.rounds, 7), cell(t.left, 5), '|',
    cell(b.mb, 9, 1), cell(b.nodes, 6), cell(b.listeners, 10), cell(t.busy / Math.max(1, t.frames), 9, 2), cell(t.worst, 6, 1), '|',
    cell(c.mb, 9, 1), cell(c.nodes, 6),
  );
  if (minute < hours * 60) for (let k = 0; k < slice * 6; k++) await context.clock.runFor(10_000);
}
console.log(errors.length === 0 ? 'No errors.' : `Errors: ${[...new Set(errors)].join('; ')}`);
await browser.close();
process.exitCode = errors.length === 0 ? 0 : 1;
