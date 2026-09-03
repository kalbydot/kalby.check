/*!
 * Kalby Disclose v1.0.0
 * EU AI Act Article 50 disclosure widget: chatbot interaction notices and
 * AI-generated / deepfake content labels, in the 24 official EU languages.
 *
 * Install (auto-init):
 *   <script src="https://cdn.kalby.eu/disclose.js"
 *           data-mode="both" data-lang="auto" data-theme="auto"
 *           data-label-style="hover"   // "hover" | "plain" | "brand"
 *           data-learn-more-url="https://example.com/ai-policy"><\/script>
 *
 * Mark AI-generated content anywhere in your HTML:
 *   <img src="hero.png" data-ai-generated>
 *   <video src="clip.mp4" data-ai-generated="deepfake" data-ai-overlay></video>
 *
 * JS API:
 *   KalbyDisclose.init(opts)      manual init / re-init
 *   KalbyDisclose.update(opts)    change options live (e.g. {lang:"fr"})
 *   KalbyDisclose.labelAll(root)  scan for [data-ai-generated] and label
 *   KalbyDisclose.label(el, type) label one element ("generated"|"deepfake")
 *   KalbyDisclose.dismiss()       dismiss the chat notice programmatically
 *   KalbyDisclose.getAuditLog()   timestamped record of notices shown
 *   KalbyDisclose.destroy()       remove everything the widget added
 *
 * NOTE: translations are machine-drafted and must be reviewed by native
 * speakers / counsel before production use. The icon is a placeholder —
 * swap in the standardised EU marking icon via opts.icon when adopted.
 */
(function (win, doc) {
  "use strict";
  if (win.KalbyDisclose) { return; }

  var VERSION = "1.0.0";
  var KEY_DISMISS = "kalbyDisclose.dismissed.v1";
  var KEY_AUDIT = "kalbyDisclose.audit.v1";

  /* ------------------------------------------------------------------ *
   * i18n — 24 official EU languages
   * chat: chatbot interaction notice (Art. 50(1))
   * gen:  short label for AI-generated content (Art. 50(2))
   * deepfake: disclosure sentence for deepfakes (Art. 50(4))
   * ok: dismiss button   more: learn-more link
   * ------------------------------------------------------------------ */
  var STRINGS = {
    bg: { chat: "Вие взаимодействате със система с изкуствен интелект.", gen: "Генерирано от ИИ", deepfake: "Това съдържание е изкуствено генерирано или манипулирано.", ok: "Разбрах", more: "Научете повече" },
    cs: { chat: "Komunikujete se systémem umělé inteligence.", gen: "Vytvořeno AI", deepfake: "Tento obsah byl uměle vytvořen nebo zmanipulován.", ok: "Rozumím", more: "Další informace" },
    da: { chat: "Du interagerer med et AI-system.", gen: "AI-genereret", deepfake: "Dette indhold er kunstigt genereret eller manipuleret.", ok: "OK", more: "Læs mere" },
    de: { chat: "Sie interagieren mit einem KI-System.", gen: "KI-generiert", deepfake: "Dieser Inhalt wurde künstlich erzeugt oder manipuliert.", ok: "Verstanden", more: "Mehr erfahren" },
    el: { chat: "Αλληλεπιδράτε με σύστημα τεχνητής νοημοσύνης.", gen: "Δημιουργήθηκε από ΤΝ", deepfake: "Αυτό το περιεχόμενο έχει δημιουργηθεί ή τροποποιηθεί τεχνητά.", ok: "Το κατάλαβα", more: "Μάθετε περισσότερα" },
    en: { chat: "You are interacting with an AI system.", gen: "AI-generated", deepfake: "This content has been artificially generated or manipulated.", ok: "Got it", more: "Learn more" },
    es: { chat: "Está interactuando con un sistema de inteligencia artificial.", gen: "Generado por IA", deepfake: "Este contenido ha sido generado o manipulado artificialmente.", ok: "Entendido", more: "Más información" },
    et: { chat: "Suhtlete tehisintellektisüsteemiga.", gen: "Loodud tehisintellektiga", deepfake: "See sisu on kunstlikult loodud või manipuleeritud.", ok: "Selge", more: "Loe lähemalt" },
    fi: { chat: "Olet vuorovaikutuksessa tekoälyjärjestelmän kanssa.", gen: "Tekoälyn tuottama", deepfake: "Tämä sisältö on keinotekoisesti tuotettu tai muokattu.", ok: "Selvä", more: "Lue lisää" },
    fr: { chat: "Vous interagissez avec un système d'intelligence artificielle.", gen: "Généré par IA", deepfake: "Ce contenu a été généré ou manipulé artificiellement.", ok: "Compris", more: "En savoir plus" },
    ga: { chat: "Tá tú ag idirghníomhú le córas intleachta saorga.", gen: "Ginte ag IS", deepfake: "Gineadh nó ionramháladh an t-ábhar seo go saorga.", ok: "Tuigim", more: "Tuilleadh eolais" },
    hr: { chat: "Komunicirate sa sustavom umjetne inteligencije.", gen: "AI-generirano", deepfake: "Ovaj je sadržaj umjetno generiran ili manipuliran.", ok: "Razumijem", more: "Saznajte više" },
    hu: { chat: "Ön egy mesterségesintelligencia-rendszerrel kommunikál.", gen: "MI-generált", deepfake: "Ezt a tartalmat mesterségesen hozták létre vagy manipulálták.", ok: "Értem", more: "További információ" },
    it: { chat: "Stai interagendo con un sistema di intelligenza artificiale.", gen: "Generato dall'IA", deepfake: "Questo contenuto è stato generato o manipolato artificialmente.", ok: "Ho capito", more: "Scopri di più" },
    lt: { chat: "Jūs bendraujate su dirbtinio intelekto sistema.", gen: "Sukurta DI", deepfake: "Šis turinys buvo dirbtinai sugeneruotas arba pakeistas.", ok: "Supratau", more: "Sužinoti daugiau" },
    lv: { chat: "Jūs mijiedarbojaties ar mākslīgā intelekta sistēmu.", gen: "MI ģenerēts", deepfake: "Šis saturs ir mākslīgi ģenerēts vai manipulēts.", ok: "Sapratu", more: "Uzzināt vairāk" },
    mt: { chat: "Qed tinteraġixxi ma' sistema tal-intelliġenza artifiċjali.", gen: "Iġġenerat mill-IA", deepfake: "Dan il-kontenut ġie ġġenerat jew immanipulat b'mod artifiċjali.", ok: "Fhimt", more: "Aktar informazzjoni" },
    nl: { chat: "U communiceert met een AI-systeem.", gen: "AI-gegenereerd", deepfake: "Deze inhoud is kunstmatig gegenereerd of gemanipuleerd.", ok: "Begrepen", more: "Meer informatie" },
    pl: { chat: "Rozmawiasz z systemem sztucznej inteligencji.", gen: "Wygenerowane przez AI", deepfake: "Ta treść została sztucznie wygenerowana lub zmanipulowana.", ok: "Rozumiem", more: "Dowiedz się więcej" },
    pt: { chat: "Está a interagir com um sistema de inteligência artificial.", gen: "Gerado por IA", deepfake: "Este conteúdo foi gerado ou manipulado artificialmente.", ok: "Entendi", more: "Saber mais" },
    ro: { chat: "Interacționați cu un sistem de inteligență artificială.", gen: "Generat de IA", deepfake: "Acest conținut a fost generat sau manipulat artificial.", ok: "Am înțeles", more: "Aflați mai multe" },
    sk: { chat: "Komunikujete so systémom umelej inteligencie.", gen: "Generované AI", deepfake: "Tento obsah bol umelo vytvorený alebo zmanipulovaný.", ok: "Rozumiem", more: "Viac informácií" },
    sl: { chat: "Komunicirate s sistemom umetne inteligence.", gen: "Ustvarjeno z UI", deepfake: "Ta vsebina je bila umetno ustvarjena ali spremenjena.", ok: "Razumem", more: "Več informacij" },
    sv: { chat: "Du interagerar med ett AI-system.", gen: "AI-genererat", deepfake: "Detta innehåll är artificiellt genererat eller manipulerat.", ok: "Uppfattat", more: "Läs mer" }
  };

  /* Kalby's wording for the content chip. Deliberately English in every locale,
     because it is a brand mark rather than a translation.

     Trade-off to understand before shipping: the VISIBLE label is the legally
     operative text under Art. 50(2) and 50(4). "AI sniffed" is memorable, but
     on its own it does not tell a reader the content was produced by AI, and it
     says nothing at all to someone who does not read English. Set
     labelStyle:"plain" (or data-label-style="plain") to show the translated
     term instead - the safer choice for a site relying on this widget for
     compliance. Either way, the accessible name and the tooltip always carry
     the full translated disclosure. */
  var BRAND_LABEL = "AI sniffed";

  /* The sparkles the field has settled on for "this was made by AI". They ride
     with the plain translated term - the resting face - because that pairing is
     what a reader anywhere recognises. */
  var ICON_SPARKLE = '<path d="M11 3l1.7 4.9L17.6 9.6l-4.9 1.7L11 16.2l-1.7-4.9' +
    'L4.4 9.6l4.9-1.7L11 3z"/><path d="M18.5 14l.9 2.6 2.6.9-2.6.9-.9 2.6-.9-2.6' +
    '-2.6-.9 2.6-.9.9-2.6z"/>';

  /* Kalby's dog, alone. The only mark on the floating notice and on the
     label's hover face. Drawn in ink rather than the accent colour because it
     is the brand mark: black on a light ground, inverted on a dark one, white
     over an image scrim. See bannerCss and chipCss. */
  var ICON_DOG = '<g transform="translate(17.573069,0) scale(-1,1)"><g transform="translate(-106.27027,-126.44651)"><path d="m 122.50312,126.44655 c -0.29245,0.002 -0.59275,0.0561 -0.8785,0.12557 -1.67746,0.40217 -3.34165,0.57431 -5.05086,0.23564 a 10.607146,10.607146 0 0 0 -1.16943,-0.12195 c -1.53723,-0.12965 -3.02436,0.37821 -4.53513,0.31471 -0.91546,-0.0397 -1.49181,0.33075 -2.0686,0.94723 -1.7833,1.91558 -2.2624,4.29947 -2.52698,6.35 -0.0317,3.21204 0.10837,3.36043 2.80448,3.40806 h 0.32814 c 1.77536,0.10318 3.54823,0.1642 5.32887,0.10335 1.1483,-0.037 1.27759,-0.15088 1.02888,-1.25419 -0.19843,-0.89164 -0.36481,-1.78064 -0.60823,-2.64583 -0.14023,-0.49213 0.029,-0.86517 0.42323,-0.971 1.72773,-0.46302 3.07727,-1.72265 4.79971,-2.19625 0.44714,-0.12435 1.33071,-0.15323 0.71158,-1.08986 -0.16669,-0.25135 0.15613,-0.24868 0.28577,-0.30954 0.32544,-0.17198 0.66669,-0.28585 0.99478,-0.43666 0.76729,-0.33867 1.69085,-1.48696 1.42626,-1.85209 -0.34065,-0.46632 -0.80656,-0.61009 -1.29397,-0.60719 z m -8.21604,2.66547 c 0.25552,0.002 0.50978,0.0953 0.7307,0.34933 -0.17658,-0.0125 -0.36388,0.051 -0.5488,0.13384 -0.18492,0.0829 -0.36734,0.18518 -0.53485,0.25063 -0.058,0.0227 -0.11459,0.0407 -0.16846,0.0522 -0.0269,0.006 -0.0534,0.01 -0.0791,0.0119 -0.12847,0.0102 -0.2403,-0.0291 -0.32763,-0.15503 -0.11641,-0.16404 0.0399,-0.37033 0.1881,-0.44442 0.22755,-0.11112 0.48449,-0.20045 0.74001,-0.19843 z m -2.82773,0.84387 c 0.55562,0.80698 -0.0239,1.54258 -0.061,2.31252 -0.51594,-0.79375 0.10331,-1.53729 0.061,-2.31252 z m -2.4474,0.83354 c 0.51065,0.94721 -0.0343,2.74913 2.04794,2.3549 -0.14023,0.59002 -0.29902,0.97393 -0.76998,1.00304 -0.42598,0.0265 -0.60317,-0.34971 -0.77515,-0.66456 a 10.982854,10.982854 0 0 1 -0.8201,-1.63504 c -0.11642,-0.33338 -0.16954,-0.79375 0.31729,-1.05834 z"/></g></g>';

  var DEFAULTS = {
    mode: "both",            // "chat" | "content" | "both"
    lang: "auto",            // "auto" or an EU language code
    theme: "auto",           // "auto" | "light" | "dark"
    position: "bottom",      // "bottom" | "top" (ignored when chatTarget set)
    chatTarget: null,        // CSS selector: render notice inline inside a chat UI
    accent: "#5b5bd6",
    learnMoreUrl: null,
    remember: "session",     // "session" | "persistent" | "always"
    zIndex: 2147483000,
    icon: null,              // custom SVG string to replace the mark
    labelStyle: "hover",     // "hover" | "plain" | "brand" - see BRAND_LABEL
    strings: null            // per-language overrides, e.g. {en:{chat:"..."}}
  };

  /* ---------------- safe storage (never throws) ---------------- */
  var mem = {};
  function box(kind) {
    try { return kind === "p" ? win.localStorage : win.sessionStorage; }
    catch (e) { return null; }
  }
  function sGet(kind, k) {
    var s = box(kind);
    try { if (s) { return s.getItem(k); } } catch (e) {}
    return Object.prototype.hasOwnProperty.call(mem, kind + k) ? mem[kind + k] : null;
  }
  function sSet(kind, k, v) {
    var s = box(kind);
    try { if (s) { s.setItem(k, v); return; } } catch (e) {}
    mem[kind + k] = v;
  }
  function sDel(kind, k) {
    var s = box(kind);
    try { if (s) { s.removeItem(k); } } catch (e) {}
    delete mem[kind + k];
  }

  /* ---------------- audit log ---------------- */
  function audit(ev, extra) {
    var log = [];
    try { log = JSON.parse(sGet("p", KEY_AUDIT) || "[]"); } catch (e) { log = []; }
    var entry = { t: new Date().toISOString(), ev: ev, lang: state.lang, page: (win.location && win.location.pathname) || "" };
    if (extra) { for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) { entry[k] = extra[k]; } } }
    log.push(entry);
    if (log.length > 300) { log = log.slice(log.length - 300); }
    sSet("p", KEY_AUDIT, JSON.stringify(log));
  }

  /* ---------------- language ---------------- */
  function normLang(code) {
    if (!code) { return null; }
    code = String(code).toLowerCase().split(/[-_]/)[0];
    return STRINGS[code] ? code : null;
  }
  function detectLang(pref) {
    if (pref && pref !== "auto") { return normLang(pref) || "en"; }
    var cands = [doc.documentElement.lang];
    if (win.navigator) {
      if (win.navigator.languages) { cands = cands.concat(win.navigator.languages); }
      cands.push(win.navigator.language);
    }
    for (var i = 0; i < cands.length; i++) {
      var n = normLang(cands[i]);
      if (n) { return n; }
    }
    return "en";
  }
  function str(key) {
    var lang = state.lang;
    var o = state.opts.strings || {};
    if (o[lang] && o[lang][key]) { return o[lang][key]; }
    return (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key];
  }

  /* ---------------- the mark ----------------
   Kalby's dog in profile with two sparkles breaking the silhouette above the
   crown, filled with currentColor so it takes the accent colour.

   NOTE: this is Kalby's brand mark, not an official EU symbol. The
   Commission's Code of Practice on marking and labelling anticipates
   standardised icons; when those are final, pass one via opts.icon so the
   notice carries the recognised symbol. */
  function iconSvg(px, which) {
    var size = px || 18;
    if (state.opts.icon) { return state.opts.icon; }
    if (which === "sparkle") {
      return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" ' +
        'fill="currentColor" aria-hidden="true" focusable="false">' + ICON_SPARKLE + '</svg>';
    }
    // The head is ~2.2:1, so a square box would letterbox it down to nothing.
    return '<svg class="kd-dog" viewBox="0 0 24.92 11.39" ' +
      'width="' + Math.round(size * 2.1) + '" height="' + size + '" ' +
      'fill="currentColor" aria-hidden="true" focusable="false">' + ICON_DOG + '</svg>';
  }


  /* ---------------- styles ---------------- */
  function bannerCss(accent) {
    return "" +
      ":host{all:initial}" +
      ".wrap{font:13px/1.45 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;}" +
      ".pill{display:flex;align-items:center;gap:10px;padding:10px 12px 10px 14px;border-radius:12px;" +
      "max-width:min(92vw,560px);box-shadow:0 4px 24px rgba(0,0,0,.16);" +
      "background:#fff;color:#1b1b20;border:1px solid rgba(0,0,0,.12);}" +
      ".inline .pill{max-width:none;box-shadow:none;border-radius:10px;}" +
      // The dog is the brand mark, so it is inked rather than accent-coloured -
      // matching the content label. Three theme states, same as the pill itself.
      ".ico{display:inline-flex;color:#181818;flex:none;}" +
      ".dark .ico{color:#f9f9f8;}" +
      "@media (prefers-color-scheme: dark){.auto .ico{color:#f9f9f8;}}" +
      ".txt{flex:1 1 auto;min-width:0;}" +
      "a{color:" + accent + ";text-decoration:underline;margin-left:6px;white-space:nowrap;}" +
      "button{flex:none;font:600 12px system-ui,sans-serif;padding:6px 12px;border-radius:8px;border:0;" +
      "cursor:pointer;background:" + accent + ";color:#fff;}" +
      "button:focus-visible,a:focus-visible{outline:2px solid " + accent + ";outline-offset:2px;}" +
      ".dark .pill{background:#212127;color:#f2f2f4;border-color:rgba(255,255,255,.14);}" +
      "@media (prefers-color-scheme: dark){.auto .pill{background:#212127;color:#f2f2f4;border-color:rgba(255,255,255,.14);}}" +
      "@media (prefers-reduced-motion: no-preference){.pill{animation:kd-in .25s ease-out;}" +
      "@keyframes kd-in{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}}";
  }
  function chipCss(accent, theme) {
    return "" +
      ":host{all:initial}" +
      ".chip{display:inline-flex;align-items:center;gap:5px;font:600 11px/1 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;" +
      "letter-spacing:.02em;padding:4px 9px;border-radius:999px;white-space:nowrap;" +
      "color:" + accent + ";background:" + accent + "1f;border:1px solid " + accent + "59;}" +
      ".chip svg{width:14px;height:14px;flex:none;}" +
      // Both faces occupy the same grid cell, so the chip is as wide as the
      // wider of the two and never reflows the text around it mid-fade.
      // Both faces occupy the same grid cell, so the chip is as wide as the
      // wider of the two and never reflows the text around it on hover.
      ".stack{display:grid;align-items:center;}" +
      ".stack>span{grid-area:1/1;display:inline-flex;align-items:center;gap:5px;" +
      "white-space:nowrap;transition:opacity .2s ease;}" +
      ".stack>span.kd-brand{opacity:0;}" +
      // hover: hover keeps touch devices off the sticky-hover path; they see
      // the plain translated face, which is the one that matters anyway.
      "@media (hover: hover){" +
      ".chip:hover .stack>span.kd-plain{opacity:0;}" +
      ".chip:hover .stack>span.kd-brand{opacity:1;}}" +
      "@media (prefers-reduced-motion: reduce){.stack>span{transition:none;}}" +
      // The dog is the brand mark, so it is ink rather than accent. Chips sit
      // on a translucent accent tint, so ink has to follow the ground: black
      // on light, inverted on dark, and white over an image scrim (.ov).
      ".kd-dog{color:#181818;}" +
      (theme === "dark" ? ".kd-dog{color:#f9f9f8;}" : "") +
      (theme === "auto"
        ? "@media (prefers-color-scheme: dark){.kd-dog{color:#f9f9f8;}}" : "") +
      ".ov .kd-dog{color:#fff;}" +
      ".ov{color:#fff;background:rgba(17,17,22,.78);border-color:rgba(255,255,255,.25);}";
  }

  /* ---------------- state ---------------- */
  var state = { opts: null, lang: "en", banner: null, chips: [], wrappers: [],
               observer: null, inited: false };

  function dismissKey() { return KEY_DISMISS; }
  function isDismissed() {
    if (state.opts.remember === "always") { return false; }
    var kind = state.opts.remember === "persistent" ? "p" : "s";
    return sGet(kind, dismissKey()) === "1";
  }
  function rememberDismiss() {
    if (state.opts.remember === "always") { return; }
    sSet(state.opts.remember === "persistent" ? "p" : "s", dismissKey(), "1");
  }

  /* ---------------- chat notice ---------------- */
  function showChatNotice() {
    if (state.banner || isDismissed()) { return; }
    var o = state.opts;
    var anchor = o.chatTarget ? doc.querySelector(o.chatTarget) : null;
    var host = doc.createElement("div");
    host.setAttribute("data-kalby-disclose", "chat");
    if (anchor) {
      host.style.cssText = "display:block;margin:8px 0;";
    } else {
      host.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);z-index:" + o.zIndex + ";" +
        (o.position === "top" ? "top:16px;" : "bottom:16px;");
    }
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : null;
    var target = root || host;
    var themeClass = o.theme === "auto" ? "auto" : o.theme;
    var style = doc.createElement("style");
    style.textContent = bannerCss(o.accent);
    var wrap = doc.createElement("div");
    wrap.className = "wrap " + themeClass + (anchor ? " inline" : "");
    var pill = doc.createElement("div");
    pill.className = "pill";
    pill.setAttribute("role", "status");
    pill.setAttribute("aria-live", "polite");
    var ico = doc.createElement("span");
    ico.className = "ico";
    ico.innerHTML = iconSvg(16, "dog");
    var txt = doc.createElement("span");
    txt.className = "txt";
    txt.textContent = str("chat");
    if (o.learnMoreUrl) {
      var a = doc.createElement("a");
      a.href = o.learnMoreUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = str("more");
      txt.appendChild(a);
    }
    var btn = doc.createElement("button");
    btn.type = "button";
    btn.textContent = str("ok");
    btn.setAttribute("aria-label", str("ok"));
    btn.addEventListener("click", api.dismiss);
    pill.appendChild(ico); pill.appendChild(txt); pill.appendChild(btn);
    wrap.appendChild(pill);
    target.appendChild(style); target.appendChild(wrap);
    (anchor || doc.body).appendChild(host);
    state.banner = host;
    audit("chat_notice_shown", { inline: !!anchor });
  }

  /* ---------------- content labels ---------------- */
  function makeChip(type, overlay) {
    var host = doc.createElement("span");
    host.setAttribute("data-kalby-disclose", "chip");
    host.style.cssText = overlay
      ? "position:absolute;top:8px;left:8px;z-index:2;"
      : "display:inline-block;vertical-align:middle;margin:4px 6px 4px 0;";
    var root = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    var style = doc.createElement("style");
    style.textContent = chipCss(state.opts.accent, state.opts.theme);
    var chip = doc.createElement("span");
    chip.className = "chip" + (overlay ? " ov" : "");
    var full = type === "deepfake" ? str("deepfake") : str("gen");
    chip.setAttribute("role", "img");
    // accessible name and tooltip are always the translated disclosure,
    // whatever the visible label happens to say
    chip.setAttribute("aria-label", full);
    chip.title = full;
    // the faces below are decorative duplicates of that accessible name
    chip.setAttribute("aria-live", "off");
    // NB: do not name this variable `style` - that identifier already holds
    // the <style> element appended to the shadow root below.
    var labelStyle = state.opts.labelStyle;

    function face(label, icon) {
      var sp = doc.createElement("span");
      sp.innerHTML = iconSvg(14, icon);
      var t = doc.createElement("span");
      t.textContent = label;
      sp.appendChild(t);
      return sp;
    }

    if (labelStyle === "hover") {
      // Default face is the plain translated term with the familiar sparkles -
      // the wording that actually discloses. Kalby's dog is a reward for
      // pointing at it, never a substitute for the disclosure.
      var stack = doc.createElement("span");
      stack.className = "stack";
      var plainFace = face(str("gen"), "sparkle");
      plainFace.className = "kd-plain";
      var brandFace = face(BRAND_LABEL, "dog");
      brandFace.className = "kd-brand";
      stack.appendChild(plainFace);
      stack.appendChild(brandFace);
      chip.appendChild(stack);
    } else {
      var only = face(labelStyle === "plain" ? str("gen") : BRAND_LABEL,
                      labelStyle === "plain" ? "sparkle" : "dog");
      chip.appendChild(only);
    }
    root.appendChild(style); root.appendChild(chip);
    return host;
  }

  function label(el, type) {
    if (!el || el.getAttribute("data-kalby-labeled")) { return; }
    type = type || el.getAttribute("data-ai-generated") || "generated";
    if (type !== "deepfake") { type = "generated"; }
    var overlay = el.hasAttribute("data-ai-overlay");
    var chip;
    if (overlay) {
      var wrapper = doc.createElement("span");
      wrapper.style.cssText = "position:relative;display:inline-block;max-width:100%;";
      wrapper.setAttribute("data-kalby-disclose", "wrapper");
      if (el.parentNode) { el.parentNode.insertBefore(wrapper, el); }
      wrapper.appendChild(el);
      chip = makeChip(type, true);
      wrapper.appendChild(chip);
      state.wrappers.push(wrapper);
    } else {
      chip = makeChip(type, false);
      if (el.parentNode) { el.parentNode.insertBefore(chip, el.nextSibling); }
    }
    el.setAttribute("data-kalby-labeled", "1");
    state.chips.push(chip);
    audit("content_labeled", { type: type, tag: el.tagName.toLowerCase() });
  }

  function labelAll(rootEl) {
    var scope = rootEl || doc;
    var els = scope.querySelectorAll("[data-ai-generated]:not([data-kalby-labeled])");
    for (var i = 0; i < els.length; i++) { label(els[i]); }
  }

  function watch() {
    if (state.observer || !win.MutationObserver) { return; }
    state.observer = new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var added = muts[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          var n = added[j];
          if (n.nodeType !== 1) { continue; }
          if (n.hasAttribute && n.hasAttribute("data-ai-generated")) { label(n); }
          if (n.querySelectorAll) { labelAll(n); }
        }
      }
    });
    state.observer.observe(doc.body, { childList: true, subtree: true });
  }

  /* ---------------- teardown ---------------- */
  function teardown() {
    if (state.banner && state.banner.parentNode) { state.banner.parentNode.removeChild(state.banner); }
    state.banner = null;
    var i;
    for (i = 0; i < state.chips.length; i++) {
      var c = state.chips[i];
      if (c.parentNode) { c.parentNode.removeChild(c); }
    }
    state.chips = [];
    for (i = 0; i < state.wrappers.length; i++) {
      var w = state.wrappers[i];
      if (w.parentNode) {
        while (w.firstChild) { w.parentNode.insertBefore(w.firstChild, w); }
        w.parentNode.removeChild(w);
      }
    }
    state.wrappers = [];
    if (state.observer) { state.observer.disconnect(); state.observer = null; }
    var labeled = doc.querySelectorAll("[data-kalby-labeled]");
    for (i = 0; i < labeled.length; i++) { labeled[i].removeAttribute("data-kalby-labeled"); }
  }

  /* ---------------- public API ---------------- */
  var api = {
    version: VERSION,
    languages: Object.keys(STRINGS),
    init: function (opts) {
      if (state.inited) { teardown(); }
      var merged = {};
      for (var k in DEFAULTS) { if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) { merged[k] = DEFAULTS[k]; } }
      opts = opts || {};
      for (var k2 in opts) { if (Object.prototype.hasOwnProperty.call(opts, k2)) { merged[k2] = opts[k2]; } }
      state.opts = merged;
      state.lang = detectLang(merged.lang);
      state.inited = true;
      var run = function () {
        if (merged.mode === "chat" || merged.mode === "both") { showChatNotice(); }
        if (merged.mode === "content" || merged.mode === "both") { labelAll(); watch(); }
      };
      if (doc.readyState === "loading") {
        doc.addEventListener("DOMContentLoaded", run, { once: true });
      } else { run(); }
      return api;
    },
    update: function (opts) {
      var cur = state.opts || {};
      var next = {};
      for (var k in cur) { if (Object.prototype.hasOwnProperty.call(cur, k)) { next[k] = cur[k]; } }
      opts = opts || {};
      for (var k2 in opts) { if (Object.prototype.hasOwnProperty.call(opts, k2)) { next[k2] = opts[k2]; } }
      return api.init(next);
    },
    setLang: function (code) { return api.update({ lang: code }); },
    label: label,
    labelAll: labelAll,
    showChatNotice: showChatNotice,
    dismiss: function () {
      if (state.banner && state.banner.parentNode) { state.banner.parentNode.removeChild(state.banner); }
      state.banner = null;
      rememberDismiss();
      audit("chat_notice_dismissed");
    },
    resetDismissal: function () { sDel("s", KEY_DISMISS); sDel("p", KEY_DISMISS); },
    getAuditLog: function () {
      try { return JSON.parse(sGet("p", KEY_AUDIT) || "[]"); } catch (e) { return []; }
    },
    destroy: function () { teardown(); state.inited = false; }
  };

  win.KalbyDisclose = api;

  /* ---------------- auto-init from the script tag ---------------- */
  var tag = doc.currentScript;
  if (tag && !tag.hasAttribute("data-no-auto")) {
    var d = tag.dataset || {};
    api.init({
      mode: d.mode || DEFAULTS.mode,
      lang: d.lang || DEFAULTS.lang,
      theme: d.theme || DEFAULTS.theme,
      position: d.position || DEFAULTS.position,
      chatTarget: d.chatTarget || null,
      accent: d.accent || DEFAULTS.accent,
      learnMoreUrl: d.learnMoreUrl || null,
      remember: d.remember || DEFAULTS.remember,
      labelStyle: d.labelStyle || DEFAULTS.labelStyle,
      zIndex: d.zIndex ? parseInt(d.zIndex, 10) : DEFAULTS.zIndex
    });
  }
})(window, document);
