const express = require('express');
const router = express.Router();
const cassandra = require('cassandra-driver');
const { client } = require('../db/client');
const { TimeUuid } = cassandra.types;

const HASHTAG_REGEX = /#[\wğüşıöçĞÜŞİÖÇ]+/g;

router.post('/tweets', async (req, res, next) => {
  try {
    const { user_id, content } = req.body;
    if (!user_id || !content) return res.status(400).json({ error: 'user_id and content required' });
    if (content.length > 280) return res.status(400).json({ error: 'Max 280 characters' });

    // Fetch user details for denormalization
    const userRes = await client.execute('SELECT username, avatar_url FROM users WHERE user_id = ?', [user_id], { prepare: true });
    if (userRes.rowLength === 0) return res.status(404).json({ error: 'User not found' });
    
    const user = userRes.first();
    const tweetId = TimeUuid.now();
    const now = new Date();

    const batch = [];
    
    // 1. tweets_by_user
    batch.push({
      query: 'INSERT INTO tweets_by_user (user_id, tweet_id, content) VALUES (?, ?, ?)',
      params: [user_id, tweetId, content]
    });

    // 2. Fetch followers for fanout-on-write
    const followersRes = await client.execute('SELECT follower_id FROM followers WHERE user_id = ?', [user_id], { prepare: true });
    
    // 3. Insert into followers' home_timeline
    const homeTimelineQuery = `
      INSERT INTO home_timeline (user_id, tweet_id, author_id, author_username, author_avatar, content)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    // As the author, I generally don't put my own tweet in my own home timeline unless I follow myself, 
    // but sometimes apps do. We'll skip for now or we could add the user too.
    for (let row of followersRes) {
      batch.push({
        query: homeTimelineQuery,
        params: [row.follower_id, tweetId, user_id, user.username, user.avatar_url || '', content]
      });
    }

    // 4. Hashtag Parsing and Bucketing
    const hashtags = content.match(HASHTAG_REGEX) || [];
    const uniqueTags = [...new Set(hashtags.map(t => t.slice(1).toLowerCase()))];
    
    const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
    
    const hashtagQuery = `
      INSERT INTO tweets_by_hashtag (hashtag, bucket, tweet_id, user_id, username, content)
      VALUES (?, ?, ?, ?, ?, ?)
    `;
    
    for (let tag of uniqueTags) {
      batch.push({
        query: hashtagQuery,
        params: [tag, today, tweetId, user_id, user.username, content]
      });
    }

    // Execute everything in a batch (Warning: very large fanouts shouldn't use unlogged batch in prod, but fine for lab)
    if (batch.length > 0) {
       await client.batch(batch, { prepare: true });
    }

    // Initialize like counter (Optional but good practice)
    await client.execute('UPDATE tweet_likes SET like_count = like_count + 0 WHERE tweet_id = ?', [tweetId], { prepare: true });

    res.status(201).json({ tweet_id: tweetId.toString() });
  } catch (err) {
    next(err);
  }
});

router.get('/users/:username/tweets', async (req, res, next) => {
  try {
    const { username } = req.params;
    const limit = parseInt(req.query.limit) || 20;
    const pageState = req.query.cursor; // string for paging state

    const lookupRes = await client.execute('SELECT user_id FROM users_by_username WHERE username = ?', [username], { prepare: true });
    if (lookupRes.rowLength === 0) return res.status(404).json({ error: 'User not found' });
    
    const userId = lookupRes.first().user_id;

    const options = { prepare: true, fetchSize: limit };
    if (pageState) options.pageState = pageState;

    const tweetsRes = await client.execute('SELECT * FROM tweets_by_user WHERE user_id = ?', [userId], options);
    
    res.status(200).json({
      data: tweetsRes.rows,
      next_cursor: tweetsRes.pageState
    });
  } catch (err) {
    next(err);
  }
});

router.get('/tweets/all', async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const result = await client.execute('SELECT * FROM tweets_by_user LIMIT ? ALLOW FILTERING', [limit], { prepare: true });
    res.status(200).json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/timeline/:user_id', async (req, res, next) => {
    try {
      const { user_id } = req.params;
      const limit = parseInt(req.query.limit) || 50;
      const pageState = req.query.cursor;
      
      const options = { prepare: true, fetchSize: limit };
      if (pageState) options.pageState = pageState;
  
      const timelineRes = await client.execute('SELECT * FROM home_timeline WHERE user_id = ?', [user_id], options);
      
      res.status(200).json({
        data: timelineRes.rows,
        next_cursor: timelineRes.pageState
      });
    } catch (err) {
      next(err);
    }
});

// Like endpoints
router.post('/tweets/:tweet_id/like', async (req, res, next) => {
    try {
        const { tweet_id } = req.params;
        const query = 'UPDATE tweet_likes SET like_count = like_count + 1 WHERE tweet_id = ?';
        await client.execute(query, [tweet_id], { prepare: true });
        res.status(200).json({ success: true });
    } catch (err) {
        next(err);
    }
});

router.get('/tweets/:tweet_id/likes', async (req, res, next) => {
    try {
        const { tweet_id } = req.params;
        const query = 'SELECT like_count FROM tweet_likes WHERE tweet_id = ?';
        const result = await client.execute(query, [tweet_id], { prepare: true });
        
        let count = 0;
        if (result.rowLength > 0) {
            count = result.first().like_count || 0;
        }

        res.status(200).json({ tweet_id, likes: parseInt(count, 10) });
    } catch (err) {
    next(err);
  }
});

// Post a reply
router.post('/tweets/:id/reply', async (req, res, next) => {
  try {
    const tweetId = req.params.id;
    const { user_id, username, content } = req.body;
    
    const TimeUuid = require('cassandra-driver').types.TimeUuid;
    const now = new Date();
    const query = 'INSERT INTO tweet_replies (tweet_id, reply_id, author_id, author_username, content, created_at) VALUES (?, ?, ?, ?, ?, ?)';
    await client.execute(query, [tweetId, TimeUuid.now(), user_id, username, content, now], { prepare: true });
    
    res.status(201).json({ success: true, message: 'Replied successfully' });
  } catch (err) {
    next(err);
  }
});

// Fetch replies
router.get('/tweets/:id/replies', async (req, res, next) => {
  try {
    const tweetId = req.params.id;
    const query = 'SELECT * FROM tweet_replies WHERE tweet_id = ?';
    const result = await client.execute(query, [tweetId], { prepare: true });
    res.status(200).json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
