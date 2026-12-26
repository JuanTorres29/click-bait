// From the first screen to the results with nothing but the button, as in a booth that has no mouse:
// one arcade button wired as a key, two of them, and a gamepad whose cable comes out.
//
//   npm run build && node scripts/button.ts [msedge|chrome]
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { type Page, chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: process.argv[2] ?? 'chrome', args: ['--mute-audio'] });

/** A visitor's browser with a fast clock and gamepads that the script moves. */
async function sit(): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.addInitScript(() => {
    Object.assign(window, { pads: [] });
    Object.defineProperty(navigator, 'getGamepads', { value: () => (window as unknown as { pads: unknown[] }).pads });
  });
  await context.clock.install();
  const page = await context.newPage();
  page.on('pageerror', (e) => assert.fail(e));
  await page.goto(pathToFileURL('dist/index.html').href);
  await page.waitForSelector('#app[data-screen=title]');
  return page;
}
const wait = (page: Page, seconds: number) => page.context().clock.runFor(seconds * 1000);
const app = (page: Page) =>
  page.evaluate(() => {
    const { screen, role } = document.getElementById('app')!.dataset;
    return { screen, role, duel: document.getElementById('app')!.hasAttribute('data-duel') };
  });
const pads = (page: Page, pressed: (boolean | null)[]) =>
  page.evaluate((list) => {
    Object.assign(window, { pads: list.map((on) => (on === null ? null : { buttons: [{ pressed: on }] })) });
  }, pressed);
async function tap(page: Page, key: string): Promise<void> {
  await page.keyboard.down(key);
  await wait(page, 0.1);
  await page.keyboard.up(key);
  await wait(page, 0.4);
}

async function check(what: string, run: (page: Page) => Promise<void>): Promise<void> {
  const page = await sit();
  await run(page);
  await page.context().close();
  console.log(`ok  ${what}`);
}

await check('one button plays a whole run, reads the results and starts the next one', async (page) => {
  await tap(page, 'Space');
  assert.deepEqual(await app(page), { screen: 'brief', role: 'thief', duel: false });
  await tap(page, 'Space');
  assert.equal((await app(page)).screen, 'round');
  for (let k = 0; k < 400 && (await app(page)).screen !== 'over'; k++) {
    const { screen } = await app(page);
    if (screen === 'round' || screen === 'brief') await tap(page, 'Space');
    await wait(page, 0.5);
  }
  assert.equal((await app(page)).screen, 'over');
  await tap(page, 'Space');
  assert.equal((await app(page)).screen, 'over', 'a press left over from the last round must not skip the results');
  await wait(page, 2);
  await tap(page, 'Space');
  assert.equal((await app(page)).screen, 'brief');
});

await check('two buttons at once start a duel, also if nobody ever lets go', async (page) => {
  await page.keyboard.down('a');
  await page.keyboard.down('l');
  await wait(page, 0.2);
  assert.deepEqual(await app(page), { screen: 'brief', role: 'both', duel: true });
  await wait(page, 3);
  assert.equal((await app(page)).screen, 'round');
});

await check('a gamepad starts too, and the game goes on when its cable comes out', async (page) => {
  await pads(page, [true]);
  await wait(page, 0.5);
  assert.equal((await app(page)).screen, 'brief');
  await pads(page, [null]);
  await wait(page, 0.1);
  await tap(page, 'Space');
  assert.equal((await app(page)).screen, 'round');
});

await check('the staff can use its panel without starting a game', async (page) => {
  await page.click('#setup-open');
  await tap(page, 'x');
  await pads(page, [true]);
  await wait(page, 0.5);
  assert.equal((await app(page)).screen, 'title');
});

await check('a click with the mouse does not keep the space bar for itself', async (page) => {
  await page.click('#lang');
  await tap(page, 'Space');
  assert.equal(await page.getAttribute('html', 'lang'), 'es');
  assert.equal((await app(page)).screen, 'brief');
});

await check('F is for full screen in the menu and one more button in a round', async (page) => {
  const full = () => page.evaluate(() => document.fullscreenElement !== null);
  await tap(page, 'Space');
  await tap(page, 'f');
  assert.equal((await app(page)).screen, 'round');
  assert.equal(await full(), false);
  await page.reload();
  await page.waitForSelector('#app[data-screen=title]');
  await tap(page, 'f');
  await page.waitForFunction(() => document.fullscreenElement !== null, undefined, { polling: 50 });
  assert.equal((await app(page)).screen, 'title');
  await tap(page, 'f');
  assert.equal(await full(), true, 'a second F must not leave the full screen');
});

await browser.close();
