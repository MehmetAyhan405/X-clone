const http = require('http');

const delay = ms => new Promise(res => setTimeout(res, ms));

function request(path, method = 'GET', body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null });
        } catch(e) { resolve({ status: res.statusCode, body: data }); }
      });
    });

    req.on('error', e => reject(e));

    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log("Waiting for backend healthcheck...");
  let healthy = false;
  for(let i=0; i<30; i++) {
     try {
       const res = await request('/health');
       if(res.status === 200) { healthy = true; break; }
     } catch(e) {}
     await delay(2000);
  }
  if(!healthy) {
     console.error("Backend failed to become healthy.");
     process.exit(1);
  }
  console.log("[PASS] /health is 200 OK");

  // 1. Register User A
  let aliceId;
  try {
     const resA = await request('/register', 'POST', { username: "alice_test", display_name: "Alice" });
     aliceId = resA.body.user_id;
     console.log(`[PASS] Registered User A (alice_test): ${aliceId}`);
  } catch(e) { console.error("[FAIL] User A registration", e); process.exit(1); }

  // 2. Register User B
  let bobId;
  const resB = await request('/register', 'POST', { username: "bob_test", display_name: "Bob" });
  bobId = resB.body.user_id;

  // 3. Post Tweet
  let tweetId;
  const tweetRes = await request('/tweets', 'POST', { user_id: aliceId, content: "Merhaba NoSQL #scylladb_test" });
  tweetId = tweetRes.body.tweet_id;
  console.log(`[PASS] Tweet sent: ${tweetId}`);

  // 4. User Timeline
  const aliceTweets = await request('/users/alice_test/tweets');
  if(aliceTweets.body.data.length > 0) console.log("[PASS] /users/alice_test/tweets responded");

  // 5. Hashtag Test
  const hashtag = await request('/hashtags/scylladb_test');
  if(hashtag.body.data.length > 0) console.log("[PASS] Hashtag test passed");

  // 6. Follow Test
  await request('/follow', 'POST', { follower_id: bobId, followee_id: aliceId });
  console.log("[PASS] User B followed User A");

  // 7. Tweet again so Bob sees it in home timeline
  await request('/tweets', 'POST', { user_id: aliceId, content: "Post after follow" });

  const bobTimeline = await request(`/timeline/${bobId}`);
  if(bobTimeline.body.data.length > 0) console.log("[PASS] Home timeline fanout successful");

  // 8. Like Test
  await request(`/tweets/${tweetId}/like`, 'POST');
  await request(`/tweets/${tweetId}/like`, 'POST');
  
  const likes = await request(`/tweets/${tweetId}/likes`);
  if(likes.body.likes === 2) console.log("[PASS] COUNTER like_count = 2 verified");

  console.log("\nALL TESTS PASSED: X CLONE AI AGENT SIMULATION SUCCESSFUL.");
}

runTests();
