const express = require('express');
const router = express.Router();
const { client } = require('../db/client');

router.get('/:tag', async (req, res, next) => {
  try {
    const { tag } = req.params;
    let targetDate = req.query.date;

    if (!targetDate) {
        targetDate = new Date().toISOString().split('T')[0];
    }
    
    const limit = parseInt(req.query.limit) || 50;
    const pageState = req.query.cursor;

    const options = { prepare: true, fetchSize: limit };
    if (pageState) options.pageState = pageState;

    const query = 'SELECT * FROM tweets_by_hashtag WHERE hashtag = ? AND bucket = ?';
    const result = await client.execute(query, [tag.toLowerCase(), targetDate], options);

    res.status(200).json({
        data: result.rows,
        next_cursor: result.pageState
    });

  } catch (err) {
    next(err);
  }
});

module.exports = router;
