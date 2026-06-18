/* Profile — own (editable) or another user's (vouch) */
Boot(function () {
  const main = scaffold("profile");
  const params = new URLSearchParams(location.search);
  const uname = params.get("u");
  const user = uname ? Store.userByName(uname) : Store.me();
  if (!user) { main.appendChild(el("div","card pad empty",`${I.user}<h3>User not found</h3>`)); return; }

  const isMe = user.id === Store.db.currentUserId;
  const me = Store.me();
  const posts = Store.livePosts().filter(p => p.user_id === user.id);
  const boards = Store.db.boards.filter(b => b.creator_id === user.id);
  const sparks = Store.sparksReceived(user.id);
  const bioLimit = Store.owns(user.id, "extended_bio") ? 400 : 160;
  const unameStyle = Store.unameStyle(user);
  const followerCred = Store.followerCred(user.id);
  const followerCount = Store.followers(user.id).length;
  const iFollow = !isMe && Store.isFollowing(me.id, user.id);
  const mutual = !isMe && Store.isMutual(me.id, user.id);

  // ---- header card ----
  const head = el("div", "card");
  head.innerHTML = `
    <div class="profile-head">
      <div class="profile-avatar ${user.avatar_url?'has-img':''} ${Store.borderClass(user)}">${user.avatar_url?`<img src="${esc(user.avatar_url)}" alt="">`:esc(user.username[0].toUpperCase())}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
          <h1 style="margin:0;font-size:26px"${unameStyle}>${esc(user.username)}</h1>
          ${user.role==='admin'?'<span class="badge cyan">admin</span>':''}
          ${user.suspended?'<span class="badge red">suspended</span>':''}
          ${Store.owns(user.id,'spark_badge')?`<span class="badge amber">${I.spark} ${sparks} sparks</span>`:''}
        </div>
        <p class="muted" id="bioText" style="margin:6px 0 10px;max-width:560px">${esc(user.bio||"No bio yet.")}</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${isMe ? `<button class="btn sm" id="editBtn">Edit profile</button>
                    <a class="btn sm" href="shop.html">${I.shop} The Exchange</a>`
                 : `<button class="btn sm ${iFollow?'':'primary'}" id="followBtn">${iFollow ? I.check+' Following' : I.plus+' Follow'}</button>
                    ${mutual ? `<button class="btn sm" id="msgBtn">${I.msg} Message</button>` : ''}
                    <button class="btn sm" id="vouchBtn">${I.gift} Vouch Cred</button>`}
        </div>
      </div>
    </div>
    <div style="padding:0 26px 22px">
      <div class="stat-grid" style="grid-template-columns:repeat(5,1fr)">
        <div class="stat"><div class="n">${I_inline(user.cred)}</div><div class="l">Cred</div></div>
        <div class="stat" title="Total Cred of everyone who follows ${esc(user.username)} (${followerCount} follower${followerCount===1?'':'s'})"><div class="n">${followerCred}</div><div class="l">Follower Cred</div></div>
        <div class="stat"><div class="n">${posts.length}</div><div class="l">Posts</div></div>
        <div class="stat"><div class="n">${sparks}</div><div class="l">Sparks earned</div></div>
        <div class="stat"><div class="n">${boards.length}</div><div class="l">Boards made</div></div>
      </div>
    </div>`;
  main.appendChild(head);

  function I_inline(n){ return n; }

  // ---- owned items ----
  if (user.shop_items && user.shop_items.length) {
    const items = el("div","card pad"); items.style.marginTop="16px";
    items.innerHTML = `<div class="card-title">Owned cosmetics (The Exchange)</div>
      <div>${user.shop_items.map(id=>{const it=Store.shopItems().find(s=>s.id===id);return `<span class="tag-pill">${esc(it?it.name:id)}</span>`;}).join("")}</div>`;
    main.appendChild(items);
  }

  // ---- vouch history (if me) ----
  if (isMe) {
    const recv = Store.db.vouch_log.filter(v=>v.to_user_id===user.id);
    const sent = Store.db.vouch_log.filter(v=>v.from_user_id===user.id);
    const v = el("div","card pad"); v.style.marginTop="16px";
    v.innerHTML = `<div class="card-title">Vouch activity</div>
      <p class="muted" style="margin:0 0 6px">Received <b>${recv.reduce((a,c)=>a+c.amount,0)}</b> Cred from ${new Set(recv.map(r=>r.from_user_id)).size} people · Sent <b>${sent.reduce((a,c)=>a+c.amount,0)}</b> Cred.</p>
      <p class="muted" style="font-size:13px;margin:0">Lifetime cap: you can send at most 5 Cred to any single person, ever.</p>`;
    main.appendChild(v);
  }

  // ---- user's posts ----
  const ph = el("div","toolbar"); ph.style.marginTop="20px";
  ph.innerHTML = `<h2 style="margin:0;font-size:19px">${isMe?'Your posts':esc(user.username)+"'s posts"}</h2>`;
  main.appendChild(ph);
  const feed = el("div"); main.appendChild(feed);
  if (!posts.length) feed.appendChild(el("div","card pad empty",`${I.msg}<h3>No posts yet</h3>`));
  else posts.sort((a,b)=>b.created_at.localeCompare(a.created_at)).forEach(p=>feed.appendChild(renderPost(p)));

  // ---- edit modal ----
  const editBtn = $("#editBtn");
  if (editBtn) editBtn.onclick = () => {
    const canRename = Store.canChangeUsername(user);
    const nextChange = Store.usernameNextChange(user);
    const ownsCustom = Store.owns(user.id, "uname_custom");
    const ownsCustomP = Store.owns(user.id, "pborder_custom");

    // Cosmetic switcher: for any group the user owns items in, let them choose
    // which one is active (or Off). Lets people mix-and-match what they've bought.
    const cosmeticLabel = id => { const it = Store.shopItems().find(s => s.id === id); return it ? it.name.split("—").pop().trim() : id; };
    const groupSelect = (prefix, field, label) => {
      const owned = (user.shop_items || []).filter(i => i.startsWith(prefix));
      if (!owned.length) return "";
      const cur = (user[field] === "none" || (user[field] && owned.includes(user[field]))) ? user[field] : owned[0];
      return `<div class="field"><label>${label}</label>
        <select class="input cosm" data-field="${field}">
          <option value="none" ${cur === "none" ? "selected" : ""}>Off</option>
          ${owned.map(id => `<option value="${id}" ${cur === id ? "selected" : ""}>${esc(cosmeticLabel(id))}</option>`).join("")}
        </select></div>`;
    };
    const cosmeticsHtml = [
      groupSelect("border_", "active_border", "Active profile border"),
      groupSelect("uname_", "active_uname", "Active username color"),
      groupSelect("pborder_", "active_pborder", "Active post border"),
    ].filter(Boolean).join("");
    const cosmeticsBlock = cosmeticsHtml
      ? `<div class="divider"></div><div class="card-title" style="margin:0 0 10px">Cosmetics — pick what's active</div>${cosmeticsHtml}`
      : "";

    const f = el("div");
    f.innerHTML = `
      <div class="field"><label>Profile picture <span class="hint">any image — free</span></label>
        <div style="display:flex;align-items:center;gap:14px">
          <span class="profile-avatar ${user.avatar_url?'has-img':''}" id="avPrev" style="width:64px;height:64px;font-size:26px">${user.avatar_url?`<img src="${esc(user.avatar_url)}">`:esc(user.username[0].toUpperCase())}</span>
          <div>
            <input type="file" id="avFile" accept="image/png,image/jpeg,image/gif,image/webp" class="input" style="padding:7px">
            ${user.avatar_url?'<button class="btn ghost sm" id="avClear" style="margin-top:6px">Remove picture</button>':''}
          </div>
        </div>
      </div>
      <div class="field"><label>Username ${canRename?'<span class="hint">you can change this once every 7 days</span>':''}</label>
        <input class="input" id="eu" value="${esc(user.username)}" ${canRename?'':'disabled'}>
        ${canRename?'':`<div class="hint" style="margin-top:6px;color:var(--danger)">You can change your username again on ${nextChange.toLocaleDateString()} (${nextChange.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}).</div>`}
      </div>
      <div class="field"><label>Bio <span class="hint">max ${bioLimit}${bioLimit===160?' — buy Extended bio to raise to 400':''}</span><span class="counter" id="bc">${(user.bio||"").length}/${bioLimit}</span></label>
        <textarea class="textarea" id="eb" maxlength="${bioLimit}">${esc(user.bio||"")}</textarea></div>
      ${ownsCustom?`<div class="field"><label>Custom username color <span class="hint">you own this</span></label>
        <input type="color" id="ecolor" value="${esc(user.uname_custom_color||'#5DA1F6')}" style="width:64px;height:38px;padding:2px;border:1px solid var(--border);border-radius:8px"></div>`:''}
      ${ownsCustomP?`<div class="field"><label>Custom post-border color <span class="hint">you own this</span></label>
        <input type="color" id="epcolor" value="${esc(user.pborder_custom_color||'#3a8ef0')}" style="width:64px;height:38px;padding:2px;border:1px solid var(--border);border-radius:8px"></div>`:''}
      ${cosmeticsBlock}
      <button class="btn primary block" id="save">Save</button>`;
    const { close } = modal("Edit profile", f);
    // Bio supports line breaks, but cap at 5 lines so it can't be flooded with
    // whitespace. Extra lines get merged back onto the last allowed line.
    const MAX_BIO_LINES = 5;
    const eb = f.querySelector("#eb");
    const capLines = () => {
      const lines = eb.value.split("\n");
      if (lines.length > MAX_BIO_LINES) {
        const kept = lines.slice(0, MAX_BIO_LINES - 1);
        kept.push(lines.slice(MAX_BIO_LINES - 1).join(" "));
        eb.value = kept.join("\n");
      }
    };
    eb.addEventListener("keydown", e => {
      // block the Enter that would create a 6th line
      if (e.key === "Enter" && !e.shiftKey && eb.value.split("\n").length >= MAX_BIO_LINES) e.preventDefault();
    });
    eb.oninput = () => { capLines(); f.querySelector("#bc").textContent = eb.value.length + "/" + bioLimit; };

    // avatar: instant preview via object URL; upload File (live) or store data URL (demo)
    let avFile = null, avCleared = false, avPrevUrl = null;
    f.querySelector("#avFile").onchange = e => {
      const file = e.target.files[0]; if (!file) return;
      if (file.size > 10*1024*1024) { toast("Image exceeds 10MB","bad"); e.target.value=""; return; }
      if (avPrevUrl) URL.revokeObjectURL(avPrevUrl);
      avFile = file; avCleared = false; avPrevUrl = URL.createObjectURL(file);
      const prev = f.querySelector("#avPrev"); prev.classList.add("has-img"); prev.innerHTML = `<img src="${avPrevUrl}">`;
    };
    const clearBtn = f.querySelector("#avClear");
    if (clearBtn) clearBtn.onclick = () => { avFile = null; avCleared = true; const prev = f.querySelector("#avPrev"); prev.classList.remove("has-img"); prev.textContent = user.username[0].toUpperCase(); };

    f.querySelector("#save").onclick = async () => {
      const nu = f.querySelector("#eu").value.trim();
      if (!nu) return toast("Username required","bad");
      const saveBtn = f.querySelector("#save"); saveBtn.disabled = true;
      try {
        const fields = { bio: f.querySelector("#eb").value.trim() };
        if (canRename && nu !== user.username) fields.username = nu;
        // avatar
        if (avFile) fields.avatar_url = Store.live ? await Db.uploadImage(avFile, "avatars") : await fileToDataURL(avFile);
        else if (avCleared) fields.avatar_url = null;
        // custom colors
        const colorInput = f.querySelector("#ecolor");
        if (colorInput) fields.uname_custom_color = colorInput.value;
        const pcolorInput = f.querySelector("#epcolor");
        if (pcolorInput) fields.pborder_custom_color = pcolorInput.value;
        // active cosmetic selections
        f.querySelectorAll(".cosm").forEach(sel => { fields[sel.dataset.field] = sel.value; });
        Store.updateProfile(fields);
        close(); toast("Profile updated","good");
        setTimeout(()=>location.reload(), 400);
      } catch (err) {
        saveBtn.disabled = false;
        const m = { USERNAME_COOLDOWN: "You can only change your username once every 7 days", USERNAME_TAKEN: "Username taken" }[err.message] || ("Couldn't save: " + (err.message||err));
        toast(m, "bad");
      }
    };
  };
  const fileToDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });

  // ---- vouch modal ----
  const vouchBtn = $("#vouchBtn");
  if (vouchBtn) vouchBtn.onclick = () => {
    const already = Store.vouchedTotal(me.id, user.id);
    const remaining = 5 - already;
    if (remaining <= 0) return toast("You've hit the lifetime 5-Cred vouch cap for this person","bad");
    const f = el("div");
    f.innerHTML = `
      <p class="muted">Gift Cred to <b>${esc(user.username)}</b>. Deducted from your balance.
      You've vouched ${already}/5 lifetime to them — <b>${remaining}</b> left.</p>
      <div class="field"><label>Amount (1–${Math.min(5,remaining)})</label>
        <input type="range" id="va" min="1" max="${Math.min(5,remaining)}" value="1">
        <div class="center" style="font-size:28px;font-weight:800;color:var(--primary-dark)" id="vv">1</div></div>
      <button class="btn primary block" id="doV">${I.gift} Send vouch</button>`;
    const { close } = modal("Vouch Cred", f);
    f.querySelector("#va").oninput = e => f.querySelector("#vv").textContent = e.target.value;
    f.querySelector("#doV").onclick = () => {
      try { Store.vouch(user.id, +f.querySelector("#va").value); close(); refreshNavCred(); toast("Vouch sent!","good"); setTimeout(()=>location.reload(),500); }
      catch(e){ const m={SELF:"Can't vouch yourself",CAP:"Exceeds lifetime cap",BROKE:"Not enough Cred",RANGE:"1–5 only"}[e.message]||"Failed"; toast(m,"bad"); }
    };
  };

  // ---- follow / unfollow ----
  const followBtn = $("#followBtn");
  if (followBtn) followBtn.onclick = () => {
    if (Store.isFollowing(me.id, user.id)) { Store.unfollow(user.id); toast(`Unfollowed ${user.username}`); }
    else {
      Store.follow(user.id);
      toast(Store.isMutual(me.id, user.id) ? `You and ${user.username} are now friends — chat unlocked!` : `Following ${user.username}`, "good");
    }
    setTimeout(()=>location.reload(), 450);
  };

  // ---- friend chat (mutuals only) ----
  const msgBtn = $("#msgBtn");
  if (msgBtn) msgBtn.onclick = () => openChat(user);

  function openChat(other) {
    const f = el("div");
    f.innerHTML = `
      <div id="chatThread" style="display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto;padding:4px 2px 12px"></div>
      <div style="display:flex;gap:8px;align-items:flex-end">
        <textarea class="textarea" id="chatInput" placeholder="Message @${esc(other.username)}…" style="min-height:46px;max-height:120px"></textarea>
        <button class="btn primary" id="chatSend">${I.msg} Send</button>
      </div>`;
    const { close } = modal(`Chat with ${other.username}`, f);
    const thread = f.querySelector("#chatThread");
    const input = f.querySelector("#chatInput");

    function renderThread() {
      const msgs = Store.messagesWith(other.id);
      thread.innerHTML = msgs.length ? "" : `<p class="muted center" style="margin:18px 0">Say hi to ${esc(other.username)} 👋</p>`;
      msgs.forEach(m => {
        const mine = m.from_user_id === me.id;
        const b = el("div");
        b.style.cssText = `max-width:78%;padding:8px 12px;border-radius:14px;font-size:14px;white-space:pre-wrap;word-break:break-word;align-self:${mine?'flex-end':'flex-start'};${mine?'background:linear-gradient(135deg,var(--primary),var(--primary-dark));color:#fff;border-bottom-right-radius:5px':'background:var(--surface-2);border:1px solid var(--border);color:var(--text);border-bottom-left-radius:5px'}`;
        b.innerHTML = `${esc(m.body)}<div style="font-size:10.5px;opacity:.7;margin-top:3px;text-align:right">${timeAgo(m.created_at)}</div>`;
        thread.appendChild(b);
      });
      thread.scrollTop = thread.scrollHeight;
    }
    renderThread();

    function send() {
      try { Store.sendMessage(other.id, input.value); input.value = ""; renderThread(); }
      catch(e){ const map={NOT_MUTUAL:"You can only message mutual friends",EMPTY:"Type a message first"}; toast(map[e.message]||"Couldn't send","bad"); }
    }
    f.querySelector("#chatSend").onclick = send;
    input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    setTimeout(()=>input.focus(), 50);
  }
});
