/* Home / general feed + search (posts, users, #tag, @user) */
Boot(function () {
  const main = scaffold("feed");
  const params = new URLSearchParams(location.search);

  // ---- parse the search/filter intent ----
  let tagFilter = params.get("tag");          // from clicking a tag pill
  let authorFilter = null;                     // username to filter posts by
  const rawQ = (params.get("q") || "").trim();
  let query = rawQ.toLowerCase();

  if (rawQ.startsWith("#")) { tagFilter = rawQ.slice(1).toLowerCase().trim(); query = ""; }
  else if (rawQ.startsWith("@")) { authorFilter = rawQ.slice(1).toLowerCase().trim(); query = ""; }

  const filtering = !!(tagFilter || query || authorFilter);
  let sort = "hot";

  const toolbar = el("div", "toolbar");
  toolbar.innerHTML = `
    <div class="seg" id="sortSeg">
      <button data-s="hot"    class="active">${I.flame} Hot</button>
      <button data-s="new">${I.clock} New</button>
      <button data-s="top">${I.trophy} Top</button>
      <button data-s="rising">${I.rising} Rising</button>
    </div>
    <div class="spacer"></div>
    <a class="btn primary" href="compose.html">${I.plus} New post</a>`;
  main.appendChild(toolbar);

  if (filtering) {
    const what = tagFilter ? `posts tagged <b>#${esc(tagFilter)}</b>`
      : authorFilter ? `posts by <b>@${esc(authorFilter)}</b>`
      : `results for <b>“${esc(rawQ)}”</b>`;
    const banner = el("div", "card pad", `
      <div style="display:flex;align-items:center;justify-content:space-between">
        <div>Showing ${what}</div>
        <a class="btn sm" href="index.html">${I.x} Clear</a>
      </div>`);
    banner.style.marginBottom = "14px";
    main.appendChild(banner);
  }

  // ---- People (user) results ----
  const peopleWrap = el("div");
  main.appendChild(peopleWrap);

  function drawPeople() {
    peopleWrap.innerHTML = "";
    const term = authorFilter || query;
    if (!term) return;
    const people = Store.db.users.filter(u => !u.deleted && u.username.toLowerCase().includes(term));
    if (!people.length) return;
    const card = el("div", "card pad");
    card.style.marginBottom = "14px";
    card.innerHTML = `<div class="card-title">People</div>`;
    people.slice(0, 8).forEach(u => {
      const row = el("a", "");
      row.href = "profile.html?u=" + encodeURIComponent(u.username);
      row.style.cssText = "display:flex;align-items:center;gap:10px;padding:8px 4px;text-decoration:none;border-radius:8px";
      row.onmouseenter = () => row.style.background = "var(--cyan-soft)";
      row.onmouseleave = () => row.style.background = "";
      const colored = Store.unameStyle(u);
      row.innerHTML = `${avatarHTML(u)}
        <span class="author"${colored} style="font-weight:700">${esc(u.username)}</span>
        ${u.role === 'admin' ? '<span class="badge cyan">admin</span>' : ''}
        <span class="spacer" style="flex:1"></span>
        <span class="muted" style="font-size:13px">${I.bolt}${u.cred} Cred</span>`;
      card.appendChild(row);
    });
    peopleWrap.appendChild(card);
  }

  const list = el("div");
  main.appendChild(list);

  function draw() {
    list.innerHTML = "";
    // When searching/filtering, search across ALL posts (incl. Temp Board posts,
    // which are badged in the card). The default feed stays general-only.
    let posts = filtering ? Store.sortPosts(Store.livePosts(), sort) : Store.feedPosts(sort);

    if (tagFilter) posts = posts.filter(p => (p.tags || []).includes(tagFilter));
    if (authorFilter) posts = posts.filter(p => {
      const a = Store.user(p.user_id);
      return a && !p.is_anonymous && a.username.toLowerCase().includes(authorFilter);
    });
    if (query) posts = posts.filter(p => {
      const a = Store.user(p.user_id);
      const byAuthor = a && !p.is_anonymous && a.username.toLowerCase().includes(query);
      return byAuthor ||
        (p.title || "").toLowerCase().includes(query) ||
        (p.body || "").toLowerCase().includes(query) ||
        (p.tags || []).some(t => t.includes(query));
    });

    if (!posts.length) {
      const hasPeople = peopleWrap.children.length > 0;
      if (!hasPeople)
        list.appendChild(el("div", "card pad empty", `${I.search}<h3>Nothing here</h3><p>${sort === 'rising' ? 'No posts are rising right now (need score ≥ 5 and under 6h old).' : (filtering ? 'No posts matched. Try a different search.' : 'Be the first to post.')}</p>`));
      return;
    }
    posts.forEach(p => list.appendChild(renderPost(p)));
  }

  $$("#sortSeg button").forEach(b => b.addEventListener("click", () => {
    $$("#sortSeg button").forEach(x => x.classList.remove("active"));
    b.classList.add("active"); sort = b.dataset.s; draw();
  }));

  drawPeople();
  draw();
});
