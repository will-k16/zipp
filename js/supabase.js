/* ===================================================================
   Zipp — Supabase adapter
   -------------------------------------------------------------------
   • Boot(fn)  — runs `fn` after the data layer is ready.
       - DEMO mode  : seeds/loads localStorage, then runs fn.
       - LIVE mode  : ensures a session (redirects to login if needed),
                      hydrates Store.db from Postgres, then runs fn.
   • Db         — auth + write helpers used by Store mutations.
   The in-memory Store.db keeps the SAME shape in both modes, so all the
   synchronous rendering code is unchanged.
=================================================================== */
(function () {
  const LIVE = window.ZIPP_LIVE;
  Store.live = LIVE;

  // pages that don't require an authenticated session
  const PUBLIC_PAGES = ["login.html", "signup.html"];
  const pageName = () => location.pathname.split("/").pop() || "index.html";

  // The Supabase JS library is loaded on demand (only in live mode) so demo mode
  // has zero external dependencies.
  let sb = null, clientPromise = null;
  function ensureClient() {
    if (!LIVE) return Promise.resolve(null);
    if (sb) return Promise.resolve(sb);
    if (!clientPromise) {
      clientPromise = import("https://esm.sh/@supabase/supabase-js@2")
        .then(m => {
          sb = m.createClient(window.ZIPP_CONFIG.SUPABASE_URL, window.ZIPP_CONFIG.SUPABASE_ANON_KEY);
          return sb;
        });
    }
    return clientPromise;
  }

  /* ---------------- hydration ---------------- */
  async function hydrate() {
    const tables = [
      "users", "temp_boards", "posts", "votes", "tags", "board_votes",
      "daily_interaction_log", "daily_cred_grants", "vouch_log",
      "shop_purchases", "audit_log", "comments", "follows", "messages",
    ];
    const out = {};
    await Promise.all(tables.map(async t => {
      const { data, error } = await sb.from(t).select("*");
      if (error) { console.warn("hydrate", t, error.message); out[t] = []; }
      else out[t] = data || [];
    }));

    Store.db = {
      currentUserId: Store._sessionUserId,
      users: out.users,
      posts: out.posts.map(p => ({ ...p, tags: p.tags || [] })),
      votes: out.votes,
      boards: out.temp_boards,
      board_votes: out.board_votes,
      tags: out.tags,
      daily_interaction_log: out.daily_interaction_log,
      daily_cred_grants: out.daily_cred_grants,
      vouch_log: out.vouch_log,
      shop_purchases: out.shop_purchases,
      audit_log: (out.audit_log || []).sort((a, b) => (b.at || "").localeCompare(a.at || "")),
      comments: out.comments || [],
      follows: out.follows || [],
      messages: out.messages || [],
    };
  }

  /* ---------------- Boot ---------------- */
  window.Boot = async function (fn) {
    if (!LIVE) { if (!Store.db) Store.load(); return fn(); }

    try {
      await ensureClient();
      const { data: { session } } = await sb.auth.getSession();
      const onPublic = PUBLIC_PAGES.includes(pageName());

      if (!session) {
        if (!onPublic) { location.href = "login.html"; return; }
        return fn(); // login / signup render without a session
      }
      if (onPublic) { location.href = "index.html"; return; }

      Store._sessionUserId = session.user.id;
      Store._sessionEmail = session.user.email;
      await hydrate();

      // safety: profile row should exist via trigger; if missing, create a minimal one
      if (!Store.user(Store._sessionUserId)) {
        const uname = (Store._sessionEmail || "user").split("@")[0];
        await sb.from("users").insert({ id: Store._sessionUserId, username: uname });
        await hydrate();
      }
      fn();
    } catch (e) {
      console.error("Boot failed:", e);
      document.body.innerHTML =
        '<div style="max-width:520px;margin:80px auto;font-family:system-ui;padding:24px">' +
        '<h2>Couldn\'t reach Supabase</h2><p>Check your URL/key in <code>js/config.js</code> and that the SQL schema ran. ' +
        'Error: ' + (e.message || e) + '</p><a href="login.html">Back to login</a></div>';
    }
  };

  /* ---------------- row mappers ---------------- */
  const postRow = p => ({
    id: p.id, user_id: p.user_id, board_id: p.board_id, title: p.title, body: p.body,
    image_url: p.image_url, is_anonymous: p.is_anonymous, tags: p.tags, cred_staked: p.cred_staked,
    cred_settled: p.cred_settled, score: p.score, admin_edited: p.admin_edited, deleted: p.deleted,
    flair: p.flair, created_at: p.created_at,
  });

  const fail = (e) => { console.error(e); if (window.toast) toast((e && e.message) || "Sync failed", "bad"); };

  /* ---------------- Db: writes ---------------- */
  window.Db = {
    live: LIVE,
    client: () => sb,
    ready: ensureClient,
    async getSession() { await ensureClient(); return sb.auth.getSession(); },

    /* auth */
    async signUp(email, password, username) {
      await ensureClient();
      const { data, error } = await sb.auth.signUp({
        email, password, options: { data: { username } },
      });
      if (error) throw error;
      return data;
    },
    async signIn(email, password) {
      await ensureClient();
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    async signOut() { await ensureClient(); await sb.auth.signOut(); },

    /* storage */
    async uploadImage(file, bucket = "post-images") {
      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const path = `${Store._sessionUserId}/${crypto.randomUUID()}.${ext}`;
      const { error } = await sb.storage.from(bucket).upload(path, file, { upsert: false });
      if (error) throw error;
      return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    },

    /* content writes (awaited by callers that navigate; fire-and-forget otherwise) */
    insertPost(p)            { return sb.from("posts").insert(postRow(p)).then(r => { if (r.error) throw r.error; }); },
    updatePost(id, fields)   { sb.from("posts").update(fields).eq("id", id).then(r => r.error && fail(r.error)); },
    voteBoard(boardId, choice) {
      sb.from("board_votes").upsert(
        { board_id: boardId, user_id: Store._sessionUserId, choice },
        { onConflict: "board_id,user_id" }
      ).then(r => r.error && fail(r.error));
    },
    closeBoard(b) {
      sb.from("temp_boards").update({ is_active: false, culmination_result: b.culmination_result })
        .eq("id", b.id).then(r => r.error && fail(r.error));
    },
    updateProfile(fields) {
      sb.from("users").update(fields).eq("id", Store._sessionUserId).then(r => r.error && fail(r.error));
    },
    insertComment(c) {
      sb.from("comments").insert({
        id: c.id, post_id: c.post_id, user_id: c.user_id, body: c.body,
        is_anonymous: c.is_anonymous, created_at: c.created_at,
      }).then(r => r.error && fail(r.error));
    },
    deleteComment(id) { sb.from("comments").delete().eq("id", id).then(r => r.error && fail(r.error)); },
    updateComment(id, fields) { sb.from("comments").update(fields).eq("id", id).then(r => r.error && fail(r.error)); },

    /* follows + friend chat */
    follow(toId) {
      sb.from("follows").insert({ follower_id: Store._sessionUserId, following_id: toId })
        .then(r => r.error && fail(r.error));
    },
    unfollow(toId) {
      sb.from("follows").delete().eq("follower_id", Store._sessionUserId).eq("following_id", toId)
        .then(r => r.error && fail(r.error));
    },
    sendMessage(toId, body) {
      sb.from("messages").insert({ from_user_id: Store._sessionUserId, to_user_id: toId, body })
        .then(r => r.error && fail(r.error));
    },

    /* Cred-sensitive RPCs */
    castVote(postId, type) { sb.rpc("cast_vote", { p_post: postId, p_type: type }).then(r => r.error && fail(r.error)); },
    settle(postId)         { sb.rpc("settle_post", { p_post: postId }).then(r => r.error && fail(r.error)); },
    vouch(toId, amount)    { return sb.rpc("vouch_cred", { p_to: toId, p_amount: amount }).then(r => { if (r.error) throw r.error; }); },
    buy(itemId)            { return sb.rpc("buy_shop_item", { p_item: itemId }).then(r => { if (r.error) throw r.error; }); },
    createBoard(b) {
      return sb.rpc("create_temp_board", {
        p_id: b.id, p_title: b.title, p_description: b.description,
        p_end: b.end_date, p_type: b.culmination_type,
        p_options: b.culmination_options, p_cross: b.cross_post,
      }).then(r => { if (r.error) throw r.error; });
    },

    /* admin direct writes (allowed by is_admin() RLS) */
    insertAudit(entry) { sb.from("audit_log").insert(entry).then(r => r.error && fail(r.error)); },
    adminDeletePost(p) {
      sb.from("posts").update({ deleted: true, cred_settled: true }).eq("id", p.id).then(r => r.error && fail(r.error));
    },
    setCred(userId, cred) { sb.from("users").update({ cred }).eq("id", userId).then(r => r.error && fail(r.error)); },
    updateUser(userId, fields) { sb.from("users").update(fields).eq("id", userId).then(r => r.error && fail(r.error)); },
    deleteBoard(id) { sb.from("temp_boards").delete().eq("id", id).then(r => r.error && fail(r.error)); },
    async renameTag(oldT, newT) {
      await sb.from("tags").update({ tag: newT }).eq("tag", oldT);
      const { data } = await sb.from("posts").select("id,tags").contains("tags", [oldT]);
      await Promise.all((data || []).map(p =>
        sb.from("posts").update({ tags: p.tags.map(x => x === oldT ? newT : x) }).eq("id", p.id)));
    },
    async deleteTag(t) {
      await sb.from("tags").delete().eq("tag", t);
      const { data } = await sb.from("posts").select("id,tags").contains("tags", [t]);
      await Promise.all((data || []).map(p =>
        sb.from("posts").update({ tags: p.tags.filter(x => x !== t) }).eq("id", p.id)));
    },
  };
})();
