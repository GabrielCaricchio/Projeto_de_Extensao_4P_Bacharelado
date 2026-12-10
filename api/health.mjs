import { applyCorsHeaders, getHealthPayload } from '../lib/cyberbot.mjs';

export default function handler(req, res) {
  applyCorsHeaders(req, res);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const payload = getHealthPayload();
  if (req.method === 'HEAD') {
    return res.status(200).end();
  }
  return res.status(200).json(payload);
}
