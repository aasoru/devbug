import { test, expect } from './fixtures';

test.describe('Sky Raid', () => {
  const game = (page) => page.getByRole('application', { name: /Sky Raid/ });

  test('loads, starts with the button or Enter, pauses and resumes with P or Esc', async ({ page }) => {
    await page.goto('/sky-raid');
    await expect(game(page).locator('canvas')).toBeVisible(); // three.js loaded, WebGL drawing
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    await expect(page.getByTestId('sky-raid-lives')).toHaveAttribute('aria-label', '3 lives');

    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Start' })).toBeHidden();
    await expect(game(page)).toBeFocused(); // ready for the keys

    await page.keyboard.press('p');
    await expect(page.getByText('Paused')).toBeVisible();
    await page.keyboard.press('p');
    await expect(page.getByText('Paused')).toBeHidden();

    await page.keyboard.press('Escape');
    await expect(page.getByText('Paused')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Paused')).toBeHidden();

    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Resume' }).click();
    await expect(page.getByText('Paused')).toBeHidden();
  });

  test('Enter starts it from the keyboard alone', async ({ page }) => {
    await page.goto('/sky-raid');
    await expect(game(page).locator('canvas')).toBeVisible();
    await game(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Start' })).toBeHidden();
  });

  test('full screen from its button, paused or playing; leaving it pauses the game', async ({ page }) => {
    const fullscreenIsGame = () => page.evaluate(() => document.fullscreenElement?.getAttribute('role') === 'application');
    await page.goto('/sky-raid');
    await expect(game(page).locator('canvas')).toBeVisible();

    await page.getByRole('button', { name: 'Full screen' }).click(); // before starting
    await expect.poll(fullscreenIsGame).toBe(true);
    await expect(game(page)).toBeFocused(); // back to the game, so the keys work
    await page.getByRole('button', { name: 'Start' }).click();
    await page.keyboard.press('Space'); // a key on the game, not a second press of the button
    await expect.poll(fullscreenIsGame).toBe(true);

    // The browser's Esc ends full screen without the page seeing the key: the game pauses.
    await page.evaluate(() => document.exitFullscreen());
    await expect.poll(fullscreenIsGame).toBe(false);
    await expect(page.getByText('Paused')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Full screen' })).toBeVisible();

    await page.getByRole('button', { name: 'Full screen' }).click(); // paused: it stays paused
    await expect.poll(fullscreenIsGame).toBe(true);
    await page.getByRole('button', { name: 'Exit full screen' }).click();
    await expect.poll(fullscreenIsGame).toBe(false);
    await expect(page.getByText('Paused')).toBeVisible();
  });

  test('without the Fullscreen API (iPhone Safari), full screen covers the page; Esc leaves it paused', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false });
    });
    await page.goto('/sky-raid');
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('button', { name: 'Full screen' }).click();
    await expect(game(page)).toHaveClass(/fixed/);
    expect(await page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false); // not the native API

    await page.keyboard.press('Escape');
    await expect(game(page)).not.toHaveClass(/fixed/);
    await expect(page.getByText('Paused')).toBeVisible();
  });

  test('it pauses on its own when the tab goes to the background', async ({ page }) => {
    await page.goto('/sky-raid');
    await page.getByRole('button', { name: 'Start' }).click();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.getByText('Paused')).toBeVisible();
  });
});
