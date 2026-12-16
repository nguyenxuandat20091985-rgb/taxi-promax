/**
 * Create a PayOS checkout only after validating the server-owned plan price
 * and durably recording the pending order in Firebase.
 */
import PayOS from '@payos/node';
import { fbPut, hasFirebaseSecret } from '../lib/firebase-rest.js';

const APP_URL = 'https://taxi-promax.vercel.app';
const PLAN_PRICES = Object.freeze({ 'LẺ': 5000, PRO: 49000, PROMAX: 129000 });
const PLAN_ALIASES = Object.freeze({
  'LẺ': 'LẺ', LE: 'LẺ', 'CHUYEN LE': 'LẺ', 'CHUYẾN LẺ': 'LẺ',
  PRO: 'PRO', 'GÓI PRO': 'PRO', 'GOI PRO': 'PRO',
  PROMAX: 'PROMAX', 'PRO MAX': 'PROMAX', 'PRO-MAX': 'PROMAX'
});

function normalizePlan(raw) {
  if (raw && typeof raw === 'object') raw = raw.key || raw.name || raw.plan || raw.label;
  const key = String(raw || '').trim().toUpperCase().replace(/\s+/g, ' ');
  return PLAN_ALIASES[key] || null;
}

function setSameOriginHeaders(req, res) {
  const origin = req.headers?.origin;
  if (origin === APP_URL) {
    res.setHeader('Access-Control-Allow-Origin', APP_URL);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
}

export default async function handler(req, res) {
  setSameOriginHeaders(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });

  try {
    if (!process.env.PAYOS_CLIENT_ID || !process.env.PAYOS_API_KEY || !process.env.PAYOS_CHECKSUM_KEY) {
      return res.status(503).json({ success: false, error: 'PayOS chưa được cấu hình đầy đủ' });
    }
    if (!hasFirebaseSecret()) {
      return res.status(503).json({ success: false, error: 'Thanh toán tạm khóa: máy chủ chưa cấu hình quyền ghi Firebase' });
    }

    const body = req.body || {};
    const plan = normalizePlan(body.plan ?? body.planName);
    const expectedAmount = plan ? PLAN_PRICES[plan] : null;
    const suppliedAmount = Number(body.amount);
    const uid = String(body.driverUid || body.uid || '').trim();

    if (!expectedAmount) return res.status(400).json({ success: false, error: 'Gói cước không hợp lệ' });
    if (!Number.isSafeInteger(suppliedAmount) || suppliedAmount !== expectedAmount) {
      return res.status(400).json({ success: false, error: 'Số tiền không khớp giá gói cước' });
    }
    if (!uid || uid.length > 120 || /[.#$]/.test(uid) || uid.includes('/') || uid.includes('[') || uid.includes(']')) {
      return res.status(400).json({ success: false, error: 'Mã tài xế không hợp lệ' });
    }

    const orderCode = Date.now() * 1000 + Math.floor(Math.random() * 1000);
    const createdAt = Date.now();
    const pending = { uid, plan, amount: expectedAmount, createdAt, status: 'pending' };
    const stored = await fbPut('/payment_pending/' + orderCode, pending);
    if (!stored.ok) {
      console.error('[create-payment] Could not persist pending order', stored.body);
      return res.status(503).json({ success: false, error: 'Không lưu được đơn hàng. Chưa tạo yêu cầu thanh toán.' });
    }

    const payos = new PayOS(
      process.env.PAYOS_CLIENT_ID,
      process.env.PAYOS_API_KEY,
      process.env.PAYOS_CHECKSUM_KEY
    );
    const q = new URLSearchParams({ status: 'success', oc: String(orderCode) });
    const description = ('PMX' + String(orderCode).slice(-10)).slice(0, 25);
    const link = await payos.createPaymentLink({
      orderCode,
      amount: expectedAmount,
      description,
      returnUrl: APP_URL + '/?' + q.toString(),
      cancelUrl: APP_URL + '/?status=cancel'
    });

    if (!link?.checkoutUrl) {
      return res.status(502).json({ success: false, error: 'PayOS không trả về đường dẫn thanh toán' });
    }
    return res.status(200).json({ success: true, checkoutUrl: link.checkoutUrl, orderCode, plan, amount: expectedAmount });
  } catch (error) {
    console.error('[create-payment]', error);
    return res.status(500).json({ success: false, error: 'Không thể tạo thanh toán lúc này' });
  }
}
