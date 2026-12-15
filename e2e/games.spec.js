import { test, expect } from './fixtures';

test.describe('Sky Raid', () => {
  const game = (page) => page.getByRole('application', { name: /Sky Raid/ });

  test('loads, starts with the button or Enter, pauses with P and resumes', async ({ page }) => {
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
