import { scene } from 'video-demo/scene';
import { caption, homeMenu, login, loginButton, step } from 'video-demo/odoo';

/** First scene to film: proves the URL, the database, the credentials and the capture. */
scene('login', { title: 'Đăng nhập Odoo', blurb: 'Nhập tên đăng nhập, mật khẩu rồi bấm Đăng nhập.' },
  async (ctx) => {
    const { actor, page, shot } = ctx;
    await step(ctx, 'Mở trang đăng nhập Odoo', 2000);
    await caption(page, 'Nhập tên đăng nhập và mật khẩu, bấm Đăng nhập');
    await actor.hover(loginButton(page), 300);
    await login(ctx);
    await homeMenu(page).waitFor();
    await step(ctx, 'Đăng nhập thành công', 2400);
    await shot('home');
    await caption(page, null);
  });
