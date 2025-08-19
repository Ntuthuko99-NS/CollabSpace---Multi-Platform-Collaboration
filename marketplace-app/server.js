import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import jwt from 'jsonwebtoken';
import timeRecordsRouter from './routes/timeRecords.js';
import { authenticate, jwtSecret } from './lib/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

// Static frontend
app.use(express.static(path.join(__dirname, 'public')));

// Mock data
const categories = [
  { id: 'furniture', name: 'Furniture', icon: '🛋️' },
  { id: 'electronics', name: 'Electronics', icon: '📱' },
  { id: 'clothing', name: 'Clothing', icon: '👕' },
  { id: 'books', name: 'Books', icon: '📚' },
  { id: 'games', name: 'Games', icon: '🎮' }
];

const listings = [
  {
    id: 'sofa-1',
    title: 'Leather Sofa',
    description: 'Excellent condition',
    price: 250,
    distanceKm: 0.5,
    imageUrl: 'https://images.unsplash.com/photo-1549187774-b4e9b0445b41?q=80&w=1600&auto=format&fit=crop',
    categoryId: 'furniture'
  },
  {
    id: 'iphone-13-pro',
    title: 'iPhone 13 Pro',
    description: '128GB, unlocked',
    price: 650,
    distanceKm: 1.2,
    imageUrl: 'https://images.unsplash.com/photo-1633113083876-98d9a6a3e6e9?q=80&w=1600&auto=format&fit=crop',
    categoryId: 'electronics'
  },
  {
    id: 'bike-1',
    title: 'Vintage Bicycle',
    description: 'Well-maintained',
    price: 120,
    distanceKm: 0.8,
    imageUrl: 'https://images.unsplash.com/photo-1498654200943-1088dd4438ae?q=80&w=1600&auto=format&fit=crop',
    categoryId: 'games'
  },
  {
    id: 'knife-1',
    title: 'Knife Set',
    description: 'Premium quality',
    price: 40,
    distanceKm: 1.5,
    imageUrl: 'https://images.unsplash.com/photo-1526312472041-40c32004f7fb?q=80&w=1600&auto=format&fit=crop',
    categoryId: 'books'
  }
];

app.get('/api/categories', (_req, res) => {
  res.json({ categories });
});

app.get('/api/listings', (req, res) => {
  const { nearKm } = req.query;
  let result = listings;
  if (nearKm) {
    const limit = Number(nearKm);
    if (!Number.isNaN(limit)) {
      result = listings.filter(l => l.distanceKm <= limit);
    }
  }
  res.json({ listings: result });
});

// --- Time Records API ---
app.use('/api/time-records', timeRecordsRouter);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});

// --- Simple auth (demo only) ---
const JWT_SECRET = jwtSecret;
const USERS = [
  { id: 'u1', name: 'Demo User', email: 'demo@example.com', password: 'password123' }
];

app.post('/api/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
  const user = USERS.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ sub: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '2h' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});


