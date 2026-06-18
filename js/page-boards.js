/* Temp Boards list + create board modal */
Boot(function () {
  const main = scaffold("boards");
  const me = Store.me();

  const head = el("div", "toolbar");
  head.innerHTML = `<h1 style="margin:0;font-size:24px">Temp Boards</h1>
    <span class="badge cyan">${Store.activeBoards().length} active</span>
    <div class="spacer"></div>
    <button class="btn primary" id="newBoard">${I.plus} Create board <span class="muted" style="color:#dff">· 10 Cred</span></button>`;
  main.appendChild(head);

  const intro = el("p", "muted", "Time-limited spaces tied to a decision. They close at the end date and the result is computed and pinned forever.");
  intro.style.margin = "-6px 0 16px";
  main.appendChild(intro);

  function boardCard(b) {
    const open = Store.isOpen(b);
    const cd = countdown(b.end_date);
    const creator = Store.user(b.creator_id);
    const votes = Store.db.board_votes.filter(v => v.board_id === b.id).length;
    const posts = Store.livePosts().filter(p => p.board_id === b.id).length;
    const a = el("a", "card board-card");
    a.href = "board.html?id=" + b.id;
    a.innerHTML = `
      <span class="ctype">${esc((CULMINATION_TYPES[b.culmination_type]||b.culmination_type).split(" ")[0])}</span>
      <h3>${esc(b.title)}</h3>
      <p>${esc(b.description || "")}</p>
      <div class="board-foot">
        <span class="countdown ${open?cd.cls:'closed'}">${I.clock} ${open ? cd.text : 'Closed'}</span>
        <span>${votes} votes</span>
        <span>${posts} posts</span>
        <span class="muted">by ${esc(creator.username)}</span>
        ${b.culmination_result && b.culmination_result.winner ? `<span class="badge green">Result: ${esc(b.culmination_result.winner)}</span>`:''}
        ${b.culmination_result && b.culmination_result.average ? `<span class="badge green">${b.culmination_result.average} / 5</span>`:''}
      </div>`;
    return a;
  }

  function draw() {
    [...main.querySelectorAll(".board-section")].forEach(n => n.remove());
    const active = el("div", "board-section");
    Store.activeBoards().forEach(b => active.appendChild(boardCard(b)));
    if (!Store.activeBoards().length) active.appendChild(el("div","card pad empty",`${I.boards}<h3>No active boards</h3><p>Create one to get the campus deciding.</p>`));
    main.appendChild(active);

    const archived = Store.archivedBoards();
    if (archived.length) {
      const sec = el("div", "board-section");
      sec.appendChild(el("div", "card-title", "Archived"));
      archived.forEach(b => sec.appendChild(boardCard(b)));
      main.appendChild(sec);
    }
  }
  draw();

  $("#newBoard").onclick = () => {
    if (me.cred < 10) return toast("You need 10 Cred to create a board", "bad");
    openCreateModal();
  };

  function openCreateModal() {
    const form = el("div");
    form.innerHTML = `
      <div class="field"><label>Title <span class="hint">required, max 80</span></label>
        <input class="input" id="bTitle" maxlength="80" placeholder="What's the board about?"></div>
      <div class="field"><label>Description <span class="hint">optional, max 300</span></label>
        <textarea class="textarea" id="bDesc" maxlength="300" style="min-height:70px"></textarea></div>
      <div class="row">
        <div class="field"><label>Closes in</label>
          <select class="input" id="bWhen">
            <option value="1">1 hour</option><option value="6">6 hours</option>
            <option value="24" selected>1 day</option><option value="72">3 days</option>
            <option value="168">7 days</option><option value="720">30 days (max)</option>
          </select></div>
        <div class="field"><label>Culmination type</label>
          <select class="input" id="bType">
            ${Object.entries(CULMINATION_TYPES).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}
          </select></div>
      </div>
      <div class="field" id="optWrap" style="display:none">
        <label>Options <span class="hint" id="optHint"></span></label>
        <textarea class="textarea" id="bOpts" style="min-height:80px" placeholder="One option per line"></textarea>
      </div>
      <div class="field">
        <label class="switch"><input type="checkbox" id="bCross" checked><span class="track"></span>
          <span class="switch-label"><span>Posts here also appear in the main feed</span>
            <span class="state-tag state-off">Off</span><span class="state-tag state-on">On</span></span></label>
      </div>
      <div style="background:var(--cyan-soft);padding:12px;border-radius:10px;margin-bottom:14px;font-size:13.5px">
        ${I.bolt} Creating this board costs <b>10 Cred</b>. You have ${me.cred}.
      </div>
      <button class="btn primary block" id="bCreate">${I.plus} Create board — 10 Cred</button>`;

    const { close } = modal("Create a Temp Board", form);

    const needsOpts = { poll: "2–6 options", ranked: "3–8 options", theme: "2–6 options", bracket: "4 or 8 options" };
    const typeSel = form.querySelector("#bType");
    const optWrap = form.querySelector("#optWrap");
    const syncOpts = () => {
      const t = typeSel.value;
      if (needsOpts[t]) { optWrap.style.display = ""; form.querySelector("#optHint").textContent = needsOpts[t]; }
      else optWrap.style.display = "none";
    };
    typeSel.onchange = syncOpts; syncOpts();

    const createBtn = form.querySelector("#bCreate");
    createBtn.onclick = async () => {
      const title = form.querySelector("#bTitle").value.trim();
      if (!title) return toast("Title is required", "bad");
      const t = typeSel.value;
      let opts = null;
      if (needsOpts[t]) {
        opts = form.querySelector("#bOpts").value.split("\n").map(s => s.trim()).filter(Boolean);
        const bounds = { poll: [2,6], ranked: [3,8], theme: [2,6], bracket: [4,8] }[t];
        if (t === "bracket" && ![4,8].includes(opts.length)) return toast("Bracket needs exactly 4 or 8 options", "bad");
        if (t !== "bracket" && (opts.length < bounds[0] || opts.length > bounds[1])) return toast(`Need ${needsOpts[t]}`, "bad");
      }
      const hours = +form.querySelector("#bWhen").value;
      const payload = {
        title, description: form.querySelector("#bDesc").value.trim() || null,
        end_date: new Date(Date.now() + hours * 3600e3).toISOString(),
        culmination_type: t, culmination_options: opts,
        cross_post: form.querySelector("#bCross").checked,
      };
      createBtn.disabled = true;
      try {
        let boardId;
        if (Store.live) {
          // server-side RPC validates Cred + deducts 10 atomically
          const b = { id: crypto.randomUUID(), ...payload };
          await Db.createBoard(b);
          boardId = b.id;
        } else {
          boardId = Store.createBoard(payload).id;
        }
        close(); refreshNavCred();
        toast("Board created — 10 Cred spent", "good");
        location.href = "board.html?id=" + boardId;
      } catch (e) {
        createBtn.disabled = false;
        toast(e.message || "Couldn't create board", "bad");
      }
    };
  }
});
