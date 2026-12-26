import { expect, test, type Page } from '@playwright/test';
import { codeFor } from './mail.ts';
import { sql } from './sql.ts';

const watch = (page: Page) => { const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/ 401 /.test(m.text())) bad.push(m.text()); }); return bad; };
const fits = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('sign up, draw a moose, and beat the computer (or not)', async ({ page }) => {
  const bad = watch(page);
  await page.goto('/'); await fits(page);
  const email = `jo-${Date.now()}@example.com`;
  await page.getByRole('link', { name: 'ok let me in' }).click(); await page.getByRole('button', { name: 'I’m new here' }).click();
  await page.getByLabel('Email').fill('nope'); await page.getByRole('button', { name: 'Send me a code' }).click(); await expect(page.getByRole('alert')).toContainText('Enter an email');
  await page.getByLabel('Email').fill(email); await page.getByRole('button', { name: 'Send me a code' }).click();
  await page.getByLabel('Six-digit code').fill(await codeFor(email)); await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('New password').fill('hay for days'); await fits(page); await page.getByRole('button', { name: 'Save it' }).click();
  await page.getByRole('button', { name: 'Make it worse' }).click(); await page.getByLabel('Name').fill('Jo'); await fits(page);
  await page.getByRole('button', { name: 'It’s perfect' }).click();
  await page.getByRole('link', { name: 'Not now' }).click(); await expect(page.getByRole('heading', { name: 'sup, Jo' })).toBeVisible();
  await page.getByRole('button', { name: 'Play the computer' }).click(); await page.getByRole('button', { name: 'Deal the cards' }).click();
  let paydays = 0, bought = 0;
  const pay = page.getByRole('button', { name: /^(On to|See who won)/ }), end = page.locator('.bar.go .btn'), over = page.getByRole('button', { name: 'Play again now' });
  for (let i = 0; i < 80; i++) {
    await pay.or(end).or(over).first().waitFor();
    if (await over.isVisible()) break;
    if (await pay.isVisible()) { await pay.click(); paydays++; continue; }
    const card = page.locator('.market button.card:not(.dear)').first();
    if (await card.count() && bought < 14) { await card.click(); await fits(page); const buy = page.getByRole('button', { name: /^Buy for/ }); if (await buy.isEnabled()) { await buy.click(); bought++; } else await page.getByRole('button', { name: 'Back to the table' }).click().then(() => end.click()); }
    else await end.click();
    await page.waitForTimeout(120);
  }
  await expect(over).toBeVisible(); expect(paydays).toBe(6); expect(bought).toBeGreaterThan(5); await fits(page);
  await over.click(); await expect(page.getByLabel('Market')).toBeVisible();
  for (const to of ['/home', '/gallery', '/friends', '/you', '/rules', '/new', '/alerts']) { await page.goto(to); await expect(page.getByRole('heading', { level: 1 })).toBeVisible(); await fits(page); }
  expect(bad).toEqual([]);
});

test('OG: use the tower, drink at the tavern', async ({ page }) => {
  const bad = watch(page);
  await page.goto('/'); await page.getByRole('button', { name: 'Play the computer first' }).click(); await page.getByRole('button', { name: '1', exact: true }).click(); await page.getByText('OG', { exact: true }).click(); await page.getByRole('button', { name: 'Deal the cards' }).click();
  const go = page.locator('.bar.go'); await go.waitFor(); await expect(page.getByText('Round 1')).toBeVisible(); await fits(page);
  /* Skip ahead to the estates phase, owning both special buildings. */
  const id = page.url().split('/').pop()!, { you } = await (await page.request.get(`/api/games/${id}`)).json();
  sql(`update game set updated_at = updated_at + 1, state = json_set(state, '$.phase', 1, '$.quiet', 0, '$.players[${you}].rubles', 25, '$.players[${you}].cards', json('["og-tower","og-tavern"]')) where id = '${id}'`);
  await page.getByRole('button', { name: 'Your Nosy Tower can peek' }).click(); await fits(page); await page.getByRole('button', { name: 'Nobles', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The tower drew this' })).toBeVisible(); await fits(page); await page.getByRole('button', { name: 'Toss it', exact: true }).click();
  const tavern = page.getByRole('heading', { name: 'The Gossip Tavern' }), pass = go.getByRole('button', { name: 'Pass', exact: true });
  await expect(async () => { if (!(await tavern.isVisible())) { await pass.click({ timeout: 500 }); await page.waitForTimeout(300); } expect(await tavern.isVisible()).toBe(true); }).toPass({ timeout: 30_000 });
  await page.getByRole('button', { name: 'More' }).click(); await page.getByRole('button', { name: 'More' }).click(); await fits(page); await page.getByRole('button', { name: 'Pay 4' }).click();
  await go.waitFor(); await page.getByRole('button', { name: 'What happened' }).click(); await expect(page.getByText('You bought 2 prestige at the tavern')).toBeVisible(); await expect(page.getByText(/^You tossed/)).toBeVisible();
  expect(bad).toEqual([]);
});

test('the cartoon plays, and leads back to the table or into a game', async ({ page }) => {
  const bad = watch(page);
  await page.goto('/rules?mode=og'); await expect(page.getByRole('heading', { name: 'Be the fanciest moose' })).toBeVisible(); await fits(page);
  await expect(page.getByRole('heading', { name: 'Do one thing' })).toBeVisible({ timeout: 15_000 }); /* It moves on by itself. */
  for (const mode of ['Big turns', 'Small turns', 'OG']) {
    await page.locator('.seg').getByRole('button', { name: mode }).click(); const next = page.getByRole('button', { name: 'Next' });
    while (await next.isEnabled()) { await next.click(); await fits(page); } await expect(page.getByRole('heading', { name: 'The final count' })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Try it on a computer' }).click(); await expect(page.getByRole('radio', { name: /^OG/ })).toBeChecked();
  await page.goto('/rules?mode=bitty&back=/g/abc'); await expect(page.getByRole('link', { name: 'Back to the table' })).toHaveAttribute('href', '/g/abc');
  await page.goto('/rules?back=//evil.example'); await expect(page.getByRole('link', { name: 'Back', exact: true })).toHaveAttribute('href', '/');
  expect(bad).toEqual([]);
});

test('forget a password and get back in', async ({ page }) => {
  const email = `oops-${Date.now()}@example.com`;
  await page.goto('/signin?new'); await page.getByLabel('Email').fill(email); await page.getByRole('button', { name: 'Send me a code' }).click();
  await page.getByLabel('Six-digit code').fill(await codeFor(email)); await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('New password').fill('first password'); await page.getByRole('button', { name: 'Save it' }).click(); await page.getByLabel('Name').fill('Oops'); await page.getByRole('button', { name: 'It’s perfect' }).click(); await page.getByRole('link', { name: 'Not now' }).click();
  await page.getByRole('link', { name: 'You', exact: true }).click(); await page.getByRole('button', { name: 'Sign out' }).click(); await page.getByRole('link', { name: 'ok let me in' }).click();
  await page.getByLabel('Email').fill(email); await page.getByLabel('Password', { exact: true }).fill('no idea'); await page.getByRole('button', { name: 'Sign in' }).click(); await expect(page.getByRole('alert')).toContainText(/password/i);
  await page.getByRole('button', { name: 'Forgot my password' }).click(); await expect(page.getByLabel('Email')).toHaveValue(email); await page.getByRole('button', { name: 'Send me a reset code' }).click();
  await page.getByLabel('Six-digit code').fill(await codeFor(email, 2)); await page.getByLabel('New password').fill('second password'); await fits(page); await page.getByRole('button', { name: 'Save it and let me in' }).click();
  await expect(page.getByRole('heading', { name: 'sup, Oops' })).toBeVisible();
});

test('invite a friend by link and trade turns live', async ({ page, browser }) => {
  const bad = watch(page), other = await browser.newPage({ viewport: { width: 360, height: 740 } }), bad2 = watch(other);
  await page.goto('/signin'); await page.getByRole('button', { name: 'Play without an account' }).click(); await page.getByLabel('Name').fill('Ann'); await page.getByRole('button', { name: 'It’s perfect' }).click();
  await page.getByRole('link', { name: 'New game' }).click(); await page.getByRole('button', { name: '2', exact: true }).click(); await page.getByText('Small turns').click(); await page.getByText('Two minutes per turn').click();
  await page.getByRole('button', { name: 'Make the lobby' }).click(); const code = await page.locator('.invite').textContent();
  await other.goto(`/j/${code}`); await expect(other.getByText('Ann saved you a seat')).toBeVisible(); await other.getByRole('button', { name: 'Take my seat' }).click();
  await other.getByLabel('Name').fill('Bob'); await other.getByRole('button', { name: 'It’s perfect' }).click();
  await expect(page.getByText('Everyone is here.')).toBeVisible(); await page.getByRole('button', { name: 'Start' }).click();
  await expect(other.getByLabel('Market')).toBeVisible(); await expect(page.getByLabel('Market')).toBeVisible();
  for (let i = 0; i < 4; i++) {
    const up = await Promise.race([page, other].map((p) => p.locator('.bar.go').waitFor().then(() => p))), down = up === page ? other : page;
    await expect(down.getByText('“thinking”')).toBeVisible(); if (!i) { await down.getByRole('button', { name: 'Honk' }).click(); await expect(up.locator('.bubble')).toBeVisible(); }
    await up.locator('.market button.card:not(.dear)').first().click(); await up.getByRole('button', { name: /^(Buy for|Up my)/ }).first().click();
    await expect(down.locator('.bar.go')).toBeVisible({ timeout: 10_000 }); await fits(down);
  }
  expect([...bad, ...bad2]).toEqual([]);
});

test('opens without internet and says so', async ({ page, context }) => {
  await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await page.waitForFunction(async () => (await caches.keys()).length > 0);
  await page.reload(); await context.setOffline(true); await page.reload();
  await expect(page.getByText('No internet.')).toBeVisible(); await context.setOffline(false); await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.getByRole('link', { name: 'ok let me in' })).toBeVisible();
});
