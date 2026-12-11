#!/usr/bin/env node
/**
 * Set up a workspace for filming one Odoo database.
 *
 *   odoo-init.mjs <odoo-url> --db <database> [--lang vi|en] [--project <dir>]
 *
 * Workspace defaults to ~/.video-demo/odoo-<db> (no ":" in the path, which
 * Playwright's --project resolution trips over). Runs the stock scaffold in
 * site mode, then swaps in the Odoo config and a login scene. A workspace
 * that already has an Odoo config keeps it.
 */
import { execFileSync } from 'node:child_process';
import { copyFile, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = fileURLToPath(new URL('../', import.meta.url));
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const at = argv.indexOf(`--${name}`);
  return at >= 0 ? argv[at + 1] : fallback;
};
const url = argv.find((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--'));
const db = opt('db');
if (!url || !db) {
  process.stderr.write('usage: odoo-init.mjs <odoo-url> --db <database> [--lang vi|en] [--project <dir>]\n');
  process.exit(1);
}
const lang = opt('lang', 'vi');
const origin = new URL(url).origin;
const project = opt('project', join(homedir(), '.video-demo', `odoo-${db}`));

execFileSync('node', [join(SKILL, 'scripts/scaffold.mjs'), '--site', origin, '--project', project], { stdio: 'inherit' });

const configPath = join(project, 'demo.config.ts');
const current = await readFile(configPath, 'utf8').catch(() => '');
if (!current.includes('/web/login')) {
  const [tz, locale] = lang === 'vi' ? ['Asia/Ho_Chi_Minh', 'vi-VN'] : ['UTC', 'en-US'];
  const config = (await readFile(join(SKILL, 'template/odoo/demo.config.ts'), 'utf8'))
    .replaceAll('__NAME__', `odoo-${db}`).replaceAll('__ORIGIN__', origin).replaceAll('__DB__', db)
    .replaceAll('__TZ__', tz).replaceAll('__LOCALE__', locale);
  await writeFile(configPath, config);
  await copyFile(join(SKILL, 'template/odoo/scenes/login.scene.ts'), join(project, 'scenes/login.scene.ts'));
  await rm(join(project, 'scenes/smoke.scene.ts'), { force: true });
}

process.stdout.write(
  `\nodoo workspace: ${project}\n` +
  `film the login scene:\n` +
  `  ODOO_LOGIN=admin ODOO_PASSWORD=... DEMO_VOICE=0 ${join(SKILL, 'scripts/demo')} --project "${project}" --grep login\n`
);
