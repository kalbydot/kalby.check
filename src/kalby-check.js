/*!
 * Kalby Check v1.0.0 — the no-server Article 50 checker.
 * https://github.com/kalbydot/kalby.check   MIT licence, see LICENSE
 *
 * Runs entirely in the site owner's own browser, on their own site. Nothing is
 * sent anywhere unless they press "share result". There is no backend, so there
 * is no SSRF surface, no evidence store, no retention schedule and no scanning
 * of anyone else's website.
 *
 * The honest limitation, stated up front because it decides what this can and
 * cannot claim: hosted chat widgets (Intercom, Zendesk, Tidio, Crisp, HubSpot…)
 * render inside a CROSS-ORIGIN iframe. Same-origin policy means this script
 * cannot read their text — no amount of cleverness changes that, it is the
 * browser's security model working correctly. For those, the tool identifies
 * the vendor and hands the judgement to the person, who can simply look.
 */
(function () {
  "use strict";
  var VERSION = "1.0.0";
  var ID = "kalby-check-panel";
  var DISCLOSE_SRC = "https://cdn.jsdelivr.net/gh/kalbydot/kalby.disclose@1.0.0/src/kalby-disclose.js";
  var DISCLOSE_GUIDE = "https://kalbydot.github.io/kalby.disclose/";
  if (document.getElementById(ID)) { document.getElementById(ID).remove(); return; }

  /* ---------- disclosure phrasings, 24 EU languages ---------- */
  var STRONG = [
    "artificial intelligence","ai assistant","ai agent","ai system","i am an ai","i'm an ai",
    "automated assistant","chatbot","kunstmatige intelligentie","ai-assistent","ai-systeem",
    "künstliche intelligenz","kunstliche intelligenz","ki-assistent","ki-system",
    "intelligence artificielle","agent conversationnel","inteligencia artificial",
    "intelligenza artificiale","inteligência artificial","sztuczna inteligencja",
    "sztucznej inteligencji","artificiell intelligens","kunstig intelligens","tekoäly",
    "umělá inteligence","umělou inteligencí","umelá inteligencia","umetna inteligenca",
    "umjetna inteligencija","mesterséges intelligencia","inteligență artificială",
    "inteligenta artificiala","tehisintellekt","dirbtinis intelektas","dirbtinio intelekto",
    "mākslīgais intelekts","mākslīgā intelekta","intleacht shaorga","intelliġenza artifiċjali",
    "τεχνητή νοημοσύνη","τεχνητής νοημοσύνης","изкуствен интелект"
  ];
  var WEAK = [
    "virtual assistant","digital assistant","virtuele assistent","digitale assistent",
    "assistant virtuel","asistente virtual","assistente virtuale","virtueller assistent",
    "digitaler assistent","wirtualny asystent","virtuel assistent","virtuell assistent",
    "virtuaalinen avustaja","asistent virtual","virtuális asszisztens","powered by ai",
    "ai-powered","ai powered"
  ];

  /* ---------- vendor fingerprints ---------- */
  var VENDORS = [
    { n: "Intercom",  re: /widget\.intercom\.io|js\.intercomcdn\.com/i, hosted: true },
    { n: "Zendesk",   re: /static\.zdassets\.com|widget\.zendesk\.com/i, hosted: true },
    { n: "Tidio",     re: /code\.tidio\.co|tidiochat\.com/i,            hosted: true },
    { n: "Crisp",     re: /client\.crisp\.chat/i,                       hosted: true },
    { n: "HubSpot",   re: /js\.hs-scripts\.com|js\.usemessages\.com/i,  hosted: true },
    { n: "Drift",     re: /js\.driftt\.com|js\.driftcdn\.com/i,         hosted: true },
    { n: "LiveChat",  re: /cdn\.livechatinc\.com/i,                     hosted: true },
    { n: "Tawk.to",   re: /embed\.tawk\.to/i,                           hosted: true },
    { n: "Botpress",  re: /cdn\.botpress\.cloud/i,                      hosted: true, ai: true },
    { n: "Voiceflow", re: /cdn\.voiceflow\.com/i,                       hosted: true, ai: true },
    { n: "Chatbase",  re: /chatbase\.co/i,                              hosted: true, ai: true },
    { n: "Kalby Disclose", re: /kalby[-.]disclose|disclose(\.min)?\.js|cdn\.kalby\.eu/i, hosted: false, kalby: true }
  ];

  function resources() {
    var urls = [];
    try {
      (performance.getEntriesByType("resource") || []).forEach(function (e) { urls.push(e.name); });
    } catch (e) {}
    [].forEach.call(document.scripts, function (s) { if (s.src) urls.push(s.src); });
    [].forEach.call(document.querySelectorAll("iframe[src]"), function (f) { urls.push(f.src); });
    return urls.join("\n");
  }

  function findVendors() {
    var blob = resources(), hits = [];
    VENDORS.forEach(function (v) { if (v.re.test(blob)) hits.push(v); });
    return hits;
  }

  /* ---------- readable (same-origin) widget text ---------- */
  function sameOriginText() {
    var out = [], seen = {};
    var sels = ["[class*='chat' i]", "[id*='chat' i]", "[class*='messenger' i]",
                "[role='dialog'][aria-label*='chat' i]", "[class*='bot' i]"];
    sels.forEach(function (sel) {
      var els;
      try { els = document.querySelectorAll(sel); } catch (e) { return; }
      [].forEach.call(els, function (el) {
        if (el.closest && el.closest("#" + ID)) return;
        var t = (el.innerText || "").trim();
        if (t && t.length > 8 && t.length < 1200 && !seen[t]) { seen[t] = 1; out.push(t); }
      });
    });
    // same-origin iframes only; cross-origin access throws and is skipped
    [].forEach.call(document.querySelectorAll("iframe"), function (f) {
      try {
        var d = f.contentDocument;
        if (!d) return;
        var t = (d.body.innerText || "").trim();
        if (t && !seen[t]) { seen[t] = 1; out.push(t); }
      } catch (e) { /* cross-origin: expected, not an error */ }
    });
    return out.join("\n---\n").slice(0, 4000);
  }

  function crossOriginWidgetFrames() {
    var n = 0;
    [].forEach.call(document.querySelectorAll("iframe"), function (f) {
      try { if (f.contentDocument) return; } catch (e) {}
      if (/chat|messenger|widget|intercom|zendesk|tidio|crisp|drift|tawk|hubspot/i.test(
            (f.src || "") + " " + (f.title || "") + " " + (f.id || ""))) n++;
    });
    return n;
  }

  function classify(text) {
    var low = (text || "").toLowerCase();
    var strong = STRONG.filter(function (s) { return low.indexOf(s) > -1; })[0];
    var weak = WEAK.filter(function (s) { return low.indexOf(s) > -1; })[0];
    if (strong) return { v: "yes", q: strong };
    if (weak) return { v: "borderline", q: weak };
    return { v: "no", q: "" };
  }

  /* ---------- provenance: images declaring themselves AI-generated ---------- */
  function countMarkedImages() {
    return document.querySelectorAll("[data-ai-generated]").length;
  }

  /* ---------- UI ---------- */
  // kalby. identity: ink on paper, one red, square corners. Dark follows the
  // visitor's system preference because the panel sits over their own site.
  var DARK = false;
  try { DARK = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches); } catch (e) {}
  var INK = DARK ? "#f9f9f8" : "#181818", PAPER = DARK ? "#181818" : "#f9f9f8",
      GRAPHITE = DARK ? "#c8c8c4" : "#2e2f2f", MUTED = DARK ? "#8f8f8a" : "#706f6b",
      LINE = DARK ? "rgba(249,249,248,.16)" : "rgba(24,24,24,.14)", RED = "#db3846";
  var FONT = "Work Sans,Helvetica Neue,Arial,system-ui,sans-serif"; // unquoted on purpose: it is used inside single-quoted style attributes
  var MONO = "ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
  var css = "all:initial;position:fixed;top:16px;right:16px;z-index:2147483647;width:400px;" +
    "max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);overflow:auto;" +
    "font:14px/1.55 " + FONT + ";color:" + INK + ";background:" + PAPER + ";" +
    "border:1px solid " + LINE + ";box-shadow:0 12px 40px rgba(0,0,0,.28);padding:18px 20px;";

  function el(tag, style, html) {
    var e = document.createElement(tag);
    if (style) e.setAttribute("style", style);
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function render(state) {
    var old = document.getElementById(ID);
    if (old) old.remove();
    var p = el("div", css);
    p.id = ID;

    // One accent only: red marks a problem or a caveat, ink marks a pass. The
    // verdict is carried by the heading text, never by colour alone.
    var bar = (state.tone === "ok") ? INK : (state.tone === "info") ? MUTED : RED;

    p.appendChild(el("div", "display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px;",
      "<span style='font:800 15px/1 " + FONT + ";letter-spacing:-.03em;color:" + INK + "'>kalby<span style='color:" + RED + "'>.</span>check</span>" +
      "<span style='font:700 10px/1 " + FONT + ";letter-spacing:.18em;text-transform:uppercase;color:" + MUTED + "'>article 50</span>"));
    p.appendChild(el("div",
      "border-left:3px solid " + bar + ";padding:2px 0 2px 14px;margin-bottom:14px;",
      "<div style='font:700 16px/1.25 " + FONT + ";letter-spacing:-.015em;color:" + INK + ";margin-bottom:5px'>" + esc(state.head) + "</div>" +
      "<div style='font-size:13.5px;color:" + GRAPHITE + "'>" + state.body + "</div>"));

    if (state.rows && state.rows.length) {
      var t = "<table style='width:100%;border-collapse:collapse;font-size:13px'>";
      state.rows.forEach(function (r) {
        t += "<tr><td style='padding:7px 10px 7px 0;color:" + MUTED + ";vertical-align:top;border-bottom:1px solid " + LINE + "'>" + esc(r[0]) +
             "</td><td style='padding:7px 0;font-weight:700;color:" + INK + ";border-bottom:1px solid " + LINE + "'>" + esc(r[1]) + "</td></tr>";
      });
      p.appendChild(el("div", "margin-bottom:12px", t + "</table>"));
    }

    if (state.quote) {
      p.appendChild(el("div",
        "border-left:2px solid " + LINE + ";padding:4px 0 4px 12px;margin:0 0 14px;" +
        "font-size:13px;color:" + MUTED + ";white-space:pre-wrap;max-height:120px;overflow:auto;",
        esc(state.quote.slice(0, 400))));
    }

    if (state.fix) {
      p.appendChild(el("div",
        "border:1px solid " + LINE + ";padding:12px 14px;margin-bottom:12px;font-size:13px",
        "<div style='font:700 10px/1 " + FONT + ";letter-spacing:.16em;text-transform:uppercase;color:" + RED + ";margin-bottom:8px'>The free fix</div>" +
        "<code style='display:block;background:" + (DARK ? "#0e0e0e" : "#181818") + ";color:#f2f2f0;padding:10px 12px;" +
        "font:11.5px/1.6 " + MONO + ";overflow-x:auto;white-space:pre'>" +
        "&lt;script src=\"" + DISCLOSE_SRC + "\"\n        data-mode=\"both\" data-lang=\"auto\"&gt;&lt;/script&gt;</code>" +
        "<a href='" + DISCLOSE_GUIDE + "' target='_blank' rel='noopener' " +
        "style='color:" + INK + ";font-size:12.5px;font-weight:700;display:inline-block;margin-top:9px'>Demo &amp; install guide &rarr;</a>"));
    }

    var foot = el("div", "display:flex;gap:8px;margin-top:4px;flex-wrap:wrap");
    var close = el("button",
      "font:700 12px " + FONT + ";letter-spacing:.03em;padding:8px 14px;border:1.5px solid " + LINE + ";" +
      "background:transparent;color:" + INK + ";cursor:pointer", "Close");
    close.onclick = function () { p.remove(); };
    foot.appendChild(close);

    if (state.share) {
      var share = el("button",
        "font:700 12px " + FONT + ";letter-spacing:.03em;padding:8px 14px;border:1.5px solid " + INK + ";" +
        "background:" + INK + ";color:" + PAPER + ";cursor:pointer", "Copy result");
      share.onclick = function () {
        var payload = JSON.stringify(state.share, null, 1);
        try {
          navigator.clipboard.writeText(payload);
          share.textContent = "Copied";
        } catch (e) {
          share.textContent = "Clipboard blocked";
        }
      };
      foot.appendChild(share);
    }
    p.appendChild(foot);
    p.appendChild(el("div", "margin-top:12px;font-size:11.5px;color:" + MUTED + ";line-height:1.45",
      "Runs only in your browser on this page. Nothing is sent anywhere. " +
      "Not legal advice — Article 50 does not require a notice where the situation " +
      "is already obvious to a reasonably well-informed person."));
    document.body.appendChild(p);
  }

  /* ---------- run ---------- */
  var vendors = findVendors();
  // The definitive Disclose check: the widget defines window.KalbyDisclose in
  // this same page context. Resource-URL matching stays as a fallback for a
  // tag that failed to execute, but the object is the real signal - it works
  // however the file is named or bundled.
  if (typeof window.KalbyDisclose === "object" &&
      !vendors.some(function (v) { return v.kalby; })) {
    vendors.push({ n: "Kalby Disclose", hosted: false, kalby: true });
  }
  var kalby = vendors.filter(function (v) { return v.kalby; })[0];
  var hosted = vendors.filter(function (v) { return v.hosted; });
  var names = vendors.map(function (v) { return v.n; }).join(", ") || "none detected";
  var marked = countMarkedImages();

  function finish() {
    var text = sameOriginText();
    var xo = crossOriginWidgetFrames();
    var res = classify(text);
    var rows = [["Chat vendor", names],
                ["AI-marked content", marked ? marked + " element(s)" : "none"]];
    var share = { url: location.href, vendors: names, readable: !!text,
                  crossOriginFrames: xo, verdict: res.v, evidence: res.q,
                  greeting: text.slice(0, 500), checkedAt: new Date().toISOString(),
                  tool: "kalby.check " + VERSION };

    if (kalby) {
      var v = (typeof window.KalbyDisclose === "object" && window.KalbyDisclose.version)
        ? " (v" + window.KalbyDisclose.version + ")" : "";
      return render({ tone: "ok", head: "Kalby Disclose is installed" + v,
        body: "The widget is present, so the notice is being shown in the visitor's language. Nothing to do.",
        rows: rows, share: share });
    }
    // Order matters: a sealed cross-origin widget IS a widget. Checking
    // "no vendor and no text" first would misreport every Intercom and
    // Zendesk installation on the web as having no chat at all.
    if (!text && (xo || hosted.length)) {
      return render({ tone: "warn", head: "Widget found, but its text is sealed off",
        body: "Your widget runs in a cross-origin frame, so this tool cannot read it — " +
              "that is your browser's security model doing its job, not a bug. " +
              "<b>Open the chat yourself and read the first message.</b> If it does not say " +
              "you are talking to an AI, and the assistant is automated, you need a notice.",
        rows: rows.concat([["Sealed frames", xo || hosted.length]]), fix: true, share: share });
    }
    if (!vendors.length && !text && !xo) {
      return render({ tone: "info", head: "No chat widget found on this page",
        body: "If your assistant lives on another page or loads only for signed-in users, " +
              "open that page and run the check there.",
        rows: rows, fix: false, share: share });
    }
    if (res.v === "yes") {
      return render({ tone: "ok", head: "Disclosure found",
        body: "The widget states that visitors are interacting with an AI system before " +
              "they type. That is what Article 50(1) asks for.",
        rows: rows, quote: res.q, share: share });
    }
    if (res.v === "borderline") {
      return render({ tone: "warn", head: "Unclear disclosure",
        body: "Found &ldquo;<b>" + esc(res.q) + "</b>&rdquo;. Naming a product is not the same " +
              "as telling someone they are talking to an AI system.",
        rows: rows, quote: text, fix: true, share: share });
    }
    return render({ tone: "bad", head: "No disclosure found",
      body: "A widget is present and the text it shows contains no statement that a visitor " +
            "is talking to an AI. If a person answers these chats, Article 50(1) does not " +
            "apply and there is nothing to fix.",
      rows: rows, quote: text, fix: true, share: share });
  }

  // Try to reveal an unsolicited greeting first, the same way a visitor would.
  var launcher = document.querySelector(
    "[aria-label*='chat' i][role='button'], button[class*='chat' i], [class*='launcher' i]");
  if (launcher && hosted.length === 0) {
    try { launcher.click(); } catch (e) {}
    render({ tone: "info", head: "Opening your chat widget…", body: "One moment." });
    setTimeout(finish, 1400);
  } else {
    finish();
  }
})();
