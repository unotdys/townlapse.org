/* Townlapse identity (staging): optional Sign in, saved map settings, and the owner's "Edit this map" panel.
   Anonymous visitors see the site exactly as before, plus a small "Sign in" link. */
(function () {
  const API = "https://api.townlapse.org";   // the staging server rewrites this to itself
  const css = `
  .tl-id{position:fixed;top:calc(10px + env(safe-area-inset-top));right:14px;z-index:1300;display:flex;gap:8px;align-items:center;font:600 13px "Public Sans",system-ui,sans-serif}
  .tl-id a,.tl-id button{color:#F3EEE3;background:rgba(28,38,41,.92);border:1px solid #3A4A4F;border-radius:999px;padding:7px 13px;text-decoration:none;cursor:pointer;font:inherit}
  .tl-id a.me{background:#EBC55A;color:#1C2629;border-color:#EBC55A}
  .tl-edit-btn{position:fixed;left:14px;bottom:52px;z-index:1300;font:600 14px "Public Sans",system-ui,sans-serif;background:#EBC55A;color:#1C2629;border:0;border-radius:999px;padding:10px 16px;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.35)}
  .tl-panel{position:fixed;left:14px;bottom:100px;z-index:1300;width:min(340px,calc(100vw - 28px));background:#1C2629;color:#F3EEE3;border:1px solid #3A4A4F;border-radius:14px;padding:16px;font:14px/1.4 "Public Sans",system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.45)}
  .tl-panel h3{margin:0 0 10px;font:800 20px/1 "Big Shoulders Display",Impact,sans-serif;letter-spacing:.03em}
  .tl-panel label{display:block;margin:10px 0 4px;color:#B9B3A6;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:.04em}
  .tl-panel input[type=text],.tl-panel textarea{width:100%;background:#243135;color:#F3EEE3;border:1px solid #3A4A4F;border-radius:8px;padding:8px;font:inherit}
  .tl-panel input[type=range]{width:100%}
  .tl-row{display:flex;gap:8px;align-items:center;justify-content:space-between}
  .tl-panel .acts{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}
  .tl-panel button{font:600 13px inherit;border-radius:999px;padding:8px 14px;cursor:pointer;border:1px solid #3A4A4F;background:transparent;color:#F3EEE3}
  .tl-panel button.pri{background:#EBC55A;color:#1C2629;border-color:#EBC55A}
  .tl-msg{margin-top:8px;color:#8FD1A8;min-height:1.2em}
  .tl-who{color:#B9B3A6;font-size:12px;margin-top:6px}`;
  const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  const path = location.pathname;
  const slug = (path.match(/^\/([a-z0-9]+)\/?$/) || [])[1];
  const isTown = !!slug && typeof map !== "undefined" && map && map.setView;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  let ME = null;

  function applySettings(s) {
    if (!isTown || !s) return;
    try {
      if (typeof s.bearing === "number" && map.setBearing) {
        map.setBearing(-s.bearing);
        const n = document.querySelector("#north svg"); if (n) n.style.transform = `rotate(${-s.bearing}deg)`;
        document.querySelectorAll(".street.univ").forEach(e => e.style.display = "none");
      }
      if (typeof s.lat === "number" && typeof s.lng === "number") map.setView([s.lat, s.lng], typeof s.zoom === "number" ? s.zoom : map.getZoom(), {animate: false});
      else if (typeof s.zoom === "number") map.setZoom(s.zoom, {animate: false});
      if (typeof s.height === "number" && s.height < 100) { const m = document.getElementById("map"); m.style.height = s.height + "%"; map.invalidateSize(); }
      if (s.name) { const h = document.querySelector("header h1"); if (h) h.textContent = s.name; document.title = s.name + ", 1900 to today"; }
      if (s.description) { const md = document.querySelector('meta[name="description"]'); if (md) md.content = s.description; }
    } catch (e) { console.log("[townlapse] settings", e); }
  }

  function pill() {
    if (path.startsWith("/me")) return;
    const box = document.createElement("div"); box.className = "tl-id";
    if (ME && ME.signed_in) {
      box.innerHTML = `<a class="me" href="/me/">My Townlapse</a>`;
    } else {
      box.innerHTML = `<a href="${API}/auth/login?return=${encodeURIComponent(path)}" title="Optional. Sign in to get credit, manage your AIs and edit towns you own.">Sign in</a>`;
    }
    document.body.appendChild(box);
  }

  function editPanel(settings) {
    const btn = document.createElement("button"); btn.className = "tl-edit-btn"; btn.textContent = "Edit this map";
    document.body.appendChild(btn);
    let panel = null;
    btn.onclick = () => {
      if (panel) { panel.remove(); panel = null; return; }
      const norm = b => ((((+b) + 540) % 360) + 360) % 360 - 180;
      const cur = Object.assign({bearing: norm(-(map.getBearing ? map.getBearing() : 0)), zoom: map.getZoom(), height: 100}, settings || {});
      cur.bearing = norm(cur.bearing);
      const h1 = document.querySelector("header h1");
      panel = document.createElement("div"); panel.className = "tl-panel";
      panel.innerHTML = `<h3>Edit this map</h3>
        <label>Orientation</label><div class="tl-row"><input id="tl-b" type="range" min="-180" max="180" step="0.1" value="${(+cur.bearing).toFixed(1)}"><span id="tl-bv">${(+cur.bearing).toFixed(1)}°</span></div>
        <label>Size</label><div class="tl-row"><input id="tl-h" type="range" min="40" max="100" step="1" value="${cur.height}"><span id="tl-hv">${cur.height}%</span></div>
        <label>Centre and zoom</label><div class="tl-row"><span id="tl-cz" class="tl-who">${map.getCenter().lat.toFixed(5)}, ${map.getCenter().lng.toFixed(5)} · zoom ${map.getZoom().toFixed(1)}</span><button id="tl-use">Use this view</button></div>
        <label>Name</label><input id="tl-n" type="text" maxlength="80" value="${esc(cur.name || (h1 ? h1.textContent : ""))}">
        <label>Description</label><textarea id="tl-d" rows="2" maxlength="400">${esc(cur.description || (document.querySelector('meta[name="description"]') || {}).content || "")}</textarea>
        <div class="acts"><button class="pri" id="tl-save">Save</button><button id="tl-undo">Undo last change</button><button id="tl-x">Close</button></div>
        <div class="tl-msg" id="tl-msg"></div>
        <div class="tl-who">Signed in as ${esc(ME.person.name)} · town owner. Only owners can change this map.</div>`;
      document.body.appendChild(panel);
      const $ = id => panel.querySelector("#" + id);
      let view = {lat: map.getCenter().lat, lng: map.getCenter().lng, zoom: map.getZoom()};
      $("tl-b").oninput = e => { $("tl-bv").textContent = (+e.target.value).toFixed(1) + "°"; applySettings({bearing: +e.target.value}); };
      $("tl-h").oninput = e => { $("tl-hv").textContent = e.target.value + "%"; applySettings({height: +e.target.value}); if (+e.target.value === 100) { document.getElementById("map").style.height = ""; map.invalidateSize(); } };
      $("tl-use").onclick = () => { view = {lat: map.getCenter().lat, lng: map.getCenter().lng, zoom: map.getZoom()};
        $("tl-cz").textContent = `${view.lat.toFixed(5)}, ${view.lng.toFixed(5)} · zoom ${view.zoom.toFixed(1)}`; };
      $("tl-x").onclick = () => { panel.remove(); panel = null; };
      const send = async (url, body) => {
        const r = await fetch(API + url, {method: "POST", credentials: "include", headers: {"Content-Type": "application/json", "X-TL-CSRF": ME.csrf}, body: JSON.stringify(body)});
        const j = await r.json().catch(() => ({})); return [r.ok, j];
      };
      $("tl-save").onclick = async () => {
        const [ok, j] = await send(`/api/tl/towns/${slug}/settings`, {bearing: +$("tl-b").value, height: +$("tl-h").value, lat: view.lat, lng: view.lng, zoom: view.zoom, name: $("tl-n").value, description: $("tl-d").value});
        $("tl-msg").style.color = ok ? "#8FD1A8" : "#F2A3A3"; $("tl-msg").textContent = ok ? "Saved. Everyone now sees the map this way." : (j.error || "Couldn't save.");
        if (ok) { settings = j.settings; applySettings(settings); }
      };
      $("tl-undo").onclick = async () => {
        const [ok, j] = await send(`/api/tl/towns/${slug}/settings/undo`, {});
        $("tl-msg").style.color = ok ? "#8FD1A8" : "#F2A3A3"; $("tl-msg").textContent = ok ? "Undone." : (j.error || "Couldn't undo.");
        if (ok) { settings = j.settings; applySettings(settings); setTimeout(() => location.reload(), 600); }
      };
    };
  }

  async function init() {
    try { ME = await (await fetch(API + "/api/tl/me", {credentials: "include"})).json(); } catch (e) { ME = {signed_in: false}; }
    pill();
    if (!isTown) return;
    let s = {};
    try { s = (await (await fetch(API + `/api/tl/towns/${slug}/settings`)).json()).settings || {}; } catch (e) {}
    applySettings(s);
    if (ME && ME.signed_in && (ME.towns_owned || []).some(t => t.slug === slug)) editPanel(s);
  }
  init();
})();
