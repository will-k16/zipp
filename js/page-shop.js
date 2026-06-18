/* The Exchange — cosmetic shop */
Boot(function () {
  const main = scaffold("shop");
  const me = Store.me();

  const head = el("div","card pad");
  head.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px">
    <div><h1 style="margin:0;font-size:24px">The Exchange</h1>
      <p class="muted" style="margin:4px 0 0">Spend Cred on cosmetics. Purely aesthetic — no gameplay advantage.</p></div>
    <span class="cred-chip" style="font-size:16px;padding:10px 16px">${I.bolt}${Store.availableCred(me.id)} available</span>
  </div>`;
  main.appendChild(head);

  const grid = el("div","shop-grid"); grid.style.marginTop="18px";
  main.appendChild(grid);

  const swatch = (id) => {
    if (id === "uname_custom") { const c = me.uname_custom_color || '#5DA1F6'; return `<span style="font-weight:800;font-size:20px;color:${c}">${esc(me.username)}</span>`; }
    if (id.startsWith("uname_")) { const c={blue:'#2d7ff0',red:'#e2536b',purple:'#9b59e0',green:'#2bb673'}[id.split("_")[1]]; return `<span style="font-weight:800;font-size:20px;color:${c}">${esc(me.username)}</span>`; }
    if (id.startsWith("border_")) { const c={bronze:'var(--bronze)',silver:'var(--silver)',gold:'var(--gold)'}[id.split("_")[1]]; return `<span class="profile-avatar" style="width:56px;height:56px;font-size:22px;box-shadow:0 0 0 3px ${c}">${esc(me.username[0].toUpperCase())}</span>`; }
    if (id.startsWith("pborder_")) {
      const c = id === "pborder_custom"
        ? (me.pborder_custom_color || '#3a8ef0')
        : ({blue:'#3a8ef0',pink:'#ec4a8d',green:'#25b07a'}[id.split("_")[1]]);
      return `<span style="display:block;width:120px;max-width:100%;padding:9px 11px;border-radius:9px;background:var(--surface);border:2px solid ${c};box-shadow:0 0 0 1px ${c};font-size:11px;color:var(--muted);text-align:left;font-weight:700">your post<br><span style="font-weight:500">bordered like this</span></span>`;
    }
    if (id==="spark_badge") return `<span class="badge amber" style="font-size:13px">${I.spark} ${Store.sparksReceived(me.id)} sparks</span>`;
    if (id==="shroud_skin") return `<span style="font-size:38px;color:var(--primary)">${I.ghost}</span>`;
    if (id==="post_flair") return `<span class="flair" style="font-size:13px">YOUR FLAIR</span>`;
    if (id==="extended_bio") return `<span style="font-size:30px">📝</span>`;
    return I.shop;
  };

  function draw() {
    grid.innerHTML = "";
    Store.shopItems().forEach(item => {
      const owned = Store.owns(me.id, item.id);
      const card = el("div","card shop-item");
      const canAfford = Store.availableCred(me.id) >= item.cost;
      const isCustom = item.id === "uname_custom" || item.id === "pborder_custom";
      const customField = item.id === "pborder_custom" ? "pborder_custom_color" : "uname_custom_color";
      const customDefault = item.id === "pborder_custom" ? (me.pborder_custom_color || '#3a8ef0') : (me.uname_custom_color || '#5DA1F6');
      card.innerHTML = `
        <div class="preview">${swatch(item.id)}</div>
        <h4>${esc(item.name)}</h4>
        <p>${esc(item.desc)}</p>
        ${isCustom ? `<div style="margin-bottom:10px;display:flex;align-items:center;gap:8px">
          <input type="color" class="hexpick" value="${esc(customDefault)}" style="width:46px;height:34px;padding:2px;border:1px solid var(--border);border-radius:8px">
          <span class="muted" style="font-size:12.5px">${owned ? 'Change your color anytime — free' : 'Pick your color, then buy'}</span>
        </div>` : ""}
        <div style="display:flex;align-items:center;justify-content:space-between">
          <span class="price">${I.bolt}${item.cost}</span>
          ${owned
              ? (isCustom ? `<button class="btn sm setcolor">Update color</button>` : `<span class="badge green">${I.check} Owned</span>`)
              : `<button class="btn primary sm buy" ${canAfford?'':'disabled'}>${canAfford?'Buy':'Need more'}</button>`}
        </div>`;

      const buy = card.querySelector(".buy");
      if (buy) buy.onclick = () => {
        try {
          Store.buy(item.id);
          if (isCustom) Store.updateProfile({ [customField]: card.querySelector(".hexpick").value });
          refreshNavCred(); toast(`Bought ${item.name}!`, "good"); draw();
        }
        catch(e){ const m={OWNED:"Already owned",BROKE:"Not enough Cred"}[e.message]||"Couldn't buy"; toast(m,"bad"); }
      };
      const setColor = card.querySelector(".setcolor");
      if (setColor) setColor.onclick = () => {
        Store.updateProfile({ [customField]: card.querySelector(".hexpick").value });
        toast(item.id === "pborder_custom" ? "Post border color updated" : "Username color updated", "good"); draw();
      };
      grid.appendChild(card);
    });
  }
  draw();

  const note = el("p","muted center"); note.style.margin="20px 0";
  note.innerHTML = "Items are permanent and one-time per account. You can own several colors or borders — pick which is active anytime from your profile (Edit profile → Cosmetics).";
  main.appendChild(note);
});
