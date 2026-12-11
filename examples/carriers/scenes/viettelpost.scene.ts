import { scene } from 'video-demo/scene';
import { carrierFlow } from '../carrier-flow.ts';

scene('viettelpost', { title: 'Viettel Post', blurb: 'Kết nối, tính phí, tạo vận đơn, in nhãn Viettel Post.' },
  async (ctx) => carrierFlow(ctx, { label: 'Viettel Post', search: 'Viettel', account: 'Viettel Post - Tài khoản mặc định', fetchServices: 'action_viettelpost_get_delivery_services' }));
