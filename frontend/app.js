const API_URL = 'http://localhost:3000';
let currentUser = null;

// Views configuration
const views = {
  mainFeed: `
    <header class="feed-header">
      <h2 style="padding:0 16px; font-size:20px; font-weight:700; margin:12px 0;">Home</h2>
      <div class="tabs">
        <div class="tab active" onclick="switchMainTab('foryou', this)">For you</div>
        <div class="tab" onclick="switchMainTab('following', this)">Following</div>
      </div>
    </header>
    <div class="compose-section">
      <div class="compose-left"><div class="avatar" id="composeAvatar"></div></div>
      <div class="compose-right">
        <textarea id="tweetInput" placeholder="What is happening?!"></textarea>
        <div class="compose-actions">
          <div style="color:#1d9bf0; display:flex; gap:16px; align-items:center;">
            <svg viewBox="0 0 24 24" style="width:20px; fill:currentColor; cursor:pointer;"><g><path d="M3 5.5C3 4.119 4.119 3 5.5 3h13C19.881 3 21 4.119 21 5.5v13c0 1.381-1.119 2.5-2.5 2.5h-13C4.119 21 3 19.881 3 18.5v-13zM5.5 5c-.276 0-.5.224-.5.5v9.086l3-3 3 3 5-5 3 3V5.5c0-.276-.224-.5-.5-.5h-13zM19 15.414l-3-3-5 5-3-3-3 3V18.5c0 .276.224.5.5.5h13c.276 0 .5-.224.5-.5v-3.086zM9.75 7C8.784 7 8 7.784 8 8.75s.784 1.75 1.75 1.75 1.75-.784 1.75-1.75S10.716 7 9.75 7z"></path></g></svg>
            <svg viewBox="0 0 24 24" style="width:20px; fill:currentColor; cursor:pointer;"><g><path d="M19 4H5C3.343 4 2 5.343 2 7v10c0 1.657 1.343 3 3 3h14c1.657 0 3-1.343 3-3V7c0-1.657-1.343-3-3-3zm1 13c0 .552-.448 1-1 1H5c-.552 0-1-.448-1-1V7c0-.552.448-1 1-1h14c.552 0 1 .448 1 1v10zm-3-5.5h-5.5v3H17v-3zm0-4.5h-5.5v3H17v-3zm-7 4.5H4.5v3H10v-3zm0-4.5H4.5v3H10v-3z"></path></g></svg>
            <svg viewBox="0 0 24 24" style="width:20px; fill:currentColor; cursor:pointer;"><g><path d="M11.97 22C6.463 22 1.97 17.507 1.97 12S6.463 2 11.97 2s10 4.493 10 10-4.493 10-10 10zm0-18c-4.411 0-8 3.589-8 8s3.589 8 8 8 8-3.589 8-8-3.589-8-8-8zm1.096 8.527c.43-1.077 1.492-1.802 2.721-1.802.736 0 1.439.317 1.954.85l-.707.707c-.334-.343-.787-.527-1.247-.527-.798 0-1.488.471-1.767 1.168l-1.954-.424zm3.87 3.593v-1.026c-1.892-.01-3.69-.747-5.064-2.073l-.696.718c1.554 1.499 3.581 2.33 5.76 2.381zm-7.906-8.118v-2h-2v2h2zm2 2v-2h-2v2h2z"></path></g></svg>
          </div>
          <button class="post-btn" onclick="postTweet()">Post</button>
        </div>
      </div>
    </div>
    <div id="timeline"></div>`,
  
  exploreFeed: `
    <header class="feed-header"><h2 style="padding:0 16px; margin:15px 0;">Explore</h2></header>
    <div style="padding:20px; text-align:center; color:#71767b">Explore trending topics and news.</div>`,
    
  notificationsFeed: `
    <header class="feed-header">
      <h2 style="padding:0 16px; margin:15px 0;">Notifications</h2>
      <div class="tabs"><div class="tab active">All</div><div class="tab">Verified</div><div class="tab">Mentions</div></div>
    </header>
    <div style="padding:20px; text-align:center; color:#71767b">Nothing to see here right now.</div>`,
    
  profileFeed: `
    <header class="feed-header" style="display:flex; align-items:center;">
      <button style="background:none;border:none;color:#eff3f4;font-size:20px;margin-left:16px;cursor:pointer;" onclick="switchView('mainFeed')">←</button>
      <div style="margin-left:24px;">
        <h2 style="font-size:20px; margin:4px 0 0 0;" id="profHeadName">Name</h2>
        <div style="color:#71767b; font-size:13px; margin-bottom:4px;">0 posts</div>
      </div>
    </header>
    <div class="profile-banner"></div>
    <div class="profile-info">
      <div class="profile-avatar" id="profAvatarLg"></div>
      <button class="edit-profile-btn">Edit profile</button>
      <div class="full-name" id="profFullName">Name</div>
      <div class="handle-name" id="profHandleName">@handle</div>
      <div style="color:#e7e9ea; font-size:15px; margin-bottom:12px;" id="profBio">This is a full stack X Clone.</div>
      <div style="display:flex; gap:20px; color:#71767b; font-size:14px;">
        <span><strong style="color:#eff3f4" id="profFollowing">0</strong> Following</span>
        <span><strong style="color:#eff3f4" id="profFollowers">0</strong> Followers</span>
      </div>
    </div>
    <div class="tabs">
      <div class="tab active">Posts</div>
      <div class="tab">Replies</div>
      <div class="tab">Likes</div>
    </div>
    <div id="profileTimeline"></div>`
};

function switchView(viewName, arg) {
  document.getElementById('viewContainer').innerHTML = views[viewName];
  document.querySelectorAll('.nav-links li').forEach(li => li.classList.remove('active'));
  
  if (viewName === 'mainFeed') {
    document.querySelectorAll('.nav-links li')[0].classList.add('active');
    document.getElementById('composeAvatar').textContent = currentUser.displayName.charAt(0).toUpperCase();
    loadTimeline();
  } else if (viewName === 'profileFeed') {
    const targetUname = arg || currentUser.username;
    
    if (targetUname === currentUser.username) {
        document.querySelectorAll('.nav-links li')[3].classList.add('active');
    }
    
    fetch(`${API_URL}/users/${targetUname}`)
      .then(r => r.json())
      .then(u => {
        if(u.error) return alert("User not found!");
        document.getElementById('profHeadName').textContent = u.display_name || u.username;
        document.getElementById('profFullName').textContent = u.display_name || u.username;
        document.getElementById('profHandleName').textContent = '@' + u.username;
        document.getElementById('profAvatarLg').textContent = (u.display_name || u.username).charAt(0).toUpperCase();
        document.getElementById('profBio').textContent = u.bio || 'Using X Clone.';
        
        const btn = document.querySelector('.edit-profile-btn');
        if (u.user_id !== currentUser.id) {
           btn.textContent = 'Follow';
           btn.onclick = () => followUser(u.username);
        } else {
           btn.textContent = 'Edit profile';
           btn.onclick = null;
        }

        fetch(`${API_URL}/followers/${u.user_id}/stats`)
          .then(r => r.json())
          .then(s => {
            document.getElementById('profFollowers').textContent = s.followers || 0;
            document.getElementById('profFollowing').textContent = s.following || 0;
          }).catch(console.error);

        loadProfileTweets(u.username);
      }).catch(console.error);
  }
}

let currentTab = 'foryou';

function switchMainTab(tab, element) {
  document.querySelectorAll('.app-container .tabs .tab').forEach(t => t.classList.remove('active'));
  if (element) element.classList.add('active');
  currentTab = tab;
  loadTimeline();
}

function visitProfile(username) {
   switchView('profileFeed', username);
}

function init() {
  let userId = localStorage.getItem('user_id');
  let username = localStorage.getItem('username');
  let displayName = localStorage.getItem('display_name');

  if (!userId || !username) {
    document.getElementById('landingPage').style.display = 'flex';
    document.getElementById('appMain').style.display = 'none';
  } else {
    setCurrentUser(userId, username, displayName);
  }
}

// Modal handling
function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

// Registration logic
async function submitRegister() {
  const name = document.getElementById('regDisplayName').value.trim();
  const uname = document.getElementById('regUsername').value.trim().toLowerCase();
  const err = document.getElementById('regError');
  if(!name || !uname) { err.textContent = 'All fields required.'; return; }
  
  try {
    const res = await fetch(`${API_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: uname, display_name: name, bio: 'Joined X Clone' })
    });
    const data = await res.json();
    if(res.status !== 201) { err.textContent = data.error || 'Registration failed'; return; }
    
    closeModal('registerModal');
    localStorage.setItem('user_id', data.user_id);
    localStorage.setItem('username', uname);
    localStorage.setItem('display_name', name);
    setCurrentUser(data.user_id, uname, name);
  } catch(e) { err.textContent = 'Server error.'; }
}

// Login logic
let loginTempUser = null;
async function nextLoginStep() {
  const uname = document.getElementById('loginUsername').value.trim().toLowerCase();
  const err = document.getElementById('loginError1');
  if(!uname) { err.textContent = 'Enter a username'; return; }
  
  try {
    const res = await fetch(`${API_URL}/users/${uname}`);
    const data = await res.json();
    if(res.status === 404) { err.textContent = 'Sorry, we could not find your account.'; return; }
    
    loginTempUser = data;
    document.getElementById('loginStep1').style.display = 'none';
    document.getElementById('loginDisplayUser').textContent = uname;
    document.getElementById('loginStep2').style.display = 'flex';
  } catch(e) { err.textContent = 'Server error.'; }
}

function submitLogin() {
  // Fake password check for the X feel
  const pass = document.getElementById('loginPassword').value;
  const err = document.getElementById('loginError2');
  if(!pass) { err.textContent = 'Enter password'; return; }
  
  // Accept any password since backend has no auth
  localStorage.setItem('user_id', loginTempUser.user_id);
  localStorage.setItem('username', loginTempUser.username);
  localStorage.setItem('display_name', loginTempUser.display_name);
  closeModal('loginModal');
  setCurrentUser(loginTempUser.user_id, loginTempUser.username, loginTempUser.display_name);
}

function setCurrentUser(userId, username, displayName) {
  currentUser = { id: userId, username, displayName };
  document.getElementById('landingPage').style.display = 'none';
  document.getElementById('appMain').style.display = 'flex';

  document.getElementById('sidebarName').textContent = displayName;
  document.getElementById('sidebarHandle').textContent = '@' + username;
  document.getElementById('sidebarAvatar').textContent = displayName.charAt(0).toUpperCase();
  
  switchView('mainFeed');
}

function logout() {
  localStorage.clear();
  location.reload();
}

async function fetchLikeCount(tweetId, domElement) {
  try {
    const res = await fetch(`${API_URL}/tweets/${tweetId}/likes`);
    const data = await res.json();
    if(data.likes > 0) {
      domElement.textContent = data.likes;
      domElement.parentElement.classList.add('liked');
    }
  } catch(e) {}
}

async function likeTweet(tweetId, element) {
  if (element.classList.contains('liked')) return;
  try {
    await fetch(`${API_URL}/tweets/${tweetId}/like`, { method: 'POST' });
    const countSpan = element.querySelector('.like-count');
    countSpan.textContent = parseInt(countSpan.textContent || 0) + 1;
    element.classList.add('liked');
  } catch (err) { }
}

function renderTweets(tweets, containerId) {
  const container = document.getElementById(containerId);
  if(!container) return;
  container.innerHTML = '';

  if (!tweets || tweets.length === 0) {
    container.innerHTML = '<div style="padding:32px; text-align:center; color:#71767b; font-size:15px; border-bottom:1px solid #2f3336;">Welcome to your timeline! Follow users to see their posts here.</div>';
    return;
  }

  tweets.forEach(tweet => {
    const parsedText = tweet.content.replace(/#([\wğüşıöçĞÜŞİÖÇ]+)/g, '<span style="color:#1d9bf0;">#$1</span>');
    let author = tweet.author_username || tweet.username;
    if (!author) {
      if (tweet.author_id === currentUser.id || tweet.user_id === currentUser.id) {
         author = currentUser.username;
      } else {
         author = 'Kullanıcı';
      }
    if (!tweet.tweet_id) return;
    const tid = String(tweet.tweet_id);
    const initial = (author || 'X').charAt(0).toUpperCase();
    const el = document.createElement('div'); el.className = 'tweet';
    el.innerHTML = `
      <div class="avatar">${initial}</div>
      <div class="tweet-content">
        <div class="tweet-header" onclick="visitProfile('${author}')" style="cursor:pointer;">
          <div class="name">${author}</div><div class="handle">@${author}</div>
          <div class="time" style="margin-left:4px">· Just now</div>
        </div>
        <div class="tweet-text">${parsedText}</div>
        <div class="tweet-actions">
          <div class="action" onclick="replyToTweet('${tid}')"><svg viewBox="0 0 24 24"><path d="M1.751 10c0-4.42 3.584-8 8.005-8h4.366c4.49 0 8.129 3.64 8.129 8.13 0 2.96-1.607 5.68-4.196 7.11l-8.054 4.46v-3.69h-.067c-4.49.1-8.183-3.51-8.183-8.01zm8.005-6c-3.317 0-6.005 2.69-6.005 6 0 3.37 2.77 6.08 6.138 6.01l.351-.01h1.761v2.3l5.087-2.81c1.951-1.08 3.163-3.13 3.163-5.36 0-3.39-2.744-6.13-6.129-6.13H9.756z"></path></svg> 0</div>
          <div class="action"><svg viewBox="0 0 24 24"><path d="M4.5 3.88l4.432 4.14-1.364 1.46L5.5 7.55V16c0 1.1.896 2 2 2H13v2H7.5c-2.205 0-4-1.795-4-4V7.55L1.432 9.48.068 8.02 4.5 3.88zM16.5 6H11V4h5.5c2.205 0 4 1.795 4 4v8.45l2.068-1.93 1.364 1.46-4.432 4.14-4.432-4.14 1.364-1.46 2.068 1.93V8c0-1.1-.896-2-2-2z"></path></svg> 0</div>
          <div class="action like" onclick="likeTweet('${tid}', this)">
            <svg viewBox="0 0 24 24"><path d="M16.697 5.5c-1.222-.06-2.679.51-3.89 2.16l-.805 1.09-.806-1.09C9.984 6.01 8.526 5.44 7.304 5.5c-1.243.07-2.349.78-2.91 1.91-.552 1.12-.633 2.78.479 4.82 1.074 1.97 3.257 4.27 7.129 6.61 3.87-2.34 6.052-4.64 7.126-6.61 1.111-2.04 1.03-3.7.477-4.82-.561-1.13-1.666-1.84-2.908-1.91zm4.187 7.69c-1.351 2.48-4.001 5.12-8.379 7.67l-.503.3-.504-.3c-4.379-2.55-7.029-5.19-8.382-7.67-1.36-2.5-1.41-4.86-.514-6.67.887-1.79 2.647-2.91 4.601-3.01 1.651-.09 3.368.56 4.798 2.01 1.429-1.45 3.146-2.1 4.796-2.01 1.954.1 3.714 1.22 4.601 3.01.896 1.81.846 4.17-.514 6.67z"></path></svg> 
            <span class="like-count">0</span>
          </div>
          <div class="action"><svg viewBox="0 0 24 24"><path d="M8.75 21V3h2v18h-2zM18 21V8.5h2V21h-2zM4 21l.004-10h2L6 21H4zm9.248 0v-7h2v7h-2z"></path></svg></div>
        </div>
      </div>
    `;
    container.appendChild(el);
    fetchLikeCount(tid, el.querySelector('.like-count'));
    
    // Fetch inline replies
    fetch(`${API_URL}/tweets/${tid}/replies`)
      .then(r => r.json())
      .then(data => {
         if(data.data && data.data.length > 0) {
            const repliesHtml = data.data.map(r => `
               <div style="margin-top: 12px; border-top: 1px solid #2f3336; padding: 12px 0 0 0; display:flex;">
                  <div class="avatar" style="width:30px; height:30px; font-size:15px; margin-right:8px;">${(r.author_username||'A').charAt(0).toUpperCase()}</div>
                  <div>
                    <strong style="color:#eff3f4;font-size:14px;cursor:pointer;" onclick="visitProfile('${r.author_username}')">${r.author_username}</strong> <span style="color:#71767b;font-size:14px;">@${r.author_username}</span>
                    <div style="font-size:14px; margin-top:2px;">${r.content}</div>
                  </div>
               </div>`).join('');
            const repCont = document.createElement('div');
            repCont.innerHTML = repliesHtml;
            el.querySelector('.tweet-content').appendChild(repCont);
         }
      }).catch(e => {});
  });
}

async function loadTimeline() {
  const container = document.getElementById('timeline');
  if(!container) return;
  container.innerHTML = '<div class="loading-spinner">Loading tweets...</div>';
  
  try {
    if (currentTab === 'following') {
      const res = await fetch(`${API_URL}/timeline/${currentUser.id}`);
      const data = await res.json();
      if (!data.data || data.data.length === 0) {
        container.innerHTML = '<div style="padding:48px; text-align:center; color:#71767b;"><h3 style="color:#eff3f4; margin-bottom:8px;">Welcome to X!</h3><p>Focus on the topics and people you care about. When you follow someone, their posts will show up here.</p></div>';
        return;
      }
      renderTweets(data.data, 'timeline');
    } else {
      const res = await fetch(`${API_URL}/tweets/all`);
      const data = await res.json();
      renderTweets(data.data || [], 'timeline');
    }
  } catch (err) {
    container.innerHTML = '<div style="padding:20px; color:red">Error loading feed.</div>';
  }
}

async function loadProfileTweets(targetUname) {
  const uname = targetUname || currentUser.username;
  const container = document.getElementById('profileTimeline');
  if(container) container.innerHTML = '<div class="loading-spinner">Loading tweets...</div>';
  try {
    const res = await fetch(`${API_URL}/users/${uname}/tweets`);
    const data = await res.json();
    renderTweets(data.data, 'profileTimeline');
  } catch(err) {}
}

async function postTweet() {
  const input = document.getElementById('tweetInput');
  const val = input.value.trim();
  if(!val) return;
  
  const btn = document.querySelector('.post-btn');
  btn.disabled = true; btn.textContent = '...';

  try {
    await fetch(`${API_URL}/tweets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: currentUser.id, content: val })
    });
    input.value = '';
    loadTimeline();
  } catch (err) {} finally {
    btn.disabled = false; btn.textContent = 'Post';
  }
}

async function replyToTweet(tweetId) {
   const text = prompt("Post your reply:");
   if (!text) return;
   try {
     const btn = document.querySelector(`[onclick="replyToTweet('${tweetId}')"]`);
     const originalCol = btn.style.color;
     btn.style.color = '#1d9bf0';
     
     await fetch(`${API_URL}/tweets/${tweetId}/reply`, {
       method: 'POST',
       headers: {'Content-Type': 'application/json'},
       body: JSON.stringify({ user_id: currentUser.id, username: currentUser.username, content: text })
     });
     
     // Quick reload based on current view
     if(document.getElementById('profileTimeline')) {
       const u = document.getElementById('profHandleName').textContent.substring(1);
       loadProfileTweets(u);
     } else {
       loadTimeline();
     }
   } catch(e){}
}

async function followUser(targetUsername) {
  if(!targetUsername) return;
  try {
    let res = await fetch(`${API_URL}/users/${targetUsername}`);
    let targetUser = await res.json();
    
    // Auto-create dummy user if not found for seamless UI demo
    if(res.status === 404) {
      const createRes = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: targetUsername, display_name: targetUsername.toUpperCase(), bio: 'Followed user' })
      });
      targetUser = await createRes.json();
    }
    
    await fetch(`${API_URL}/follow`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ follower_id: currentUser.id, followee_id: targetUser.user_id })
    });
    alert(`You are now following @${targetUsername}!`);
    document.getElementById('followInput').value = '';
    
    const viewCont = document.getElementById('viewContainer');
    if (viewCont && viewCont.innerHTML.includes('edit-profile-btn')) {
       const ph = document.getElementById('profHandleName');
       if (ph && ph.textContent === '@' + targetUsername) {
          const el = document.getElementById('profFollowers');
          if (el) el.textContent = parseInt(el.textContent || 0) + 1;
       } else if (ph && ph.textContent === '@' + currentUser.username) {
          const el = document.getElementById('profFollowing');
          if (el) el.textContent = parseInt(el.textContent || 0) + 1;
       }
    }
    
    if(document.getElementById('timeline')) loadTimeline();
  } catch(e) { 
    console.error("Follow error:", e);
  }
}

async function searchHashtag(e) {
  let query = e.target.value.trim();
  if (query.startsWith('@')) {
     visitProfile(query.substring(1));
     e.target.value = '';
     return;
  }
  
  query = query.replace('#', '');
  if (!query) return loadTimeline();
  
  document.getElementById('timeline').innerHTML = '<div class="loading-spinner">Searching...</div>';
  try {
    const res = await fetch(`${API_URL}/hashtags/${query}`);
    const data = await res.json();
    renderTweets(data.data, 'timeline');
  } catch(e) {}
}

init();
