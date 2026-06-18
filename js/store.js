/* ===================================================================
   Zipp — data layer
   A localStorage-backed mock of the Supabase schema in CLAUDE.md.
   Implements Cred, staking, sparks/douses, boards, vouching, shop.
=================================================================== */
const DB_KEY = "zipp_db_v1";

const SHOP_ITEMS = [
  { id: "border_bronze",  name: "Profile border — Bronze", desc: "A bronze animated border around your avatar.", cost: 5,  group: "border" },
  { id: "border_silver",  name: "Profile border — Silver", desc: "A silver animated border around your avatar.", cost: 15, group: "border" },
  { id: "border_gold",    name: "Profile border — Gold",   desc: "A glowing gold animated border.",            cost: 30, group: "border" },
  { id: "uname_blue",     name: "Username color — Blue",    desc: "Your username displays in blue.",            cost: 10, group: "uname" },
  { id: "uname_red",      name: "Username color — Red",     desc: "Your username displays in red.",             cost: 10, group: "uname" },
  { id: "uname_purple",   name: "Username color — Purple",  desc: "Your username displays in purple.",          cost: 10, group: "uname" },
  { id: "uname_green",    name: "Username color — Green",   desc: "Your username displays in green.",           cost: 10, group: "uname" },
  { id: "uname_custom",   name: "Username color — Custom",  desc: "Pick any hex color for your username.",      cost: 20, group: "uname" },
  { id: "spark_badge",    name: "Spark multiplier badge",   desc: "Shows your lifetime Sparks received.",       cost: 20, group: "badge" },
  { id: "shroud_skin",    name: "Shroud skin",              desc: "A custom mystery avatar when posting Shrouded.", cost: 8, group: "skin" },
  { id: "extended_bio",   name: "Extended bio",             desc: "Raises your bio limit from 160 to 400 chars.", cost: 25, group: "bio" },
  { id: "post_flair",     name: "Custom post flair",        desc: "Add a small colored label to your posts.",   cost: 35, group: "flair" },
  { id: "pborder_blue",   name: "Post border — Sky",        desc: "A sky-blue accent border around all your posts.", cost: 6,  group: "pborder" },
  { id: "pborder_pink",   name: "Post border — Rose",       desc: "A rose-pink accent border around all your posts.", cost: 6,  group: "pborder" },
  { id: "pborder_green",  name: "Post border — Mint",       desc: "A mint-green accent border around all your posts.", cost: 6,  group: "pborder" },
  { id: "pborder_custom", name: "Post border — Custom",     desc: "Pick any hex color for the border around your posts.", cost: 18, group: "pborder" },
];

const CULMINATION_TYPES = {
  yes_no:     "Yes / No decision",
  poll:       "Poll (2–6 options)",
  ranked:     "Ranked choice (3–8 options)",
  theme:      "Theme pick",
  sentiment:  "Sentiment 1–5",
  open_call:  "Open call",
  prediction: "Prediction (Agree / Disagree)",
  bracket:    "Bracket (4 or 8)",
};

/* ---------- tiny helpers ---------- */
const uid  = () => (typeof crypto !== "undefined" && crypto.randomUUID)
  ? crypto.randomUUID()
  : "id_" + Math.random().toString(36).slice(2, 10);
const nowISO = () => new Date().toISOString();
const todayUTC = () => new Date().toISOString().slice(0, 10);
function hoursAgo(h) { return new Date(Date.now() - h * 3600e3).toISOString(); }
function inDays(d, h = 0)  { return new Date(Date.now() + d * 86400e3 + h * 3600e3).toISOString(); }

/* ===================================================================
   Seed
=================================================================== */
function seed() {
  const u = (username, cred, role, bio, items = []) => ({
    id: uid(), username, bio, avatar_url: null, cred, role,
    created_at: hoursAgo(Math.random() * 2000 + 200), shop_items: items,
    suspended: false, deleted: false,
  });

  const users = [
    u("you",       42, "user",  "Just here for the Temp Boards. Computer science, year 2.", ["uname_blue", "border_silver", "border_gold"]),
    u("maya_k",    88, "admin", "Campus events + admin. DM for board ideas.", ["border_gold", "uname_purple", "spark_badge"]),
    u("devon",     17, "user",  "Hot takes on dining hall food only.", ["uname_red"]),
    u("priya_s",   64, "user",  "Physics nerd. Will stake big on good memes.", ["border_bronze", "post_flair"]),
    u("the_architect", 120, "user", "I build things. Sometimes boards.", ["border_gold", "spark_badge", "extended_bio"]),
    u("noor",       9, "user",  "low cred high vibes", []),
    u("sam_t",     31, "user",  "intramural soccer captain ⚽", ["uname_green"]),
  ];
  const byName = n => users.find(x => x.username === n);

  const boards = [
    { id: uid(), creator_id: byName("maya_k").id, title: "Spring Formal: pick the theme",
      description: "We locked the venue. Now the campus decides the vibe. Vote closes Friday.",
      end_date: inDays(2, 4), culmination_type: "theme",
      culmination_options: ["Neon Nights", "Old Hollywood", "Enchanted Forest", "Masquerade"],
      culmination_result: null, is_active: true, cred_cost_paid: 10, created_at: hoursAgo(40), cross_post: true },
    { id: uid(), creator_id: byName("sam_t").id, title: "Will the soccer team win Friday?",
      description: "We're 4-1. Crosstown rivals at home. Put your reputation where your mouth is.",
      end_date: inDays(0, 5), culmination_type: "prediction",
      culmination_options: null, culmination_result: null, is_active: true, cred_cost_paid: 10, created_at: hoursAgo(18), cross_post: false },
    { id: uid(), creator_id: byName("the_architect").id, title: "Best study spot on campus",
      description: "Settle it for good. Ranked choice — rank your top spots.",
      end_date: inDays(5), culmination_type: "ranked",
      culmination_options: ["Library 4th floor", "The Grove café", "Engineering atrium", "24h diner", "Dorm common room"],
      culmination_result: null, is_active: true, cred_cost_paid: 10, created_at: hoursAgo(60), cross_post: true },
    { id: uid(), creator_id: byName("priya_s").id, title: "Should we extend library hours to 24/7?",
      description: "Petition is gaining steam. Where does the community actually stand?",
      end_date: inDays(3, 6), culmination_type: "yes_no",
      culmination_options: null, culmination_result: null, is_active: true, cred_cost_paid: 10, created_at: hoursAgo(30), cross_post: true },
    { id: uid(), creator_id: byName("maya_k").id, title: "Rate the new dining hall menu",
      description: "One week in. Be honest. 1 = bring back the old one, 5 = chef's kiss.",
      end_date: inDays(-1), culmination_type: "sentiment",
      culmination_options: null, culmination_result: { average: 3.4, count: 52 }, is_active: false, cred_cost_paid: 10, created_at: hoursAgo(80), cross_post: false },
  ];

  const posts = [];
  const mkPost = (author, board, opts) => {
    const p = {
      id: uid(), user_id: byName(author).id, board_id: board, title: opts.title || null,
      body: opts.body || null, image_url: opts.image || null, is_anonymous: !!opts.anon,
      tags: opts.tags || [], cred_staked: opts.stake || 1, cred_settled: !!opts.settled,
      score: 0, created_at: hoursAgo(opts.h ?? 5), admin_edited: false, deleted: false,
      flair: opts.flair || null,
    };
    posts.push(p); return p;
  };

  mkPost("the_architect", null, { title: "I reverse-engineered the dining hall's 'random' menu", body: "It's a 14-day cycle with two swap days. I have the spreadsheet. Tuesday tacos are NOT safe.", tags: ["dining-hall", "data", "campus"], stake: 12, h: 3, flair: "SCOOP" });
  mkPost("devon", null, { title: "Hot take: the new dining hall menu is worse", body: "Bring back the stir fry station. That's the whole post.", tags: ["dining-hall", "hot-take"], stake: 5, h: 8 });
  mkPost("priya_s", null, { title: null, body: "stayed up til 4am for a problem set due at 9am and the prof just extended the deadline. I am at peace and also at war.", tags: ["relatable", "physics"], stake: 8, h: 1 });
  mkPost("maya_k", null, { title: "Spring Formal venue is LOCKED 🎉", body: "We got the rooftop. Theme vote is live on the Boards page — go decide the vibe!", tags: ["events", "formal"], stake: 10, h: 12, anon: false });
  mkPost("noor", null, { body: "anyone else's dorm radiator possessed or just mine", tags: ["dorm-life"], stake: 2, h: 6, anon: true });
  mkPost("sam_t", null, { title: "Intramural soccer: we need 2 subs for Friday", body: "DM me. Cleats provided. Glory not guaranteed but likely.", tags: ["sports", "intramural"], stake: 4, h: 20 });
  mkPost("you", null, { title: "Made a study-spot heatmap from the wifi login data", body: "Library 4th floor is a war zone after 8pm. The engineering atrium is the secret move. Charts in comments.", tags: ["campus", "data", "study"], stake: 9, h: 2, flair: "OC" });
  mkPost("priya_s", null, { title: "selling my barely-used graphing calculator", body: "TI-84, no scratches, comes with the anxiety it absorbed during finals. $40.", tags: ["marketplace"], stake: 3, h: 30, settled: true });

  // posts inside boards
  mkPost("the_architect", boards[0].id, { body: "Old Hollywood or we riot. Imagine the photos.", tags: ["formal"], stake: 6, h: 10 });
  mkPost("noor", boards[0].id, { body: "neon nights so my outfit finally makes sense", tags: ["formal"], stake: 2, h: 8, anon: true });
  mkPost("sam_t", boards[1].id, { title: "Prediction: 3-1 us", body: "Calling it now. Screenshot this.", tags: ["soccer"], stake: 7, h: 4 });

  // votes — give posts realistic scores
  const votes = [];
  const interactionLog = [];
  posts.forEach(p => {
    const voters = users.filter(x => x.id !== p.user_id);
    let net = 0;
    voters.forEach(v => {
      // deterministic-ish spread so the seed feels alive
      const r = Math.random();
      const skew = (p.flair || p.title) ? .68 : .55;
      if (r < skew)       { votes.push({ id: uid(), post_id: p.id, user_id: v.id, vote_type: "spark", created_at: p.created_at }); net++; }
      else if (r < skew + .22) { votes.push({ id: uid(), post_id: p.id, user_id: v.id, vote_type: "douse", created_at: p.created_at }); net--; }
    });
    p.score = net;
  });

  // a few board culmination votes
  const board_votes = [];
  const castBoard = (board, choices) => {
    users.forEach((usr, i) => {
      if (Math.random() < .8) board_votes.push({ id: uid(), board_id: board.id, user_id: usr.id, choice: choices[i % choices.length], created_at: hoursAgo(10) });
    });
  };
  castBoard(boards[0], boards[0].culmination_options);
  castBoard(boards[1], ["Agree", "Agree", "Disagree", "Agree"]);
  castBoard(boards[3], ["Yes", "Yes", "No", "Yes"]);

  // tags table
  const tagCounts = {};
  posts.forEach(p => p.tags.forEach(t => tagCounts[t] = (tagCounts[t] || 0) + 1));
  ["campus","dining-hall","events","sports","study","memes","cs","relatable","marketplace"].forEach(t => tagCounts[t] = (tagCounts[t] || 0) + Math.floor(Math.random()*40+3));
  const tags = Object.entries(tagCounts).map(([tag, post_count]) => ({ tag, post_count }));

  const vouch_log = [
    { id: uid(), from_user_id: byName("maya_k").id, to_user_id: byName("you").id, amount: 3, created_at: hoursAgo(50) },
  ];

  const audit_log = [
    { id: uid(), actor: "maya_k", action: "Closed board early", target: "Rate the new dining hall menu", reason: "End date reached", at: hoursAgo(24) },
  ];

  // follow graph — drives "follower Cred" and mutual friend chat.
  const f = (from, to) => ({ id: uid(), follower_id: byName(from).id, following_id: byName(to).id, created_at: hoursAgo(Math.random()*200+20) });
  const follows = [
    f("maya_k", "you"), f("priya_s", "you"), f("devon", "you"), f("sam_t", "you"), f("noor", "you"),
    f("you", "maya_k"), f("you", "priya_s"), f("you", "the_architect"),
    f("the_architect", "maya_k"), f("sam_t", "maya_k"),
  ];
  // "you" + maya_k are mutual, "you" + priya_s are mutual → both unlock friend chat.
  const messages = [
    { id: uid(), from_user_id: byName("maya_k").id, to_user_id: byName("you").id, body: "Hey! That study-spot heatmap was unreal 🔥", created_at: hoursAgo(6) },
    { id: uid(), from_user_id: byName("you").id, to_user_id: byName("maya_k").id, body: "Thanks!! Staking big on the next data drop 😎", created_at: hoursAgo(5.5) },
    { id: uid(), from_user_id: byName("maya_k").id, to_user_id: byName("you").id, body: "Do it. The formal board needs more nerds voting too.", created_at: hoursAgo(5) },
  ];

  // a few seeded replies so the feed + admin reply moderation have content
  const cmt = (author, postIdx, body, anon = false, h = 2) => ({
    id: uid(), post_id: posts[postIdx].id, user_id: byName(author).id,
    body, is_anonymous: anon, created_at: hoursAgo(h),
  });
  const comments = [
    cmt("devon", 0, "ok the spreadsheet reveal is unhinged (complimentary)", false, 2),
    cmt("priya_s", 0, "please post the Tuesday taco data I need closure", false, 1.5),
    cmt("noor", 1, "stir fry station erasure will not stand", true, 5),
    cmt("you", 6, "charts incoming once I clean the wifi logs", false, 1),
  ];

  return {
    currentUserId: byName("you").id,
    users, posts, votes, boards, board_votes, tags,
    daily_interaction_log: interactionLog,
    daily_cred_grants: [],
    vouch_log, shop_purchases: [], audit_log,
    comments, follows, messages,
  };
}

/* ===================================================================
   Store
=================================================================== */
const Store = {
  db: null,
  load() {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) { try { this.db = JSON.parse(raw); } catch { this.db = seed(); } }
    else { this.db = seed(); }
    if (!this.db.comments) this.db.comments = [];   // forward-compat for older cached data
    if (!this.db.follows)  this.db.follows  = [];
    if (!this.db.messages) this.db.messages = [];
    this.save();
    return this.db;
  },
  // DEMO mode persists the whole db to localStorage. LIVE mode persists per-mutation
  // to Supabase (see the Db.* calls in each mutation), so this is a no-op there.
  save() { if (!this.live) localStorage.setItem(DB_KEY, JSON.stringify(this.db)); },
  reset() { localStorage.removeItem(DB_KEY); this.load(); },

  /* ---- users ---- */
  me() { return this.user(this.db.currentUserId); },
  user(id) { return this.db.users.find(u => u.id === id); },
  userByName(n) { return this.db.users.find(u => u.username === n); },
  switchUser(id) { this.db.currentUserId = id; this.save(); },

  // Picks the active item in a cosmetic group: the user's explicit choice if they
  // still own it, "none" if they turned it off, else (default) the first owned.
  // Users can own several in a group and switch between them from the profile editor.
  activeCosmetic(user, prefix, activeField) {
    const items = user.shop_items || [];
    const choice = user[activeField];
    if (choice === "none") return null;
    if (choice && items.includes(choice)) return choice;
    return items.find(i => i.startsWith(prefix)) || null;
  },
  // Returns a CSS color for the username, or "" if none active. Supports custom hex.
  unameColor(user) {
    const active = this.activeCosmetic(user, "uname_", "active_uname");
    if (!active) return "";
    if (active === "uname_custom") return user.uname_custom_color || "";
    const map = { blue: "#2d7ff0", red: "#e2536b", purple: "#9b59e0", green: "#2bb673" };
    return map[active.split("_")[1]] || "";
  },
  // Inline style attribute fragment, e.g. 'style="color:#abc"' or ""
  unameStyle(user) {
    const col = this.unameColor(user);
    return col ? ` style="color:${col}"` : "";
  },
  borderClass(user) {
    const active = this.activeCosmetic(user, "border_", "active_border");
    return active ? "border-" + active.split("_")[1] : "";
  },
  // Returns a CSS color for the user's post border, or "" if none active. Custom hex supported.
  postBorderColor(user) {
    const active = this.activeCosmetic(user, "pborder_", "active_pborder");
    if (!active) return "";
    if (active === "pborder_custom") return user.pborder_custom_color || "";
    const map = { blue: "#3a8ef0", pink: "#ec4a8d", green: "#25b07a" };
    return map[active.split("_")[1]] || "";
  },

  /* ---- cred ---- */
  // reserved = sum of unsettled stakes; available = cred - reserved
  reservedCred(userId) {
    return this.db.posts
      .filter(p => p.user_id === userId && !p.cred_settled && !p.deleted)
      .reduce((s, p) => s + p.cred_staked, 0);
  },
  availableCred(userId) {
    return Math.max(0, this.user(userId).cred - this.reservedCred(userId));
  },
  addCred(userId, delta) {
    const u = this.user(userId);
    u.cred = Math.max(0, u.cred + delta);
    this.save();
  },

  /* ---- posts ---- */
  livePosts() { return this.db.posts.filter(p => !p.deleted); },
  feedPosts(sort = "hot") { return this.sortPosts(this.livePosts().filter(p => p.board_id === null), sort); },
  boardPosts(boardId, sort = "new") { return this.sortPosts(this.livePosts().filter(p => p.board_id === boardId), sort); },
  post(id) { return this.db.posts.find(p => p.id === id); },

  sortPosts(list, sort) {
    const arr = [...list];
    if (sort === "new")    arr.sort((a, b) => b.created_at.localeCompare(a.created_at));
    else if (sort === "top") arr.sort((a, b) => b.score - a.score);
    else if (sort === "rising") {
      return arr.filter(p => this.ageHours(p) < 6 && p.score >= 5).sort((a, b) => b.score - a.score);
    } else { // hot
      arr.sort((a, b) => this.hotRank(b) - this.hotRank(a));
    }
    return arr;
  },
  ageHours(p) { return (Date.now() - new Date(p.created_at)) / 3600e3; },
  hotRank(p) { return p.score / Math.pow(this.ageHours(p) + 2, 1.5); },

  createPost({ board_id = null, title, body, image_url, is_anonymous, tags, stake, flair }) {
    const me = this.me();
    if (this.availableCred(me.id) < 1) throw new Error("NO_CRED");
    if (stake < 1 || stake > this.availableCred(me.id)) throw new Error("BAD_STAKE");
    if (!body && !image_url) throw new Error("NO_CONTENT");
    const p = {
      id: uid(), user_id: me.id, board_id, title: title || null, body: body || null,
      image_url: image_url || null, is_anonymous: !!is_anonymous, tags: tags || [],
      cred_staked: stake, cred_settled: false, score: 0, created_at: nowISO(),
      admin_edited: false, deleted: false, flair: flair || null,
    };
    this.db.posts.unshift(p);
    (tags || []).forEach(t => {
      const row = this.db.tags.find(x => x.tag === t);
      if (row) row.post_count++; else this.db.tags.push({ tag: t, post_count: 1 });
    });
    this.save();
    return p;
  },

  toggleAnon(postId) {
    const p = this.post(postId);
    if (p.user_id !== this.db.currentUserId) return;
    p.is_anonymous = !p.is_anonymous; this.save();
    if (this.live) Db.updatePost(p.id, { is_anonymous: p.is_anonymous });
  },

  /* ---- comments / replies ---- */
  comments(postId) {
    return this.db.comments
      .filter(c => c.post_id === postId)
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  addComment(postId, body, isAnon = false) {
    const me = this.me();
    const c = { id: uid(), post_id: postId, user_id: me.id, body, is_anonymous: !!isAnon, created_at: nowISO() };
    this.db.comments.push(c);
    this.save();
    if (this.live) Db.insertComment(c);
    return c;
  },
  deleteComment(id) {
    this.db.comments = this.db.comments.filter(c => c.id !== id);
    this.save();
    if (this.live) Db.deleteComment(id);
  },

  /* ---- profile editing (avatar, bio, username cooldown, custom color) ---- */
  USERNAME_COOLDOWN_DAYS: 7,
  usernameNextChange(user) {
    if (!user.username_changed_at) return null;            // never changed → allowed
    return new Date(new Date(user.username_changed_at).getTime() + this.USERNAME_COOLDOWN_DAYS * 86400e3);
  },
  canChangeUsername(user) {
    const next = this.usernameNextChange(user);
    return !next || Date.now() >= next.getTime();
  },
  updateProfile({ username, bio, avatar_url, uname_custom_color, pborder_custom_color, active_uname, active_border, active_pborder }) {
    const me = this.me();
    const fields = {};
    if (username !== undefined && username !== me.username) {
      if (!this.canChangeUsername(me)) throw new Error("USERNAME_COOLDOWN");
      if (this.userByName(username) && this.userByName(username).id !== me.id) throw new Error("USERNAME_TAKEN");
      me.username = username; me.username_changed_at = nowISO();
      fields.username = username; fields.username_changed_at = me.username_changed_at;
    }
    if (bio !== undefined) { me.bio = bio; fields.bio = bio; }
    if (avatar_url !== undefined) { me.avatar_url = avatar_url; fields.avatar_url = avatar_url; }
    if (uname_custom_color !== undefined) { me.uname_custom_color = uname_custom_color; fields.uname_custom_color = uname_custom_color; }
    if (pborder_custom_color !== undefined) { me.pborder_custom_color = pborder_custom_color; fields.pborder_custom_color = pborder_custom_color; }
    if (active_uname !== undefined) { me.active_uname = active_uname; fields.active_uname = active_uname; }
    if (active_border !== undefined) { me.active_border = active_border; fields.active_border = active_border; }
    if (active_pborder !== undefined) { me.active_pborder = active_pborder; fields.active_pborder = active_pborder; }
    this.save();
    if (this.live && Object.keys(fields).length) Db.updateProfile(fields);
    return fields;
  },

  /* ---- voting ---- */
  myVote(postId) {
    const v = this.db.votes.find(v => v.post_id === postId && v.user_id === this.db.currentUserId);
    return v ? v.vote_type : null;
  },
  vote(postId, type) {
    const p = this.post(postId);
    const me = this.db.currentUserId;
    if (p.user_id === me) return { error: "OWN_POST" };
    const existing = this.db.votes.find(v => v.post_id === postId && v.user_id === me);
    const firstEver = !existing;
    if (existing) {
      if (existing.vote_type === type) {            // toggle off
        this.db.votes = this.db.votes.filter(v => v !== existing);
      } else {                                       // switch
        existing.vote_type = type;
      }
    } else {
      this.db.votes.push({ id: uid(), post_id: postId, user_id: me, vote_type: type, created_at: nowISO() });
    }
    p.score = this.scoreOf(postId);
    let granted = false;
    if (firstEver) granted = this.logInteraction(me, postId);
    this.save();
    if (this.live) Db.castVote(postId, type);   // server recomputes score + daily grant authoritatively
    return { granted };
  },
  scoreOf(postId) {
    const vs = this.db.votes.filter(v => v.post_id === postId);
    return vs.filter(v => v.vote_type === "spark").length - vs.filter(v => v.vote_type === "douse").length;
  },
  sparksReceived(userId) {
    const ids = new Set(this.db.posts.filter(p => p.user_id === userId).map(p => p.id));
    return this.db.votes.filter(v => ids.has(v.post_id) && v.vote_type === "spark").length;
  },

  /* ---- daily interaction grant ---- */
  logInteraction(userId, postId) {
    const date = todayUTC();
    if (this.db.daily_interaction_log.some(l => l.user_id === userId && l.post_id === postId)) return false;
    this.db.daily_interaction_log.push({ id: uid(), user_id: userId, post_id: postId, date });
    const todays = this.db.daily_interaction_log.filter(l => l.user_id === userId && l.date === date);
    const alreadyGranted = this.db.daily_cred_grants.some(g => g.user_id === userId && g.date === date);
    if (todays.length >= 5 && !alreadyGranted) {
      this.db.daily_cred_grants.push({ id: uid(), user_id: userId, date });
      this.addCred(userId, 1);
      return true; // signals "+1 Cred earned"
    }
    return false;
  },
  todaysInteractionCount(userId) {
    return this.db.daily_interaction_log.filter(l => l.user_id === userId && l.date === todayUTC()).length;
  },
  grantedToday(userId) {
    return this.db.daily_cred_grants.some(g => g.user_id === userId && g.date === todayUTC());
  },

  /* ---- settlement (post performance) ---- */
  settle(postId) {
    const p = this.post(postId);
    if (p.cred_settled) return 0;
    const net = p.score;
    let delta = 0;
    if (net >= 10)      delta = Math.floor(p.cred_staked * 1.5);
    else if (net >= 3)  delta = p.cred_staked;
    else if (net >= 0)  delta = 0;
    else if (net >= -4) delta = -Math.ceil(p.cred_staked * 0.5);
    else                delta = -p.cred_staked;
    p.cred_settled = true;
    this.addCred(p.user_id, delta);
    this.save();
    if (this.live) Db.settle(postId);
    return delta;
  },
  settlementPreview(p) {
    const net = p.score;
    if (net >= 10)      return Math.floor(p.cred_staked * 1.5);
    if (net >= 3)       return p.cred_staked;
    if (net >= 0)       return 0;
    if (net >= -4)      return -Math.ceil(p.cred_staked * 0.5);
    return -p.cred_staked;
  },

  /* ---- vouch ---- */
  vouchedTotal(fromId, toId) {
    return this.db.vouch_log.filter(v => v.from_user_id === fromId && v.to_user_id === toId)
      .reduce((s, v) => s + v.amount, 0);
  },
  vouch(toId, amount) {
    const from = this.db.currentUserId;
    if (from === toId) throw new Error("SELF");
    if (amount < 1 || amount > 5) throw new Error("RANGE");
    if (this.vouchedTotal(from, toId) + amount > 5) throw new Error("CAP");
    if (this.availableCred(from) < amount) throw new Error("BROKE");
    this.db.vouch_log.push({ id: uid(), from_user_id: from, to_user_id: toId, amount, created_at: nowISO() });
    this.addCred(from, -amount);
    this.addCred(toId, amount);
    this.save();
    if (this.live) Db.vouch(toId, amount).catch(e => toast(e.message || "Vouch failed", "bad"));
  },

  /* ---- following / follower-Cred / friend chat ---- */
  isFollowing(fromId, toId) {
    return this.db.follows.some(f => f.follower_id === fromId && f.following_id === toId);
  },
  followers(userId) { return this.db.follows.filter(f => f.following_id === userId); },
  followingList(userId) { return this.db.follows.filter(f => f.follower_id === userId); },
  // The headline metric: total Cred of everyone who follows this user.
  followerCred(userId) {
    return this.followers(userId).reduce((sum, f) => {
      const u = this.user(f.follower_id);
      return sum + (u ? u.cred : 0);
    }, 0);
  },
  isMutual(a, b) { return this.isFollowing(a, b) && this.isFollowing(b, a); },
  // Users who are mutual follows with `userId` (friends you can chat with).
  mutuals(userId) {
    return this.followingList(userId)
      .filter(f => this.isFollowing(f.following_id, userId))
      .map(f => this.user(f.following_id))
      .filter(Boolean);
  },
  follow(toId) {
    const me = this.db.currentUserId;
    if (me === toId || this.isFollowing(me, toId)) return;
    this.db.follows.push({ id: uid(), follower_id: me, following_id: toId, created_at: nowISO() });
    this.save();
    if (this.live && Db.follow) Db.follow(toId);
  },
  unfollow(toId) {
    const me = this.db.currentUserId;
    this.db.follows = this.db.follows.filter(f => !(f.follower_id === me && f.following_id === toId));
    this.save();
    if (this.live && Db.unfollow) Db.unfollow(toId);
  },
  messagesWith(otherId) {
    const me = this.db.currentUserId;
    return this.db.messages
      .filter(m => (m.from_user_id === me && m.to_user_id === otherId) ||
                   (m.from_user_id === otherId && m.to_user_id === me))
      .sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  sendMessage(toId, body) {
    const me = this.db.currentUserId;
    if (!this.isMutual(me, toId)) throw new Error("NOT_MUTUAL");
    const text = (body || "").trim();
    if (!text) throw new Error("EMPTY");
    const m = { id: uid(), from_user_id: me, to_user_id: toId, body: text, created_at: nowISO() };
    this.db.messages.push(m);
    this.save();
    if (this.live && Db.sendMessage) Db.sendMessage(toId, text);
    return m;
  },

  /* ---- boards ---- */
  activeBoards() { return this.db.boards.filter(b => this.isOpen(b)).sort((a, b) => a.end_date.localeCompare(b.end_date)); },
  archivedBoards() { return this.db.boards.filter(b => !this.isOpen(b)).sort((a, b) => b.end_date.localeCompare(a.end_date)); },
  board(id) { return this.db.boards.find(b => b.id === id); },
  isOpen(b) { return b.is_active && new Date(b.end_date) > new Date(); },

  createBoard({ title, description, end_date, culmination_type, culmination_options, cross_post }) {
    const me = this.me();
    if (me.cred < 10) throw new Error("LOW_CRED");
    const b = {
      id: uid(), creator_id: me.id, title, description: description || null, end_date,
      culmination_type, culmination_options: culmination_options || null,
      culmination_result: null, is_active: true, cred_cost_paid: 10, created_at: nowISO(),
      cross_post: !!cross_post,
    };
    this.db.boards.push(b);
    this.addCred(me.id, -10);
    this.save();
    return b;
  },

  myBoardVote(boardId) {
    const v = this.db.board_votes.find(v => v.board_id === boardId && v.user_id === this.db.currentUserId);
    return v ? v.choice : null;
  },
  voteBoard(boardId, choice) {
    const me = this.db.currentUserId;
    const existing = this.db.board_votes.find(v => v.board_id === boardId && v.user_id === me);
    if (existing) existing.choice = choice;
    else this.db.board_votes.push({ id: uid(), board_id: boardId, user_id: me, choice, created_at: nowISO() });
    this.save();
    if (this.live) Db.voteBoard(boardId, choice);
  },
  boardVoteTally(boardId) {
    const counts = {};
    this.db.board_votes.filter(v => v.board_id === boardId).forEach(v => counts[v.choice] = (counts[v.choice] || 0) + 1);
    return counts;
  },
  closeBoard(boardId) {
    const b = this.board(boardId);
    b.is_active = false;
    const tally = this.boardVoteTally(boardId);
    const total = Object.values(tally).reduce((a, c) => a + c, 0);
    if (b.culmination_type === "sentiment") {
      b.culmination_result = { average: 3.5, count: total };
    } else if (total) {
      const winner = Object.entries(tally).sort((a, c) => c[1] - a[1])[0];
      b.culmination_result = { winner: winner[0], tally, total };
    } else {
      b.culmination_result = { winner: "No votes", tally: {}, total: 0 };
    }
    this.save();
    if (this.live) Db.closeBoard(b);
  },

  /* ---- shop ---- */
  shopItems() { return SHOP_ITEMS; },
  owns(userId, itemId) { return (this.user(userId).shop_items || []).includes(itemId); },
  buy(itemId) {
    const me = this.me();
    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) throw new Error("NO_ITEM");
    if (this.owns(me.id, itemId)) throw new Error("OWNED");
    if (this.availableCred(me.id) < item.cost) throw new Error("BROKE");
    // You keep everything you buy — own as many colors/borders as you like and
    // switch the active one from your profile. A new purchase becomes active.
    me.shop_items.push(itemId);
    if (item.group === "uname")   me.active_uname   = itemId;
    if (item.group === "border")  me.active_border  = itemId;
    if (item.group === "pborder") me.active_pborder = itemId;
    this.addCred(me.id, -item.cost);
    this.db.shop_purchases.push({ id: uid(), user_id: me.id, item_id: itemId, cred_spent: item.cost, created_at: nowISO() });
    this.save();
    if (this.live) Db.buy(itemId).catch(e => toast(e.message || "Purchase failed", "bad"));
  },

  /* ---- admin ---- */
  audit(action, target, reason = "") {
    const entry = { id: uid(), actor: this.me().username, action, target, reason, at: nowISO() };
    this.db.audit_log.unshift(entry);
    this.save();
    if (this.live) Db.insertAudit(entry);
  },
  adminDeletePost(postId, reason) {
    const p = this.post(postId);
    p.deleted = true;
    let refunded = false;
    if (!p.cred_settled) { this.addCred(p.user_id, p.cred_staked); p.cred_settled = true; refunded = true; } // refund stake
    if (this.live) { Db.adminDeletePost(p); if (refunded) Db.setCred(p.user_id, this.user(p.user_id).cred); }
    this.audit("Deleted post", p.title || (p.body || "").slice(0, 40), reason);
    this.save();
  },
  adminEditPost(postId, title, body) {
    const p = this.post(postId);
    p.title = title; p.body = body; p.admin_edited = true;
    if (this.live) Db.updatePost(postId, { title, body, admin_edited: true });
    this.audit("Edited post", p.title || "post", "");
    this.save();
  },
  adminReveal(postId) {
    const p = this.post(postId);
    p.is_anonymous = false; p.force_revealed = true;
    if (this.live) Db.updatePost(postId, { is_anonymous: false });
    this.audit("Force-revealed Shrouded post", p.title || "post", "moderation");
    this.save();
  },
  // ---- admin reply/comment moderation ----
  comment(id) { return this.db.comments.find(c => c.id === id); },
  allComments() { return this.db.comments.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)); },
  adminEditComment(id, body, reason = "") {
    const c = this.comment(id); if (!c) return;
    c.body = body; c.admin_edited = true;
    if (this.live) Db.updateComment(id, { body });
    this.audit("Edited reply", (c.body || "").slice(0, 40), reason);
    this.save();
  },
  adminDeleteComment(id, reason = "") {
    const c = this.comment(id); if (!c) return;
    this.db.comments = this.db.comments.filter(x => x.id !== id);
    if (this.live) Db.deleteComment(id);
    this.audit("Deleted reply", (c.body || "").slice(0, 40), reason);
    this.save();
  },
  adminRevealComment(id, reason = "moderation") {
    const c = this.comment(id); if (!c) return;
    c.is_anonymous = false; c.force_revealed = true;
    if (this.live) Db.updateComment(id, { is_anonymous: false });
    this.audit("Force-revealed anonymous reply", (c.body || "").slice(0, 40), reason);
    this.save();
  },
  // Admin image tools ------------------------------------------------------
  adminRemoveImage(postId) {
    const p = this.post(postId);
    if (!p.body && !p.title) throw new Error("NEEDS_CONTENT"); // can't leave an empty post
    if (!p.body) throw new Error("NEEDS_BODY");                // content rule: needs body or image
    p.image_url = null; p.spoiler_text = null;
    if (this.live) Db.updatePost(postId, { image_url: null, spoiler_text: null });
    this.audit("Removed post image", p.title || "post", "");
    this.save();
  },
  adminSetImage(postId, url) {
    const p = this.post(postId);
    p.image_url = url;
    if (this.live) Db.updatePost(postId, { image_url: url });
    this.audit("Replaced post image", p.title || "post", "");
    this.save();
  },
  adminSetSpoiler(postId, text) {
    const p = this.post(postId);
    p.spoiler_text = text || null;
    if (this.live) Db.updatePost(postId, { spoiler_text: p.spoiler_text });
    this.audit(text ? "Added image spoiler" : "Removed image spoiler", p.title || "post", text || "");
    this.save();
  },
  adminAdjustCred(userId, delta, reason) {
    this.addCred(userId, delta);
    if (this.live) Db.setCred(userId, this.user(userId).cred);
    this.audit(`Adjusted Cred ${delta >= 0 ? "+" : ""}${delta}`, this.user(userId).username, reason);
  },
  adminSuspend(userId, reason = "") {
    const u = this.user(userId); u.suspended = !u.suspended;
    if (this.live) Db.updateUser(userId, { suspended: u.suspended });
    this.audit(u.suspended ? "Suspended account" : "Unsuspended account", u.username, reason);
  },
  adminPromote(userId, reason = "") {
    const u = this.user(userId); u.role = "admin";
    if (this.live) Db.updateUser(userId, { role: "admin" });
    this.audit("Promoted to admin", u.username, reason);
  },
  adminDeleteBoard(boardId) {
    const b = this.board(boardId);
    this.addCred(b.creator_id, 10); // refund
    this.db.posts.filter(p => p.board_id === boardId).forEach(p => p.deleted = true);
    this.db.boards = this.db.boards.filter(x => x.id !== boardId);
    if (this.live) { Db.setCred(b.creator_id, this.user(b.creator_id).cred); Db.deleteBoard(boardId); }
    this.audit("Deleted board", b.title, "");
    this.save();
  },
  renameTag(oldT, newT) {
    const row = this.db.tags.find(t => t.tag === oldT);
    if (row) row.tag = newT;
    this.db.posts.forEach(p => p.tags = p.tags.map(t => t === oldT ? newT : t));
    if (this.live) Db.renameTag(oldT, newT).catch(e => toast(e.message, "bad"));
    this.audit("Renamed tag", `${oldT} → ${newT}`, "");
    this.save();
  },
  deleteTag(t) {
    this.db.tags = this.db.tags.filter(x => x.tag !== t);
    this.db.posts.forEach(p => p.tags = p.tags.filter(x => x !== t));
    if (this.live) Db.deleteTag(t).catch(e => toast(e.message, "bad"));
    this.audit("Deleted tag", t, "");
    this.save();
  },
};

// Apply the saved light/dark mode as early as possible — store.js loads on every
// page (including the auth screens, which don't pull in ui.js).
try { document.documentElement.setAttribute("data-mode", localStorage.getItem("zipp-mode") === "dark" ? "dark" : "light"); } catch {}

// In LIVE mode the in-memory db is hydrated from Supabase by Boot() (see supabase.js).
// In DEMO mode we seed/load from localStorage immediately.
if (!window.ZIPP_LIVE) Store.load();
