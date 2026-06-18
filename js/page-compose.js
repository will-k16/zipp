/* Compose a post — staking, tags, Shroud, Cred gate */
Boot(function () {
  const main = scaffold("feed", { right: false });
  const me = Store.me();
  const params = new URLSearchParams(location.search);
  const boardId = params.get("board");
  const board = boardId ? Store.board(boardId) : null;
  const available = Store.availableCred(me.id);
  const hasFlair = Store.owns(me.id, "post_flair");

  const wrap = el("div", "card pad");
  wrap.style.maxWidth = "720px";

  // Cred gate
  if (available < 1) {
    wrap.innerHTML = `<div class="empty">${I.bolt}<h3>You need at least 1 Cred to post</h3>
      <p>Interact with posts daily to earn Cred. Spark or Douse 5 new posts to earn +1.</p>
      <a class="btn primary" href="index.html" style="margin-top:8px">Back to feed</a></div>`;
    main.appendChild(wrap);
    return;
  }

  wrap.innerHTML = `
    <h1 style="margin:0 0 4px;font-size:24px">${board ? "Post to " + esc(board.title) : "Create a post"}</h1>
    <p class="muted" style="margin:0 0 20px">A post needs text or an image. Title alone isn't enough.</p>

    <div class="field">
      <label>Title <span class="hint">optional, max 150</span><span class="counter" id="tCount">0/150</span></label>
      <input class="input" id="title" maxlength="150" placeholder="Give it a headline (optional)">
    </div>

    <div class="field">
      <label>Body <span class="hint">markdown ok, max 5000</span><span class="counter" id="bCount">0/5000</span></label>
      <textarea class="textarea" id="body" maxlength="5000" placeholder="What's on your mind?"></textarea>
    </div>

    <div class="field">
      <label>Image <span class="hint">optional — JPG/PNG/GIF/WEBP, max 10MB</span></label>
      <input type="file" id="image" accept="image/png,image/jpeg,image/gif,image/webp" class="input">
      <div id="imgPreview"></div>
    </div>

    <div class="field" style="position:relative">
      <label>Tags <span class="hint">optional · up to 5, lowercase, hyphens ok</span></label>
      <div class="tags-input" id="tagBox"><input id="tagInput" placeholder="type a tag and press enter"></div>
      <div id="tagAuto"></div>
    </div>

    ${hasFlair ? `<div class="field">
      <label>Post flair <span class="hint">your purchased flair, max 12 chars</span></label>
      <input class="input" id="flair" maxlength="12" placeholder="e.g. SCOOP">
    </div>` : ""}

    <div class="field">
      <label class="switch"><input type="checkbox" id="anon"><span class="track"></span>
        <span class="switch-label"><span>${I.ghost} Shroud this post</span>
          <span class="state-tag state-off">Off</span><span class="state-tag state-on">On</span></span></label>
      <div class="hint" style="margin-top:6px">When on, you post anonymously as “Unknown”.</div>
    </div>

    <div class="field">
      <label>Stake Cred <span class="hint">min 1 · you have ${available} available</span></label>
      <div class="stake-box">
        <div style="display:flex;align-items:baseline;gap:8px;margin-bottom:8px">
          <span class="stake-value" id="stakeVal">1</span><span class="muted">Cred staked</span>
        </div>
        <input type="range" id="stake" min="1" max="${available}" value="1">
        <p class="muted" style="font-size:12.5px;margin:10px 0 0">
          Staked Cred is reserved for a 24-hour scoring window. If your post does well you earn it back with interest; if it tanks you lose part of it.
          A net score of +10 returns ×1.5, +3 returns ×1, −5 or lower loses it all.
        </p>
      </div>
    </div>

    <div style="display:flex;gap:10px;margin-top:8px">
      <button class="btn primary" id="submit">${I.bolt} Post & stake <span id="stakeBtnVal">1</span></button>
      <a class="btn" href="${board ? 'board.html?id='+board.id : 'index.html'}">Cancel</a>
    </div>`;
  main.appendChild(wrap);

  const $$id = id => wrap.querySelector("#" + id);
  $$id("title").oninput = e => $$id("tCount").textContent = e.target.value.length + "/150";
  $$id("body").oninput  = e => $$id("bCount").textContent = e.target.value.length + "/5000";

  // stake slider
  const stake = $$id("stake");
  stake.oninput = () => { $$id("stakeVal").textContent = stake.value; $$id("stakeBtnVal").textContent = stake.value; };

  // Image preview uses an object URL — instant, no waiting on a base64 read.
  // The File itself is uploaded in live mode; demo mode converts to a data URL only at submit.
  let imageFile = null, imagePreviewUrl = null;
  $$id("image").onchange = e => {
    const f = e.target.files[0];
    if (imagePreviewUrl) { URL.revokeObjectURL(imagePreviewUrl); imagePreviewUrl = null; }
    if (!f) { imageFile = null; $$id("imgPreview").innerHTML = ""; return; }
    if (f.size > 10 * 1024 * 1024) { toast("Image exceeds 10MB", "bad"); e.target.value = ""; imageFile = null; return; }
    imageFile = f;
    imagePreviewUrl = URL.createObjectURL(f);
    $$id("imgPreview").innerHTML = `<img class="post-image" src="${imagePreviewUrl}" style="margin-top:10px">`;
  };
  const fileToDataURL = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });

  // tags
  let tags = [];
  const tagBox = $$id("tagBox"), tagInput = $$id("tagInput"), tagAuto = $$id("tagAuto");
  function drawTags() {
    [...tagBox.querySelectorAll(".chip-removable")].forEach(c => c.remove());
    tags.forEach((t, i) => {
      const chip = el("span", "chip-removable", `#${esc(t)} <b>×</b>`);
      chip.querySelector("b").onclick = () => { tags.splice(i, 1); drawTags(); };
      tagBox.insertBefore(chip, tagInput);
    });
  }
  function addTag(raw) {
    let t = raw.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    if (!t) return;
    if (t.length > 30) t = t.slice(0, 30);
    if (tags.length >= 5) return toast("Max 5 tags", "bad");
    if (!tags.includes(t)) tags.push(t);
    tagInput.value = ""; tagAuto.innerHTML = ""; drawTags();
  }
  tagInput.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === ",") { e.preventDefault(); addTag(tagInput.value); }
    if (e.key === "Backspace" && !tagInput.value && tags.length) { tags.pop(); drawTags(); }
  });
  tagInput.addEventListener("input", () => {
    const q = tagInput.value.toLowerCase().trim();
    if (!q) { tagAuto.innerHTML = ""; return; }
    const matches = [...Store.db.tags].filter(t => t.tag.includes(q) && !tags.includes(t.tag))
      .sort((a, b) => b.post_count - a.post_count).slice(0, 10);
    tagAuto.innerHTML = matches.length ? `<div class="autocomplete">${matches.map(m =>
      `<div data-t="${esc(m.tag)}"><span>#${esc(m.tag)}</span><span class="muted">${m.post_count}</span></div>`).join("")}</div>` : "";
    tagAuto.querySelectorAll("[data-t]").forEach(d => d.onclick = () => addTag(d.dataset.t));
  });

  // submit
  const submitBtn = $$id("submit");
  submitBtn.onclick = async () => {
    const title = $$id("title").value.trim();
    const body = $$id("body").value.trim();
    if (!body && !imageFile) return toast("Add a body or an image — title alone isn't enough", "bad");
    // tags are optional
    const flair = hasFlair ? ($$id("flair")?.value.trim() || null) : null;

    submitBtn.disabled = true;
    try {
      // live mode: upload the File to Storage; demo mode: convert to a data URL now
      let imageUrl = null;
      if (imageFile) imageUrl = Store.live ? await Db.uploadImage(imageFile) : await fileToDataURL(imageFile);

      const p = Store.createPost({
        board_id: boardId || null, title, body, image_url: imageUrl,
        is_anonymous: $$id("anon").checked, tags, stake: +stake.value, flair,
      });
      if (Store.live) await Db.insertPost(p);   // wait for the write before navigating

      toast("Posted! " + stake.value + " Cred staked.", "good");
      location.href = "post.html?id=" + p.id;
    } catch (err) {
      submitBtn.disabled = false;
      const msg = { NO_CONTENT: "Need a body or image", NO_CRED: "You need at least 1 Cred to post", BAD_STAKE: "Invalid stake amount" }[err.message] || ("Couldn't post: " + (err.message || err));
      toast(msg, "bad");
    }
  };
});
