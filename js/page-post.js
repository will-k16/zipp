/* Single post view + settlement detail */
Boot(function () {
  const main = scaffold("feed");
  const id = new URLSearchParams(location.search).get("id");
  const p = Store.post(id);

  if (!p || p.deleted) {
    main.appendChild(el("div", "card pad empty", `${I.search}<h3>Post not found</h3><a class="btn" href="index.html">Back to feed</a>`));
    return;
  }

  const back = el("a", "btn ghost sm", "← Back");
  back.href = "index.html"; back.style.marginBottom = "12px"; back.style.display = "inline-flex";
  main.appendChild(back);

  main.appendChild(renderPost(p, { hideDiscuss: true }));

  // settlement / window panel
  const ageH = Store.ageHours(p);
  const windowLeft = Math.max(0, 24 - ageH);
  const preview = Store.settlementPreview(p);
  const panel = el("div", "card pad");
  panel.style.marginTop = "4px";
  panel.innerHTML = `
    <div class="card-title">Cred settlement</div>
    <div class="row" style="gap:18px">
      <div><div class="muted" style="font-size:12px">Net score</div><div style="font-size:20px;font-weight:800;color:${p.score>=0?'var(--spark)':'var(--douse)'}">${p.score}</div></div>
      <div><div class="muted" style="font-size:12px">Staked</div><div style="font-size:20px;font-weight:800">${p.cred_staked}</div></div>
      <div><div class="muted" style="font-size:12px">${p.cred_settled?'Settled':'Window'}</div><div style="font-size:20px;font-weight:800">${p.cred_settled?'closed':windowLeft.toFixed(1)+'h left'}</div></div>
      <div><div class="muted" style="font-size:12px">Projected</div><div style="font-size:20px;font-weight:800;color:${preview>=0?'var(--success)':'var(--danger)'}">${preview>=0?'+':''}${preview}</div></div>
    </div>
    <table class="data" style="margin-top:14px">
      <tr><th>Net score</th><th>Outcome</th></tr>
      <tr><td>+10 or higher</td><td>+stake ×1.5</td></tr>
      <tr><td>+3 to +9</td><td>+stake</td></tr>
      <tr><td>0 to +2</td><td>no change</td></tr>
      <tr><td>−1 to −4</td><td>−stake ×0.5</td></tr>
      <tr><td>−5 or lower</td><td>−stake (all)</td></tr>
    </table>`;
  main.appendChild(panel);

  // ---------- discussion / replies (anyone, including the OP, can reply) ----------
  const me = Store.me();
  const wrap = el("div", "card pad");
  wrap.style.marginTop = "16px";
  main.appendChild(wrap);

  const composer = el("div");
  composer.innerHTML = `
    <div class="card-title" id="cTitle"></div>
    <div class="field" style="margin-bottom:10px">
      <textarea class="textarea" id="cBody" maxlength="2000" style="min-height:80px" placeholder="Add a reply…"></textarea>
    </div>
    <div style="display:flex;align-items:center;gap:12px">
      <button class="btn primary" id="cSend">${I.msg} Reply</button>
      <label class="switch" style="font-size:13px"><input type="checkbox" id="cAnon"><span class="track"></span>
        <span class="switch-label"><span>Reply anonymously</span>
          <span class="state-tag state-off">Off</span><span class="state-tag state-on">On</span></span></label>
    </div>`;
  wrap.appendChild(composer);

  const listWrap = el("div");
  listWrap.style.marginTop = "18px";
  wrap.appendChild(listWrap);

  function drawComments() {
    const comments = Store.comments(p.id);
    composer.querySelector("#cTitle").textContent = `Discussion · ${comments.length} ${comments.length === 1 ? "reply" : "replies"}`;
    listWrap.innerHTML = "";
    if (!comments.length) {
      listWrap.appendChild(el("div", "muted", "No replies yet. Be the first — yes, even on your own post."));
      return;
    }
    comments.forEach(c => {
      const author = Store.user(c.user_id);
      const anon = c.is_anonymous;
      const who = anon ? { username: "Unknown", is_anonymous_render: true, shop_items: [] } : author;
      const style = anon ? "" : Store.unameStyle(author);
      const canDelete = c.user_id === me.id || me.role === "admin";
      const row = el("div", "card");
      row.style.cssText = "padding:12px 14px;margin-bottom:10px;background:var(--surface-2)";
      row.innerHTML = `
        <div class="post-meta" style="margin-bottom:6px">
          ${avatarHTML(who)}
          <span class="author"${style}>${anon ? "Unknown" : esc(author.username)}</span>
          ${!anon && author.role === "admin" ? '<span class="badge cyan">admin</span>' : ""}
          ${c.user_id === p.user_id ? '<span class="badge amber">OP</span>' : ""}
          <span class="dot">·</span><span>${timeAgo(c.created_at)}</span>
          ${canDelete ? '<span class="spacer" style="flex:1"></span><button class="btn ghost sm cDel">Delete</button>' : ""}
        </div>
        <div class="post-text">${esc(c.body)}</div>`;
      const del = row.querySelector(".cDel");
      if (del) del.onclick = () => { Store.deleteComment(c.id); drawComments(); };
      listWrap.appendChild(row);
    });
  }

  composer.querySelector("#cSend").onclick = () => {
    const body = composer.querySelector("#cBody").value.trim();
    if (!body) return toast("Write something first", "bad");
    Store.addComment(p.id, body, composer.querySelector("#cAnon").checked);
    composer.querySelector("#cBody").value = "";
    composer.querySelector("#cAnon").checked = false;
    drawComments();
    toast("Reply posted", "good");
  };

  drawComments();
});
