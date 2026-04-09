require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { runMigrations, client } = require('./db/client');

const authRoutes = require('./routes/auth');
const tweetRoutes = require('./routes/tweet');
const followRoutes = require('./routes/follow');
const hashtagRoutes = require('./routes/hashtag');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Healthcheck
app.get('/health', async (req, res) => {
  try {
    // Test DB connection
    await client.execute('SELECT now() FROM system.local');
    res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error('Healthcheck failed', err);
    res.status(503).json({ status: 'error', error: 'Database disconnected' });
  }
});

// Routes
app.use('/', authRoutes);
app.use('/', tweetRoutes);
app.use('/', followRoutes);
app.use('/hashtags', hashtagRoutes);

app.use((err, req, res, next) => {
  console.error('--- ERROR START ---');
  console.error('Path:', req.path);
  console.error('Body:', JSON.stringify(req.body));
  console.error(err.stack);
  console.error('--- ERROR END ---');
  res.status(500).json({ error: 'Internal Server Error', message: err.message });
});

async function start() {
  try {
    // 1. Wait for DB and migrate schema
    await runMigrations();
    
    // 2. Start server
    app.listen(PORT, () => {
      console.log(`Backend server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();
