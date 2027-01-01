import { test as base, expect } from '@playwright/test';

// Every test fails if the page throws or logs a console error — this catches
// hydration mismatches and React runtime errors even when the UI looks fine.
export const test = base.extend({
  consoleErrors: [
    async ({ page }, use) => {
      const errors = [];
      page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
      });
      await use(errors);
      expect(errors, 'page should not log errors').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

// How long a game may take to show its canvas the first time: its 3D code (three.js) loads on
// demand, then WebGL starts, which on a busy machine running tests in parallel can take longer
// than an expectation's usual 5 s.
export const GAME_LOAD = { timeout: 15_000 };

// For tests that play: they draw by software, several at once, and with a desktop's worth of pixels
// a game runs many times slower than the clock.
export const SMALL_WINDOW = { width: 800, height: 500 };

// In Kestrel, flies up to the top of the field, where the first planes come in and before the shield
// has recharged enough to take the blow: a plane with hardly any goes down in the fourth second, or
// in the eighth if it gets there late, as it's also in the way of the next ones. Best in a SMALL_WINDOW.
export const meetFirstWave = async (page) => {
  const { x, y, width, height } = await page.getByRole('application', { name: /Kestrel/ }).boundingBox();
  const unit = height * 0.076; // one of the field's
  await page.mouse.move(x + width / 2 - 6 * unit, y + height / 2 - 5 * unit);
};

// For what waits for a game's own clock to move on: without a graphics card (as in CI) the game is
// drawn by software and runs several times slower than real time.
export const GAME_CLOCK = { timeout: 30_000 };

// What the user should see for each tool, written out here on purpose (not read from
// shared/tools.js): a typo in the app's list must fail these tests, not pass them.
export const TOOLS = [
  { path: '/chronometer', title: 'Chronometer', sidebar: 'Chronometer', card: 'Stopwatch with lap tracking.' },
  { path: '/text-analizer', title: 'Text Analyzer', sidebar: 'Text Analyzer', card: 'Character, word and line counts with pattern matching.' },
  { path: '/chmod-generator', title: 'CHMOD Generator', sidebar: 'CHMOD Generator', card: 'Calculate Unix file permissions in numeric and symbolic format.' },
  { path: '/json-minifier', title: 'JSON Minifier', sidebar: 'JSON Minifier', card: 'Minify or prettify JSON with size comparison.' },
  { path: '/jwt-decoder', title: 'JWT Decoder', sidebar: 'JWT Decoder', card: 'Inspect JWT header, payload and expiry without a secret key.' },
  { path: '/base64', title: 'Base64 Encoder / Decoder', sidebar: 'Base64', card: 'Encode and decode Base64 with full UTF-8 support.' },
  { path: '/mosaic', title: 'Mosaic', sidebar: 'Mosaic', card: 'Fit images of any size into a frame without cropping, with the least empty space.' },
];

// Pages nothing links to: they work for whoever has the address.
export const UNLISTED = [
  { path: '/sky-raid', title: 'Sky Raid' },
  { path: '/kestrel', title: 'Kestrel' },
];

export const EVERY_PAGE = [...TOOLS, ...UNLISTED];
