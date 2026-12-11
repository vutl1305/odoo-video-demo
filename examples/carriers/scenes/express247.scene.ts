import { scene } from 'video-demo/scene';
import { carrierFlow } from '../carrier-flow.ts';

scene('express247', { title: '24/7 Express', blurb: 'Kết nối, tính phí, tạo vận đơn, in nhãn 24/7 Express.' },
  async (ctx) => carrierFlow(ctx, { label: '24/7 Express', search: '24/7', account: '24/7 Express - Tài khoản mặc định' }));
