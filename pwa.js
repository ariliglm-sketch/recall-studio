// Recall Studio app layer: install prompts, offline lesson downloads, offline notices.
// Loaded after the main script in index.html; it extends renderHome and renderListen.
(() => {
  const MEDIA = "rs-media-v1";
  const DISMISS_KEY = "recall-studio-install-dismissed";
  const isStandalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isAndroid = /android/i.test(navigator.userAgent);
  const isIOS = !isAndroid && (/iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  const abs = p => new URL(p, location.href).href;
  let installEvent = null;
  const busy = {}; // lesson number -> progress 0..1 while saving

  const css = document.createElement("style");
  css.textContent = `
  .appcard { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 18px 20px; display: grid; gap: 12px; }
  .appcard h3 { font-size: 22px; }
  .appcard p { color: var(--muted); font-size: 15px; max-width: 62ch; }
  .appcard.install { border-color: color-mix(in srgb, var(--gold) 55%, var(--line)); background: color-mix(in srgb, var(--gold-soft) 55%, var(--surface)); }
  .appcard .head { display: flex; justify-content: space-between; gap: 12px; align-items: start; }
  .appcard .x { background: none; border: 0; color: var(--muted); font-size: 22px; line-height: 1; padding: 2px 6px; }
  .steps { margin: 0; padding-left: 22px; display: grid; gap: 6px; font-size: 15px; }
  .steps b { color: var(--fg); }
  .share-ico { display: inline-block; vertical-align: -3px; }
  .dl-list { display: grid; gap: 8px; }
  .dl { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 12px; background: var(--sunken); }
  .dl b { font-weight: 600; }
  .dl small { display: block; color: var(--muted); font-size: 13px; }
  .dl .bar { height: 4px; border-radius: 4px; background: var(--line); overflow: hidden; margin-top: 6px; }
  .dl .bar i { display: block; height: 100%; background: var(--gold); }
  .ok { color: var(--good); font-weight: 600; }
  .offline-pill { font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; background: var(--gold); color: #1a1408; border-radius: 999px; padding: 3px 10px; }
  .offline-note { border-radius: 14px; padding: 12px 14px; background: var(--gold-soft); font-size: 15px; }`;
  document.head.appendChild(css);

  /* ---------- Service worker ---------- */
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    let hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register("sw.js").catch(() => {});
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) toast("Recall Studio was updated"); hadController = true; });
  }
  navigator.storage?.persist?.().catch(() => {});

  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvent = e; if (!ui.lesson) paintHomeExtras(); });
  window.addEventListener("appinstalled", () => { installEvent = null; toast("Recall Studio is installed"); if (!ui.lesson) paintHomeExtras(); });
  window.addEventListener("online", () => { toast("You're back online"); markOffline(); });
  window.addEventListener("offline", () => { toast("You're offline. Saved lessons still play."); markOffline(); });

  /* ---------- Offline lesson audio ---------- */
  async function savedSet() {
    const out = {};
    if (!("caches" in window) || !COURSE) return out;
    const c = await caches.open(MEDIA);
    // Drop saved audio from older versions of the lessons (files that were since replaced).
    const current = new Set(COURSE.lessons.map(L => abs(L.audio)));
    await Promise.all((await c.keys()).filter(r => !current.has(r.url)).map(r => c.delete(r)));
    await Promise.all(COURSE.lessons.map(async L => { if (await c.match(abs(L.audio))) out[L.number] = true; }));
    return out;
  }
  async function saveLesson(L) {
    if (busy[L.number] != null) return;
    if (!navigator.onLine) { toast("Connect to the internet to save this lesson"); return; }
    busy[L.number] = 0; refresh();
    try {
      const res = await fetch(L.audio, { cache: "no-store" });
      if (!res.ok || !res.body) throw new Error("HTTP " + res.status);
      const total = +res.headers.get("Content-Length") || 0, type = res.headers.get("Content-Type") || "audio/mpeg";
      const reader = res.body.getReader(), chunks = []; let got = 0, last = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        chunks.push(value); got += value.length;
        if (total && Date.now() - last > 250) { busy[L.number] = got / total; last = Date.now(); refresh(true); }
      }
      const blob = new Blob(chunks, { type });
      const c = await caches.open(MEDIA);
      await c.put(abs(L.audio), new Response(blob, { headers: { "Content-Type": type, "Content-Length": String(blob.size) } }));
      toast(`Lesson ${L.number} saved for offline`);
    } catch (e) {
      toast(e && e.name === "QuotaExceededError" ? "Not enough space on this device to save the lesson" : "Couldn't save the lesson. Check your connection and try again.");
    } finally { delete busy[L.number]; refresh(); }
  }
  async function removeLesson(L) {
    const c = await caches.open(MEDIA); await c.delete(abs(L.audio));
    toast(`Lesson ${L.number} removed from this device`); refresh();
  }
  async function saveAll() { for (const L of COURSE.lessons) { const s = await savedSet(); if (!s[L.number]) await saveLesson(L); } }

  let refreshQueued = false;
  function refresh(progressOnly) {
    if (refreshQueued) return; refreshQueued = true;
    requestAnimationFrame(() => { refreshQueued = false;
      if (!ui.lesson) paintOfflineCard(); else if (ui.tab === "listen") paintListenOffline(); });
  }

  /* ---------- Home additions ---------- */
  function installCardHTML() {
    if (isStandalone()) return "";
    try { if (localStorage.getItem(DISMISS_KEY)) return ""; } catch (e) {}
    const share = `<svg class="share-ico" width="16" height="18" viewBox="0 0 16 18" aria-hidden="true"><path d="M8 1v11M4 5l4-4 4 4M2 9v7h12V9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    let how;
    if (installEvent) how = `<div class="row"><button class="btn primary" data-pwa="install">Install Recall Studio</button></div>`;
    else if (isIOS) how = `<ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button ${share} at the bottom of the screen.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>`;
    else if (isAndroid) how = `<ol class="steps"><li>Open this page in <b>Chrome</b>.</li><li>Tap the <b>⋮</b> menu at the top right.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>`;
    else how = `<p>On a phone, open this page and use <b>Add to Home Screen</b> (iPhone, Safari) or <b>Install app</b> (Android, Chrome). On a computer, look for the install icon in the address bar.</p>`;
    return `<div class="appcard install" id="pwa-install"><div class="head"><div><span class="eyebrow" style="color:var(--gold)">Get the app</span><h3>Install Recall Studio on your phone</h3></div>
      <button class="x" data-pwa="dismiss" aria-label="Hide this card">×</button></div>
      <p>It gets its own icon, opens full screen, and works without internet once you save the lessons.</p>${how}</div>`;
  }
  function paintHomeExtras() {
    const view = document.getElementById("view"); if (!view || ui.lesson) return;
    let box = document.getElementById("pwa-home");
    if (!box) { box = document.createElement("div"); box.id = "pwa-home"; box.style.cssText = "display:grid;gap:16px"; view.prepend(box); }
    box.innerHTML = installCardHTML() + `<div class="appcard" id="pwa-offline"></div>`;
    paintOfflineCard();
  }
  async function paintOfflineCard() {
    const el = document.getElementById("pwa-offline"); if (!el || !COURSE) return;
    if (!("caches" in window)) { el.remove(); return; }
    const saved = await savedSet(), n = Object.keys(saved).length, all = COURSE.lessons.length;
    el.innerHTML = `<div class="head"><div><span class="eyebrow" style="color:var(--accent)">Offline listening</span>
        <h3>${n === all ? "All lessons are saved on this device" : n ? `${n} of ${all} lessons saved on this device` : "Save lessons to listen without internet"}</h3></div>
        ${navigator.onLine ? "" : `<span class="offline-pill">Offline</span>`}</div>
      <p>Each lesson's audio is about 15 MB. Saved lessons play anywhere, even with no signal. Flashcards, quizzes and notes always work offline.</p>
      <div class="dl-list">${COURSE.lessons.map(L => {
        const p = busy[L.number];
        return `<div class="dl"><div><b>Lesson ${L.number}: ${esc(L.title)}</b>
          <small>${p != null ? `Saving… ${Math.round(p*100)}%` : saved[L.number] ? `<span class="ok">✓ Saved on this device</span>` : "Not saved"}</small>
          ${p != null ? `<div class="bar"><i style="width:${Math.round(p*100)}%"></i></div>` : ""}</div>
          ${p != null ? "" : saved[L.number] ? `<button class="btn small" data-pwa="remove" data-n="${L.number}">Remove</button>` : `<button class="btn small" data-pwa="save" data-n="${L.number}">Save</button>`}</div>`; }).join("")}</div>
      ${n < all ? `<div class="row"><button class="btn primary small" data-pwa="saveall">Save all lessons (about 62 MB)</button></div>` : ""}`;
  }

  /* ---------- Listen tab addition ---------- */
  async function paintListenOffline() {
    const pane = document.querySelector("#pane .listen"); if (!pane || !("caches" in window)) return;
    let el = document.getElementById("pwa-listen");
    if (!el) { el = document.createElement("div"); el.id = "pwa-listen"; pane.children[1]?.after(el); }
    const L = lessonOf(ui.lesson), saved = (await savedSet())[L.number], p = busy[L.number];
    el.innerHTML = `<div class="dl"><div><b>${saved ? "Saved for offline listening" : "Listen without internet"}</b>
        <small>${p != null ? `Saving… ${Math.round(p*100)}%` : saved ? `<span class="ok">✓ This lesson's audio is on this device</span>` : "Save this lesson's audio (about 15 MB) to play it with no signal."}</small>
        ${p != null ? `<div class="bar"><i style="width:${Math.round(p*100)}%"></i></div>` : ""}</div>
        ${p != null ? "" : saved ? `<button class="btn small" data-pwa="remove" data-n="${L.number}">Remove</button>` : `<button class="btn small primary" data-pwa="save" data-n="${L.number}">Save</button>`}</div>
      ${!navigator.onLine && !saved ? `<p class="offline-note" style="margin-top:8px">You're offline and this lesson isn't saved, so the audio can't play right now. The key ideas, flashcards, quiz and reflection questions still work.</p>` : ""}`;
  }
  function markOffline() { if (ui.lesson && ui.tab === "listen") paintListenOffline(); else if (!ui.lesson) paintOfflineCard(); }

  /* ---------- Hook into the app ---------- */
  const baseHome = renderHome;
  renderHome = function () { baseHome(); paintHomeExtras(); };
  const baseListen = renderListen;
  renderListen = function () { baseListen(); paintListenOffline(); };

  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-pwa]"); if (!b) return;
    const act = b.dataset.pwa, L = b.dataset.n ? lessonOf(+b.dataset.n) : null;
    if (act === "install" && installEvent) { installEvent.prompt(); const r = await installEvent.userChoice.catch(() => null); if (r?.outcome === "accepted") installEvent = null; paintHomeExtras(); }
    else if (act === "dismiss") { try { localStorage.setItem(DISMISS_KEY, "1"); } catch (err) {} document.getElementById("pwa-install")?.remove(); }
    else if (act === "save" && L) saveLesson(L);
    else if (act === "remove" && L) removeLesson(L);
    else if (act === "saveall") saveAll();
  });
})();
