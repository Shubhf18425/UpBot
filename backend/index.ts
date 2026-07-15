import express from 'express';
import { Database } from 'bun:sqlite';

const app = express();
const db = new Database('monitor.sqlite');

// Initialize database
db.run(`
  CREATE TABLE IF NOT EXISTS urls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL UNIQUE
  );
`);
db.run(`
  CREATE TABLE IF NOT EXISTS pings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url_id INTEGER,
    status_code INTEGER,
    response_time INTEGER,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(url_id) REFERENCES urls(id)
  );
`);

app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
        res.sendStatus(200);
    } else {
        next();
    }
});

app.use(express.json());

app.get('/api/urls', (req, res) => {
    const urls = db.query('SELECT * FROM urls').all();
    res.json(urls);
});

app.get('/api/status', (req, res) => {
    const status = db.query(`
        SELECT u.url, p.status_code, p.response_time, p.timestamp
        FROM urls u
        LEFT JOIN pings p ON p.id = (SELECT MAX(id) FROM pings WHERE url_id = u.id)
    `).all();
    res.json(status);
});

app.post('/api/urls', (req, res) => {
    const { url } = req.body as { url: unknown };
    if (typeof url !== 'string') {
        res.status(400).json({ error: 'Invalid URL' });
        return;
    }
    try {
        db.run('INSERT INTO urls (url) VALUES (?)', [url]);
        res.status(201).json({ message: 'URL registered' });
        pingUrls(); // Trigger immediate ping in the background
    } catch (e) {
        res.status(400).json({ error: 'URL already registered or invalid' });
    }
});

async function pingUrls() {
    const urls = db.query('SELECT * FROM urls').all() as { id: number, url: string }[];
    await Promise.all(urls.map(async (url) => {
        const start = performance.now();
        try {
            const response = await fetch(url.url, { signal: AbortSignal.timeout(5000) });
            const duration = Math.round(performance.now() - start);
            db.run('INSERT INTO pings (url_id, status_code, response_time) VALUES (?, ?, ?)', [url.id, response.status, duration]);
        } catch (e) {
            db.run('INSERT INTO pings (url_id, status_code, response_time) VALUES (?, ?, ?)', [url.id, 0, 0]);
        }
    }));
}

setInterval(pingUrls, 60000); // Ping every minute

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});

pingUrls();
