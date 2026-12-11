---
name: odoo-video-demo
description: Films step-by-step tutorial videos of a running Odoo (17–19) — the agent logs in, clicks through menus like a real user, zooms on results, outlines values and shows captions (Vietnamese or English), all on the local machine. Use when the user asks for an Odoo tutorial/demo video, "quay video hướng dẫn", "quay video chứng minh", a screen recording of an Odoo flow, or wants to re-film or fix an Odoo demo scene.
---

# Odoo video demo

Films a live Odoo with Playwright and writes, per scene, an mp4, a poster and
retina stills into the workspace's `demo-out/`. Built on the `video-demo`
engine (cursor, camera zoom, frame recorder, ffmpeg) plus an Odoo layer:
`video-demo/odoo` (helpers) and `scripts/odoo-init.mjs` (workspace setup).

Films are **silent with on-screen captions** by default: the local voice
(Kokoro) has no Vietnamese. Always run with `DEMO_VOICE=0` unless the user
wants English voice-over and the voice is installed.

## Non-negotiables

Every one of these came from a film the user rejected.

1. **Test the flow in Odoo before filming.** Run it in `odoo-bin shell` (or
   by hand) on the same database and confirm it works end to end. A scene that
   fails at step 6 costs a full re-film; a broken feature filmed "working" is
   worse.
2. **Describe the script to the user in prose and get approval before
   filming** — steps, what is zoomed, what each caption says. They do not
   want to read the `.ts` file.
3. **Act like a human.** Reach every screen through the home menu, app icon
   and top menus — never `page.goto` a form URL mid-scene. Click the real
   buttons the user would click (including ones like "Lấy dịch vụ").
4. **Zoom out before the next click.** After `pointAt`, always `release`.
   Never click inside a zoomed frame.
5. **Captions at the bottom, one short line.** Odoo's buttons are at the top;
   a caption there hides the action.
6. **Outline only the value being shown**, thin (2px), never a whole form or
   list. Most `pointAt` calls need no outline at all.
7. **One scene first, then stop and ask.** Film one, read the stills, give
   the mp4 path, wait for notes. Any note = re-film, not a debate.
8. **Read the PNG every time.** A passing scene that framed the wrong thing
   is a failure.
9. **Credentials only from the user or env** (`ODOO_LOGIN`, `ODOO_PASSWORD`).
   Never guess passwords or reset them without being told to.

## Workflow

1. `scripts/doctor.sh`. Missing engine/Chromium → ask, then
   `scripts/install.sh` (if its `sudo` deps step fails, Chromium itself is
   usually already there — re-run doctor).
2. `node scripts/odoo-init.mjs <odoo-url> --db <db> [--lang vi|en]` →
   workspace `~/.video-demo/odoo-<db>/` with `demo.config.ts` (entry
   `/web/login?db=<db>`) and `scenes/login.scene.ts`.
3. Film the login scene and read `demo-out/light/login-home.png`:
   ```
   ODOO_LOGIN=admin ODOO_PASSWORD='…' DEMO_VOICE=0 scripts/demo \
     --project "$HOME/.video-demo/odoo-<db>" --grep login
   ```
   Always pass `--project` as an absolute path.
4. Test the real flow on the database (rule 1), note the data it needs
   (customer, SKU, warehouse…) and any setup gotcha.
5. Propose the script in prose (rule 2). One video per subject.
6. Write the scene (below), film it, read stills, hand over. Long flows need
   `--timeout=600000` (default is 4 min).
7. After approval, film the rest; copy mp4s where the user wants them.

## A scene

```ts
import { scene } from 'video-demo/scene';
import { button, field, login, openApp, openMenu, pick, pointAt, release, step, waitNotification } from 'video-demo/odoo';

scene('rate', { title: 'Tính phí vận chuyển', blurb: '...' }, async (ctx) => {
  const { actor, page, shot } = ctx;
  await login(ctx);
  await step(ctx, 'Bước 1: Mở phiếu giao hàng');
  await openApp(ctx, 'Tồn kho');
  await openMenu(ctx, 'Hoạt động', 'Giao hàng');
  // …
  await pick(ctx, 'carrier_id', 'GHN');
  await actor.click(button(page, 'action_get_delivery_rate'));
  await waitNotification(ctx);
  await pointAt(ctx, field(page, 'carrier_price'), 'Phí vận chuyển hiện tại đây', { scale: 1.8, outline: true });
  await shot('gia-cuoc');
  await release(ctx);
});
```

Helpers in `engine/studio/odoo.ts`:

| Helper | Does |
|---|---|
| `login(ctx)` | types `ODOO_LOGIN`/`ODOO_PASSWORD`, waits for home |
| `openApp(ctx, name)` | home menu toggle → app icon |
| `openMenu(ctx, top, item?)` | top menu → dropdown item |
| `pick(ctx, field\|locator, typed, choose?)` | many2one: click, type, choose |
| `fill(ctx, field\|locator, value)` | clear + type |
| `step(ctx, text, hold)` | caption + pause |
| `pointAt(ctx, target, text, {scale, hold, outline})` | zoom + caption (+ outline) |
| `release(ctx)` | remove outlines, zoom fully out |
| `waitNotification(ctx)` | wait for the toast after a server action |
| `showPdf(ctx, button, urlPart, title)` | click, fetch PDF, show page 1 as overlay (needs `pdftoppm`); close with `showImage(page, null)` |
| locators | `button(page, name)`, `field`, `fieldInput`, `rowInput`, `listRow`, `notebookTab`, `addLine`, `newButton`, `chatterMessage`, `autocompleteItem` |

Scale: whole panel ~1.4, row/ribbon ~1.6, single field ~1.8.

## Odoo gotchas

- Many buttons exist twice in the DOM; `button()` already filters `:visible`.
- Order-line product is `product_template_id` (sale) or `product_id`; use
  `rowInput(page, 'product_template_id', 'product_id')`.
- Ribbons (`.ribbon`) — filter by text, there are hidden ones.
- Odoo 19 has no `.o_wrap_field`; point at `field(page, name)`.
- PDF report bodies vanish after navigation — `showPdf` re-fetches them.
- Static assets cache for a week: a changed template/file may need a fresh
  browser profile (the engine starts clean each run, the user's browser does not).
- Overlays attach to `documentElement` (the camera scales `body`).

## Example

`examples/carriers/` (needs the custom delivery-integration modules it was written for) — Viettel Post, GHN, 24/7 Express: test connection,
sale order, delivery, rate, waybill, label, API log. Copy `carrier-flow.ts`
and `scenes/` into a workspace to reuse.

## References

Engine docs from `video-demo`: [scenes](references/scenes.md),
[capture](references/capture.md), [config](references/config.md),
[runs](references/runs.md), [troubleshooting](references/troubleshooting.md).
The `build`/mock mode described there still works but is not used for Odoo.
