import { defineDemo } from 'video-demo/define';
import { networkIdle } from 'video-demo/ready';

/**
 * A running Odoo, filmed as it stands. Scenes start on the login page of
 * __DB__ and log in themselves (ODOO_LOGIN / ODOO_PASSWORD).
 */
export default defineDemo({
  name: '__NAME__',
  site: '__ORIGIN__',

  clock: { timezone: '__TZ__', locale: '__LOCALE__' },

  themes: ['light'],

  entries: {
    app: {
      path: '/web/login?db=__DB__',
      ready: networkIdle(),
    },
  },
});
