import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: true }));

// Simple per-IP in-memory rate limiter for /api routes
const rateHits = new Map<string, { count: number; resetAt: number }>();
app.use('/api', (req, res, next) => {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = rateHits.get(key);
  if (!entry || now > entry.resetAt) {
    rateHits.set(key, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  entry.count += 1;
  if (entry.count > 120) {
    return res.status(429).json({ error: 'Too many requests. Please slow down.' });
  }
  return next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'foodie-aro',
    paymentMethod: 'cod',
    timestamp: new Date().toISOString(),
  });
});

// Server-side coupon validation helper
const SERVER_COUPONS = [
  { code: 'ARO50', discountType: 'flat', discountValue: 50, minOrder: 300, maxDiscount: 50 },
  { code: 'DHAKA100', discountType: 'flat', discountValue: 100, minOrder: 600, maxDiscount: 100 },
  { code: 'WELCOME20', discountType: 'percent', discountValue: 20, minOrder: 450, maxDiscount: 150 },
];

app.post('/api/coupons/validate', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const subtotal = Number(req.body?.subtotal || 0);
  const coupon = SERVER_COUPONS.find((c) => c.code === code);
  if (!coupon) {
    return res.status(404).json({ valid: false, message: `Coupon ${code} not found.` });
  }
  if (subtotal < coupon.minOrder) {
    return res.status(400).json({
      valid: false,
      message: `Minimum order of ৳${coupon.minOrder} required for ${coupon.code}.`,
    });
  }
  const discount =
    coupon.discountType === 'flat'
      ? Math.min(subtotal, coupon.discountValue)
      : Math.min(subtotal, Math.min(Math.round((subtotal * coupon.discountValue) / 100), coupon.maxDiscount));
  return res.json({ valid: true, coupon, discount });
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Foodie Aro server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
