const express = require('express');
const router = express.Router();
const { client } = require('../db/client');

router.post('/follow', async (req, res, next) => {
  try {
    const { follower_id, followee_id } = req.body;
    
    if (!follower_id || !followee_id) {
        return res.status(400).json({ error: 'follower_id and followee_id required' });
    }

    const now = new Date();

    const followingQuery = 'INSERT INTO following (user_id, followee_id, followed_at) VALUES (?, ?, ?)';
    const followersQuery = 'INSERT INTO followers (user_id, follower_id, followed_at) VALUES (?, ?, ?)';

    const queries = [
        { query: followingQuery, params: [follower_id, followee_id, now] },
        { query: followersQuery, params: [followee_id, follower_id, now] }
    ];

    await client.batch(queries, { prepare: true });

    res.status(201).json({ success: true, message: 'Followed successfully' });
  } catch (err) {
    next(err);
  }
});

router.get('/followers/:user_id/stats', async (req, res, next) => {
  try {
    const { user_id } = req.params;
    const followersQuery = 'SELECT COUNT(*) FROM followers WHERE user_id = ?';
    const followingQuery = 'SELECT COUNT(*) FROM following WHERE user_id = ?';
    
    // We can do them sequentially or promise all
    const [followersRes, followingRes] = await Promise.all([
      client.execute(followersQuery, [user_id], { prepare: true }),
      client.execute(followingQuery, [user_id], { prepare: true })
    ]);

    const followersCount = followersRes.first().count;
    const followingCount = followingRes.first().count;

    res.status(200).json({
      followers: parseInt(followersCount.toString(), 10),
      following: parseInt(followingCount.toString(), 10)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
