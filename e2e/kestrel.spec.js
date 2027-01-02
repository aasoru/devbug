import { test, expect, GAME_CLOCK, GAME_LOAD, meetFirstWave, SMALL_WINDOW } from './fixtures.js';

const game = (page) => page.getByRole('application', { name: /Kestrel/ });
const seconds = async (page) => {
  const [m, s] = (await page.getByTestId('kestrel-time').textContent()).split(':');
  return Number(m) * 60 + Number(s);
};
// Opens the game with `pilot` as the one kept from earlier visits (none: a new one).
const open = async (page, pilot) => {
  if (pilot) {
    await page.addInitScript((saved) => {
      if (!localStorage.getItem('kestrel:pilot')) localStorage.setItem('kestrel:pilot', saved);
    }, JSON.stringify(pilot));
  }
  await page.goto('/kestrel');
  await expect(game(page).locator('canvas')).toBeVisible(GAME_LOAD);
};

test.describe('Kestrel', () => {
  test.use({ viewport: SMALL_WINDOW });

  test('is linked from nowhere and asks not to be indexed', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('a[href="/kestrel"]')).toHaveCount(0);
    await page.goto('/kestrel');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  });

  test('buys and sells in the hangar, and remembers it', async ({ page }) => {
    await open(page, { credits: 100_000, energy: 100, bombs: 1 });
    await page.getByRole('button', { name: 'Hangar' }).click();
    const said = page.getByTestId('kestrel-shop-said');
    await page.getByRole('button', { name: /^Buy .*Air-to-air missiles/ }).click();
    await expect(said).toHaveText('Air-to-air missiles: bought');
    await expect(page.getByTestId('kestrel-credits')).toHaveText('36,000 credits');
    await page.getByRole('button', { name: /^Buy .*Heavy beam/ }).click();
    await expect(said).toHaveText('You are 914,000 credits short');
    await page.getByRole('button', { name: /^Buy .*Shield energy/ }).click();
    await expect(said).toContainText('can’t carry any more');
    await page.reload();
    await page.getByRole('button', { name: 'Hangar' }).click();
    await expect(page.getByTestId('kestrel-credits')).toHaveText('36,000 credits');
    await page.getByRole('button', { name: /^Sell .*Air-to-air missiles/ }).click();
    await expect(page.getByTestId('kestrel-credits')).toHaveText('68,000 credits');
  });

  test('flies with the keys alone: hangar, take off, weapons, bomb, pause', async ({ page }) => {
    test.slow(); // GAME_CLOCK is as long as a whole test's usual limit
    await open(page, { credits: 0, energy: 100, extra: 500, bombs: 2, weapons: ['interceptor', 'striker'], selected: 'interceptor' });
    await game(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Hangar' })).toBeVisible();
    await game(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Air-to-air missiles: change weapon' })).toBeVisible();
    await page.keyboard.press('e');
    await expect(page.getByRole('button', { name: 'Air-to-ground missiles: change weapon' })).toBeVisible();
    await page.keyboard.press('b');
    await expect(page.getByRole('button', { name: 'Bomb × 1' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
    const at = await seconds(page);
    await page.waitForTimeout(1200);
    expect(await seconds(page)).toBe(at);
    await page.keyboard.press('Escape');
    await expect.poll(() => seconds(page), GAME_CLOCK).toBeGreaterThan(at);
  });

  test('the buttons over the field do the same, and leave the keys working', async ({ page }) => {
    await open(page, { credits: 0, energy: 100, extra: 500, bombs: 2, weapons: ['interceptor', 'striker'], selected: 'interceptor' });
    await page.getByRole('button', { name: 'Hangar' }).click();
    await page.getByRole('button', { name: 'Take off' }).click();
    await page.getByRole('button', { name: /change weapon/ }).click();
    await expect(page.getByRole('button', { name: 'Air-to-ground missiles: change weapon' })).toBeVisible(); // once, not twice
    await page.getByRole('button', { name: /^Bomb/ }).click();
    await expect(page.getByRole('button', { name: 'Bomb × 1' })).toBeVisible();
    await expect(game(page)).toBeFocused();
    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  });

  test('shot down, the pilot is back as they took off', async ({ page }) => {
    test.slow(); // GAME_CLOCK is as long as a whole test's usual limit
    await open(page, { credits: 500, energy: 1, extra: 0, bombs: 1 });
    await page.getByRole('button', { name: 'Hangar' }).click();
    await page.getByRole('button', { name: 'Take off' }).click();
    await page.keyboard.press('b'); // over an empty sea: only to have one less
    await expect(page.getByRole('button', { name: 'Bomb × 0' })).toBeVisible();
    await meetFirstWave(page);
    await expect(page.getByRole('heading', { name: 'Shot down' })).toBeVisible(GAME_CLOCK);
    await page.getByRole('button', { name: 'Hangar' }).click();
    await expect(page.getByTestId('kestrel-credits')).toHaveText('500 credits');
    await expect(page.getByText('1 of 5')).toBeVisible(); // the bomb too
  });

  test('starting over asks first, and then begins from nothing', async ({ page }) => {
    await open(page, { credits: 9_000, energy: 50, weapons: ['micro'], flown: 3 });
    await expect(page.getByTestId('kestrel-pilot')).toHaveText('9,000 credits · 3 missions flown');
    await page.getByRole('button', { name: 'New pilot' }).click();
    await expect(page.getByRole('button', { name: 'Keep my pilot' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'New pilot' })).toBeFocused();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Start over' }).click();
    await expect(page.getByTestId('kestrel-pilot')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'New pilot' })).toHaveCount(0);
  });

  test('is wider than tall, and full screen from its menu', async ({ page }) => {
    await open(page);
    const { width, height } = await game(page).boundingBox();
    expect(width).toBeGreaterThan(height * 1.5);
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.getAttribute('role'))).toBe('application');
    await expect(page.getByRole('button', { name: 'Full screen' })).toHaveCount(0); // it already is
  });

  test('a phone held upright is asked to turn, and can be played as it is', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    await open(page);
    await expect(page.getByText('Turn your phone')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Hangar' })).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.getByText('Turn your phone')).toBeHidden();
    await context.close();
  });

  // Spanish has the longest labels.
  for (const [frame, width, height] of [['desktop', 1280, 900], ['phone, sideways', 844, 390], ['phone, upright', 390, 844]]) {
    test(`every button in the hangar stays inside its card (${frame})`, async ({ browser }) => {
      const context = await browser.newContext({ locale: 'es-ES', viewport: { width, height } });
      const page = await context.newPage();
      await open(page);
      await page.getByRole('button', { name: 'Hangar' }).click();
      const spilling = await game(page).getByRole('listitem').getByRole('button').evaluateAll((buttons) => (
        buttons.filter((button) => button.getBoundingClientRect().right > button.closest('li').getBoundingClientRect().right).length
      ));
      expect(spilling).toBe(0);
      await context.close();
    });
  }

  test('speaks Spanish to whoever does', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'es-ES' });
    const page = await context.newPage();
    await open(page);
    await page.getByRole('button', { name: 'Hangar' }).click();
    await expect(page.getByRole('button', { name: 'Despegar' })).toBeVisible();
    await context.close();
  });
});
