import { scene } from 'video-demo/scene';
import { carrierFlow } from '../carrier-flow.ts';

scene('ghn', { title: 'GHN', blurb: 'Kết nối, tính phí, tạo vận đơn, in nhãn GHN.' },
  async (ctx) => carrierFlow(ctx, { label: 'GHN', search: 'GHN', account: 'GHN - Tài khoản mặc định', service: 'Hàng nhẹ' }));
