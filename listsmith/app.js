// ListSmith page wiring: form state, rendering, local storage, optional photo fill.
(function () {
  "use strict";
  const L = window.ListSmith;
  const $ = (id) => document.getElementById(id);
  const FIELDS = ["brand", "itemType", "style", "department", "size", "color", "price", "material", "condition", "flaws", "measurements", "keywords", "notes"];
  const STORE = { draft: "ls.draft", template: "ls.template", platforms: "ls.platforms", items: "ls.items", key: "ls.apiKey", model: "ls.model" };
  // Tried in order when the saved model name is missing or retired.
  const FALLBACK_MODELS = ["gemini-flash-latest", "gemini-3.6-flash", "gemini-3.5-flash-lite"];

  const load = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

  let photos = []; // { dataUrl, b64 }

  // --- setup ---
  const condSel = $("condition");
  condSel.innerHTML = '<option value=""></option>' + Object.entries(L.CONDITIONS).map(([k, c]) => `<option value="${k}">${c.label}</option>`).join("");

  const enabled = load(STORE.platforms, ["ebay", "poshmark", "mercari", "depop"]);
  $("platforms").innerHTML = Object.entries(L.PLATFORMS).map(([k, p]) =>
    `<label><input type="checkbox" value="${k}" ${enabled.includes(k) ? "checked" : ""}> ${p.name}</label>`).join("");

  $("template").value = load(STORE.template, L.DEFAULT_TEMPLATE);
  $("apiKey").value = load(STORE.key, "");
  $("model").value = load(STORE.model, "");
  setItem(load(STORE.draft, {}));

  function getItem() {
    const it = {};
    for (const f of FIELDS) it[f] = $(f).value;
    return it;
  }
  function setItem(it) {
    for (const f of FIELDS) $(f).value = it[f] || "";
  }
  function selectedPlatforms() {
    return [...document.querySelectorAll("#platforms input:checked")].map((i) => i.value);
  }

  // --- rendering ---
  function esc(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function render() {
    const item = getItem();
    save(STORE.draft, item);
    const out = $("outputs");
    if (!item.brand.trim() && !item.itemType.trim()) {
      out.innerHTML = '<div class="empty">Fill in a brand or item type to see your listings.</div>';
      return;
    }
    const keys = selectedPlatforms();
    if (!keys.length) { out.innerHTML = '<div class="empty">Pick at least one site.</div>'; return; }
    const res = L.buildAll(item, $("template").value, keys);
    out.innerHTML = keys.map((k) => {
      const r = res[k];
      const titleBlock = r.titleMax ? `
        <div class="field-head"><label>Title</label><span><span class="count" data-max="${r.titleMax}"></span> <button class="copy" data-copy="t-${k}">Copy</button></span></div>
        <input type="text" id="t-${k}" value="${esc(r.title)}">` : `<div class="hint">No title field. The first line of the description is what buyers see in search.</div>`;
      return `<div class="out">
        <div class="out-head"><h3>${esc(r.name)}</h3><span><button class="copy" data-copyall="${k}">Copy all</button> ${r.condition ? `<span class="pill">${esc(r.condition)}</span>` : ""} ${r.price ? `<span class="pill">$${esc(r.price)}</span>` : ""}</span></div>
        ${titleBlock}
        <div class="field-head"><label>Description</label><span><span class="count" data-max="${r.descMax}"></span> <button class="copy" data-copy="d-${k}">Copy</button></span></div>
        <textarea id="d-${k}" rows="9">${esc(r.description)}</textarea>
      </div>`;
    }).join("");
    out.querySelectorAll("input,textarea").forEach(updateCount);
  }

  function updateCount(el) {
    const c = el.previousElementSibling && el.previousElementSibling.querySelector(".count");
    if (!c) return;
    const max = +c.dataset.max;
    c.textContent = `${el.value.length}/${max}`;
    c.classList.toggle("over", el.value.length > max);
  }

  // --- events ---
  FIELDS.forEach((f) => $(f).addEventListener("input", render));
  $("platforms").addEventListener("change", () => { save(STORE.platforms, selectedPlatforms()); render(); });
  $("template").addEventListener("input", () => { save(STORE.template, $("template").value); render(); });
  $("resetTemplate").addEventListener("click", () => { $("template").value = L.DEFAULT_TEMPLATE; save(STORE.template, L.DEFAULT_TEMPLATE); render(); });
  $("apiKey").addEventListener("input", () => { save(STORE.key, $("apiKey").value.trim()); updateAiButton(); });
  $("model").addEventListener("input", () => save(STORE.model, $("model").value.trim()));

  $("outputs").addEventListener("input", (e) => updateCount(e.target));
  $("outputs").addEventListener("click", async (e) => {
    const b = e.target.closest("button.copy");
    if (!b) return;
    let text;
    if (b.dataset.copyall) {
      const k = b.dataset.copyall, t = $("t-" + k);
      text = (t ? t.value + "\n\n" : "") + $("d-" + k).value;
    } else text = $(b.dataset.copy).value;
    try { await navigator.clipboard.writeText(text); } catch (err) { /* clipboard blocked; seller can still select the text */ }
    b.textContent = "Copied"; b.classList.add("copied");
    setTimeout(() => { b.textContent = "Copy"; b.classList.remove("copied"); }, 1200);
  });

  $("newItem").addEventListener("click", () => { setItem({}); photos = []; $("thumbs").innerHTML = ""; $("photos").value = ""; updateAiButton(); render(); });

  // --- saved items ---
  function renderSaved() {
    const items = load(STORE.items, []);
    $("savedCount").textContent = items.length ? `(${items.length})` : "";
    $("savedList").innerHTML = items.length ? items.map((it, i) =>
      `<li><span>${esc([it.brand, it.style, it.itemType, it.size].filter(Boolean).join(" ") || "Untitled")}</span>
       <span><button class="copy" data-load="${i}">Open</button> <button class="copy" data-del="${i}">Delete</button></span></li>`).join("")
      : '<li><span class="hint">Nothing saved yet.</span></li>';
  }
  $("saveItem").addEventListener("click", () => {
    const items = load(STORE.items, []);
    items.unshift({ ...getItem(), savedAt: Date.now() });
    save(STORE.items, items.slice(0, 200));
    renderSaved();
    $("saveItem").textContent = "Saved"; setTimeout(() => ($("saveItem").textContent = "Save item"), 1200);
  });
  $("savedList").addEventListener("click", (e) => {
    const items = load(STORE.items, []);
    if (e.target.dataset.load != null) { setItem(items[+e.target.dataset.load]); render(); }
    if (e.target.dataset.del != null) { items.splice(+e.target.dataset.del, 1); save(STORE.items, items); renderSaved(); }
  });

  $("exportCsv").addEventListener("click", () => {
    const items = load(STORE.items, []);
    if (!items.length) { alertSaved(); return; }
    const csv = L.toCsv(items, $("template").value, selectedPlatforms());
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = "listsmith-" + new Date().toISOString().slice(0, 10) + ".csv";
    a.click(); URL.revokeObjectURL(url);
  });
  function alertSaved() { $("savedList").innerHTML = '<li><span class="hint">Save an item first, then export.</span></li>'; }

  // --- photos and AI fill ---
  function updateAiButton() {
    const hasKey = !!$("apiKey").value.trim();
    $("aiFill").disabled = !(hasKey && photos.length);
    $("aiHint").textContent = !hasKey
      ? "Add a free Google AI key under Settings to fill fields from photos. Photos of the brand tag and size tag work best."
      : photos.length ? "Fills only what the photos show. Check every field before you list." : "Add up to 4 photos, including the brand and size tags.";
  }

  // Shrinks photos to 1024px JPEG so requests stay small and fast.
  function shrink(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL("image/jpeg", 0.85);
        URL.revokeObjectURL(img.src);
        resolve({ dataUrl, b64: dataUrl.split(",")[1] });
      };
      img.onerror = () => reject(new Error("Could not read " + file.name));
      img.src = URL.createObjectURL(file);
    });
  }

  $("photos").addEventListener("change", async (e) => {
    $("aiErr").textContent = "";
    const files = [...e.target.files].slice(0, 4);
    try { photos = await Promise.all(files.map(shrink)); } catch (err) { $("aiErr").textContent = err.message; photos = []; }
    $("thumbs").innerHTML = photos.map((p) => `<img src="${p.dataUrl}" alt="">`).join("");
    updateAiButton();
  });

  async function callGemini(model, key) {
    const body = {
      contents: [{ parts: [{ text: L.AI_PROMPT }, ...photos.map((p) => ({ inline_data: { mime_type: "image/jpeg", data: p.b64 } }))] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
    };
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error((j.error && j.error.message) || "Request failed (" + r.status + ")"); e.status = r.status; throw e; }
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    return parts.map((p) => p.text || "").join("");
  }

  $("aiFill").addEventListener("click", async () => {
    const key = $("apiKey").value.trim();
    const chosen = $("model").value.trim();
    const models = chosen ? [chosen] : FALLBACK_MODELS;
    $("aiErr").textContent = "";
    $("aiFill").disabled = true; $("aiFill").textContent = "Reading photos...";
    try {
      let text, lastErr;
      for (const m of models) {
        try { text = await callGemini(m, key); break; }
        catch (err) { lastErr = err; if (err.status !== 404) throw err; }
      }
      if (text == null) throw lastErr;
      const fields = L.parseAiFields(text);
      // Only fill empty fields, so nothing the seller typed is overwritten.
      let filled = 0;
      for (const [k, v] of Object.entries(fields)) {
        if (!$(k).value.trim()) { $(k).value = v; filled++; }
      }
      $("aiHint").textContent = filled ? `Filled ${filled} field${filled > 1 ? "s" : ""}. Check them before you list.` : "Nothing new found in the photos. Try a clear shot of the tags.";
      render();
    } catch (err) {
      $("aiErr").textContent = err.message;
    } finally {
      $("aiFill").textContent = "Fill fields from photos";
      updateAiButton();
    }
  });

  renderSaved();
  updateAiButton();
  render();
})();
