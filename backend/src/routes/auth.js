const express = require('express');
const router = express.Router();
const { client } = require('../db/client');
const { v4: uuidv4 } = require('uuid');

router.post('/register', async (req, res, next) => {
  try {
    const { username, display_name, bio, avatar_url } = req.body;
    
    if (!username) return res.status(400).json({ error: 'Username is required' });

    // LWT logic or simple read-before-write would be better, 
    // but in Scylla IF NOT EXISTS works for LWT (Lightweight Transactions).
    const checkQuery = 'SELECT username FROM users_by_username WHERE username = ?';
    const existing = await client.execute(checkQuery, [username], { prepare: true });
    
    if (existing.rowLength > 0) {
      return res.status(409).json({ error: 'Username already exists' });
    }

    const userId = uuidv4();
    const now = new Date();

    const insertUserQuery = `
      INSERT INTO users (user_id, username, display_name, bio, avatar_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    const insertLookupQuery = `
      INSERT INTO users_by_username (username, user_id)
      VALUES (?, ?)
    `;

    // Use Batch for atomicity
    const queries = [
      { query: insertUserQuery, params: [userId, username, display_name || username, bio || '', avatar_url || '', now] },
      { query: insertLookupQuery, params: [username, userId] }
    ];

    await client.batch(queries, { prepare: true });

    res.status(201).json({ user_id: userId, username });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:username', async (req, res, next) => {
  try {
    const { username } = req.params;
    
    const lookupQuery = 'SELECT user_id FROM users_by_username WHERE username = ?';
    const lookupRes = await client.execute(lookupQuery, [username], { prepare: true });
    
    if (lookupRes.rowLength === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const userId = lookupRes.first().user_id;

    const userQuery = 'SELECT * FROM users WHERE user_id = ?';
    const userRes = await client.execute(userQuery, [userId], { prepare: true });
    
    if (userRes.rowLength === 0) {
       return res.status(404).json({ error: 'User data not found' });
    }

    const user = userRes.first();

    res.status(200).json(user);
    
  } catch (err) {
    next(err);
  }
});

module.exports = router;
