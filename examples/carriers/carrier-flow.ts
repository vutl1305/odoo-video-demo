import type { SceneContext } from 'video-demo/scene';
import {
  addLine, button, caption, chatterMessage, field, fill, listRow, login, newButton, notebookTab, openApp,
  openMenu, pick, pointAt, release, rowInput, showImage, showPdf, step, waitNotification,
} from 'video-demo/odoo';

/**
 * Worked example: connect a carrier, rate a delivery, create the waybill,
 * print the label, show the API log. One scene per carrier.
 */
export type Carrier = { label: string; search: string; account: string; service?: string; fetchServices?: string };

const CUSTOMER = process.env.DEMO_CUSTOMER ?? 'Khách lẻ';
const SKU = process.env.DEMO_SKU ?? 'KMTPK260001';
const WAREHOUSE = process.env.DEMO_WAREHOUSE ?? 'Kho E-com';

export async function carrierFlow(ctx: SceneContext, c: Carrier) {
  const { actor, page, shot } = ctx;
  await step(ctx, `Quy trình vận chuyển ${c.label}`, 1800);
  await login(ctx);

  // 1. Test the connection
  await step(ctx, `Bước 1: Kiểm tra kết nối ${c.label}`);
  await openApp(ctx, 'Vận chuyển');
  await openMenu(ctx, 'Tổng quan', 'Tài khoản kết nối vận chuyển');
  await actor.click(listRow(page, c.account));
  await actor.settle();
  await actor.click(button(page, 'action_test_connection'));
  await waitNotification(ctx);
  await pointAt(ctx, page.locator('.ribbon').filter({ hasText: 'Đã kết nối' }).first(), 'Kết nối thành công', { scale: 1.8 });
  await shot('ket-noi');
  await release(ctx);

  // 2. Sale order, reached through the menus like a user would
  await step(ctx, 'Bước 2: Tạo đơn bán hàng');
  await openApp(ctx, 'Bán hàng');
  await newButton(page).waitFor({ state: 'visible', timeout: 30000 });
  await actor.click(newButton(page));
  await field(page, 'partner_id').waitFor({ timeout: 30000 });
  await actor.settle();
  await pick(ctx, 'partner_id', CUSTOMER);
  await step(ctx, `Chọn kho xuất: ${WAREHOUSE}`, 900);
  await actor.click(notebookTab(page, /Thông tin khác|Other Info/));
  await pick(ctx, 'warehouse_id', WAREHOUSE);
  await actor.click(notebookTab(page, /Chi tiết đơn hàng|Order Lines/));
  await step(ctx, 'Thêm sản phẩm theo SKU', 900);
  await actor.click(addLine(page));
  await pick(ctx, rowInput(page, 'product_template_id', 'product_id'), SKU);
  await step(ctx, 'Bấm Xác nhận đơn', 900);
  await actor.click(button(page, 'action_confirm'));
  await button(page, 'action_view_delivery').waitFor({ timeout: 30000 });
  await actor.settle();
  await shot('don-ban');

  // 3. Delivery
  await step(ctx, 'Bước 3: Mở Phiếu giao hàng để tính phí', 2200);
  await actor.click(button(page, 'action_view_delivery'));
  await field(page, 'carrier_id').waitFor({ timeout: 30000 });
  await actor.settle();

  // 4. Carrier, service, weight
  await step(ctx, `Bước 4: Chọn ${c.label}, nhập khối lượng`);
  await pick(ctx, 'carrier_id', c.search);
  if (c.service) {
    await step(ctx, `Chọn dịch vụ: ${c.service}`, 900);
    await pick(ctx, 'delivery_service_id', c.service.slice(0, 8));
  }
  await fill(ctx, 'shipping_weight', '1');
  if (c.fetchServices) {
    await step(ctx, 'Bấm Lấy dịch vụ để lấy các dịch vụ khả dụng', 900);
    await actor.click(button(page, c.fetchServices));
    await page.waitForFunction(() => {
      const el = document.querySelector('.o_form_view .o_field_widget[name="delivery_service_id"] input') as HTMLInputElement | null;
      return !!el?.value.trim();
    }, null, { timeout: 60000 });
    await actor.settle();
    await pointAt(ctx, field(page, 'delivery_service_id'), 'Dịch vụ được chọn sẵn, có thể đổi', { scale: 1.8, hold: 2600, outline: true });
    await release(ctx);
  }
  await shot('chon-hang');

  // 5. Rate
  await step(ctx, 'Bước 5: Bấm Lấy giá cước', 900);
  await actor.click(button(page, 'action_get_delivery_rate'));
  await waitNotification(ctx);
  await pointAt(ctx, field(page, 'carrier_price'), 'Phí vận chuyển hiện tại đây', { scale: 1.8, outline: true });
  await shot('gia-cuoc');
  await release(ctx);

  // 6. Waybill
  await step(ctx, 'Bước 6: Bấm Tạo vận đơn', 900);
  await actor.click(button(page, 'action_create_shipment'));
  await waitNotification(ctx);
  await button(page, 'action_print_shipping_label').waitFor({ timeout: 60000 });
  await actor.settle();
  await pointAt(ctx, field(page, 'carrier_tracking_ref'), 'Mã vận đơn hiện tại đây', { scale: 1.8, outline: true });
  await shot('van-don');
  await release(ctx);
  await pointAt(ctx, chatterMessage(page, 'Đã tạo vận đơn'), 'Lịch sử phiếu ghi lại vận đơn vừa tạo', { scale: 1.6, hold: 2400 });
  await release(ctx);

  // 7. Label
  await step(ctx, 'Bước 7: Bấm In nhãn vận chuyển', 900);
  await showPdf(ctx, button(page, 'action_print_shipping_label'), '/shipping_label_pdf/', `Nhãn vận chuyển ${c.label}`);
  await shot('nhan');
  await showImage(page, null);

  // 8. API log
  await step(ctx, 'Bước 8: Mở Log API của phiếu', 1200);
  await actor.click(button(page, 'action_view_delivery_request_logs'));
  await page.locator('.o_list_view .o_data_row').first().waitFor({ timeout: 30000 });
  await actor.settle();
  await pointAt(ctx, page.locator('.o_data_row td[name="response_status"]').first(), 'Kết quả 200 = gọi API thành công', { scale: 1.5, hold: 3000 });
  await shot('log-api');
  await release(ctx);
  await step(ctx, `Hoàn tất: ${c.label} hoạt động bình thường`, 3200);
  await caption(page, null);
}
