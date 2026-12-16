// ListSmith core: turns one item's facts into a listing for each marketplace.
// Pure functions only, so the same file runs in the browser and in Node tests.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.ListSmith = factory();
})(this, function () {
  "use strict";

  // Limits from each site's own rules (eBay/Poshmark/Mercari 80-char titles,
  // Depop has no title and allows 5 hashtags, Vinted API: title 100 / desc 2000).
  const PLATFORMS = {
    ebay:     { name: "eBay",                 titleMax: 80,  descMax: 4000, hashtags: 0 },
    poshmark: { name: "Poshmark",             titleMax: 80,  descMax: 1500, hashtags: 0 },
    mercari:  { name: "Mercari",              titleMax: 80,  descMax: 1000, hashtags: 0 },
    depop:    { name: "Depop",                titleMax: 0,   descMax: 1000, hashtags: 5 },
    vinted:   { name: "Vinted",               titleMax: 100, descMax: 2000, hashtags: 0 },
    facebook: { name: "Facebook Marketplace", titleMax: 100, descMax: 3000, hashtags: 0 },
  };

  // How each site words the same condition grade.
  const CONDITIONS = {
    nwt:  { label: "New with tags",    ebay: "New with tags",    poshmark: "New With Tags", mercari: "New",       depop: "Brand new",             vinted: "New with tags",    facebook: "New" },
    nwot: { label: "New without tags", ebay: "New without tags", poshmark: "Like New",      mercari: "Like new",  depop: "Like new",              vinted: "New without tags", facebook: "Used - Like New" },
    euc:  { label: "Excellent used",   ebay: "Pre-owned - Excellent", poshmark: "Like New", mercari: "Like new",  depop: "Used - Excellent",      vinted: "Very good",        facebook: "Used - Like New" },
    guc:  { label: "Good used",        ebay: "Pre-owned - Good", poshmark: "Good",          mercari: "Good",      depop: "Used - Good",           vinted: "Good",             facebook: "Used - Good" },
    fair: { label: "Fair / flawed",    ebay: "Pre-owned - Fair", poshmark: "Fair",          mercari: "Fair",      depop: "Used - Fair",           vinted: "Satisfactory",     facebook: "Used - Fair" },
  };

  const DEFAULT_TEMPLATE = [
    "{{brand}} {{style}} {{itemType}}",
    "",
    "Size: {{size}}",
    "Color: {{color}}",
    "Material: {{material}}",
    "Condition: {{condition}}",
    "{{flaws}}",
    "",
    "Measurements (laid flat):",
    "{{measurements}}",
    "",
    "{{notes}}",
    "",
    "Ships fast. Bundle to save. Ask me anything!",
  ].join("\n");

  function clean(s) {
    return String(s == null ? "" : s).replace(/\s+/g, " ").trim();
  }

  // Joins tokens left to right, skipping any that would push past max.
  // Tokens are ordered by search value, so a dropped token is the least useful one that didn't fit.
  function packTokens(tokens, max) {
    let out = "";
    const seen = new Set();
    for (const raw of tokens) {
      const t = clean(raw);
      if (!t) continue;
      const key = t.toLowerCase();
      if (seen.has(key)) continue;
      const next = out ? out + " " + t : t;
      if (next.length <= max) {
        out = next;
        seen.add(key);
      }
    }
    return out;
  }

  function capitalizeWords(s) {
    return s.replace(/(^|[\s-])([a-z])/g, (_, a, b) => a + b.toUpperCase());
  }

  function splitKeywords(s) {
    return clean(s).split(/\s*,\s*/).filter(Boolean);
  }

  // Buyers search brand + item first, so those go first; extras fill leftover space.
  function buildTitle(item, platformKey) {
    const p = PLATFORMS[platformKey];
    if (!p || !p.titleMax) return "";
    const sizeTok = clean(item.size) ? (platformKey === "ebay" ? "Sz " : "Size ") + clean(item.size) : "";
    const newTok = item.condition === "nwt" ? "NWT" : item.condition === "nwot" ? "NWOT" : "";
    const tokens = [
      item.brand,
      newTok,
      item.department,
      item.style,
      item.itemType,
      sizeTok,
      item.color,
      item.material,
      ...splitKeywords(item.keywords).map(capitalizeWords),
    ];
    return packTokens(tokens, p.titleMax);
  }

  function slugTag(s) {
    const t = clean(s).toLowerCase().replace(/[^a-z0-9]+/g, "");
    return t ? "#" + t : "";
  }

  function buildHashtags(item, count) {
    if (!count) return "";
    // Vinted and Depop both discourage tagging brands that aren't the item's brand,
    // so tags come only from this item's own facts.
    const pool = [item.brand, item.style, item.itemType, item.color, ...splitKeywords(item.keywords), item.department];
    const tags = [];
    for (const s of pool) {
      const t = slugTag(s);
      if (t && t.length > 2 && !tags.includes(t)) tags.push(t);
      if (tags.length === count) break;
    }
    return tags.join(" ");
  }

  function conditionFor(item, platformKey) {
    const c = CONDITIONS[item.condition];
    return c ? c[platformKey] : clean(item.conditionText);
  }

  // Fills {{field}} placeholders line by line. A line whose placeholders are all
  // empty is dropped ("Color: " with no color), and a header ending in ":" is
  // dropped when the line under it is blank, so unused sections disappear.
  function fillTemplate(template, values) {
    const ph = /\{\{\s*(\w+)\s*\}\}/g;
    const val = (k) => (values[k] == null ? "" : String(values[k]));
    const lines = [];
    for (const line of String(template).split("\n")) {
      const keys = [...line.matchAll(ph)].map((m) => m[1]);
      if (keys.length && keys.every((k) => !val(k).trim())) continue;
      lines.push(line.replace(ph, (_, k) => val(k)).replace(/[ \t]{2,}/g, " ").trim());
    }
    const out = lines.filter((l, i) => !(/:$/.test(l) && !(lines[i + 1] || "").trim()));
    return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function truncateAtLine(text, max) {
    if (text.length <= max) return text;
    const cut = text.slice(0, max);
    const nl = cut.lastIndexOf("\n");
    return (nl > max * 0.6 ? cut.slice(0, nl) : cut).replace(/\s+$/, "");
  }

  function buildDescription(item, platformKey, template) {
    const p = PLATFORMS[platformKey];
    const flaws = clean(item.flaws);
    const values = {
      brand: clean(item.brand),
      style: clean(item.style),
      itemType: clean(item.itemType),
      department: clean(item.department),
      size: clean(item.size),
      color: clean(item.color),
      material: clean(item.material),
      condition: conditionFor(item, platformKey),
      flaws: flaws ? "Flaws: " + flaws : "",
      measurements: String(item.measurements || "").split("\n").map(clean).filter(Boolean).join("\n"),
      notes: String(item.notes || "").trim(),
      price: clean(item.price),
    };
    let body = fillTemplate(template || DEFAULT_TEMPLATE, values);
    // The heading line can be empty if brand/style/type are all blank.
    const tags = buildHashtags(item, p.hashtags);
    if (platformKey === "depop") {
      // Depop has no title field: the first line is what shows in search.
      const lead = packTokens([item.brand, item.style, item.itemType, item.size ? "size " + clean(item.size) : ""], 80);
      const first = body.split("\n")[0];
      if (lead && lead.toLowerCase().startsWith(first.toLowerCase())) body = lead + body.slice(first.length);
      else if (lead) body = lead + "\n\n" + body;
    }
    const room = tags ? p.descMax - tags.length - 2 : p.descMax;
    body = truncateAtLine(body, room);
    return tags ? body + "\n\n" + tags : body;
  }

  function buildAll(item, template, platformKeys) {
    const keys = platformKeys && platformKeys.length ? platformKeys : Object.keys(PLATFORMS);
    const out = {};
    for (const k of keys) {
      const title = buildTitle(item, k);
      const description = buildDescription(item, k, template);
      out[k] = {
        name: PLATFORMS[k].name,
        title,
        titleMax: PLATFORMS[k].titleMax,
        description,
        descMax: PLATFORMS[k].descMax,
        condition: conditionFor(item, k),
        price: clean(item.price),
      };
    }
    return out;
  }

  // Prompt for the optional photo step. It asks only for facts visible in the
  // photos, so the seller's own words (template) still write the listing.
  const AI_FIELDS = ["brand", "itemType", "department", "style", "size", "color", "material", "condition", "flaws", "keywords"];
  const AI_PROMPT =
    "You help a clothing and goods reseller fill in a listing form from photos. " +
    "Return JSON with these string keys: " + AI_FIELDS.join(", ") + ". " +
    "Rules: only state what the photos show (tags, labels, logos, visible damage). " +
    "Use an empty string for anything you cannot see; never guess a size or brand. " +
    "condition must be one of nwt, nwot, euc, guc, fair, or empty. " +
    "department is e.g. Women's, Men's, Kids, Unisex, or empty. " +
    "keywords is a comma-separated list of up to 6 search terms buyers would type (style names, era, pattern, fit). " +
    "flaws is a short plain list of visible flaws, or empty.";

  // Keeps only known fields from the model's reply, as trimmed strings.
  function parseAiFields(text) {
    let obj;
    try {
      const m = String(text).match(/\{[\s\S]*\}/);
      obj = JSON.parse(m ? m[0] : text);
    } catch (e) {
      throw new Error("The AI reply was not valid JSON.");
    }
    const out = {};
    for (const k of AI_FIELDS) {
      if (obj && obj[k] != null) {
        const v = Array.isArray(obj[k]) ? obj[k].join(", ") : String(obj[k]);
        if (clean(v)) out[k] = clean(v);
      }
    }
    if (out.condition && !CONDITIONS[out.condition.toLowerCase()]) delete out.condition;
    else if (out.condition) out.condition = out.condition.toLowerCase();
    return out;
  }

  // One row per saved item and site, so a seller can paste into a spreadsheet
  // or start a bulk upload. RFC 4180 quoting.
  function csvCell(v) {
    const s = String(v == null ? "" : v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCsv(items, template, platformKeys) {
    const head = ["site", "title", "description", "condition", "price", "brand", "item_type", "size", "color"];
    const rows = [head];
    for (const it of items) {
      const all = buildAll(it, template, platformKeys);
      for (const r of Object.values(all)) {
        rows.push([r.name, r.title, r.description, r.condition, r.price, it.brand, it.itemType, it.size, it.color]);
      }
    }
    return rows.map((r) => r.map(csvCell).join(",")).join("\r\n");
  }

  return { PLATFORMS, CONDITIONS, DEFAULT_TEMPLATE, AI_FIELDS, AI_PROMPT, buildTitle, buildDescription, buildHashtags, buildAll, toCsv, fillTemplate, packTokens, parseAiFields };
});
