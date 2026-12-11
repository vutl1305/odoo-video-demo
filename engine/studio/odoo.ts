import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Locator, Page } from '@playwright/test';

import type { SceneContext } from './scene.ts';

/**
 * Odoo (17–19) helpers for scenes: locators for the web client, an on-screen
 * caption (films are silent: the bundled voice has no Vietnamese), a thin
 * outline to mark a value, and the gestures a real user makes — log in, open
 * an app from the home menu, walk a top menu, pick from a many2one.
 *
 * Every overlay is attached to `document.documentElement`, never `body`: the
 * camera zooms by scaling `body`, and anything inside it would zoom too.
 */

export const LOGIN = process.env.ODOO_LOGIN ?? 'admin';
export const PASSWORD = process.env.ODOO_PASSWORD ?? '';

// ── Locators ────────────────────────────────────────────────────────────────

export const loginField = (page: Page) => page.locator('input#login');
export const passwordField = (page: Page) => page.locator('input#password');
export const loginButton = (page: Page) => page.locator('form.oe_login_form button[type="submit"]');
export const homeMenu = (page: Page) => page.locator('.o_navbar, .o_home_menu').first();
export const homeToggle = (page: Page) => page.locator('.o_navbar .o_menu_toggle, .o_navbar a.o_menu_brand').first();
export const appIcon = (page: Page, name: string) => page.locator('.o_app').filter({ hasText: name }).first();
export const topMenu = (page: Page, name: string) =>
  page.locator('.o_menu_sections .dropdown-toggle, .o_menu_sections .o_nav_entry').filter({ hasText: name }).first();
export const menuItem = (page: Page, name: string) =>
  page.locator('.dropdown-menu .dropdown-item, .o-dropdown--menu .dropdown-item').filter({ hasText: name }).first();
export const listRow = (page: Page, text: string) => page.locator('.o_data_row').filter({ hasText: text }).first();
/** `button[name=...]` of type object/action. `:visible` because Odoo keeps hidden copies in the DOM. */
export const button = (page: Page, name: string) => page.locator(`button[name="${name}"]:visible`).first();
export const newButton = (page: Page) =>
  page.locator('button.o_list_button_add:visible, button.o-kanban-button-new:visible, button.o_form_button_create:visible').first();
export const saveButton = (page: Page) => page.locator('button.o_form_button_save:visible').first();
/** The whole field widget on the open form — what to point at and outline. */
export const field = (page: Page, name: string) =>
  page.locator(`.o_form_view .o_field_widget[name="${name}"]:visible`).first();
/** The input inside a field widget — what to click and type into. */
export const fieldInput = (page: Page, name: string) => page.locator(`.o_field_widget[name="${name}"] input`).first();
/** A field in the editable one2many row that is open (order lines and the like). */
export const rowInput = (page: Page, ...names: string[]) =>
  page.locator(names.map((n) => `.o_selected_row .o_field_widget[name="${n}"] input`).join(', ')).first();
export const autocompleteItem = (page: Page, text: string) =>
  page.locator('.o-autocomplete--dropdown-menu li a, .o-autocomplete--dropdown-item').filter({ hasText: text }).first();
export const notebookTab = (page: Page, label: string | RegExp) =>
  page.locator('.o_notebook a.nav-link').filter({ hasText: label }).first();
export const addLine = (page: Page) => page.locator('.o_field_x2many_list_row_add a').first();
export const notification = (page: Page) => page.locator('.o_notification').last();
export const chatterMessage = (page: Page, text: string) => page.locator('.o-mail-Message').filter({ hasText: text }).first();

// ── Overlays ────────────────────────────────────────────────────────────────

/** One short caption line at the bottom, away from the buttons at the top. `null` clears it. */
export async function caption(page: Page, text: string | null): Promise<void> {
  await page.evaluate((t) => {
    let el = document.getElementById('demo-caption');
    if (!t) { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-caption';
      el.style.cssText = 'position:fixed;left:50%;bottom:36px;transform:translateX(-50%);z-index:2147483647;' +
        'background:rgba(20,20,20,.82);color:#fff;font:600 26px/1.3 system-ui,sans-serif;padding:10px 24px;' +
        'white-space:nowrap;border-radius:12px;max-width:80%;text-align:center;pointer-events:none';
      document.documentElement.appendChild(el);
    }
    el.textContent = t;
  }, text);
}

/** Thin red outline on exactly the value being shown. `null` clears all outlines. */
export async function highlight(target: Locator | null, page?: Page): Promise<void> {
  if (!target) {
    await page!.evaluate(() => document.querySelectorAll('.demo-hl').forEach((e) => e.classList.remove('demo-hl')));
    return;
  }
  await target.evaluateAll((els) => {
    if (!document.getElementById('demo-hl-style')) {
      const st = document.createElement('style');
      st.id = 'demo-hl-style';
      st.textContent = '.demo-hl{outline:2px solid #d92d20!important;outline-offset:4px;border-radius:3px}';
      document.head.appendChild(st);
    }
    els.forEach((e) => e.classList.add('demo-hl'));
  });
}

/** Full-screen image overlay (a report rendered to PNG, say). `null` closes it. */
export async function showImage(page: Page, dataUrl: string | null, title = ''): Promise<void> {
  await page.evaluate(([src, t]) => {
    document.getElementById('demo-image')?.remove();
    if (!src) return;
    const wrap = document.createElement('div');
    wrap.id = 'demo-image';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(0,0,0,.55);display:flex;' +
      'flex-direction:column;align-items:center;justify-content:center;gap:14px';
    const head = document.createElement('div');
    head.style.cssText = 'color:#fff;font:600 26px system-ui';
    head.textContent = t;
    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'max-height:78vh;max-width:70vw;background:#fff;box-shadow:0 10px 40px rgba(0,0,0,.5);border-radius:6px';
    wrap.append(head, img);
    document.documentElement.appendChild(wrap);
  }, [dataUrl, title] as const);
}

// ── Gestures ────────────────────────────────────────────────────────────────

/** Caption, then hold so it can be read. */
export async function step(ctx: SceneContext, text: string, hold = 1600) {
  await caption(ctx.page, text);
  await ctx.actor.beat(hold);
}

/** Log in from the login page the entry opened. Needs ODOO_PASSWORD. */
export async function login(ctx: SceneContext) {
  const { actor, page } = ctx;
  if (!PASSWORD) throw new Error('set ODOO_PASSWORD (and ODOO_LOGIN if not admin)');
  await actor.click(loginField(page)); await actor.type(LOGIN);
  await actor.click(passwordField(page)); await actor.type(PASSWORD);
  await actor.click(loginButton(page));
  await homeMenu(page).waitFor({ state: 'visible', timeout: 60000 });
  await actor.settle();
}

/** Open an app the way a user does: home menu toggle, then the app icon. */
export async function openApp(ctx: SceneContext, name: string) {
  const { actor, page } = ctx;
  if (!(await appIcon(page, name).isVisible())) {
    await actor.click(homeToggle(page));
    await appIcon(page, name).waitFor({ state: 'visible', timeout: 30000 });
    await actor.settle();
  }
  await actor.click(appIcon(page, name));
  await actor.settle();
}

/** Top menu, then (optionally) one of its dropdown items. */
export async function openMenu(ctx: SceneContext, top: string, item?: string) {
  await ctx.actor.click(topMenu(ctx.page, top));
  if (item) await ctx.actor.click(menuItem(ctx.page, item));
  await ctx.actor.settle();
}

/** Click a many2one, type, choose the matching dropdown entry. */
export async function pick(ctx: SceneContext, target: string | Locator, typed: string, choose = typed) {
  const { actor, page } = ctx;
  await actor.click(typeof target === 'string' ? fieldInput(page, target) : target);
  await actor.type(typed);
  const item = autocompleteItem(page, choose);
  await item.waitFor({ state: 'visible', timeout: 20000 });
  await actor.click(item);
  await actor.settle();
}

/** Clear an input and type a value. */
export async function fill(ctx: SceneContext, target: string | Locator, value: string) {
  const input = typeof target === 'string' ? fieldInput(ctx.page, target) : target;
  await ctx.actor.click(input);
  await input.fill('');
  await ctx.actor.type(value);
  await ctx.actor.beat(500);
}

/**
 * Show where a result landed: zoom on it, caption what it is, optionally
 * outline it. Always follow with `release` before the next click — never act
 * inside the zoomed frame.
 */
export async function pointAt(ctx: SceneContext, target: Locator, text: string,
  opts: { scale?: number; hold?: number; outline?: boolean | Locator } = {}) {
  const { actor, page } = ctx;
  const { scale = 1.7, hold = 2800, outline = false } = opts;
  await target.first().scrollIntoViewIfNeeded();
  await actor.focus(target.first(), { scale });
  if (outline) await highlight(outline === true ? target : outline, page);
  await caption(page, text);
  await actor.beat(hold);
}

/** Drop outlines and pull the camera all the way back out. */
export async function release(ctx: SceneContext) {
  await highlight(null, ctx.page);
  await ctx.actor.unfocus();
  await ctx.actor.release();
  await ctx.actor.beat(300);
}

export async function waitNotification(ctx: SceneContext, timeout = 60000) {
  await notification(ctx.page).waitFor({ state: 'visible', timeout });
  await ctx.actor.settle();
}

/**
 * Click a button that opens a PDF, render page 1 to PNG (`pdftoppm`) and show
 * it over the page. `urlPart` identifies the request (`/report/pdf/`, a
 * custom controller…). The PDF is re-fetched because the response body is
 * gone once the browser navigates.
 */
export async function showPdf(ctx: SceneContext, clickTarget: Locator, urlPart: string, title: string, hold = 3200) {
  const { actor, page } = ctx;
  const req = page.waitForRequest((r) => r.url().includes(urlPart), { timeout: 60000 });
  await actor.click(clickTarget);
  const pdf = await (await page.request.get((await req).url())).body();
  const dir = mkdtempSync(join(tmpdir(), 'odoo-pdf-'));
  writeFileSync(join(dir, 'doc.pdf'), pdf);
  execFileSync('pdftoppm', ['-png', '-r', '110', '-f', '1', '-l', '1', join(dir, 'doc.pdf'), join(dir, 'p')]);
  const png = readFileSync(join(dir, readdirSync(dir).find((f) => f.endsWith('.png'))!));
  await showImage(page, `data:image/png;base64,${png.toString('base64')}`, title);
  await actor.beat(hold);
}
