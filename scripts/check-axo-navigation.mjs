// Run against dev, preview or production. Install Playwright or set PLAYWRIGHT_MODULE
// to an existing Playwright index.mjs; no game-only test hooks are required.
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const url = process.argv[2] ?? 'http://127.0.0.1:5393';
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.addInitScript(() => {
    let phaser;
    Object.defineProperty(window, 'Phaser', { configurable: true, get: () => phaser, set: value => {
      phaser = value;
      phaser.Game = new Proxy(phaser.Game, { construct(target, args) {
        const game = Reflect.construct(target, args); window.__axoGame = game; return game;
      } });
    } });
  });
  await page.goto(url);
  const menuReady = () => page.waitForFunction(() => window.__axoGame?.scene.isActive('MenuScene') && window.__axoGame.scene.getScene('MenuScene').cards.at(-1)?.alpha === 1);
  await menuReady();
  const tap = async (x, y) => {
    const box = await page.locator('canvas').boundingBox();
    await page.touchscreen.tap(Math.round(box.x + x * box.width / 430), Math.round(box.y + y * box.height / 932));
  };
  await tap(220, 795);
  await page.waitForFunction(() => window.__axoGame.scene.isActive('AxoScene'));
  await page.waitForTimeout(500);
  await tap(308, 42);
  await page.waitForTimeout(1200);
  await tap(215, 45); // An ordinary short tap must work; never hold this button.
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => window.__axoGame.scene.isActive('MenuScene')), true,
    'A short phone tap on MENU must return to the menu');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mouse2.axo.trip')));
  assert.ok(saved?.position, 'Leaving saves the pond position');
  await menuReady();
  await tap(220, 795);
  await page.waitForFunction(() => window.__axoGame.scene.isActive('AxoScene'));
  await page.waitForTimeout(400);
  const resumed = await page.evaluate(() => window.__axoGame.scene.getScene('AxoScene').state);
  assert.deepEqual(resumed.collected, saved.collected);
  assert.deepEqual(resumed.friends, saved.friends);
  assert.ok(Math.hypot(resumed.position.x - saved.position.x, resumed.position.y - saved.position.y) < 2,
    'MENU then play resumes at the saved position');
  console.log('PASS: phone short MENU tap, autosave and resume');
} finally { await browser.close(); }
