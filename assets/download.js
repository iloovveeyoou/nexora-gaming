const STORAGE_LANG = 'nexora_lang_v2';

const TEXT = {
  en: {
    back: '← Catalog',
    cancel: 'Cancel',
    stepOf: (s, t) => `STEP ${s} OF ${t}`,
    stepTab: (s) => `Step ${s}`,
    preparing: (title) => `Preparing official link for ${title}`,
    waitHint: (sec) => `Please wait ${sec} second${sec === 1 ? '' : 's'} while verifying the official destination...`,
    readyHint: 'Verification ready! Click below to continue.',
    nextStep: (next) => `Continue to Step ${next} →`,
    finalBtn: (source) => `Open Official Link (${source}) ↗`,
    waitBtn: (sec) => `Please wait (${sec}s)...`,
    notFound: 'Game not found or link unavailable.',
    sponsored: 'Sponsored Ad'
  },
  ar: {
    back: '← المكتبة',
    cancel: 'إلغاء',
    stepOf: (s, t) => `الخطوة ${s} من ${t}`,
    stepTab: (s) => `صفحة ${s}`,
    preparing: (title) => `جاري تجهيز الرابط الرسمي للعبة ${title}`,
    waitHint: (sec) => `يرجى الانتظار ${sec} ثوانٍ للتحقق من الرابط الرسمي...`,
    readyHint: 'الرابط جاهز! اضغط أدناه للمتابعة.',
    nextStep: (next) => `المتابعة إلى الخطوة ${next} ←`,
    finalBtn: (source) => `فتح رابط التحميل الرسمي (${source}) ↗`,
    waitBtn: (sec) => `يرجى الانتظار (${sec} ث)...`,
    notFound: 'اللعبة غير موجودة أو الرابط غير متاح.',
    sponsored: 'إعلان ممول'
  }
};

function safeUrl(val) {
  if (typeof val !== 'string') return '';
  const s = val.trim();
  if (s.startsWith('/api/media/')) return s;
  try {
    const u = new URL(s);
    return u.protocol === 'https:' ? u.href : '';
  } catch {
    return '';
  }
}

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c !== null && c !== undefined && c !== false) {
      node.append(typeof c === 'string' ? document.createTextNode(c) : c);
    }
  }
  return node;
}

function renderAdSlot(container, settings, step, lang) {
  const img = safeUrl(settings[`ad_gate_${step}_img`] || settings.ad_top_banner_img || '');
  const href = safeUrl(settings[`ad_gate_${step}_url`] || settings.ad_top_banner_url || '');
  const title = (settings[`ad_gate_${step}_title`] || settings.ad_top_banner_label || '').trim();
  const adsenseClient = (settings.adsense_client || '').trim();
  const adsenseSlot = (settings.adsense_slot_gate || '').trim();

  container.replaceChildren();
  if (img && href) {
    const card = el('a', {
      href,
      target: '_blank',
      rel: 'noopener noreferrer sponsored',
      className: 'ad-card ad-card-banner'
    },
      el('span', { className: 'ad-label', text: title || TEXT[lang].sponsored }),
      el('img', { src: img, alt: title || 'Advertisement', loading: 'eager' })
    );
    container.append(card);
    container.hidden = false;
    return;
  }

  if (href && title) {
    container.append(
      el('a', {
        href,
        target: '_blank',
        rel: 'noopener noreferrer sponsored',
        className: 'ad-card'
      },
        el('span', { className: 'ad-label', text: TEXT[lang].sponsored }),
        el('strong', { text: title }),
        el('span', { text: '↗' })
      )
    );
    container.hidden = false;
    return;
  }

  if (/^ca-pub-\d{10,20}$/.test(adsenseClient) && /^\d{6,16}$/.test(adsenseSlot)) {
    const ins = el('ins', {
      className: 'adsbygoogle',
      'data-ad-client': adsenseClient,
      'data-ad-slot': adsenseSlot,
      'data-ad-format': 'auto',
      'data-full-width-responsive': 'true'
    });
    container.append(el('div', { className: 'ad-card' }, ins));
    container.hidden = false;
    if (!document.querySelector('script[data-adsense]')) {
      const s = document.createElement('script');
      s.async = true;
      s.dataset.adsense = '1';
      s.crossOrigin = 'anonymous';
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`;
      document.head.append(s);
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {}
    return;
  }

  container.hidden = true;
}

async function init() {
  const params = new URLSearchParams(window.location.search);
  const slug = (params.get('game') || '').toLowerCase();
  let lang = 'en';
  try {
    const saved = localStorage.getItem(STORAGE_LANG);
    if (saved === 'ar' || saved === 'en') lang = saved;
  } catch {}

  let settings = {};
  let game = null;
  try {
    const [metaRes, gameRes] = await Promise.all([
      fetch('/api/meta').then((r) => (r.ok ? r.json() : {})),
      slug ? fetch(`/api/games/${encodeURIComponent(slug)}`).then((r) => (r.ok ? r.json() : null)) : null
    ]);
    settings = metaRes.settings || {};
    game = gameRes?.game || null;
  } catch {}

  if (!game && slug) {
    try {
      const cat = await fetch('/data/catalog.json').then((r) => r.json());
      settings = cat.settings || settings;
      game = (cat.games || []).find((g) => g.slug === slug) || null;
    } catch {}
  }

  if (!localStorage.getItem(STORAGE_LANG) && (settings.default_lang === 'ar' || settings.default_lang === 'en')) {
    lang = settings.default_lang;
  }

  const totalSteps = Math.min(Math.max(parseInt(settings.gate_steps || '3', 10) || 3, 1), 5);
  const waitSeconds = Math.min(Math.max(parseInt(settings.gate_seconds || '5', 10) || 5, 1), 30);
  const gateEnabled = settings.gate_enabled !== '0';

  let step = Math.min(Math.max(parseInt(params.get('step') || '1', 10) || 1, 1), totalSteps);

  // Enforce sequential step completion per session
  const progressKey = `nexora_gate_${slug}`;
  const maxAllowed = parseInt(sessionStorage.getItem(progressKey) || '1', 10) || 1;
  if (step > maxAllowed) {
    window.location.replace(`/download.html?game=${encodeURIComponent(slug)}&step=${maxAllowed}`);
    return;
  }

  const applyLang = () => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.getElementById('gateLangBtn').textContent = lang === 'ar' ? 'EN' : 'العربية';
    document.getElementById('gateBackHome').textContent = TEXT[lang].back;
    document.getElementById('gateCancelBtn').textContent = TEXT[lang].cancel;
    if (settings.site_name) {
      document.getElementById('gateBrandName').textContent = settings.site_name;
    }
    const tag = lang === 'ar' ? settings.brand_tagline_ar : settings.brand_tagline_en;
    if (tag) document.getElementById('gateTagline').textContent = tag;
  };
  applyLang();

  document.getElementById('gateLangBtn').addEventListener('click', () => {
    lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem(STORAGE_LANG, lang); } catch {}
    window.location.reload();
  });

  if (!game || !safeUrl(game.official_url)) {
    document.getElementById('gateTitle').textContent = TEXT[lang].notFound;
    document.getElementById('gateTimer').hidden = true;
    document.getElementById('gateNextBtn').hidden = true;
    return;
  }

  const officialHref = safeUrl(game.official_url);
  if (!gateEnabled) {
    window.location.replace(officialHref);
    return;
  }

  const gameTitle = lang === 'ar' && game.title_ar ? game.title_ar : game.title;
  document.getElementById('gateStepLabel').textContent = TEXT[lang].stepOf(step, totalSteps);
  document.getElementById('gateTitle').textContent = gameTitle;
  document.getElementById('gateSubtitle').textContent = TEXT[lang].preparing(gameTitle);

  const stepsBox = document.getElementById('gateSteps');
  stepsBox.replaceChildren();
  for (let i = 1; i <= totalSteps; i++) {
    const cls = i < step ? 'gate-step done' : i === step ? 'gate-step active' : 'gate-step';
    stepsBox.append(el('div', { className: cls, text: `${i}. ${TEXT[lang].stepTab(i)}` }));
  }

  renderAdSlot(document.getElementById('gateAdSlot'), settings, step, lang);

  const timerEl = document.getElementById('gateTimer');
  const hintEl = document.getElementById('gateWaitHint');
  const nextBtn = document.getElementById('gateNextBtn');

  let remaining = waitSeconds;
  const updateTimerUi = () => {
    timerEl.textContent = String(remaining);
    if (remaining > 0) {
      hintEl.textContent = TEXT[lang].waitHint(remaining);
      nextBtn.textContent = TEXT[lang].waitBtn(remaining);
      nextBtn.setAttribute('aria-disabled', 'true');
    } else {
      timerEl.classList.add('ready');
      timerEl.textContent = '✓';
      hintEl.textContent = TEXT[lang].readyHint;
      nextBtn.setAttribute('aria-disabled', 'false');
      if (step < totalSteps) {
        sessionStorage.setItem(progressKey, String(step + 1));
        nextBtn.href = `/download.html?game=${encodeURIComponent(slug)}&step=${step + 1}`;
        nextBtn.removeAttribute('target');
        nextBtn.removeAttribute('rel');
        nextBtn.textContent = TEXT[lang].nextStep(step + 1);
      } else {
        nextBtn.href = officialHref;
        nextBtn.target = '_blank';
        nextBtn.rel = 'noopener noreferrer';
        nextBtn.textContent = TEXT[lang].finalBtn(game.source_label || 'Official');
      }
    }
  };

  updateTimerUi();
  const interval = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      remaining = 0;
      clearInterval(interval);
    }
    updateTimerUi();
  }, 1000);
}

init();
