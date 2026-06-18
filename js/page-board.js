/* Individual Temp Board — culmination voting + board feed */
Boot(function () {
  const main = scaffold("boards");
  const id = new URLSearchParams(location.search).get("id");
  const b = Store.board(id);
  if (!b) { main.appendChild(el("div","card pad empty",`${I.boards}<h3>Board not found</h3><a class="btn" href="boards.html">All boards</a>`)); return; }

  const open = Store.isOpen(b);
  const creator = Store.user(b.creator_id);
  const cd = countdown(b.end_date);

  // ----- header -----
  const head = el("div", "card pad");
  head.innerHTML = `
    <a class="btn ghost sm" href="boards.html" style="display:inline-flex;margin-bottom:10px">← All boards</a>
    <div style="display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <div style="flex:1;min-width:200px">
        <h1 style="margin:0 0 6px;font-size:24px">${esc(b.title)}</h1>
        <p class="muted" style="margin:0 0 10px">${esc(b.description||"")}</p>
        <div class="board-foot">
          <span class="badge cyan">${esc(CULMINATION_TYPES[b.culmination_type]||b.culmination_type)}</span>
          <span class="countdown ${open?cd.cls:'closed'}">${I.clock} ${open?cd.text:'Closed'}</span>
          <span class="muted">by ${esc(creator.username)}</span>
          ${b.cross_post?'<span class="muted">· posts also on main feed</span>':''}
        </div>
      </div>
      ${open ? `<a class="btn primary" href="compose.html?board=${b.id}">${I.plus} Post to board</a>` : '<span class="badge grey">Archived</span>'}
    </div>`;
  main.appendChild(head);

  // ----- culmination widget -----
  const cul = el("div", "card pad");
  cul.style.marginTop = "16px";
  main.appendChild(cul);
  renderCulmination();

  // ----- board feed -----
  const feedHead = el("div", "toolbar");
  feedHead.style.marginTop = "20px";
  feedHead.innerHTML = `<h2 style="margin:0;font-size:19px">Board feed</h2>`;
  main.appendChild(feedHead);
  const feed = el("div");
  main.appendChild(feed);
  const posts = Store.boardPosts(b.id, "new");
  if (!posts.length) feed.appendChild(el("div","card pad empty",`${I.msg}<h3>No posts yet</h3><p>${open?'Be the first to post to this board.':'This board closed with no posts.'}</p>`));
  else posts.forEach(p => feed.appendChild(renderPost(p)));

  // ================= culmination renderers =================
  function renderCulmination() {
    const my = Store.myBoardVote(b.id);
    const tally = Store.boardVoteTally(b.id);
    const total = Object.values(tally).reduce((a,c)=>a+c,0);
    const closed = !open;

    cul.innerHTML = `<div class="card-title">Culmination ${closed?'· final result':'· cast your vote'}</div>`;

    if (closed) { renderResult(); return; }

    const cast = (choice) => { Store.voteBoard(b.id, choice); toast("Vote recorded", "good"); renderCulmination(); };
    const t = b.culmination_type;

    if (t === "yes_no" || t === "prediction") {
      const opts = t === "yes_no" ? ["Yes","No"] : ["Agree","Disagree"];
      const box = el("div", "vote-opt");
      opts.forEach(o => {
        const btn = el("button", "btn " + (my===o?"primary":""), `${o} <span class="muted">${tally[o]||0}</span>`);
        btn.onclick = () => cast(o); box.appendChild(btn);
      });
      cul.appendChild(box);
      if (total) cul.appendChild(barChart(tally, total));
    }
    else if (t === "poll" || t === "theme" || t === "bracket") {
      const box = el("div");
      (b.culmination_options||[]).forEach(o => {
        const btn = el("button", "btn block " + (my===o?"primary":""), `${esc(o)} <span class="spacer"></span><span class="muted">${tally[o]||0}</span>`);
        btn.style.marginBottom = "8px"; btn.style.justifyContent = "flex-start";
        btn.onclick = () => cast(o); box.appendChild(btn);
      });
      cul.appendChild(box);
      if (total) cul.appendChild(barChart(tally, total));
    }
    else if (t === "ranked") {
      cul.appendChild(el("p","muted","Pick your #1 choice (instant-runoff simplified for this demo)."));
      const box = el("div");
      (b.culmination_options||[]).forEach(o => {
        const btn = el("button","btn block "+(my===o?"primary":""), `${esc(o)} <span class="spacer"></span><span class="muted">${tally[o]||0}</span>`);
        btn.style.marginBottom="8px"; btn.style.justifyContent="flex-start";
        btn.onclick = () => cast(o); box.appendChild(btn);
      });
      cul.appendChild(box);
    }
    else if (t === "sentiment") {
      cul.appendChild(el("p","muted","Rate the topic from 1 to 5."));
      const stars = el("div","stars");
      for (let i=1;i<=5;i++){
        const s = el("button",(my && +my>=i)?"on":"", "★");
        s.onclick = () => cast(String(i));
        s.onmouseenter = () => [...stars.children].forEach((c,idx)=>c.classList.toggle("on", idx<i));
        s.onmouseleave = () => [...stars.children].forEach((c,idx)=>c.classList.toggle("on", my && idx< +my));
        stars.appendChild(s);
      }
      cul.appendChild(stars);
      if (total) { const avg = avgSentiment(); cul.appendChild(el("p","",`<b style="font-size:22px;color:var(--primary-dark)">${avg} / 5</b> <span class="muted">from ${total} ratings</span>`)); }
    }
    else if (t === "open_call") {
      cul.appendChild(el("p","muted","Submit a short response (max 100 chars). Top 3 most-sparked show as the result."));
      const wrap = el("div","tags-input"); wrap.style.padding="0";
      const inp = el("input","input"); inp.maxLength=100; inp.placeholder="Your response…";
      const send = el("button","btn primary","Submit"); send.style.marginLeft="8px";
      const rowEl = el("div"); rowEl.style.display="flex"; rowEl.style.gap="8px";
      rowEl.append(inp, send); cul.appendChild(rowEl);
      send.onclick = () => { if(inp.value.trim()){ Store.voteBoard(b.id, inp.value.trim()); toast("Response submitted","good"); renderCulmination(); } };
      const responses = Store.db.board_votes.filter(v=>v.board_id===b.id);
      if (responses.length) {
        const list = el("div"); list.style.marginTop="14px";
        responses.slice(0,6).forEach(r => list.appendChild(el("div","card pad",`"${esc(r.choice)}" <span class="muted">— ${esc(Store.user(r.user_id).username)}</span>`)));
        cul.appendChild(list);
      }
    }
    if (my && t!=="open_call") cul.appendChild(el("p","muted",`<span class="badge green">${I.check} Your vote: ${esc(my)}</span> — you can change it until the board closes.`));
  }

  function avgSentiment() {
    const vs = Store.db.board_votes.filter(v=>v.board_id===b.id).map(v=>+v.choice).filter(n=>!isNaN(n));
    if (!vs.length) return "0.0";
    return (vs.reduce((a,c)=>a+c,0)/vs.length).toFixed(1);
  }

  function barChart(tally, total) {
    const wrap = el("div"); wrap.style.marginTop = "14px";
    Object.entries(tally).sort((a,c)=>c[1]-a[1]).forEach(([k,v]) => {
      const pct = Math.round(v/total*100);
      const row = el("div","optbar",`<span class="lbl">${esc(k)}</span><div class="bar"><span style="width:${pct}%">${pct>12?pct+'%':''}</span></div><span class="pct">${pct}%</span>`);
      wrap.appendChild(row);
    });
    return wrap;
  }

  function renderResult() {
    const r = b.culmination_result;
    if (!r) { cul.appendChild(el("p","muted","No result computed.")); return; }
    if (b.culmination_type === "sentiment") {
      cul.appendChild(el("div","center",`<div style="font-size:44px;font-weight:800;color:var(--primary-dark)">${r.average} / 5</div><p class="muted">average from ${r.count} ratings</p>`));
      return;
    }
    cul.appendChild(el("div","",`<span class="badge green" style="font-size:14px;padding:6px 14px">${I.trophy} Winner: ${esc(r.winner)}</span>`));
    if (r.tally && r.total) cul.appendChild(barChart(r.tally, r.total));
  }
});
