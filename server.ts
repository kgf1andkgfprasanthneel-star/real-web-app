import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DB_FILE = path.join(__dirname, 'bus_tracker_db.json');
const DIST_DIR = path.join(__dirname, 'dist');

// --- PERSISTENCE LAYER ---
const INITIAL_DATA = {
  buses: [
    {
      id: '1',
      busNumber: 'BUS-101',
      driverName: 'John Doe',
      routeStart: 'Campus Main',
      routeEnd: 'Downtown Station',
      currentStop: 'Library Corner',
      lastPassedStop: 'Engineering Dept',
      status: 'Running',
      lastUpdated: new Date().toISOString(),
      stops: [
        { id: 's1', name: 'Campus Main', order: 1 },
        { id: 's2', name: 'Engineering Dept', order: 2 },
        { id: 's3', name: 'Library Corner', order: 3 },
        { id: 's4', name: 'Downtown Station', order: 4 },
      ]
    }
  ],
  users: [
    { id: 'u1', name: 'MANOJ', role: 'ADMIN', joinedAt: new Date().toISOString() },
    { id: 'u2', name: 'John Doe', role: 'DRIVER', joinedAt: new Date().toISOString() },
    { id: 'u3', name: 'Alice Student', role: 'STUDENT', joinedAt: new Date().toISOString() },
  ],
  adminCredentials: { name: 'MANOJ', password: '1234' }
};

// Load DB from disk or initialize
let db = { ...INITIAL_DATA };
if (fs.existsSync(DB_FILE)) {
  try {
    const fileData = fs.readFileSync(DB_FILE, 'utf8');
    db = JSON.parse(fileData);
    console.log('Database loaded from disk.');
  } catch (err) {
    console.error('Failed to load database, using initial data.');
  }
}

// Helper to save DB
const saveDb = () => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (err) {
    console.error('Failed to save database:', err);
  }
};

async function startServer() {
  const app = express();

  // Middleware to parse JSON bodies
  app.use(express.json());

  // CORS Middleware
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'OPTIONS, GET, POST, PUT, DELETE');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
    } else {
      next();
    }
  });

  // API ROUTE: GET DATA
  app.get('/api/data', (req, res) => {
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.json(db);
  });

  // API ROUTE: UPDATE DATA
  app.post('/api/update', (req, res) => {
    try {
      const updates = req.body;
      if (updates.buses) db.buses = updates.buses;
      if (updates.users) db.users = updates.users;
      if (updates.adminCredentials) db.adminCredentials = updates.adminCredentials;
      
      saveDb(); // Persist to disk
      
      res.json({ success: true });
    } catch (e) {
      res.status(400).json({ error: 'Invalid JSON' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    // Serve static files from dist in production
    app.use(express.static(DIST_DIR));

    // SPA fallback for production
    app.get('*', (req, res) => {
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n=== OPEN ACCESS BUS TRACKER SERVER ===`);
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
