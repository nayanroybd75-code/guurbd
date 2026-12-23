import {
  DEFAULT_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  FONT_CHOICES,
  mergeSettings,
  normalizePhone,
  sanitizeHexColor,
  sanitizeHref,
} from '/public-defaults.js';

let currentSettings = mergeSettings(DEFAULT_SETTINGS);
let applying = false;
let observer = null;
let debounceTimer = null;
let hydrated = false;
let lastThemeCss = '';
let lastUserCss = '';
let pendingApply = false;

const DEF_T = DEFAULT_CUSTOMIZATION.theme;
const DEF_B = DEFAULT_CUSTOMIZATION.banner;
const DEF_H = DEFAULT_CUSTOMIZATION.hero;
const DEF_CAT = DEFAULT_CUSTOMIZATION.catalog;
const DEF_A = DEFAULT_CUSTOMIZATION.about;
const DEF_CO = DEFAULT_CUSTOMIZATION.checkout;
const DEF_F = DEFAULT_CUSTOMIZATION.footer;
const DEF_ST = DEFAULT_CUSTOMIZATION.stickyBar;
const DEF_SEO = DEFAULT_CUSTOMIZATION.seo;

function isChanged(val, defVal) {
  return String(val ?? '').trim() !== String(defVal ?? '').trim();
}

function safeFont(raw, fallback) {
  const name = String(raw || '').trim();
  return FONT_CHOICES.includes(name) ? name : fallback;
}

function sanitizeCustomCss(raw) {
  return String(raw || '')
    .slice(0, 4000)
    .replace(/<\/style/gi, '')
    .replace(/@import\b[^;]*;?/gi, '')
    .replace(/expression\s*\(/gi, '')
    .replace(/javascript\s*:/gi, '');
}

function formatWaPhone(rawPhone) {
  const digits = normalizePhone(rawPhone).replace(/^\+/, '');
  if (!digits) return '';
  if (digits.startsWith('88')) return digits;
  if (digits.startsWith('01')) return `88${digits}`;
  return digits;
}

function ensureStyleTag(id) {
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('style');
    el.id = id;
    (document.head || document.documentElement).appendChild(el);
  }
  return el;
}

function removeStyleTag(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function setText(el, val) {
  if (!el || typeof val !== 'string') return;
  if (el.textContent !== val) {
    el.textContent = val;
  }
}

function setAttr(el, attr, val) {
  if (!el || typeof val !== 'string') return;
  if (el.getAttribute(attr) !== val) {
    el.setAttribute(attr, val);
  }
}

function applySeo(settings) {
  const seo = settings.customization.seo;
  // Only modify head metadata if admin actually customized it away from defaults
  if (isChanged(seo.title, DEF_SEO.title) && seo.title) {
    if (document.title !== seo.title) document.title = seo.title;
  }
  if (isChanged(seo.description, DEF_SEO.description) && seo.description) {
    let metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) setAttr(metaDesc, 'content', seo.description);
  }
  if (isChanged(seo.faviconUrl, DEF_SEO.faviconUrl) && seo.faviconUrl) {
    const safeFav = sanitizeHref(seo.faviconUrl, '');
    if (safeFav) {
      const icon = document.querySelector('link[rel="icon"]');
      if (icon) setAttr(icon, 'href', safeFav);
    }
  }
}

function applyThemeStyles(settings) {
  const t = settings.customization.theme;
  const b = settings.customization.banner;
  const h = settings.customization.hero;
  const s = settings.sections;
  const f = settings.customization.footer;

  const lines = [];

  // Only emit CSS overrides for properties that actually differ from original defaults
  const rootVars = [];
  if (isChanged(t.primaryColor, DEF_T.primaryColor)) {
    const c = sanitizeHexColor(t.primaryColor, DEF_T.primaryColor);
    rootVars.push(`--brown: ${c} !important;`);
  }
  if (isChanged(t.accentColor, DEF_T.accentColor)) {
    const c = sanitizeHexColor(t.accentColor, DEF_T.accentColor);
    rootVars.push(`--acc: ${c} !important;`);
  }
  if (isChanged(t.bgColor, DEF_T.bgColor)) {
    const c = sanitizeHexColor(t.bgColor, DEF_T.bgColor);
    rootVars.push(`--cream: ${c} !important;`, `--bg: ${c} !important;`);
    lines.push(`html, body, .kg, .gf { background-color: ${c} !important; }`);
  }
  if (isChanged(t.surfaceColor, DEF_T.surfaceColor)) {
    const c = sanitizeHexColor(t.surfaceColor, DEF_T.surfaceColor);
    rootVars.push(`--paper: ${c} !important;`, `--light: ${c} !important;`);
    lines.push(`.gf-show, .skx-paper { background: ${c} !important; }`);
  }
  if (isChanged(t.inkColor, DEF_T.inkColor)) {
    const c = sanitizeHexColor(t.inkColor, DEF_T.inkColor);
    rootVars.push(`--ink: ${c} !important;`, `--deep: ${c} !important;`);
    lines.push(`.gf, .gf-about p { color: ${c} !important; }`);
  }
  if (isChanged(t.mutedColor, DEF_T.mutedColor)) {
    const c = sanitizeHexColor(t.mutedColor, DEF_T.mutedColor);
    rootVars.push(`--muted: ${c} !important;`, `--sub: ${c} !important;`);
  }
  if (isChanged(t.fontFamily, DEF_T.fontFamily)) {
    const bodyFont = safeFont(t.fontFamily, DEF_T.fontFamily);
    rootVars.push(`--sans: "${bodyFont}", "Noto Sans Bengali", sans-serif !important;`);
    rootVars.push(`--body: "${bodyFont}", "Noto Serif Bengali", serif !important;`);
    lines.push(`body, .gf { font-family: "${bodyFont}", "Noto Sans Bengali", sans-serif !important; }`);
  }
  if (isChanged(t.headingFont, DEF_T.headingFont)) {
    const headingFont = safeFont(t.headingFont, DEF_T.headingFont);
    rootVars.push(`--serif: "${headingFont}", "Noto Serif Bengali", serif !important;`);
    lines.push(`.gr-end h2, .gf-about h3, #gur-checkout-heading, .rc-card h3 { font-family: "${headingFont}", "Noto Serif Bengali", serif !important; }`);
  }
  if (rootVars.length) {
    lines.unshift(`:root, .kg, .gf { ${rootVars.join(' ')} }`);
  }

  // Primary color on story/catalog heading text
  if (isChanged(t.primaryColor, DEF_T.primaryColor)) {
    const c = sanitizeHexColor(t.primaryColor, DEF_T.primaryColor);
    lines.push(`.gf-show { --ink2: ${c} !important; color: ${c} !important; }`);
  }

  // CTA button overrides (only if customized)
  const ctaRules = [];
  if (isChanged(t.ctaBg, DEF_T.ctaBg)) {
    const c = sanitizeHexColor(t.ctaBg, DEF_T.ctaBg);
    ctaRules.push(`background: ${c} !important;`);
  }
  if (isChanged(t.ctaText, DEF_T.ctaText)) {
    const c = sanitizeHexColor(t.ctaText, DEF_T.ctaText);
    ctaRules.push(`color: ${c} !important;`);
  }
  const radius = Math.max(0, Math.min(999, Math.round(Number(t.buttonRadius) || DEF_T.buttonRadius)));
  if (radius !== DEF_T.buttonRadius) {
    ctaRules.push(`border-radius: ${radius}px !important;`);
  }
  if (ctaRules.length) {
    lines.push(`.gf-hero .btn, .bar .btn, .kg .skx-submit { ${ctaRules.join(' ')} }`);
  }

  // Footer background (only if customized)
  if (isChanged(t.footerBg, DEF_T.footerBg)) {
    const c = sanitizeHexColor(t.footerBg, DEF_T.footerBg);
    lines.push(`.ft1 { --bg: ${c} !important; } .kg .ftw .ft1-in { background: ${c} !important; }`);
  }

  // Hero logo width (only if customized)
  const logoWidth = Math.max(60, Math.min(320, Math.round(Number(h.logoWidth) || DEF_H.logoWidth)));
  if (logoWidth !== DEF_H.logoWidth) {
    lines.push(`.gf-hero .gf-logo { width: ${logoWidth}px !important; max-width: 78vw !important; height: auto !important; }`);
  }

  // Banner overrides (only if customized)
  const bannerRules = [];
  if (isChanged(b.bgColor, DEF_B.bgColor)) {
    bannerRules.push(`background: ${sanitizeHexColor(b.bgColor, DEF_B.bgColor)} !important;`);
  }
  if (isChanged(b.textColor, DEF_B.textColor)) {
    bannerRules.push(`color: ${sanitizeHexColor(b.textColor, DEF_B.textColor)} !important;`);
  }
  const bannerSize = Math.max(10, Math.min(22, Math.round(Number(b.fontSize) || DEF_B.fontSize)));
  if (bannerSize !== DEF_B.fontSize) {
    bannerRules.push(`font-size: ${bannerSize}px !important;`);
  }
  if (b.sticky) {
    bannerRules.push(`position: sticky !important; top: 0 !important; z-index: 60 !important;`);
  }
  if (bannerRules.length) {
    lines.push(`.sk-top-announcement { ${bannerRules.join(' ')} }`);
  }

  const speedSec = Math.max(6, Math.min(80, Math.round(Number(b.speedSec) || DEF_B.speedSec)));
  if (speedSec !== DEF_B.speedSec) {
    lines.push(`.sk-announcement-inner { animation-duration: ${speedSec}s !important; }`);
  }
  if (isChanged(b.sepColor, DEF_B.sepColor)) {
    lines.push(`.sk-announcement-sep { color: ${sanitizeHexColor(b.sepColor, DEF_B.sepColor)} !important; opacity: 0.9 !important; }`);
  }

  // Helper styles for optional injected elements (badge, social links, floating WhatsApp)
  const badgeBorder = sanitizeHexColor(t.primaryColor, DEF_T.primaryColor);
  const badgeBg = sanitizeHexColor(t.surfaceColor, '#fffaf0');
  lines.push(
    `.sk-hero-badge { display: inline-flex; align-items: center; gap: 6px; margin: 0 auto 12px; padding: 6px 14px; border-radius: 999px; background: ${badgeBg}; border: 1px solid ${badgeBorder}33; color: ${badgeBorder}; font-size: 13px; font-weight: 700; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }`,
    `.sk-social-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; margin: 16px auto 8px; }`,
    `.sk-social-link { display: inline-flex; align-items: center; gap: 6px; padding: 7px 14px; border-radius: 999px; background: rgba(255,255,255,0.14); color: #fff !important; border: 1px solid rgba(255,255,255,0.28); text-decoration: none !important; font-size: 13px; font-weight: 700; transition: background 0.15s ease; }`,
    `.sk-social-link:hover { background: rgba(255,255,255,0.25); }`,
    `.sk-wa-float { position: fixed; right: 16px; bottom: 82px; z-index: 55; width: 52px; height: 52px; border-radius: 999px; background: #16a34a; color: #fff !important; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 10px 24px rgba(0,0,0,0.22); text-decoration: none !important; transition: transform 0.15s ease; }`,
    `.sk-wa-float:hover { transform: scale(1.06); }`,
    `.sk-wa-float svg { width: 26px; height: 26px; fill: currentColor; }`
  );

  // Section visibility safety rules
  if (s.topBanner === false) lines.push(`.sk-top-announcement { display: none !important; }`);
  if (s.hero === false) lines.push(`.gf-hero { display: none !important; }`);
  if (s.stickyBar === false) lines.push(`.bar { display: none !important; }`);
  if (s.checkout === false) lines.push(`#order { display: none !important; }`);
  if (s.footer === false) lines.push(`footer.ftw { display: none !important; }`);
  if (h.hideVideo) lines.push(`.gf-hero .gf-bowl { display: none !important; }`);
  if (f.showCredit === false) lines.push(`.ft-credit { display: none !important; }`);

  const themeCss = lines.join('\n');
  if (themeCss !== lastThemeCss) {
    lastThemeCss = themeCss;
    ensureStyleTag('sk-custom-theme-style').textContent = themeCss;
  }

  const userCss = sanitizeCustomCss(settings.customization.customCss);
  if (userCss !== lastUserCss) {
    lastUserCss = userCss;
    if (userCss.trim()) {
      ensureStyleTag('sk-custom-user-css').textContent = userCss;
    } else {
      removeStyleTag('sk-custom-user-css');
    }
  }
}

function applyBanner(settings) {
  const sep = settings.customization.banner.separator || '✦';
  if (isChanged(sep, DEF_B.separator)) {
    document.querySelectorAll('.sk-announcement-sep').forEach((el) => setText(el, sep));
  }
}

function applyHero(settings) {
  const hero = document.querySelector('.gf-hero');
  if (!hero) return;
  const h = settings.customization.hero;

  // Optional promo badge right above CTA button
  const cta = hero.querySelector('a.btn');
  let badge = hero.querySelector('.sk-hero-badge');
  if (h.showBadge && h.badgeText) {
    if (!badge) {
      badge = document.createElement('div');
      badge.className = 'sk-hero-badge';
      if (cta && cta.parentNode === hero) hero.insertBefore(badge, cta);
      else hero.appendChild(badge);
    }
    setText(badge, h.badgeText);
  } else if (badge) {
    badge.remove();
  }

  if (isChanged(h.subtitle, DEF_H.subtitle) && h.subtitle) {
    const sub = hero.querySelector('.gf-sub');
    if (sub) {
      const trailingText = Array.from(sub.childNodes)
        .reverse()
        .find((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue.trim().length > 0);
      const targetVal = ` — ${h.subtitle}`;
      if (trailingText && trailingText.nodeValue !== targetVal) {
        trailingText.nodeValue = targetVal;
      }
    }
  }

  if (cta) {
    if (isChanged(h.ctaText, DEF_H.ctaText) && h.ctaText) setText(cta, h.ctaText);
    if (isChanged(h.ctaUrl, DEF_H.ctaUrl)) {
      const safeUrl = sanitizeHref(h.ctaUrl, '#order');
      if (safeUrl) setAttr(cta, 'href', safeUrl);
    }
  }

  if (isChanged(h.note, DEF_H.note) && h.note) {
    const note = hero.querySelector(':scope > small');
    if (note) setText(note, h.note);
  }

  if (isChanged(h.videoUrl, DEF_H.videoUrl) && h.videoUrl && !h.hideVideo) {
    const video = hero.querySelector('video');
    const safeVideo = sanitizeHref(h.videoUrl, '');
    if (video && safeVideo && video.getAttribute('src') !== safeVideo) {
      video.setAttribute('src', safeVideo);
      video.load();
      video.play().catch(() => {});
    }
  }
}

function applyCatalogAndJourney(settings) {
  const cat = settings.customization.catalog;
  if (isChanged(cat.journeyTitle, DEF_CAT.journeyTitle) && cat.journeyTitle) {
    setText(document.querySelector('.gf-mark > b'), cat.journeyTitle);
  }
  if (isChanged(cat.journeySub, DEF_CAT.journeySub) && cat.journeySub) {
    const subWrap = document.querySelector('.gf-mark-sub');
    if (subWrap) {
      const words = cat.journeySub.trim().split(/\s+/);
      const spans = subWrap.querySelectorAll('span');
      if (words.length >= 2 && spans.length >= 2) {
        setText(spans[0], words[0]);
        setText(spans[1], words.slice(1).join(' '));
      } else if (spans.length >= 1) {
        setText(spans[0], cat.journeySub);
        if (spans[1]) setText(spans[1], '');
      }
      setAttr(subWrap, 'aria-label', cat.journeySub);
    }
  }
  if (isChanged(cat.subtitle, DEF_CAT.subtitle) && cat.subtitle) {
    setText(document.querySelector('.gr-end > p'), cat.subtitle);
  }
}

function applyAbout(settings) {
  const a = settings.customization.about;
  const aboutBox = document.querySelector('.gf-about');
  if (aboutBox) {
    if (isChanged(a.heading, DEF_A.heading) && a.heading) setText(aboutBox.querySelector('h3'), a.heading);
    if (isChanged(a.body, DEF_A.body) && a.body) setText(aboutBox.querySelector('p'), a.body);
    if (isChanged(a.location, DEF_A.location) && a.location) setText(aboutBox.querySelector('small'), a.location);
  }
  const rc = document.querySelector('.rc-card');
  if (rc) {
    if (isChanged(a.recipeBrand, DEF_A.recipeBrand) && a.recipeBrand) setText(document.getElementById('gf-rc-h'), a.recipeBrand);
    if (isChanged(a.recipeAddress, DEF_A.recipeAddress) && a.recipeAddress) setText(rc.querySelector('.ad'), a.recipeAddress);
    if (isChanged(a.recipeTitle, DEF_A.recipeTitle) && a.recipeTitle) setText(rc.querySelector('.sc'), a.recipeTitle);
    if (isChanged(a.recipeFooter, DEF_A.recipeFooter) && a.recipeFooter) setText(rc.querySelector('.rc-foot em'), a.recipeFooter);
    if (isChanged(a.recipeTotal, DEF_A.recipeTotal) && a.recipeTotal) setText(rc.querySelector('.rc-foot span'), a.recipeTotal);
  }
}

function applyCheckout(settings) {
  const co = settings.customization.checkout;
  if (isChanged(co.heading, DEF_CO.heading) && co.heading) setText(document.getElementById('gur-checkout-heading'), co.heading);
  if (isChanged(co.subtitle, DEF_CO.subtitle) && co.subtitle) setText(document.querySelector('.skx-paper-head > div > p'), co.subtitle);

  if (isChanged(co.serialLabel, DEF_CO.serialLabel) || isChanged(co.serialNo, DEF_CO.serialNo)) {
    const serial = document.querySelector('.skx-serial');
    if (serial) {
      if (isChanged(co.serialLabel, DEF_CO.serialLabel) && co.serialLabel) {
        const firstNode = Array.from(serial.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
        if (firstNode && firstNode.nodeValue !== co.serialLabel) firstNode.nodeValue = co.serialLabel;
      }
      if (isChanged(co.serialNo, DEF_CO.serialNo) && co.serialNo) {
        setText(serial.querySelector('b'), co.serialNo);
      }
    }
  }

  if (isChanged(co.pickTitle, DEF_CO.pickTitle) && co.pickTitle) setText(document.querySelector('#gur-packs-label > span'), co.pickTitle);
  if (isChanged(co.pickNote, DEF_CO.pickNote) && co.pickNote) setText(document.querySelector('.skx-order .km-note'), co.pickNote);

  if (isChanged(co.submitText, DEF_CO.submitText) && co.submitText) {
    const submitSpan = document.querySelector('.skx-submit > span:first-child');
    if (submitSpan) {
      const cur = submitSpan.textContent || '';
      if (!cur.includes('পাঠানো হচ্ছে') && !cur.includes('আবার অর্ডার')) {
        setText(submitSpan, co.submitText);
      }
    }
  }

  if (isChanged(co.policyTitle, DEF_CO.policyTitle) && co.policyTitle) {
    const polSummary = document.querySelector('.skx-policy > summary');
    if (polSummary) {
      const tNode = Array.from(polSummary.childNodes).find((n) => n.nodeType === Node.TEXT_NODE);
      const val = `${co.policyTitle} `;
      if (tNode && tNode.nodeValue !== val) tNode.nodeValue = val;
    }
  }

  const signoff = document.querySelector('.skx-signoff');
  if (signoff) {
    if (isChanged(co.signoffTop, DEF_CO.signoffTop) && co.signoffTop) setText(signoff.querySelector('span'), co.signoffTop);
    if (isChanged(co.signoffBrand, DEF_CO.signoffBrand) && co.signoffBrand) setText(signoff.querySelector('b'), co.signoffBrand);
  }
}

function applyFooter(settings) {
  const footer = document.querySelector('footer.ftw');
  if (!footer) return;
  const f = settings.customization.footer;
  const rawPhone = normalizePhone(settings.content.supportPhone || '01792250709');
  const phoneDigits = formatWaPhone(rawPhone);
  const waMsg = encodeURIComponent(
    settings.customization.checkout.whatsappOrderText || DEF_CO.whatsappOrderText
  );
  const waHref = phoneDigits ? `https://wa.me/${phoneDigits}?text=${waMsg}` : '#order';

  if (isChanged(f.tagline, DEF_F.tagline) && f.tagline) setText(footer.querySelector('.ft-tag'), f.tagline);

  const cells = footer.querySelectorAll('.sg-cell');
  if (cells[0]) {
    if (isChanged(f.callLabel, DEF_F.callLabel) && f.callLabel) setText(cells[0].querySelector('b'), f.callLabel);
    if (isChanged(f.callDisplay, DEF_F.callDisplay) && f.callDisplay) setText(cells[0].querySelector('small'), f.callDisplay);
    if (isChanged(rawPhone, '01792250709') && phoneDigits) setAttr(cells[0], 'href', `tel:+${phoneDigits}`);
  }
  if (cells[1]) {
    if (isChanged(f.whatsappLabel, DEF_F.whatsappLabel) && f.whatsappLabel) setText(cells[1].querySelector('b'), f.whatsappLabel);
    if (isChanged(f.whatsappSub, DEF_F.whatsappSub) && f.whatsappSub) setText(cells[1].querySelector('small'), f.whatsappSub);
    if (isChanged(rawPhone, '01792250709') || isChanged(settings.customization.checkout.whatsappOrderText, DEF_CO.whatsappOrderText)) {
      setAttr(cells[1], 'href', waHref);
    }
  }

  if (isChanged(f.trustText, DEF_F.trustText) || isChanged(f.trustSub, DEF_F.trustSub)) {
    const trust = footer.querySelector('.ft-trust');
    if (trust) {
      if (isChanged(f.trustText, DEF_F.trustText) && f.trustText) setText(trust.querySelector('b'), f.trustText);
      if (isChanged(f.trustSub, DEF_F.trustSub) && f.trustSub) {
        const tNode = Array.from(trust.childNodes).reverse().find((n) => n.nodeType === Node.TEXT_NODE);
        const target = ` · ${f.trustSub}`;
        if (tNode && tNode.nodeValue !== target) tNode.nodeValue = target;
      }
    }
  }

  const polLinks = footer.querySelectorAll('.ft-pol a');
  const polPairs = [
    [f.privacyUrl, DEF_F.privacyUrl],
    [f.refundUrl, DEF_F.refundUrl],
    [f.termsUrl, DEF_F.termsUrl],
  ];
  polLinks.forEach((a, i) => {
    const [cur, def] = polPairs[i] || ['', ''];
    if (isChanged(cur, def)) {
      const u = sanitizeHref(cur, '');
      if (u) setAttr(a, 'href', u);
    }
  });

  // Social links bar (only rendered when admin adds at least one social URL)
  const socialDefs = [
    { key: 'fb', label: 'Facebook', url: sanitizeHref(f.facebookUrl, '') },
    { key: 'ig', label: 'Instagram', url: sanitizeHref(f.instagramUrl, '') },
    { key: 'yt', label: 'YouTube', url: sanitizeHref(f.youtubeUrl, '') },
  ].filter((x) => x.url);

  let socialWrap = footer.querySelector('.sk-social-row');
  if (socialDefs.length > 0) {
    if (!socialWrap) {
      socialWrap = document.createElement('div');
      socialWrap.className = 'sk-social-row';
      const panel = footer.querySelector('.ft-panel') || footer.querySelector('.ft1-in') || footer;
      const copyEl = footer.querySelector('.ft-copy');
      if (copyEl && copyEl.parentNode === panel) panel.insertBefore(socialWrap, copyEl);
      else panel.appendChild(socialWrap);
    }
    const sig = socialDefs.map((d) => `${d.key}:${d.url}`).join('|');
    if (socialWrap.dataset.sig !== sig) {
      socialWrap.dataset.sig = sig;
      while (socialWrap.firstChild) socialWrap.removeChild(socialWrap.firstChild);
      for (const sItem of socialDefs) {
        const a = document.createElement('a');
        a.className = 'sk-social-link';
        a.href = sItem.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = sItem.label;
        socialWrap.appendChild(a);
      }
    }
  } else if (socialWrap) {
    socialWrap.remove();
  }

  const credit = footer.querySelector('.ft-credit');
  if (credit) {
    if (isChanged(f.creditName, DEF_F.creditName) && f.creditName) setText(credit.querySelector('b'), f.creditName);
    if (isChanged(f.creditUrl, DEF_F.creditUrl)) {
      const cu = sanitizeHref(f.creditUrl, '');
      if (cu) setAttr(credit, 'href', cu);
    }
  }

  if (isChanged(f.copyrightText, DEF_F.copyrightText) && f.copyrightText) {
    setText(footer.querySelector('.ft-copy'), f.copyrightText);
  }
}

function applyStickyBar(settings) {
  const bar = document.querySelector('.bar');
  if (!bar) return;
  const st = settings.customization.stickyBar;
  if (isChanged(st.label, DEF_ST.label) && st.label) setText(bar.querySelector('p > span'), st.label);
  if (isChanged(st.priceText, DEF_ST.priceText) && st.priceText) setText(bar.querySelector('p > b'), st.priceText);
  if (isChanged(st.ctaText, DEF_ST.ctaText) && st.ctaText) setText(bar.querySelector('a.btn'), st.ctaText);
}

function applyFloatingWhatsApp(settings) {
  if (!document.body) return;
  const f = settings.customization.footer;
  const phoneDigits = formatWaPhone(settings.content.supportPhone || '');
  let btn = document.getElementById('sk-wa-float');
  if (f.showFloatingWa && phoneDigits) {
    const waMsg = encodeURIComponent(
      settings.customization.checkout.whatsappOrderText || DEF_CO.whatsappOrderText
    );
    const href = `https://wa.me/${phoneDigits}?text=${waMsg}`;
    if (!btn) {
      btn = document.createElement('a');
      btn.id = 'sk-wa-float';
      btn.className = 'sk-wa-float';
      btn.target = '_blank';
      btn.rel = 'noopener noreferrer';
      btn.setAttribute('aria-label', 'WhatsApp এ যোগাযোগ করুন');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute(
        'd',
        'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.17.186-.298.285-.496.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.455 5.711 1.456h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z'
      );
      svg.appendChild(path);
      btn.appendChild(svg);
      document.body.appendChild(btn);
    }
    setAttr(btn, 'href', href);
  } else if (btn) {
    btn.remove();
  }
}

function runApply() {
  if (applying || !hydrated) return;
  applying = true;
  try {
    applySeo(currentSettings);
    applyThemeStyles(currentSettings);
    applyBanner(currentSettings);
    applyHero(currentSettings);
    applyCatalogAndJourney(currentSettings);
    applyAbout(currentSettings);
    applyCheckout(currentSettings);
    applyFooter(currentSettings);
    applyStickyBar(currentSettings);
    applyFloatingWhatsApp(currentSettings);
  } catch (err) {
    console.warn('Store customizer skipped non-critical update:', err?.message || err);
  } finally {
    applying = false;
  }
}

function scheduleApply(delayMs = 200) {
  if (!hydrated) {
    pendingApply = true;
    return;
  }
  if (debounceTimer) return;
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    runApply();
  }, delayMs);
}

function markHydratedAndStart() {
  if (hydrated) return;
  hydrated = true;
  runApply();

  if (!observer && document.body) {
    observer = new MutationObserver((mutations) => {
      if (applying) return;
      // Ignore our own injected helper nodes to prevent feedback loops
      const relevant = mutations.some((m) => {
        if (m.type !== 'childList' || m.addedNodes.length === 0) return false;
        return Array.from(m.addedNodes).some((n) => {
          if (n.nodeType !== Node.ELEMENT_NODE) return false;
          const id = n.id || '';
          const cls = typeof n.className === 'string' ? n.className : '';
          return id !== 'sk-wa-float' && !cls.includes('sk-hero-badge') && !cls.includes('sk-social-row');
        });
      });
      if (relevant) scheduleApply(220);
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
}

// Wait until React hydration & initial preloader settle before touching DOM
function initHydrationGate() {
  if (document.readyState === 'complete') {
    setTimeout(markHydratedAndStart, 650);
  } else {
    window.addEventListener('load', () => {
      setTimeout(markHydratedAndStart, 650);
    }, { once: true });
    // Safety fallback if a third-party font/video delays window.load
    setTimeout(markHydratedAndStart, 2200);
  }
}

export function applyStoreCustomization(settings) {
  currentSettings = mergeSettings(settings);
  if (hydrated) {
    scheduleApply(50);
  } else {
    pendingApply = true;
  }
}

initHydrationGate();

// Live preview message listener for Admin Website Editor iframe
window.addEventListener('message', (event) => {
  if (event.origin !== window.location.origin) return;
  const data = event.data;
  if (data && data.type === 'sk:preview-settings' && data.settings) {
    currentSettings = mergeSettings(data.settings);
    if (!hydrated) markHydratedAndStart();
    else runApply();
  }
});

// Listen for cross-tab settings sync via BroadcastChannel
try {
  const ch = new BroadcastChannel('serakhabar_settings_sync');
  ch.onmessage = (ev) => {
    const payload = ev.data?.settings || ev.data;
    if (payload && typeof payload === 'object' && payload.content) {
      applyStoreCustomization(payload);
    }
  };
} catch { /* ignore */ }
