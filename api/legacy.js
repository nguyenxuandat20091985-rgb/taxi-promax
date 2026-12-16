/**
 * Legacy compatibility endpoint.
 * Previous responses contained fabricated driver, ride and monitoring data.
 * Keep route names recognizable but fail closed until backed by authenticated
 * Firebase queries and the production dispatch service.
 */
function endpointName(req) {
  const value = req?.query?.endpoint || new URL(req?.url || '/', 'http://localhost').searchParams.get('endpoint');
  return String(value || '').toLowerCase();
}

export default function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ status: 'error', error: 'Method not allowed' });
  }
  const endpoint = endpointName(req);
  if (!['admin-dashboard', 'monitor', 'ride-allocation'].includes(endpoint)) {
    return res.status(404).json({ status: 'error', error: 'Legacy endpoint not found' });
  }
  return res.status(501).json({
    status: 'not_implemented',
    error: 'Endpoint legacy đã bị vô hiệu hóa vì dữ liệu trước đây là dữ liệu mẫu. Cần tích hợp API vận hành đã xác thực.'
  });
}

export const config = { api: { bodyParser: true } };
