# odoo-video-demo

Agent skill that films step-by-step tutorial videos of a running Odoo (17–19):
it logs in, clicks through menus like a real user, zooms on results, outlines
values and shows captions — all on your machine.

## Install

```bash
npx skills add vutl1305/odoo-video-demo -g
~/.claude/skills/odoo-video-demo/scripts/install.sh   # engine + Chromium
```

Needs Node ≥ 22.18, ffmpeg, and `pdftoppm` (poppler-utils) for showing PDF reports.

## Use

```
/odoo-video-demo quay video hướng dẫn tạo đơn bán và giao hàng GHN trên http://localhost:8069 db mydb
```

The agent tests the flow, describes the script for your approval, films one
scene, and re-films on any note ("zoom less", "caption too long", "click the
button instead of jumping to the form").

Manual:

```bash
node scripts/odoo-init.mjs http://localhost:8069 --db mydb --lang vi
ODOO_LOGIN=admin ODOO_PASSWORD='…' DEMO_VOICE=0 scripts/demo \
  --project "$HOME/.video-demo/odoo-mydb" --grep login
```

See `examples/carriers/` for a full worked flow.

## Credits

Engine forked from [video-demo](https://github.com/nilbuild/video-demo) by
Kamran Ahmed (MIT). Odoo layer © 2026 vutl1305, MIT.
