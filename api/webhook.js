/**
 * PayOS webhook: only activate a plan from a persisted pending order.
 * The browser return URL is never trusted as proof of payment.
 */
import PayOS from '@payos/node';
import { fbGet, fbPut, fbPatch, fbDelete, hasFirebaseSecret } from '../lib/firebase-rest.js';

const PLAN_DAYS = Object.freeze({ 'LẺ': 1, PRO: 30, PROMAX: 90 });
const PLAN_PRICES = Object.freeze({ 'LẺ': 5000, PRO: 49000, PROMAX: 129000 });

function safeId(value) {
  const id = String(value ?? '').trim();
  return id && id.length <= 120 && !/[.#$]/.test(id) && !id.includes('/') && !id.includes('[') && !id.includes(']') ? id : null;
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });

  try {
    const data = req.body;
    if (!data || data.description === 'Confirm Webhook' || data.desc === 'Confirm Webhook') {
      return res.status(200).json({ success: true, message: 'Webhook OK', configured: hasFirebaseSecret() });
    }
    if (!process.env.PAYOS_CLIENT_ID || !process.env.PAYOS_API_KEY || !process.env.PAYOS_CHECKSUM_KEY || !hasFirebaseSecret()) {
      return res.status(503).json({ success: false, error: 'Webhook chưa được cấu hình đầy đủ' });
    }

    const payos = new PayOS(process.env.PAYOS_CLIENT_ID, process.env.PAYOS_API_KEY, process.env.PAYOS_CHECKSUM_KEY);
    const verified = payos.verifyPaymentWebhookData(data);
    if (!verified) return res.status(400).json({ success: false, error: 'Sai chữ ký PayOS' });
    if (String(verified.code) !== '00') return res.status(200).json({ success: true, message: 'Giao dịch chưa thành công' });

    const orderCode = String(verified.orderCode ?? '');
    if (!/^\d{1,20}$/.test(orderCode)) return res.status(400).json({ success: false, error: 'Mã đơn hàng không hợp lệ' });

    const existing = await fbGet('/payment_logs/' + orderCode);
    if (existing) return res.status(200).json({ success: true, message: 'Đơn hàng đã xử lý' });

    const pending = await fbGet('/payment_pending/' + orderCode);
    if (!pending) return res.status(409).json({ success: false, error: 'Không tìm thấy đơn hàng đang chờ xác nhận' });

    const uid = safeId(pending.uid);
    const plan = String(pending.plan || '').trim().toUpperCase();
    const expectedAmount = PLAN_PRICES[plan];
    const paidAmount = Number(verified.amount);
    if (!uid || !expectedAmount || Number(pending.amount) !== expectedAmount || paidAmount !== expectedAmount) {
      console.error('[webhook] Payment order validation failed', { orderCode, plan, paidAmount });
      return res.status(400).json({ success: false, error: 'Thông tin đơn hàng hoặc số tiền không khớp' });
    }

    const driver = await fbGet('/drivers/' + uid);
    if (!driver) return res.status(409).json({ success: false, error: 'Không tìm thấy hồ sơ tài xế' });

    const now = Date.now();
    const currentExpiry = Number(driver.tp_expiry) || 0;
    const expiry = (currentExpiry > now ? currentExpiry : now) + PLAN_DAYS[plan] * 86400000;
    const update = await fbPatch('/drivers/' + uid, {
      tp_expiry: expiry,
      active_plan: plan,
      last_payment: { orderCode, amount: paidAmount, plan, at: now }
    });
    if (!update.ok) {
      console.error('[webhook] Driver activation failed', update.body);
      return res.status(503).json({ success: false, error: 'Không cập nhật được gói tài xế' });
    }

    const logged = await fbPut('/payment_logs/' + orderCode, {
      uid, plan, amount: paidAmount, expiry, at: now, status: 'activated'
    });
    if (!logged.ok) {
      console.error('[webhook] Activation log failed; manual reconciliation required', logged.body);
      return res.status(503).json({ success: false, error: 'Đã cập nhật gói nhưng chưa ghi được nhật ký giao dịch; cần đối soát' });
    }
    await fbDelete('/payment_pending/' + orderCode);
    return res.status(200).json({ success: true, plan, expiry });
  } catch (error) {
    console.error('[webhook]', error);
    return res.status(500).json({ success: false, error: 'Lỗi xử lý webhook' });
  }
}
