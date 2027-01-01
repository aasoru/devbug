import { test, expect, GAME_CLOCK, GAME_LOAD } from './fixtures';

test.describe('Sky Raid', () => {
  const game = (page) => page.getByRole('application', { name: /Sky Raid/ });
  // Opens the game (or loads it again) and waits for its 3D code to load and draw.
  const open = async (page) => {
    await page.goto('/sky-raid');
    await expect(game(page).locator('canvas')).toBeVisible(GAME_LOAD); // three.js loaded, WebGL drawing
  };
  const reload = async (page) => {
    await page.reload();
    await expect(game(page).locator('canvas')).toBeVisible(GAME_LOAD);
  };

  test('loads, starts with the button or Enter, pauses and resumes with P or Esc', async ({ page }) => {
    test.slow(); // GAME_CLOCK is as long as a whole test's usual limit
    await open(page);
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    const health = page.getByRole('meter', { name: 'Health' });
    await expect(health).toHaveAttribute('aria-valuenow', '100');
    await expect(health).toHaveAttribute('aria-valuetext', '100 of 100');
    await expect(page.getByTestId('sky-raid-level')).toHaveText('Level 1 · 0:00');

    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('button', { name: 'Start' })).toBeHidden();
    await expect(game(page)).toBeFocused(); // ready for the keys
    await expect(page.getByRole('status')).toHaveText('Level 1'); // announced as the game starts
    await expect(page.getByTestId('sky-raid-level')).toHaveText(/Level 1 · 0:0[1-9]/, GAME_CLOCK); // the clock runs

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
    await open(page);
    await game(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Start' })).toBeHidden();
  });

  test('full screen from the settings, before starting or paused; leaving it pauses the game', async ({ page }) => {
    const fullscreenIsGame = () => page.evaluate(() => document.fullscreenElement?.getAttribute('role') === 'application');
    const fullScreen = page.getByRole('switch', { name: 'Full screen' });
    await open(page);
    await expect(page.getByRole('button', { name: 'Full screen' })).toHaveCount(0); // not in the play area

    await page.getByRole('button', { name: 'Settings' }).click(); // before starting
    await fullScreen.click();
    await expect.poll(fullscreenIsGame).toBe(true);
    await expect(fullScreen).toHaveAttribute('aria-checked', 'true');
    await expect(fullScreen).toBeFocused(); // focus stays in the settings
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Start' }).click();
    await expect.poll(fullscreenIsGame).toBe(true);

    // The browser's Esc ends full screen without the page seeing the key: the game pauses.
    await page.evaluate(() => document.exitFullscreen());
    await expect.poll(fullscreenIsGame).toBe(false);
    await expect(page.getByText('Paused')).toBeVisible();

    await page.getByRole('button', { name: 'Settings' }).click(); // paused: it stays paused
    await expect(fullScreen).toHaveAttribute('aria-checked', 'false');
    await fullScreen.click();
    await expect.poll(fullscreenIsGame).toBe(true);
    await fullScreen.click();
    await expect.poll(fullscreenIsGame).toBe(false);
    await page.getByRole('button', { name: 'Back' }).click();
    await expect(page.getByText('Paused')).toBeVisible();
  });

  test('in a wide frame (full screen on a wide screen) the readouts sit beside the field, not over it', async ({ page }) => {
    const box = (testId) => page.getByTestId(testId).boundingBox();
    await open(page);
    await page.getByRole('button', { name: 'Start' }).click();
    // On the page the frame is tall: score, level and health in one line across the top.
    let [score, level, health] = [await box('sky-raid-score'), await box('sky-raid-level'), await box('sky-raid-health')];
    expect(Math.abs(score.y - level.y)).toBeLessThan(score.height);
    expect(level.x).toBeGreaterThan(score.x + score.width);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('switch', { name: 'Full screen' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Resume' }).click();
    // Full screen on a 16:9 screen: a column on each side, the field between them.
    const frame = await game(page).boundingBox();
    await expect.poll(async () => (await box('sky-raid-level')).y).toBeGreaterThan((await box('sky-raid-score')).y + 1);
    [score, level, health] = [await box('sky-raid-score'), await box('sky-raid-level'), await box('sky-raid-health')];
    expect(Math.abs(level.x - score.x)).toBeLessThan(2); // one under the other, on the left
    expect(score.x + score.width).toBeLessThan(frame.width * 0.25);
    expect(health.x).toBeGreaterThan(frame.width * 0.75); // on the right
  });

  test('without the Fullscreen API (iPhone Safari), full screen covers the page; Esc leaves it paused', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => false });
    });
    await open(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByRole('switch', { name: 'Full screen' }).click();
    await expect(game(page)).toHaveClass(/fixed/);
    expect(await page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false); // not the native API
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Start' }).click();

    await page.keyboard.press('Escape');
    await expect(game(page)).not.toHaveClass(/fixed/);
    await expect(page.getByText('Paused')).toBeVisible();
  });

  test('settings: language (remembered, and set on the game for screen readers), auto fire; Esc closes them', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    const language = page.getByRole('combobox', { name: 'Language' });
    await expect(language).toBeFocused(); // focus moves into the settings
    await language.selectOption('es');
    await expect(page.getByRole('heading', { name: 'Configuración' })).toBeVisible();
    await expect(game(page)).toHaveAttribute('lang', 'es');

    const autoFire = page.getByRole('switch', { name: 'Disparo automático' });
    await expect(autoFire).toHaveAttribute('aria-checked', 'true');
    await autoFire.click();
    await expect(autoFire).toHaveAttribute('aria-checked', 'false');

    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Configuración' })).toBeFocused(); // focus comes back
    await reload(page);
    await page.getByRole('button', { name: 'Empezar' }).click(); // remembered
    await expect(page.getByText('Disparo manual')).toBeVisible(); // the HUD says how to fire
    await page.keyboard.press('f'); // F switches auto fire back on
    await expect(page.getByText('Disparo manual')).toBeHidden();
  });

  test('the start screen picks the starting level among those reached, and remembers it; the picker keeps its keys', async ({ page }) => {
    await open(page);
    const level = page.getByRole('combobox', { name: 'Starting level' });
    await expect(level.locator('option')).toHaveCount(1); // a first visit: level 1 only
    await page.evaluate(() => localStorage.setItem('sky-raid:progress', JSON.stringify({ credits: 0, reached: 5, upgrades: {} })));
    await reload(page);
    await expect(level.locator('option')).toHaveCount(5);
    // What an arrow key does on a closed <select> depends on the system (it opens the list on macOS,
    // changes the option elsewhere): what matters is that the game doesn't swallow the key.
    await page.evaluate(() => {
      window.lastKeyBlocked = null;
      window.addEventListener('keydown', (e) => { window.lastKeyBlocked = e.defaultPrevented; });
    });
    await level.focus();
    await page.keyboard.press('ArrowDown');
    expect(await page.evaluate(() => window.lastKeyBlocked)).toBe(false);
    await page.keyboard.press('Escape'); // closes the list, if the system opened one
    await level.selectOption('3');
    await expect(page.getByTestId('sky-raid-level')).toHaveText('Level 3 · 0:00');
    await reload(page);
    await expect(level).toHaveValue('3');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('status')).toHaveText('Level 3');
  });

  test('an even level flies over land, and plays as it does in space', async ({ page }) => {
    test.slow(); // GAME_CLOCK is as long as a whole test's usual limit
    await open(page);
    await page.evaluate(() => localStorage.setItem('sky-raid:progress', JSON.stringify({ credits: 0, reached: 2, upgrades: {} })));
    await reload(page);
    await page.getByRole('combobox', { name: 'Starting level' }).selectOption('2');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByRole('status')).toHaveText('Level 2');
    // Past the dimming into the land and well into it: drawing the ground raises no errors (the
    // fixtures fail the test on any).
    await expect(page.getByTestId('sky-raid-level')).toHaveText(/Level 2 · 0:0[3-9]/, GAME_CLOCK);
  });

  test('the difficulty is picked on the start screen, remembered, and played', async ({ page }) => {
    test.slow(); // GAME_CLOCK is as long as a whole test's usual limit
    await open(page);
    const difficulty = page.getByRole('combobox', { name: 'Difficulty' });
    await expect(difficulty).toHaveValue('normal');
    await difficulty.selectOption('hard');
    await reload(page);
    await expect(difficulty).toHaveValue('hard');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.getByTestId('sky-raid-level')).toHaveText(/Level 1 · 0:0[1-9]/, GAME_CLOCK);
  });

  test('the hangar sells upgrades for credits, says what happened, and remembers them', async ({ page }) => {
    await open(page);
    await page.evaluate(() => localStorage.setItem('sky-raid:progress', JSON.stringify({ credits: 1000, reached: 1, upgrades: {} })));
    await reload(page);
    await expect(page.getByTestId('sky-raid-credits')).toHaveText('Credits 1000');
    const hangarButton = page.getByRole('button', { name: 'Hangar' });
    await hangarButton.click();
    const hangar = page.getByRole('heading', { name: 'Hangar' });
    await expect(hangar).toBeVisible();
    const armor = page.getByRole('button', { name: 'Buy · 300' });
    await expect(armor).toBeFocused(); // focus moves in, on the first upgrade
    await expect(armor).toHaveAccessibleDescription(/Armor.*0 of 3/);
    await expect(page.getByRole('button', { name: /Repair/ })).toHaveCount(0); // before a game the plane is as good as new
    await armor.click();
    const said = page.getByTestId('sky-raid-hangar-said'); // a status line: screen readers hear it
    await expect(said).toHaveRole('status');
    await expect(said).toHaveText('Armor: bought');
    await expect(page.getByTestId('sky-raid-credits')).toHaveText('Credits 700');
    await expect(page.getByRole('meter', { name: 'Health' })).toHaveAttribute('aria-valuemax', '125');
    await page.getByRole('button', { name: 'Buy · 1500' }).first().click(); // the shield (the missiles, further down, cost the same): too dear
    await expect(said).toHaveText('800 credits short');
    await page.keyboard.press('Escape');
    await expect(hangar).toBeHidden();
    await expect(hangarButton).toBeFocused(); // back where it was opened
    await reload(page);
    await expect(page.getByTestId('sky-raid-credits')).toHaveText('Credits 700');
    await page.getByRole('button', { name: 'Hangar' }).click();
    await expect(page.getByRole('button', { name: 'Buy · 700' })).toHaveAccessibleDescription(/Armor.*1 of 3/);
  });

  test('the hangar sells weapons: buying one fits it, and it is remembered; the twin guns can be fitted back', async ({ page }) => {
    test.slow(); // GAME_CLOCK is as long as a whole test's usual limit
    await open(page);
    await page.evaluate(() => localStorage.setItem('sky-raid:progress', JSON.stringify({ credits: 900, reached: 1, upgrades: {}, weapons: ['piercing', 'missiles'] })));
    await reload(page);
    await page.getByRole('button', { name: 'Hangar' }).click();
    const said = page.getByTestId('sky-raid-hangar-said');
    await expect(page.getByRole('button', { name: 'Fitted' })).toHaveAccessibleDescription(/Twin guns/);
    await page.getByRole('button', { name: 'Buy · 800' }).click();
    await expect(said).toHaveText('Homing shots: fitted');
    await expect(page.getByTestId('sky-raid-credits')).toHaveText('Credits 100');
    await reload(page);
    await page.getByRole('button', { name: 'Hangar' }).click();
    await expect(page.getByRole('button', { name: 'Fitted' })).toHaveAccessibleDescription(/Homing shots/);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Start' }).click(); // it plays with them, with no errors
    await expect(page.getByTestId('sky-raid-level')).toHaveText(/Level 1 · 0:0[3-9]/, GAME_CLOCK);
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await page.getByRole('button', { name: 'Hangar' }).click();
    const fit = page.getByRole('button', { name: 'Fit', exact: true });
    await expect(fit).toHaveCount(3); // the twin guns, the piercing laser and the missiles, owned already
    await fit.nth(1).click();
    await expect(said).toHaveText('Piercing laser: fitted');
    await fit.last().click();
    await expect(said).toHaveText('Blast missiles: fitted');
    await fit.first().click();
    await expect(said).toHaveText('Twin guns: fitted');
  });

  test('the sound switch in the settings and M switch the sound, and it is remembered', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('button', { name: 'Sound' })).toHaveCount(0); // not in the play area
    const sound = page.getByRole('switch', { name: 'Sound' });
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(sound).toHaveAttribute('aria-checked', 'true');
    await sound.click();
    await expect(sound).toHaveAttribute('aria-checked', 'false');
    await reload(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(sound).toHaveAttribute('aria-checked', 'false');
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('button', { name: 'Start' }).click();
    await page.keyboard.press('m');
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Settings' }).click();
    await expect(sound).toHaveAttribute('aria-checked', 'true');
  });

  test('the best score is remembered and shown on the start screen; a broken one is ignored', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    await expect(page.getByTestId('sky-raid-best')).toHaveCount(0); // no record yet, nothing to show
    await page.evaluate(() => localStorage.setItem('sky-raid:best', '1250'));
    await reload(page);
    // A record from before there were difficulties was made in what is now the easy one.
    await expect(page.getByTestId('sky-raid-best')).toHaveCount(0);
    await page.getByRole('combobox', { name: 'Difficulty' }).selectOption('easy');
    await expect(page.getByTestId('sky-raid-best')).toHaveText('Best 1250');
    await page.evaluate(() => localStorage.setItem('sky-raid:best', 'oops'));
    await reload(page);
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    await expect(page.getByTestId('sky-raid-best')).toHaveCount(0);
  });

  test('quit to the menu from the pause; Exit leaves for the home page', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Start' }).click();
    await page.keyboard.press('p');
    await page.getByRole('button', { name: 'Quit to menu' }).click();
    await expect(page.getByRole('button', { name: 'Start' })).toBeVisible();
    await page.getByRole('link', { name: 'Exit' }).click();
    await expect(page).toHaveURL('/');
  });

  test('it pauses on its own when the tab goes to the background', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Start' }).click();
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(page.getByText('Paused')).toBeVisible();
  });
});
