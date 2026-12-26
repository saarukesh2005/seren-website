/* "See inside": a dessert opens to its cross-section, where SEREN's PDFs have one (SEREN_CUTS in menu.js).
   On the website the picture opens on the spot: point at it with a mouse, or press it (or its button) on a phone.
   In the lists (Today's menu, the phone menu) a press on the small picture opens it large in a sheet.
   The cut-open pictures are fetched only when somebody is about to look, so pages load and scroll as before. */
window.SEREN_INSIDE = (function () {
  "use strict";
  const CUTS = window.SEREN_CUTS || {};
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PICTURES = window.SEREN_PICTURES || {};
  const img = (name) => `img/${name}.webp`;
  const LABEL = ["See inside", "See it whole"];

  // the second picture and the button, to go right after the whole dessert's picture; its holder gets class="opens"
  function layer(name, sizes) {
    const cut = CUTS[name];
    if (!cut) return "";
    const [w, h, small] = PICTURES[cut] || [];
    return `<img class="alt" data-src="${img(cut)}"${small ? ` data-srcset="img/s-${cut}.webp ${small}w, ${img(cut)} ${w}w" sizes="${sizes}"` : ""}${w ? ` width="${w}" height="${h}"` : ""} alt="" decoding="async"><button type="button" class="look-in" aria-pressed="false">${LABEL[0]}</button>`;
  }

  // the picture is there and decoded before the dessert opens, so it never flashes empty
  function ready(box) {
    const alt = box.querySelector("img.alt");
    if (alt.dataset.src) {
      if (alt.dataset.srcset) alt.srcset = alt.dataset.srcset;
      alt.src = alt.dataset.src;
      delete alt.dataset.src;
    }
    return alt.decode().then(() => true, () => alt.complete && alt.naturalWidth > 0);
  }
  function set(box, open) {
    box.dataset.want = open ? "1" : "";
    const show = () => {
      if (!box.isConnected || (box.dataset.want === "1") !== open) return;
      box.classList.toggle("cut", open);
      const b = box.querySelector(".look-in");
      b.setAttribute("aria-pressed", String(open));
      b.textContent = LABEL[open ? 1 : 0];
    };
    if (open) ready(box).then((ok) => { if (ok) show(); }); else show();
  }

  /* ---------- on the spot ---------- */
  const boxOf = (e) => e.target.closest && e.target.closest(".opens");
  document.addEventListener("click", (e) => {
    const box = boxOf(e);
    if (box) {
      if (performance.now() - (box.hovered || -1e4) < 700) return; // pointing at it has just opened it: the click means the same
      clearTimeout(box.timer); box.touched = true; set(box, box.dataset.want !== "1");
      return;
    }
    const t = e.target.closest(".td-look");
    if (t) sheet(t.dataset);
  });
  document.addEventListener("pointerover", (e) => {
    const box = e.pointerType === "mouse" && boxOf(e);
    if (box && !box.contains(e.relatedTarget) && !box.dataset.stay) { box.hovered = performance.now(); set(box, true); }
  });
  document.addEventListener("pointerout", (e) => {
    const box = e.pointerType === "mouse" && boxOf(e);
    if (box && !box.contains(e.relatedTarget) && !box.dataset.stay) set(box, false);
  });

  // Illusory fruit and entremets: shown whole first, then they open by themselves once they are in view
  function reveal(box, wait) {
    if (!box || !box.querySelector("img.alt")) return;
    box.dataset.stay = "1"; // these stay as they are when the mouse leaves
    const seen = new IntersectionObserver((list) => {
      if (!list.some((x) => x.isIntersecting)) return;
      seen.disconnect();
      ready(box);
      box.timer = setTimeout(() => { if (!box.touched) set(box, true); }, reduce ? 0 : wait);
    }, { threshold: 0.6 });
    seen.observe(box);
  }

  /* ---------- the sheet, for the lists ---------- */
  // a small picture that can be pressed when there is something to see
  const thumb = (name, title, note, picture) => (CUTS[name]
    ? `<button type="button" class="td-look" data-name="${esc(name)}" data-title="${esc(title)}" data-note="${esc(note)}" aria-label="See inside ${esc(title)}">${picture}<i aria-hidden="true"></i></button>` : picture);
  let dialog;
  function sheet({ name, title, note }) {
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "look";
      document.body.append(dialog);
      dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest(".look-close")) dialog.close(); });
    }
    const small = (PICTURES[name] || [])[2];
    dialog.innerHTML = `<div class="look-card"><button type="button" class="look-close" aria-label="Close">×</button>
      <div class="opens look-pic"><img src="${img(small ? `s-${name}` : name)}" alt="${esc(title)}" decoding="async">${layer(name, "(max-width:480px) 80vw, 380px")}</div>
      <h2>${esc(title)}</h2>${note ? `<p>${esc(note)}</p>` : ""}</div>`;
    dialog.setAttribute("aria-label", title);
    dialog.showModal();
    reveal(dialog.querySelector(".opens"), 700);
  }
  return { layer, reveal, thumb, has: (name) => Boolean(CUTS[name]) };
})();
