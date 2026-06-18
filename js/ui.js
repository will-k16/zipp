/* ===================================================================
   Zipp — shared UI helpers (icons, nav, toasts, modals, renderers)
=================================================================== */

/* ---------- inline SVG icon set ---------- */
const I = {
  bolt:   '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 4.5 13.5H11l-1 8.5 9-12h-6.5L13 2z"/></svg>',
  spark:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.3 5.6 6 .5-4.6 4 1.4 5.9L12 16.5 6.5 19l1.4-5.9-4.6-4 6-.5L12 3z"/></svg>',
  douse:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6-4.5-6-9a6 6 0 0 1 12 0c0 4.5-6 9-6 9z"/></svg>',
  up:     '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 5l7 8h-4v6h-6v-6H5l7-8z"/></svg>',
  down:   '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 19l-7-8h4V5h6v6h4l-7 8z"/></svg>',
  home:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/></svg>',
  boards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
  shop:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1-5h16l1 5"/><path d="M4 9v11h16V9"/><path d="M9 9a3 3 0 0 0 6 0"/></svg>',
  user:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
  plus:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  flame:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2c2 3-1 5 1 8 1-1 1-3 1-3 2 2 3 4 3 6a5 5 0 0 1-10 0c0-2 1-4 2-5 1 2 2 2 2 2-1-3 0-6 1-8z"/></svg>',
  clock:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M9 16h6M10 16v4M14 16v4M8 20h8"/></svg>',
  rising: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M21 7v5h-5"/></svg>',
  msg:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  dots:   '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  gift:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="13" rx="1"/><path d="M3 12h18M12 8v13M12 8S10 3 7.5 4.5 9 8 12 8zM12 8s2-5 4.5-3.5S15 8 12 8z"/></svg>',
  check:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  x:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  image:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>',
  ghost:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a8 8 0 0 0-8 8v11l3-2 2 2 3-2 3 2 2-2 3 2V10a8 8 0 0 0-8-8zM9 10a1.3 1.3 0 1 1 0 .01zM15 10a1.3 1.3 0 1 1 0 .01z"/></svg>',
  // zipper mark — matches the Zipp Games logo (pull-tab ring, slider, teeth)
  zipper: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="4.2" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M10.6 7.2 H13.4 L15.5 12.1 Q15.9 12.9 15.1 12.9 H8.9 Q8.1 12.9 8.5 12.1 Z"/><rect x="9.1" y="15" width="5.8" height="1.9" rx="0.95"/><rect x="9.1" y="18.1" width="5.8" height="1.9" rx="0.95"/></svg>',
  sun:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
  moon:   '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
};

/* logo mark — zipper, matching Zipp Games */
const LOGO_MARK = '<span class="mark">' + I.zipper + '</span>';

/* ---------- light / dark mode ---------- */
function currentMode() { try { return localStorage.getItem("zipp-mode") === "dark" ? "dark" : "light"; } catch { return "light"; } }
function applyMode(mode) {
  document.documentElement.setAttribute("data-mode", mode);
  try { localStorage.setItem("zipp-mode", mode); } catch {}
  const btn = document.querySelector(".theme-toggle");
  if (btn) { btn.innerHTML = mode === "dark" ? I.sun : I.moon; btn.title = mode === "dark" ? "Switch to light mode" : "Switch to dark mode"; }
}
function toggleMode() { applyMode(currentMode() === "dark" ? "light" : "dark"); }

/* ---------- helpers ---------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = s => (s == null ? "" : String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])));

function timeAgo(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 2592000) return Math.floor(s / 86400) + "d ago";
  return new Date(iso).toLocaleDateString();
}
function countdown(iso) {
  const ms = new Date(iso) - Date.now();
  if (ms <= 0) return { text: "Closed", cls: "closed" };
  const h = ms / 3600e3;
  if (h < 24) { const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return { text: `${hh}h ${mm}m left`, cls: h < 6 ? "urgent" : "" }; }
  return { text: `${Math.floor(h / 24)}d ${Math.floor(h % 24)}h left`, cls: "" };
}

/* ---------- toast ---------- */
function toast(msg, kind = "") {
  let host = $("#toasts"); if (!host) { host = el("div"); host.id = "toasts"; document.body.appendChild(host); }
  const t = el("div", "toast " + kind, (kind === "good" ? I.check : kind === "bad" ? I.x : I.bolt) + "<span>" + esc(msg) + "</span>");
  host.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transition = ".3s"; setTimeout(() => t.remove(), 300); }, 2600);
}

/* ---------- modal ---------- */
function modal(title, bodyEl) {
  const back = el("div", "modal-backdrop");
  const box = el("div", "modal");
  const head = el("div", "modal-head", `<h2>${esc(title)}</h2><button class="close">${I.x}</button>`);
  const body = el("div", "modal-body");
  body.appendChild(bodyEl);
  box.append(head, body); back.appendChild(box); document.body.appendChild(back);
  const close = () => back.remove();
  head.querySelector(".close").onclick = close;
  back.onclick = e => { if (e.target === back) close(); };
  return { close, back };
}

/* ---------- avatar ---------- */
function avatarHTML(user, cls = "mini-avatar") {
  if (user.is_anonymous_render) return `<span class="${cls}">${I.ghost}</span>`;
  if (user.avatar_url) return `<span class="${cls} has-img ${Store.borderClass(user)}"><img src="${esc(user.avatar_url)}" alt=""></span>`;
  const letter = user.username[0].toUpperCase();
  return `<span class="${cls} ${Store.borderClass(user)}">${esc(letter)}</span>`;
}

/* ---------- top nav ---------- */
function renderNav(active) {
  const me = Store.me();
  const nav = el("nav", "nav");
  const isAdmin = me.role === "admin";
  nav.innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="index.html">${LOGO_MARK}<span>zipp</span></a>
      <div class="nav-search">${I.search}<input id="globalSearch" placeholder="Search posts, tags, boards…"></div>
      <div class="nav-links">
        <a href="index.html"  class="${active==='feed'?'active':''}">${I.home}<span>Feed</span></a>
        <a href="boards.html" class="${active==='boards'?'active':''}">${I.boards}<span>Boards</span></a>
        <a href="shop.html"   class="${active==='shop'?'active':''}">${I.shop}<span>Exchange</span></a>
        ${isAdmin ? `<a href="admin.html" class="${active==='admin'?'active':''}">${I.shield}<span>Admin</span></a>` : ""}
        <button class="theme-toggle" title="Toggle light/dark mode">${currentMode()==='dark'?I.sun:I.moon}</button>
        <span class="cred-chip" title="Available Cred (total minus reserved stakes)">${I.bolt}<span id="navCred">${Store.availableCred(me.id)}</span></span>
        <a href="profile.html" class="avatar-btn" title="${esc(me.username)}" style="display:grid;place-items:center;font-weight:800;color:var(--primary-dark)">${me.avatar_url ? `<img src="${esc(me.avatar_url)}" alt="">` : esc(me.username[0].toUpperCase())}</a>
      </div>
    </div>`;
  document.body.prepend(nav);

  // global search -> feed page
  const gs = nav.querySelector("#globalSearch");
  gs.addEventListener("keydown", e => { if (e.key === "Enter" && gs.value.trim()) location.href = "index.html?q=" + encodeURIComponent(gs.value.trim()); });

  // light/dark toggle
  const tt = nav.querySelector(".theme-toggle");
  if (tt) tt.addEventListener("click", toggleMode);
}

function refreshNavCred() {
  const n = $("#navCred"); if (n) n.textContent = Store.availableCred(Store.me().id);
}

/* ---------- left sidebar menu ---------- */
function leftMenu(active) {
  const me = Store.me();
  const item = (href, icon, label, key) => `<a href="${href}" class="${active===key?'active':''}">${icon}<span>${label}</span></a>`;
  return `<div class="card pad side-sticky">
    <div class="menu">
      ${item("index.html", I.home, "Home feed", "feed")}
      ${item("boards.html", I.boards, "Temp Boards", "boards")}
      ${item("shop.html", I.shop, "The Exchange", "shop")}
      ${item("profile.html", I.user, "My profile", "profile")}
      ${me.role==="admin" ? item("admin.html", I.shield, "Admin panel", "admin") : ""}
    </div>
    <div class="divider"></div>
    <a class="btn primary block" href="compose.html">${I.plus} New post</a>
  </div>`;
}

/* ---------- right rail: cred + daily quest + trending tags ---------- */
function rightRail() {
  const me = Store.me();
  const count = Store.todaysInteractionCount(me.id);
  const granted = Store.grantedToday(me.id);
  const pct = Math.min(100, count / 5 * 100);
  const tags = [...Store.db.tags].sort((a,b)=>b.post_count-a.post_count).slice(0,10);

  const reserved = Store.reservedCred(me.id);
  return `
  <div class="card pad" style="margin-bottom:16px">
    <div class="card-title">Your Cred</div>
    <div class="hero-stat">
      <span style="font-size:34px;font-weight:800;color:var(--primary-dark);display:flex;align-items:center;gap:4px">${I.bolt}${me.cred}</span>
    </div>
    <div class="muted" style="font-size:13px;margin-top:4px">${Store.availableCred(me.id)} available · ${reserved} reserved in stakes</div>
  </div>

  <div class="card pad" style="margin-bottom:16px">
    <div class="card-title">Daily Cred quest</div>
    <p class="muted" style="font-size:13.5px;margin:0 0 10px">Spark or Douse <b>5 new posts</b> to earn <b>+1 Cred</b> today.</p>
    <div class="progress"><span style="width:${pct}%"></span></div>
    <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:13px;font-weight:700">
      <span>${Math.min(count,5)} / 5 posts</span>
      <span class="${granted?'':'muted'}">${granted ? "✓ +1 earned" : "Keep going"}</span>
    </div>
  </div>

  <div class="card pad side-sticky">
    <div class="card-title">Trending tags</div>
    <div>${tags.map(t=>`<a class="tag-pill" href="index.html?tag=${encodeURIComponent(t.tag)}">#${esc(t.tag)} <span class="count">${t.post_count}</span></a>`).join("")}</div>
  </div>`;
}

/* ---------- render a post card ---------- */
function renderPost(p, opts = {}) {
  const author = Store.user(p.user_id);
  const myVote = Store.myVote(p.id);
  const shrouded = p.is_anonymous;
  const isMine = p.user_id === Store.db.currentUserId;
  const me = Store.me();

  const authorRender = shrouded
    ? { username: "Unknown", is_anonymous_render: true, shop_items: [] }
    : author;
  const unameStyle = shrouded ? "" : Store.unameStyle(author);

  const card = el("article", "post");
  card.dataset.id = p.id;

  // Purchased post-border cosmetic — colors the card edge. Hidden on Shrouded
  // posts so it can't de-anonymize the author.
  const pBorder = shrouded ? "" : Store.postBorderColor(author);
  if (pBorder) {
    card.classList.add("has-pborder");
    card.style.borderColor = pBorder;
    card.style.boxShadow = `inset 0 0 0 1px ${pBorder}, 0 0 0 1px ${pBorder}`;
  }

  const scoreCls = p.score > 0 ? "pos" : p.score < 0 ? "neg" : "";
  const board = p.board_id ? Store.board(p.board_id) : null;
  const commentCount = Store.comments(p.id).length;

  const imageBlock = p.image_url
    ? (p.spoiler_text
        ? `<div class="spoiler-cover" data-img="${esc(p.image_url)}">${I.shield}<div class="warn">${esc(p.spoiler_text)}</div><div class="sub">Click to view image</div></div>`
        : `<img class="post-image" src="${esc(p.image_url)}" alt="">`)
    : "";

  card.innerHTML = `
    <div class="vote-rail">
      <button class="vote-btn spark ${myVote==='spark'?'on':''}" data-v="spark" ${isMine?'disabled title="No voting on your own post"':''}>${I.spark}</button>
      <span class="vote-score ${scoreCls}">${p.score}</span>
      <button class="vote-btn douse ${myVote==='douse'?'on':''}" data-v="douse" ${isMine?'disabled':''}>${I.douse}</button>
    </div>
    <div class="post-body">
      <div class="post-meta">
        ${shrouded
          ? `${avatarHTML(authorRender)}<span class="author">Unknown</span>`
          : `<a href="profile.html?u=${encodeURIComponent(author.username)}" style="display:inline-flex;align-items:center;gap:8px;text-decoration:none">${avatarHTML(authorRender)}<span class="author"${unameStyle}>${esc(author.username)}</span></a>`}
        ${author.role==='admin' && !shrouded ? '<span class="badge cyan">admin</span>' : ''}
        <span class="dot">·</span><span>${timeAgo(p.created_at)}</span>
        ${board ? `<span class="dot">·</span><span class="badge cyan">${I.boards} Temp Board</span><a href="board.html?id=${board.id}">${esc(board.title)}</a>` : ''}
        <span class="dot">·</span>
        <span class="stake-chip" title="Cred staked on this post">${I.bolt}${p.cred_staked} staked</span>
        ${p.cred_settled ? '<span class="badge grey">settled</span>' : ''}
        ${p.admin_edited ? '<span class="badge amber">edited by admin</span>' : ''}
      </div>
      ${p.title ? `<h3 class="post-title"><a href="post.html?id=${p.id}">${esc(p.title)}</a>${p.flair?`<span class="flair">${esc(p.flair)}</span>`:''}</h3>` : ''}
      ${p.body ? `<div class="post-text">${esc(p.body)}</div>` : ''}
      ${imageBlock}
      ${p.tags && p.tags.length ? `<div class="post-tags">${p.tags.map(t=>`<a class="tag-pill" href="index.html?tag=${encodeURIComponent(t)}">#${esc(t)}</a>`).join("")}</div>` : ''}
      <div class="post-actions">
        ${opts.hideDiscuss ? '' : `<a class="btn ghost sm" href="post.html?id=${p.id}">${I.msg} Discuss${commentCount?` (${commentCount})`:''}</a>`}
        ${isMine ? `<button class="btn ghost sm act-anon">${I.ghost} ${shrouded?'Reveal':'Shroud'}</button>` : ''}
        ${isMine && !p.cred_settled ? `<button class="btn ghost sm act-settle" title="Simulate the 24h window closing">${I.clock} Settle now</button>` : ''}
      </div>
    </div>`;

  // spoiler reveal
  const cover = card.querySelector(".spoiler-cover");
  if (cover) cover.addEventListener("click", () => {
    const img = el("img", "post-image"); img.src = cover.dataset.img; cover.replaceWith(img);
  });

  // voting
  card.querySelectorAll(".vote-btn").forEach(b => b.addEventListener("click", () => {
    if (b.disabled) return;
    const res = Store.vote(p.id, b.dataset.v);
    if (res.error === "OWN_POST") return toast("You can't vote on your own post", "bad");
    // re-render this card in place
    const fresh = renderPost(Store.post(p.id), opts);
    card.replaceWith(fresh);
    // little pop on the button just pressed (if it's now active)
    const popped = fresh.querySelector(".vote-btn." + b.dataset.v + ".on");
    if (popped) { popped.classList.add("vote-pop"); popped.addEventListener("animationend", () => popped.classList.remove("vote-pop"), { once: true }); }
    refreshNavCred();
    if (res.granted) toast("Daily quest complete — +1 Cred!", "good");
  }));

  const anonBtn = card.querySelector(".act-anon");
  if (anonBtn) anonBtn.addEventListener("click", () => {
    Store.toggleAnon(p.id);
    card.replaceWith(renderPost(Store.post(p.id), opts));
    toast(Store.post(p.id).is_anonymous ? "Post Shrouded" : "Identity revealed", "good");
  });

  const settleBtn = card.querySelector(".act-settle");
  if (settleBtn) settleBtn.addEventListener("click", () => {
    const delta = Store.settle(p.id);
    card.replaceWith(renderPost(Store.post(p.id), opts));
    refreshNavCred();
    toast(`Settled: ${delta>=0?'+':''}${delta} Cred (net ${Store.post(p.id).score})`, delta>=0?"good":"bad");
  });

  return card;
}

/* ---------- page scaffold ---------- */
function scaffold(active, { right = true } = {}) {
  renderNav(active);
  const layout = el("div", right ? "layout" : "layout narrow");
  const left = el("div", "side-left"); left.innerHTML = leftMenu(active);
  const main = el("div", "col-main");
  layout.append(left, main);
  if (right) { const r = el("div", "side-right"); r.innerHTML = rightRail(); layout.appendChild(r); }
  document.body.appendChild(layout);
  renderDemoBar();
  return main;
}

/* ---------- bottom bar ---------- */
function renderDemoBar() {
  if ($("#demoBar")) return;
  const me = Store.me();
  const bar = el("div");
  bar.id = "demoBar";
  bar.style.cssText = "position:fixed;bottom:0;left:0;right:0;z-index:60;background:#16293c;color:#cfe3f5;font-size:12.5px;padding:7px 16px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;box-shadow:0 -2px 12px rgba(0,0,0,.18)";

  if (Store.live) {
    // LIVE mode: real session — show the signed-in user + logout
    bar.innerHTML = `<b style="color:#fff">Zipp</b>
      <span style="opacity:.75">signed in as</span>
      <span style="color:#fff;font-weight:700">${esc(me.username)}</span>
      <span style="opacity:.6">· ${me.cred} Cred${me.role==='admin'?' · admin':''}</span>
      <span class="spacer" style="flex:1"></span>
      <button id="logoutBtn" style="background:#355877;color:#fff;border:none;border-radius:7px;padding:5px 12px;cursor:pointer">Log out</button>`;
    document.body.appendChild(bar);
    document.body.style.paddingBottom = "44px";
    $("#logoutBtn").onclick = async () => { await Db.signOut(); location.href = "login.html"; };
    return;
  }

  // DEMO mode: user switcher so Cred / admin / vouch logic is explorable
  const opts = Store.db.users.filter(u => !u.deleted).map(u =>
    `<option value="${u.id}" ${u.id===me.id?'selected':''}>${esc(u.username)} · ${u.cred} Cred${u.role==='admin'?' · admin':''}</option>`).join("");
  bar.innerHTML = `<b style="color:#fff">Demo</b>
    <span style="opacity:.75">acting as</span>
    <select id="demoUser" style="background:#22425f;color:#fff;border:1px solid #355877;border-radius:7px;padding:4px 8px;font-size:12.5px">${opts}</select>
    <span class="spacer" style="flex:1"></span>
    <a href="login.html" style="color:#9fc6ee">Auth screens</a>
    <button id="demoReset" style="background:#355877;color:#fff;border:none;border-radius:7px;padding:5px 10px;cursor:pointer">Reset demo data</button>`;
  document.body.appendChild(bar);
  document.body.style.paddingBottom = "44px";
  $("#demoUser").onchange = e => { Store.switchUser(e.target.value); location.reload(); };
  $("#demoReset").onclick = () => { if (confirm("Reset all demo data to the seed?")) { Store.reset(); location.reload(); } };
}
