import { buildVectorCover } from '/assets/covers.js';

const STORAGE_SAVED = 'nexora_saved_v2';
const STORAGE_LANG = 'nexora_lang_v2';
const STORAGE_VIEW = 'nexora_view_v2';

const PLATFORM_INFO = {
  pc:  { label: 'PC',  desc_en: 'Steam, Official & OSS', desc_ar: 'ستيم، رسمية ومفتوحة المصدر' },
  ps5: { label: 'PS5', desc_en: 'Next-Gen PlayStation',  desc_ar: 'ألعاب الجيل الجديد' },
  ps4: { label: 'PS4', desc_en: 'PS Store Free-to-Play', desc_ar: 'مجانية من متجر بلايستيشن' },
  ps3: { label: 'PS3', desc_en: 'Open-Source Homebrew',  desc_ar: 'مشاريع هومبرو مفتوحة المصدر' },
  ps2: { label: 'PS2', desc_en: 'Classic Homebrew & OSS', desc_ar: 'كلاسيكيات ومشاريع مجانية' }
};

const LICENSE_LABELS = {
  'free-to-play':  { en: 'Free-to-Play',  ar: 'مجانية للعب', short: 'F2P' },
  'open-source':   { en: 'Open Source',   ar: 'مفتوحة المصدر', short: 'OSS' },
  'freeware':      { en: 'Freeware',      ar: 'مجانية رسمياً', short: 'FREE' },
  'included-free': { en: 'Included Free', ar: 'مضمنة مجاناً', short: 'INCL' }
};

const I18N = {
  en: {
    skip_to_games: 'Skip to games',
    brand_tagline: 'GAMING BEYOND',
    nav_all: 'All',
    nav_saved: 'Saved',
    nav_news: 'News',
    nav_catalog: 'Catalog',
    nav_admin: 'Admin',
    hero_eyebrow: 'VERIFIED FREE GAMES · OFFICIAL LINKS',
    hero_title_1: 'PLAY',
    hero_title_2: 'BEYOND',
    hero_title_3: 'LIMITS.',
    hero_desc: 'A fast, PSPKG-inspired directory of legally free PC, PS5, PS4, PS3, and PS2 games — official Free-to-Play stores, open-source releases, and verified homebrew ports.',
    cta_browse: 'Browse catalog',
    cta_platforms: 'All platforms',
    metric_titles: 'VERIFIED TITLES',
    metric_platforms: 'PLATFORMS',
    metric_official: 'OFFICIAL LINKS',
    metric_source: 'DATA SOURCE',
    catalog_eyebrow: 'CLEAN DIRECTORY · FAST FILTERING',
    catalog_title_1: 'GAME',
    catalog_title_2: 'LIBRARY',
    view_grid: 'Grid',
    view_list: 'List',
    search_placeholder: 'Search games, studios, PS5, PS2, open-source...',
    filter_all_genres: 'All genres',
    filter_all_licenses: 'All license types',
    lic_f2p: 'Free-to-Play',
    lic_oss: 'Open Source',
    lic_freeware: 'Freeware',
    lic_included: 'Included Free',
    sort_featured: 'Sort: Featured',
    sort_newest: 'Sort: Newest',
    sort_title: 'Sort: A – Z',
    sort_platform: 'Sort: Platform',
    btn_reset: 'Reset',
    btn_details: 'Details',
    btn_open_official: 'Open official page',
    btn_save: 'Save game',
    btn_saved: 'Saved',
    btn_copy_link: 'Copy link',
    empty_title: 'No matching games found',
    empty_desc: 'Try clearing a filter or searching with a shorter keyword.',
    legal_note: 'Legal notice: NEXORA indexes only legally free games (official Free-to-Play store pages, open-source software, and verified homebrew/freeware repositories). No pirated ROMs, PKGs, or cracked files are hosted or linked.',
    platforms_eyebrow: 'ONE DESTINATION. FIVE PLATFORMS.',
    platforms_title_1: 'SELECT YOUR',
    platforms_title_2: 'PLATFORM',
    platforms_desc: 'Jump straight into verified PC, PS5, PS4, PS3, or PS2 libraries with clean categorization and instant links.',
    news_eyebrow: 'UPDATES & RELEASES',
    news_title_1: 'LATEST',
    news_title_2: 'INTEL',
    news_badge: 'VERIFIED FEED',
    footer_copy: 'Built for legal free gaming across PC & PlayStation.',
    showing: (n) => `Showing ${n} verified game${n === 1 ? '' : 's'}`,
    games_count: (n) => `${n} game${n === 1 ? '' : 's'}`,
    meta_platform: 'Platform(s)',
    meta_genre: 'Genre',
    meta_license: 'License',
    meta_year: 'Year',
    meta_source: 'Official Source',
    verify_note: 'Opens directly on the official publisher store or repository in a new tab.',
    copied: 'Link copied to clipboard.',
    saved_added: 'Added to Saved list.',
    saved_removed: 'Removed from Saved list.',
    read_more: 'Official link ↗',
    lang_switch: 'العربية',
    news_empty: 'No news updates published yet.',
    sponsored: 'Sponsored Ad'
  },
  ar: {
    skip_to_games: 'انتقل إلى الألعاب',
    brand_tagline: 'عالم الألعاب المتكامل',
    nav_all: 'الكل',
    nav_saved: 'المحفوظة',
    nav_news: 'الأخبار',
    nav_catalog: 'المكتبة',
    nav_admin: 'الإدارة',
    hero_eyebrow: 'ألعاب مجانية موثّقة · روابط رسمية فقط',
    hero_title_1: 'العب',
    hero_title_2: 'بلا',
    hero_title_3: 'حدود.',
    hero_desc: 'دليل سريع بتصميم مستوحى من PSPKG يجمع الألعاب المجانية قانونياً لأجهزة PC و PS5 و PS4 و PS3 و PS2 من المتاجر الرسمية والمشاريع مفتوحة المصدر.',
    cta_browse: 'تصفّح المكتبة',
    cta_platforms: 'جميع المنصات',
    metric_titles: 'ألعاب موثّقة',
    metric_platforms: 'منصات',
    metric_official: 'روابط رسمية',
    metric_source: 'مصدر البيانات',
    catalog_eyebrow: 'تصفّح نظيف · بحث فوري',
    catalog_title_1: 'مكتبة',
    catalog_title_2: 'الألعاب',
    view_grid: 'شبكة',
    view_list: 'قائمة',
    search_placeholder: 'ابحث عن لعبة أو استوديو أو PS5 أو PS2...',
    filter_all_genres: 'كل التصنيفات',
    filter_all_licenses: 'كل أنواع الترخيص',
    lic_f2p: 'مجانية للعب',
    lic_oss: 'مفتوحة المصدر',
    lic_freeware: 'مجانية رسمياً',
    lic_included: 'مضمنة مجاناً',
    sort_featured: 'الترتيب: المميزة',
    sort_newest: 'الترتيب: الأحدث',
    sort_title: 'الترتيب: أبجدي',
    sort_platform: 'الترتيب: المنصة',
    btn_reset: 'إعادة ضبط',
    btn_details: 'التفاصيل',
    btn_open_official: 'فتح الصفحة الرسمية',
    btn_save: 'حفظ اللعبة',
    btn_saved: 'تم الحفظ',
    btn_copy_link: 'نسخ الرابط',
    empty_title: 'لا توجد ألعاب مطابقة',
    empty_desc: 'جرّب إزالة أحد الفلاتر أو البحث بكلمة أقصر.',
    legal_note: 'تنبيه قانوني: يعرض موقع NEXORA فقط الألعاب المجانية قانونياً (المتاجر الرسمية المجانية، المشاريع مفتوحة المصدر، وألعاب الهومبرو المجانية الموثّقة). لا نستضيف أو نربط أي ملفات مقرصنة.',
    platforms_eyebrow: 'وجهة واحدة. خمس منصات.',
    platforms_title_1: 'اختر',
    platforms_title_2: 'منصتك',
    platforms_desc: 'انتقل مباشرة إلى مكتبة PC أو PS5 أو PS4 أو PS3 أو PS2 بتنظيم واضح وروابط رسمية فورية.',
    news_eyebrow: 'التحديثات والإصدارات',
    news_title_1: 'آخر',
    news_title_2: 'الأخبار',
    news_badge: 'مصدر موثّق',
    footer_copy: 'منصة للألعاب المجانية القانونية على PC وبلايستيشن.',
    showing: (n) => `عرض ${n} لعبة موثّقة`,
    games_count: (n) => `${n} ألعاب`,
    meta_platform: 'المنصة / المنصات',
    meta_genre: 'التصنيف',
    meta_license: 'الترخيص',
    meta_year: 'السنة',
    meta_source: 'المصدر الرسمي',
    verify_note: 'يفتح الرابط مباشرة في الصفحة الرسمية للمتجر أو المستودع في نافذة جديدة.',
    copied: 'تم نسخ الرابط بنجاح.',
    saved_added: 'تمت الإضافة إلى المحفوظات.',
    saved_removed: 'تمت الإزالة من المحفوظات.',
    read_more: 'الرابط الرسمي ↗',
    lang_switch: 'EN',
    news_empty: 'لا توجد أخبار منشورة حالياً.',
    sponsored: 'إعلان ممول'
  }
};

const state = {
  games: [],
  categories: [],
  news: [],
  settings: {},
  sourceMode: 'STATIC',
  lang: loadPref(STORAGE_LANG, 'en'),
  view: loadPref(STORAGE_VIEW, 'grid'),
  platform: 'all',
  genre: 'all',
  license: 'all',
  sort: 'featured',
  query: '',
  saved: new Set(loadSaved()),
  activeGame: null
};

function loadPref(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === 'ar' || v === 'en' || v === 'grid' || v === 'list' ? v : fallback;
  } catch {
    return fallback;
  }
}

function loadSaved() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_SAVED) || '[]');
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function persistSaved() {
  try {
    localStorage.setItem(STORAGE_SAVED, JSON.stringify([...state.saved]));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Only allow safe https:// URLs (or root-relative /api/media/ paths) to prevent javascript: XSS.
 */
function safeUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.startsWith('/api/media/')) return trimmed;
  try {
    const u = new URL(trimmed);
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
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'dataset' && typeof v === 'object') {
      for (const [dk, dv] of Object.entries(v)) node.dataset[dk] = String(dv);
    } else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function t(key) {
  return I18N[state.lang][key] ?? I18N.en[key] ?? key;
}

let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 2200);
}

function gameTitle(game) {
  return state.lang === 'ar' && game.title_ar ? game.title_ar : game.title;
}

function gameSummary(game) {
  return state.lang === 'ar' && game.summary_ar ? game.summary_ar : game.summary;
}

function categoryName(slug) {
  const found = state.categories.find((c) => c.slug === slug);
  if (!found) return slug;
  return state.lang === 'ar' ? found.name_ar : found.name_en;
}

function licenseLabel(type) {
  const info = LICENSE_LABELS[type];
  if (!info) return type;
  return state.lang === 'ar' ? info.ar : info.en;
}

function buildMediaElement(game) {
  const cover = safeUrl(game.cover_url);
  if (!cover) {
    return buildVectorCover(game);
  }
  const wrap = document.createDocumentFragment();
  const img = el('img', {
    src: cover,
    alt: gameTitle(game),
    loading: 'lazy',
    decoding: 'async',
    referrerpolicy: 'no-referrer'
  });
  img.addEventListener('error', () => {
    const parent = img.parentElement;
    if (!parent) return;
    img.replaceWith(buildVectorCover(game));
  }, { once: true });
  wrap.append(img);
  return wrap;
}

function supportsPlatform(game, target) {
  if (target === 'all') return true;
  if (target === 'saved') return state.saved.has(game.slug);
  const list = Array.isArray(game.platforms) ? game.platforms : [game.primary_platform];
  return game.primary_platform === target || list.includes(target);
}

function filteredGames() {
  const q = state.query.trim().toLowerCase();
  const list = state.games.filter((g) => {
    if (!supportsPlatform(g, state.platform)) return false;
    if (state.genre !== 'all' && g.genre !== state.genre) return false;
    if (state.license !== 'all' && g.license_type !== state.license) return false;
    if (q) {
      const hay = [
        g.title, g.title_ar, g.developer, g.genre, g.primary_platform,
        ...(Array.isArray(g.platforms) ? g.platforms : []),
        g.license_type, g.source_label, g.summary, g.summary_ar
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  switch (state.sort) {
    case 'newest':
      list.sort((a, b) => (Number(b.release_year) || 0) - (Number(a.release_year) || 0));
      break;
    case 'title':
      list.sort((a, b) => gameTitle(a).localeCompare(gameTitle(b), state.lang));
      break;
    case 'platform':
      list.sort((a, b) => String(a.primary_platform).localeCompare(String(b.primary_platform)));
      break;
    default:
      list.sort((a, b) => (Number(b.featured) - Number(a.featured)) || a.title.localeCompare(b.title));
  }
  return list;
}

function applyLanguage() {
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  document.getElementById('langLabel').textContent = t('lang_switch');

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    const val = I18N[state.lang][key];
    if (typeof val === 'string') node.textContent = val;
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((node) => {
    const val = I18N[state.lang][node.dataset.i18nPlaceholder];
    if (typeof val === 'string') node.setAttribute('placeholder', val);
  });

  renderAnnouncement();
  applySiteSettings();
  renderTopAd();
  renderCategories();
  renderPlatformCards();
  renderNews();
  renderGames();
}

function applySiteSettings() {
  const s = state.settings || {};
  const isAr = state.lang === 'ar';
  if (s.site_name) {
    document.title = `${s.site_name} — PC & PlayStation Free Games`;
    const hName = document.getElementById('headerSiteName');
    const fName = document.getElementById('footerSiteName');
    if (hName) hName.textContent = s.site_name;
    if (fName) fName.textContent = s.site_name;
  }
  const tag = isAr ? s.brand_tagline_ar : s.brand_tagline_en;
  if (tag) document.getElementById('headerTagline').textContent = tag;

  const eye = isAr ? s.hero_eyebrow_ar : s.hero_eyebrow_en;
  if (eye) document.getElementById('heroEyebrow').textContent = eye;

  const hTitle = isAr ? s.hero_title_ar : s.hero_title_en;
  if (hTitle) document.getElementById('heroHeading').textContent = hTitle;

  const hDesc = isAr ? s.hero_desc_ar : s.hero_desc_en;
  if (hDesc) document.getElementById('heroDesc').textContent = hDesc;

  const hCta = isAr ? s.hero_cta_ar : s.hero_cta_en;
  if (hCta) document.getElementById('heroCtaText').textContent = hCta;

  const foot = isAr ? s.footer_copy_ar : s.footer_copy_en;
  if (foot) document.getElementById('footerCopyText').textContent = foot;

  const legal = isAr ? s.legal_note_ar : s.legal_note_en;
  if (legal) document.getElementById('legalNoteText').textContent = legal;
}

function renderTopAd() {
  const slot = document.getElementById('topAdSlot');
  if (!slot) return;
  const s = state.settings || {};
  const img = safeUrl(s.ad_top_banner_img || '');
  const href = safeUrl(s.ad_top_banner_url || '');
  const label = (s.ad_top_banner_label || '').trim();
  const adsenseClient = (s.adsense_client || '').trim();
  const adsenseSlot = (s.adsense_slot_top || '').trim();

  slot.replaceChildren();
  if (img && href) {
    slot.append(
      el('a', { href, target: '_blank', rel: 'noopener noreferrer sponsored', className: 'ad-card ad-card-banner' },
        el('span', { className: 'ad-label', text: label || t('sponsored') }),
        el('img', { src: img, alt: label || 'Advertisement', loading: 'lazy' })
      )
    );
    slot.hidden = false;
    return;
  }
  if (href && label) {
    slot.append(
      el('a', { href, target: '_blank', rel: 'noopener noreferrer sponsored', className: 'ad-card' },
        el('span', { className: 'ad-label', text: t('sponsored') }),
        el('strong', { text: label }),
        el('span', { text: '↗' })
      )
    );
    slot.hidden = false;
    return;
  }
  if (/^ca-pub-\d{10,20}$/.test(adsenseClient) && /^\d{6,16}$/.test(adsenseSlot)) {
    slot.append(el('div', { className: 'ad-card' },
      el('ins', {
        className: 'adsbygoogle',
        'data-ad-client': adsenseClient,
        'data-ad-slot': adsenseSlot,
        'data-ad-format': 'auto',
        'data-full-width-responsive': 'true'
      })
    ));
    slot.hidden = false;
    if (!document.querySelector('script[data-adsense]')) {
      const sc = document.createElement('script');
      sc.async = true;
      sc.dataset.adsense = '1';
      sc.crossOrigin = 'anonymous';
      sc.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(adsenseClient)}`;
      document.head.append(sc);
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {}
    return;
  }
  slot.hidden = true;
}

function renderAnnouncement() {
  const bar = document.getElementById('announcementBar');
  const txt = document.getElementById('announcementText');
  const msg = state.lang === 'ar'
    ? (state.settings.announcement_ar || state.settings.announcement_en)
    : (state.settings.announcement_en || state.settings.announcement_ar);
  if (msg && msg.trim()) {
    txt.textContent = msg.trim();
    bar.hidden = false;
  } else {
    bar.hidden = true;
  }
}

function renderCategories() {
  const select = document.getElementById('genreFilter');
  const current = state.genre;
  select.replaceChildren(el('option', { value: 'all', text: t('filter_all_genres') }));
  for (const cat of state.categories) {
    select.append(el('option', {
      value: cat.slug,
      text: state.lang === 'ar' ? cat.name_ar : cat.name_en
    }));
  }
  select.value = state.categories.some((c) => c.slug === current) ? current : 'all';
}

function renderPlatformCards() {
  const container = document.getElementById('platformCards');
  container.replaceChildren();
  for (const [key, info] of Object.entries(PLATFORM_INFO)) {
    const count = state.games.filter((g) => supportsPlatform(g, key)).length;
    const tile = el('button', {
      type: 'button',
      className: 'platform-tile',
      dataset: { p: key },
      onClick: () => {
        setPlatform(key);
        document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
      }
    },
      el('strong', { text: info.label }),
      el('span', { text: state.lang === 'ar' ? info.desc_ar : info.desc_en }),
      el('div', { className: 'tile-count', text: t('games_count')(count) })
    );
    container.append(tile);
  }
}

function renderNews() {
  const container = document.getElementById('newsContainer');
  container.replaceChildren();
  if (!state.news.length) {
    container.append(el('div', { className: 'news-card' }, el('p', { text: t('news_empty') })));
    return;
  }
  for (const item of state.news) {
    const headline = state.lang === 'ar' && item.title_ar ? item.title_ar : item.title_en;
    const body = state.lang === 'ar' && item.body_ar ? item.body_ar : item.body_en;
    const href = safeUrl(item.official_url);
    const card = el('article', { className: 'news-card' },
      el('div', { className: 'news-top' },
        el('span', { className: 'news-tag', text: item.tag || 'UPDATE' }),
        el('span', { className: 'news-date', text: String(item.published_at || '').slice(0, 10) })
      ),
      el('h3', { text: headline }),
      el('p', { text: body }),
      href ? el('a', { href, target: '_blank', rel: 'noopener noreferrer', text: t('read_more') }) : null
    );
    container.append(card);
  }
}

function syncActivePlatformButtons() {
  document.querySelectorAll('[data-platform-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.platformTab === state.platform);
  });
  document.querySelectorAll('[data-platform-chip]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.platformChip === state.platform);
  });
  document.getElementById('savedCountBadge').textContent = String(state.saved.size);
}

function toggleSave(slug) {
  if (state.saved.has(slug)) {
    state.saved.delete(slug);
    showToast(t('saved_removed'));
  } else {
    state.saved.add(slug);
    showToast(t('saved_added'));
  }
  persistSaved();
  syncActivePlatformButtons();
  renderGames();
  if (state.activeGame && state.activeGame.slug === slug) {
    updateModalSaveButton(state.activeGame);
  }
}

function updateModalSaveButton(game) {
  const btn = document.getElementById('modalSaveBtn');
  const saved = state.saved.has(game.slug);
  btn.textContent = saved ? `♥ ${t('btn_saved')}` : `♡ ${t('btn_save')}`;
}

function openModal(game) {
  state.activeGame = game;
  const dialog = document.getElementById('gameModal');
  const media = document.getElementById('modalMedia');
  media.replaceChildren(buildMediaElement(game));

  const badges = document.getElementById('modalBadges');
  badges.replaceChildren();
  const platforms = Array.isArray(game.platforms) ? game.platforms : [game.primary_platform];
  for (const p of platforms) {
    badges.append(el('span', { className: 'platform-pill', dataset: { p }, text: p.toUpperCase() }));
  }
  badges.append(el('span', { className: 'license-pill', text: licenseLabel(game.license_type) }));

  document.getElementById('modalTitle').textContent = gameTitle(game);
  document.getElementById('modalStudio').textContent = game.developer || '';
  document.getElementById('modalDesc').textContent = gameSummary(game);

  const meta = document.getElementById('modalMeta');
  meta.replaceChildren(
    el('div', {}, el('dt', { text: t('meta_platform') }), el('dd', { text: platforms.map((p) => p.toUpperCase()).join(' · ') })),
    el('div', {}, el('dt', { text: t('meta_genre') }), el('dd', { text: categoryName(game.genre) })),
    el('div', {}, el('dt', { text: t('meta_license') }), el('dd', { text: licenseLabel(game.license_type) })),
    el('div', {}, el('dt', { text: t('meta_year') }), el('dd', { text: game.release_year ? String(game.release_year) : '—' })),
    el('div', {}, el('dt', { text: t('meta_source') }), el('dd', { text: game.source_label || 'Official' }))
  );

  const official = safeUrl(game.official_url);
  const linkEl = document.getElementById('modalOfficialLink');
  if (official) {
    const gateOn = state.settings?.gate_enabled !== '0';
    if (gateOn) {
      linkEl.href = `/download.html?game=${encodeURIComponent(game.slug)}&step=1`;
      linkEl.removeAttribute('target');
      linkEl.removeAttribute('rel');
    } else {
      linkEl.href = official;
      linkEl.target = '_blank';
      linkEl.rel = 'noopener noreferrer';
    }
    linkEl.hidden = false;
    document.getElementById('modalOfficialLabel').textContent = `${t('btn_open_official')} (${game.source_label || 'Official'})`;
  } else {
    linkEl.hidden = true;
  }

  document.getElementById('modalVerifyNote').textContent = t('verify_note');
  updateModalSaveButton(game);
  dialog.showModal();
}

function renderGames() {
  const container = document.getElementById('gameContainer');
  const empty = document.getElementById('emptyState');
  const meta = document.getElementById('resultsMeta');

  container.classList.toggle('list-view', state.view === 'list');
  document.getElementById('viewGridBtn').classList.toggle('active', state.view === 'grid');
  document.getElementById('viewGridBtn').setAttribute('aria-pressed', String(state.view === 'grid'));
  document.getElementById('viewListBtn').classList.toggle('active', state.view === 'list');
  document.getElementById('viewListBtn').setAttribute('aria-pressed', String(state.view === 'list'));

  const list = filteredGames();
  meta.textContent = t('showing')(list.length);
  container.replaceChildren();

  if (!list.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  for (const game of list) {
    const isSaved = state.saved.has(game.slug);
    const licShort = LICENSE_LABELS[game.license_type]?.short || 'FREE';

    const card = el('article', { className: 'game-card' },
      el('div', { className: 'card-media', onClick: () => openModal(game) },
        buildMediaElement(game),
        el('div', { className: 'badge-row' },
          el('span', { className: 'platform-pill', dataset: { p: game.primary_platform }, text: game.primary_platform.toUpperCase() }),
          el('span', { className: 'license-pill', text: licShort })
        ),
        el('button', {
          type: 'button',
          className: `save-btn${isSaved ? ' saved' : ''}`,
          'aria-label': isSaved ? t('btn_saved') : t('btn_save'),
          'aria-pressed': String(isSaved),
          text: isSaved ? '♥' : '♡',
          onClick: (e) => {
            e.stopPropagation();
            toggleSave(game.slug);
          }
        })
      ),
      el('div', { className: 'card-body' },
        el('div', {},
          el('h3', { className: 'card-title', text: gameTitle(game), onClick: () => openModal(game) }),
          el('p', {
            className: 'card-meta',
            text: `${categoryName(game.genre)} · ${game.developer}${game.release_year ? ` · ${game.release_year}` : ''}`
          })
        ),
        el('p', { className: 'card-summary', text: gameSummary(game) }),
        el('div', { className: 'card-footer' },
          el('span', { className: 'card-source', text: game.source_label || 'Official' }),
          el('button', {
            type: 'button',
            className: 'card-cta',
            text: `${t('btn_details')} →`,
            onClick: () => openModal(game)
          })
        )
      )
    );
    container.append(card);
  }
}

function setPlatform(p) {
  state.platform = p;
  syncActivePlatformButtons();
  renderGames();
}

function resetFilters() {
  state.platform = 'all';
  state.genre = 'all';
  state.license = 'all';
  state.sort = 'featured';
  state.query = '';
  document.getElementById('searchInput').value = '';
  document.getElementById('genreFilter').value = 'all';
  document.getElementById('licenseFilter').value = 'all';
  document.getElementById('sortSelect').value = 'featured';
  syncActivePlatformButtons();
  renderGames();
}

async function fetchJson(url) {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function loadData() {
  // Prefer live Cloudflare Workers + D1 API; fall back gracefully to verified static JSON (e.g. GitHub Pages)
  try {
    const [meta, gamesRes] = await Promise.all([
      fetchJson('/api/meta'),
      fetchJson('/api/games?limit=200')
    ]);
    state.games = Array.isArray(gamesRes.games) ? gamesRes.games : [];
    state.categories = Array.isArray(meta.categories) ? meta.categories : [];
    state.news = Array.isArray(meta.news) ? meta.news : [];
    state.settings = meta.settings && typeof meta.settings === 'object' ? meta.settings : {};
    state.sourceMode = 'D1 API';
  } catch {
    const fallback = await fetchJson('/data/catalog.json');
    state.games = Array.isArray(fallback.games) ? fallback.games : [];
    state.categories = Array.isArray(fallback.categories) ? fallback.categories : [];
    state.news = Array.isArray(fallback.news) ? fallback.news : [];
    state.settings = fallback.settings && typeof fallback.settings === 'object' ? fallback.settings : {};
    state.sourceMode = 'VERIFIED';
  }

  document.getElementById('metricTotal').textContent = String(state.games.length);
  document.getElementById('metricMode').textContent = state.sourceMode;
  try {
    if (!localStorage.getItem(STORAGE_LANG) && (state.settings.default_lang === 'ar' || state.settings.default_lang === 'en')) {
      state.lang = state.settings.default_lang;
    }
  } catch {}
  applyLanguage();

  // Deep link support (?game=slug or ?platform=ps5)
  const params = new URLSearchParams(window.location.search);
  const pParam = params.get('platform');
  if (pParam && ['pc', 'ps5', 'ps4', 'ps3', 'ps2'].includes(pParam)) {
    setPlatform(pParam);
  }
  const gSlug = params.get('game');
  if (gSlug) {
    const match = state.games.find((g) => g.slug === gSlug);
    if (match) openModal(match);
  }
}

function wireEvents() {
  document.querySelectorAll('[data-platform-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setPlatform(btn.dataset.platformTab);
      document.getElementById('mainNav').classList.remove('open');
      document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
      document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
    });
  });

  document.querySelectorAll('[data-platform-chip]').forEach((btn) => {
    btn.addEventListener('click', () => setPlatform(btn.dataset.platformChip));
  });

  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.query = e.target.value;
    renderGames();
  });

  document.getElementById('genreFilter').addEventListener('change', (e) => {
    state.genre = e.target.value;
    renderGames();
  });

  document.getElementById('licenseFilter').addEventListener('change', (e) => {
    state.license = e.target.value;
    renderGames();
  });

  document.getElementById('sortSelect').addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderGames();
  });

  document.getElementById('resetFiltersBtn').addEventListener('click', resetFilters);
  document.getElementById('emptyResetBtn').addEventListener('click', resetFilters);

  document.getElementById('viewGridBtn').addEventListener('click', () => {
    state.view = 'grid';
    try { localStorage.setItem(STORAGE_VIEW, 'grid'); } catch {}
    renderGames();
  });

  document.getElementById('viewListBtn').addEventListener('click', () => {
    state.view = 'list';
    try { localStorage.setItem(STORAGE_VIEW, 'list'); } catch {}
    renderGames();
  });

  document.getElementById('langToggle').addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'ar' : 'en';
    try { localStorage.setItem(STORAGE_LANG, state.lang); } catch {}
    applyLanguage();
  });

  document.getElementById('searchFocusBtn').addEventListener('click', () => {
    const input = document.getElementById('searchInput');
    input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => input.focus(), 180);
  });

  document.getElementById('menuBtn').addEventListener('click', (e) => {
    const nav = document.getElementById('mainNav');
    const open = nav.classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', String(open));
  });

  // Keyboard shortcuts: Ctrl+K or / focuses search
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      document.getElementById('searchInput').focus();
    } else if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      document.getElementById('searchInput').focus();
    }
  });

  // Modal controls
  const modal = document.getElementById('gameModal');
  document.getElementById('modalCloseBtn').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });
  modal.addEventListener('close', () => { state.activeGame = null; });

  document.getElementById('modalSaveBtn').addEventListener('click', () => {
    if (state.activeGame) toggleSave(state.activeGame.slug);
  });

  document.getElementById('modalCopyBtn').addEventListener('click', async () => {
    if (!state.activeGame) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?game=${encodeURIComponent(state.activeGame.slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast(t('copied'));
    } catch {
      showToast(shareUrl);
    }
  });
}

syncActivePlatformButtons();
wireEvents();
loadData();
