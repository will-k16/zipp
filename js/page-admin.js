/* Admin panel — role-gated */
Boot(function () {
  const main = scaffold("admin", { right: false });
  const me = Store.me();

  if (me.role !== "admin") {
    main.appendChild(el("div","card pad empty",`${I.shield}<h3>Access denied</h3>
      <p>The admin panel is restricted to users with the admin role.</p>
      <p class="muted">Tip: switch to <b>maya_k</b> (an admin) from the user switcher at the bottom of any page.</p>
      <a class="btn primary" href="index.html" style="margin-top:8px">Back to feed</a></div>`));
    return;
  }

  const head = el("div","card pad");
  head.innerHTML = `<h1 style="margin:0;font-size:24px">${I.shield} Admin panel</h1>
    <p class="muted" style="margin:4px 0 0">Signed in as ${esc(me.username)} · full moderation controls.</p>`;
  main.appendChild(head);

  const tabsBar = el("div","admin-tabs");
  tabsBar.style.marginTop = "16px";
  const tabs = ["Posts","Replies","Users","Boards","Tags","Audit log"];
  tabs.forEach((t,i)=>{ const btn=el("button",i===0?"active":"",t); btn.onclick=()=>{ [...tabsBar.children].forEach(c=>c.classList.remove("active")); btn.classList.add("active"); render(t); }; tabsBar.appendChild(btn); });
  main.appendChild(tabsBar);

  const panel = el("div"); main.appendChild(panel);
  render("Posts");

  function wrap(html){ const c=el("div","card pad table-wrap"); c.innerHTML=html; return c; }

  // Reusable "give a reason" prompt for moderation actions. Runs onConfirm(reason).
  function reasonModal({ title, intro, label = "Reason (logged to the audit log)", placeholder = "Reason…", confirmText = "Confirm", danger = false, required = false, onConfirm }) {
    const f = el("div");
    f.innerHTML = `${intro ? `<p class="muted" style="margin:0 0 14px">${intro}</p>` : ""}
      <div class="field"><label>${esc(label)}</label>
        <textarea class="textarea" id="rsn" placeholder="${esc(placeholder)}" style="min-height:70px"></textarea></div>
      <button class="btn ${danger?'danger':'primary'} block" id="rgo">${esc(confirmText)}</button>`;
    const { close } = modal(title, f);
    f.querySelector("#rgo").onclick = () => {
      const reason = f.querySelector("#rsn").value.trim();
      if (required && !reason) return toast("A reason is required", "bad");
      close(); onConfirm(reason);
    };
    setTimeout(() => f.querySelector("#rsn").focus(), 50);
  }

  function render(tab) {
    panel.innerHTML = "";
    if (tab==="Posts") renderPosts();
    else if (tab==="Replies") renderReplies();
    else if (tab==="Users") renderUsers();
    else if (tab==="Boards") renderBoards();
    else if (tab==="Tags") renderTags();
    else renderAudit();
  }

  // -------- posts --------
  function renderPosts() {
    panel.innerHTML = "";
    const posts = Store.livePosts();
    const c = wrap(`<table class="data"><thead><tr>
      <th>Post</th><th>Author</th><th>Board</th><th>Score</th><th>Staked</th><th>Date</th><th>Actions</th></tr></thead>
      <tbody>${posts.map(p=>{
        const a = Store.user(p.user_id);
        return `<tr data-id="${p.id}">
          <td style="max-width:260px"><b>${esc(p.title||"(no title)")}</b>${p.is_anonymous?' <span class="badge grey">shrouded</span>':''}<br><span class="muted" style="font-size:12px">${esc((p.body||"").slice(0,60))}</span></td>
          <td>${esc(a.username)}</td>
          <td>${p.board_id?esc(Store.board(p.board_id)?.title||"—"):'<span class="muted">feed</span>'}</td>
          <td>${p.score}</td><td>${p.cred_staked}</td>
          <td class="muted">${timeAgo(p.created_at)}</td>
          <td style="white-space:nowrap">
            <button class="btn ghost sm a-edit">Edit</button>
            ${p.is_anonymous?'<button class="btn ghost sm a-reveal">Reveal</button>':''}
            <button class="btn danger sm a-del">Delete</button>
          </td></tr>`;
      }).join("")}</tbody></table>`);
    panel.appendChild(c);

    c.querySelectorAll("tr[data-id]").forEach(row=>{
      const id = row.dataset.id; const p = Store.post(id);
      row.querySelector(".a-del").onclick = () => {
        const reason = prompt("Deletion note (stored, not shown to author):","spam"); if(reason===null)return;
        Store.adminDeletePost(id, reason); toast("Post deleted, stake refunded","good"); renderPosts();
      };
      const rev = row.querySelector(".a-reveal");
      if (rev) rev.onclick = () => { Store.adminReveal(id); toast("Shroud removed","good"); renderPosts(); };
      row.querySelector(".a-edit").onclick = () => {
        const f = el("div");
        f.innerHTML = `<div class="field"><label>Title</label><input class="input" id="t" value="${esc(p.title||"")}"></div>
          <div class="field"><label>Body</label><textarea class="textarea" id="b">${esc(p.body||"")}</textarea></div>

          <div class="field" style="border-top:1px solid var(--border);padding-top:14px">
            <label>Image moderation</label>
            ${p.image_url
              ? `<div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">
                   <div style="position:relative">
                     <img src="${esc(p.image_url)}" style="width:130px;height:100px;object-fit:cover;border-radius:9px;border:1px solid var(--border)">
                     ${p.spoiler_text?`<span class="badge red" style="position:absolute;top:6px;left:6px">spoiler</span>`:''}
                   </div>
                   <div style="flex:1;min-width:200px;display:flex;flex-direction:column;gap:8px">
                     <button class="btn danger sm" id="imgRemove">Remove image</button>
                     <label class="btn sm" style="text-align:center;cursor:pointer">Replace image…
                       <input type="file" id="imgReplace" accept="image/png,image/jpeg,image/gif,image/webp" style="display:none"></label>
                     <div>
                       <input class="input" id="spoiler" placeholder="Spoiler warning text (e.g. spoiler for movie)" value="${esc(p.spoiler_text||"")}" style="margin-bottom:6px">
                       <div style="display:flex;gap:6px">
                         <button class="btn sm" id="spoilerSet">Apply spoiler</button>
                         ${p.spoiler_text?`<button class="btn ghost sm" id="spoilerClear">Clear spoiler</button>`:''}
                       </div>
                     </div>
                   </div>
                 </div>`
              : `<p class="muted" style="margin:0">This post has no image.</p>`}
          </div>

          <button class="btn primary block" id="s">Save title/body (flags “edited by admin”)</button>`;
        const { close } = modal("Edit post", f);

        f.querySelector("#s").onclick = () => { Store.adminEditPost(id, f.querySelector("#t").value, f.querySelector("#b").value); close(); toast("Post edited","good"); renderPosts(); };

        const rm = f.querySelector("#imgRemove");
        if (rm) rm.onclick = () => {
          try { Store.adminRemoveImage(id); close(); toast("Image removed","good"); renderPosts(); }
          catch(e){ toast(e.message==="NEEDS_BODY"||e.message==="NEEDS_CONTENT" ? "Can't remove — the post would have no content. Add a body first." : "Couldn't remove image","bad"); }
        };
        const rep = f.querySelector("#imgReplace");
        if (rep) rep.onchange = async (e) => {
          const file = e.target.files[0]; if (!file) return;
          if (file.size > 10*1024*1024) return toast("Image exceeds 10MB","bad");
          try {
            const url = Store.live ? await Db.uploadImage(file) : await fileToDataURL(file);
            Store.adminSetImage(id, url); close(); toast("Image replaced","good"); renderPosts();
          } catch(err){ toast("Upload failed: "+(err.message||err),"bad"); }
        };
        const spSet = f.querySelector("#spoilerSet");
        if (spSet) spSet.onclick = () => {
          const txt = f.querySelector("#spoiler").value.trim();
          if (!txt) return toast("Enter spoiler text first","bad");
          Store.adminSetSpoiler(id, txt); close(); toast("Spoiler applied","good"); renderPosts();
        };
        const spClear = f.querySelector("#spoilerClear");
        if (spClear) spClear.onclick = () => { Store.adminSetSpoiler(id, null); close(); toast("Spoiler cleared","good"); renderPosts(); };
      };
    });
  }
  const fileToDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });

  // -------- replies (comments) --------
  function renderReplies() {
    panel.innerHTML = "";
    const comments = Store.allComments();
    if (!comments.length) { panel.appendChild(el("div","card pad empty",`${I.msg}<h3>No replies yet</h3><p class="muted">Replies people post on threads will show up here.</p>`)); return; }
    const c = wrap(`<table class="data"><thead><tr>
      <th>Reply</th><th>Author</th><th>On post</th><th>Date</th><th>Actions</th></tr></thead>
      <tbody>${comments.map(cm=>{
        const a = Store.user(cm.user_id);
        const post = Store.post(cm.post_id);
        return `<tr data-id="${cm.id}">
          <td style="max-width:300px">${esc((cm.body||"").slice(0,100))}${cm.is_anonymous?' <span class="badge grey">anon</span>':''}${cm.admin_edited?' <span class="badge amber">edited by admin</span>':''}</td>
          <td>${cm.is_anonymous?'<span class="muted">Unknown · </span>':''}${a?esc(a.username):'<span class="muted">—</span>'}</td>
          <td style="max-width:170px">${post && !post.deleted ? `<a href="post.html?id=${post.id}">${esc((post.title||post.body||"post").slice(0,32))}</a>` : '<span class="muted">deleted post</span>'}</td>
          <td class="muted">${timeAgo(cm.created_at)}</td>
          <td style="white-space:nowrap">
            <button class="btn ghost sm a-edit">Edit</button>
            ${cm.is_anonymous?'<button class="btn ghost sm a-reveal">Reveal</button>':''}
            <button class="btn danger sm a-del">Delete</button>
          </td></tr>`;
      }).join("")}</tbody></table>`);
    panel.appendChild(c);

    c.querySelectorAll("tr[data-id]").forEach(row=>{
      const id = row.dataset.id; const cm = Store.comment(id);
      row.querySelector(".a-edit").onclick = () => {
        const f = el("div");
        f.innerHTML = `<div class="field"><label>Reply text <span class="hint">flags “edited by admin”</span></label>
          <textarea class="textarea" id="b" maxlength="2000">${esc(cm.body||"")}</textarea></div>
          <button class="btn primary block" id="s">Save reply</button>`;
        const { close } = modal("Edit reply", f);
        f.querySelector("#s").onclick = () => {
          const b = f.querySelector("#b").value.trim();
          if (!b) return toast("Reply can't be empty","bad");
          Store.adminEditComment(id, b); close(); toast("Reply edited","good"); renderReplies();
        };
      };
      const rev = row.querySelector(".a-reveal");
      if (rev) rev.onclick = () => reasonModal({
        title: "Reveal anonymous reply",
        intro: "Removes anonymity from this reply, exposing the author (for moderation). Logged.",
        confirmText: "Reveal author",
        onConfirm: (reason) => { Store.adminRevealComment(id, reason); toast("Reply revealed","good"); renderReplies(); },
      });
      row.querySelector(".a-del").onclick = () => reasonModal({
        title: "Delete reply",
        intro: `Permanently removes this reply:<br><b>“${esc((cm.body||"").slice(0,80))}”</b>`,
        confirmText: "Delete reply", danger: true, required: true,
        onConfirm: (reason) => { Store.adminDeleteComment(id, reason); toast("Reply deleted","good"); renderReplies(); },
      });
    });
  }

  // -------- users --------
  function renderUsers() {
    panel.innerHTML = "";
    const c = wrap(`<table class="data"><thead><tr>
      <th>User</th><th>Cred</th><th>Role</th><th>Posts</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody>${Store.db.users.filter(u=>!u.deleted).map(u=>`<tr data-id="${u.id}">
        <td><b>${esc(u.username)}</b></td><td>${u.cred}</td><td>${u.role}</td>
        <td>${Store.livePosts().filter(p=>p.user_id===u.id).length}</td>
        <td>${u.suspended?'<span class="badge red">suspended</span>':'<span class="badge green">active</span>'}</td>
        <td style="white-space:nowrap">
          <a class="btn ghost sm" href="profile.html?u=${encodeURIComponent(u.username)}">View</a>
          <button class="btn ghost sm a-cred">± Cred</button>
          <button class="btn ghost sm a-susp">${u.suspended?'Unsuspend':'Suspend'}</button>
          ${u.role!=='admin'?'<button class="btn ghost sm a-promo">Promote</button>':''}
        </td></tr>`).join("")}</tbody></table>`);
    panel.appendChild(c);
    c.querySelectorAll("tr[data-id]").forEach(row=>{
      const id=row.dataset.id;
      row.querySelector(".a-cred").onclick = () => {
        const f=el("div");
        f.innerHTML=`<div class="field"><label>Cred delta (e.g. 5 or -3)</label><input class="input" id="d" type="number" value="5"></div>
          <div class="field"><label>Reason (logged)</label><input class="input" id="r" placeholder="reason"></div>
          <button class="btn primary block" id="go">Apply</button>`;
        const {close}=modal("Adjust Cred — "+Store.user(id).username, f);
        f.querySelector("#go").onclick=()=>{ const d=+f.querySelector("#d").value, r=f.querySelector("#r").value||"manual adjust"; Store.adminAdjustCred(id,d,r); close(); toast("Cred adjusted","good"); renderUsers(); refreshNavCred(); };
      };
      row.querySelector(".a-susp").onclick = () => {
        const u = Store.user(id);
        const suspending = !u.suspended;
        reasonModal({
          title: (suspending ? "Suspend " : "Unsuspend ") + u.username,
          intro: suspending ? `Blocks ${esc(u.username)} from logging in and posting. Reversible.` : `Restores ${esc(u.username)}'s access.`,
          confirmText: suspending ? "Suspend account" : "Unsuspend account",
          danger: suspending, required: true,
          onConfirm: (reason) => { Store.adminSuspend(id, reason); toast("Status changed","good"); renderUsers(); },
        });
      };
      const pr=row.querySelector(".a-promo"); if(pr) pr.onclick=()=> reasonModal({
        title: "Promote " + Store.user(id).username,
        intro: `Grants <b>${esc(Store.user(id).username)}</b> the admin role and full moderation controls.`,
        confirmText: "Promote to admin", required: true,
        onConfirm: (reason) => { Store.adminPromote(id, reason); toast("Promoted","good"); renderUsers(); },
      });
    });
  }

  // -------- boards --------
  function renderBoards() {
    panel.innerHTML = "";
    const c = wrap(`<table class="data"><thead><tr><th>Board</th><th>Creator</th><th>Type</th><th>Status</th><th>Closes</th><th>Actions</th></tr></thead>
      <tbody>${Store.db.boards.map(b=>`<tr data-id="${b.id}">
        <td><b>${esc(b.title)}</b></td><td>${esc(Store.user(b.creator_id).username)}</td>
        <td>${esc((CULMINATION_TYPES[b.culmination_type]||"").split(" ")[0])}</td>
        <td>${Store.isOpen(b)?'<span class="badge green">active</span>':'<span class="badge grey">archived</span>'}</td>
        <td class="muted">${new Date(b.end_date).toLocaleDateString()}</td>
        <td style="white-space:nowrap">
          <a class="btn ghost sm" href="board.html?id=${b.id}">View</a>
          ${Store.isOpen(b)?'<button class="btn ghost sm a-close">Close early</button>':''}
          <button class="btn danger sm a-del">Delete</button>
        </td></tr>`).join("")}</tbody></table>`);
    panel.appendChild(c);
    c.querySelectorAll("tr[data-id]").forEach(row=>{
      const id=row.dataset.id;
      const cl=row.querySelector(".a-close"); if(cl) cl.onclick=()=>{ if(confirm("Close this board now and compute the result?")){ Store.closeBoard(id); toast("Board closed, result computed","good"); renderBoards(); } };
      row.querySelector(".a-del").onclick=()=>{ if(confirm("Delete board and all its posts? Creator is refunded 10 Cred.")){ Store.adminDeleteBoard(id); toast("Board deleted","good"); renderBoards(); } };
    });
  }

  // -------- tags --------
  function renderTags() {
    panel.innerHTML = "";
    const c = wrap(`<table class="data"><thead><tr><th>Tag</th><th>Post count</th><th>Actions</th></tr></thead>
      <tbody>${[...Store.db.tags].sort((a,b)=>b.post_count-a.post_count).map(t=>`<tr data-t="${esc(t.tag)}">
        <td>#${esc(t.tag)}</td><td>${t.post_count}</td>
        <td><button class="btn ghost sm a-ren">Rename</button><button class="btn danger sm a-del">Delete</button></td></tr>`).join("")}</tbody></table>`);
    panel.appendChild(c);
    c.querySelectorAll("tr[data-t]").forEach(row=>{
      const t=row.dataset.t;
      row.querySelector(".a-ren").onclick=()=>{ const n=prompt("Rename tag:",t); if(n&&n!==t){ Store.renameTag(t,n.toLowerCase()); toast("Tag renamed","good"); renderTags(); } };
      row.querySelector(".a-del").onclick=()=>{ if(confirm(`Delete #${t} from all posts?`)){ Store.deleteTag(t); toast("Tag deleted","good"); renderTags(); } };
    });
  }

  // -------- audit --------
  function renderAudit() {
    panel.innerHTML = "";
    const c = wrap(`<table class="data"><thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Target</th><th>Reason</th></tr></thead>
      <tbody>${Store.db.audit_log.map(l=>`<tr>
        <td class="muted">${timeAgo(l.at)}</td><td>${esc(l.actor)}</td><td>${esc(l.action)}</td>
        <td>${esc(l.target)}</td><td class="muted">${esc(l.reason||"—")}</td></tr>`).join("")}</tbody></table>`);
    panel.appendChild(c);
  }
});
