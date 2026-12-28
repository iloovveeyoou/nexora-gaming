let csrfToken = '';
let currentUser = null;
let cachedGames = [];

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

function showMsg(id, msg) {
  const box = document.getElementById(id);
  if (!box) return;
  if (msg) {
    box.textContent = msg;
    box.hidden = false;
  } else {
    box.hidden = true;
    box.textContent = '';
  }
}

async function api(path, options = {}) {
  const headers = { Accept: 'application/json', ...(options.headers || {}) };
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (csrfToken && options.method && options.method !== 'GET') {
    headers['X-CSRF-Token'] = csrfToken;
  }
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers,
    body: options.json !== undefined ? JSON.stringify(options.json) : options.body
  });
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    data = await res.json();
  }
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function initAuth() {
  showMsg('authError', '');
  document.getElementById('apiUnavailable').hidden = true;

  try {
    const status = await api('/api/auth/status');
    if (status.needs_setup) {
      document.getElementById('authHeading').textContent = 'Initial Admin Setup';
      document.getElementById('setupForm').hidden = false;
      document.getElementById('loginForm').hidden = true;
      return;
    }

    try {
      const me = await api('/api/auth/me');
      currentUser = me.user;
      csrfToken = me.csrf_token;
      enterDashboard();
    } catch {
      document.getElementById('authHeading').textContent = 'Administrator Sign In';
      document.getElementById('loginForm').hidden = false;
      document.getElementById('setupForm').hidden = true;
    }
  } catch {
    // Strictly refuse frontend-only auth fallback
    document.getElementById('apiUnavailable').hidden = false;
    document.getElementById('loginForm').hidden = true;
    document.getElementById('setupForm').hidden = true;
  }
}

async function enterDashboard() {
  document.getElementById('authShell').hidden = true;
  document.getElementById('dashboard').hidden = false;
  document.getElementById('logoutBtn').hidden = false;
  document.getElementById('signedInMeta').textContent = `Signed in as ${currentUser.email} (${currentUser.role})`;
  await refreshAll();
}

async function refreshAll() {
  try {
    const [gamesRes, catsRes, newsRes, settingsRes, auditRes] = await Promise.all([
      api('/api/admin/games'),
      api('/api/admin/categories'),
      api('/api/admin/news'),
      api('/api/admin/settings'),
      api('/api/admin/audit')
    ]);
    cachedGames = gamesRes.games || [];
    renderGamesTable(cachedGames);
    renderCategoriesTable(catsRes.categories || []);
    renderNewsTable(newsRes.news || []);
    fillSettings(settingsRes.settings || {});
    renderAuditTable(auditRes.logs || []);

    document.getElementById('statGames').textContent = String(cachedGames.length);
    document.getElementById('statCats').textContent = String((catsRes.categories || []).length);
    document.getElementById('statNews').textContent = String((newsRes.news || []).length);
  } catch (err) {
    showMsg('dashError', err.message);
  }
}

function renderGamesTable(games) {
  const tbody = document.getElementById('gamesTableBody');
  tbody.replaceChildren();
  for (const g of games) {
    const tr = el('tr', {},
      el('td', { text: g.title }),
      el('td', {}, el('span', { className: 'badge', text: g.primary_platform })),
      el('td', { text: g.genre }),
      el('td', { text: g.license_type }),
      el('td', { text: g.published ? 'Published' : 'Draft' }),
      el('td', { className: 'actions' },
        el('button', { type: 'button', className: 'btn btn-ghost btn-sm', text: 'Edit', onClick: () => populateGameForm(g) }),
        el('button', { type: 'button', className: 'btn btn-danger btn-sm', text: 'Delete', onClick: () => deleteGame(g) })
      )
    );
    tbody.append(tr);
  }
}

function populateGameForm(g) {
  document.getElementById('gameFormTitle').textContent = `Edit Game: ${g.title}`;
  document.getElementById('gameId').value = String(g.id);
  document.getElementById('gameTitle').value = g.title || '';
  document.getElementById('gameTitleAr').value = g.title_ar || '';
  document.getElementById('gameSlug').value = g.slug || '';
  document.getElementById('gamePlatform').value = g.primary_platform || 'pc';
  document.getElementById('gamePlatforms').value = Array.isArray(g.platforms) ? g.platforms.join(',') : '';
  document.getElementById('gameGenre').value = g.genre || '';
  document.getElementById('gameLicense').value = g.license_type || 'free-to-play';
  document.getElementById('gameDeveloper').value = g.developer || '';
  document.getElementById('gameYear').value = g.release_year ? String(g.release_year) : '';
  document.getElementById('gameSourceLabel').value = g.source_label || '';
  document.getElementById('gameUrl').value = g.official_url || '';
  document.getElementById('gameCoverUrl').value = g.cover_url || '';
  document.getElementById('gameSummary').value = g.summary || '';
  document.getElementById('gameSummaryAr').value = g.summary_ar || '';
  document.getElementById('gameFeatured').checked = Boolean(g.featured);
  document.getElementById('gamePublished').checked = Boolean(g.published);
  document.getElementById('gameCancelEditBtn').hidden = false;
  document.getElementById('gameTitle').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetGameForm() {
  document.getElementById('gameForm').reset();
  document.getElementById('gameId').value = '';
  document.getElementById('gamePublished').checked = true;
  document.getElementById('gameFormTitle').textContent = 'Add New Game';
  document.getElementById('gameCancelEditBtn').hidden = true;
}

async function deleteGame(g) {
  if (!window.confirm(`Delete "${g.title}" permanently?`)) return;
  showMsg('dashError', '');
  try {
    await api(`/api/admin/games/${encodeURIComponent(g.id)}`, { method: 'DELETE' });
    showMsg('dashOk', `Deleted "${g.title}".`);
    await refreshAll();
  } catch (err) {
    showMsg('dashError', err.message);
  }
}

function renderCategoriesTable(cats) {
  const tbody = document.getElementById('categoriesTableBody');
  tbody.replaceChildren();
  for (const c of cats) {
    tbody.append(el('tr', {},
      el('td', { text: c.slug }),
      el('td', { text: c.name_en }),
      el('td', { text: c.name_ar }),
      el('td', {}, el('button', {
        type: 'button',
        className: 'btn btn-danger btn-sm',
        text: 'Delete',
        onClick: async () => {
          if (!window.confirm(`Delete category "${c.slug}"?`)) return;
          try {
            await api(`/api/admin/categories/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
            showMsg('dashOk', `Category "${c.slug}" deleted.`);
            await refreshAll();
          } catch (err) {
            showMsg('dashError', err.message);
          }
        }
      }))
    ));
  }
}

function renderNewsTable(items) {
  const tbody = document.getElementById('newsTableBody');
  tbody.replaceChildren();
  for (const n of items) {
    tbody.append(el('tr', {},
      el('td', { text: n.title_en }),
      el('td', {}, el('span', { className: 'badge', text: n.tag || 'UPDATE' })),
      el('td', { text: String(n.published_at || '').slice(0, 10) }),
      el('td', {}, el('button', {
        type: 'button',
        className: 'btn btn-danger btn-sm',
        text: 'Delete',
        onClick: async () => {
          if (!window.confirm(`Delete news "${n.title_en}"?`)) return;
          try {
            await api(`/api/admin/news/${encodeURIComponent(n.id)}`, { method: 'DELETE' });
            showMsg('dashOk', 'News item deleted.');
            await refreshAll();
          } catch (err) {
            showMsg('dashError', err.message);
          }
        }
      }))
    ));
  }
}

function fillSettings(s) {
  document.getElementById('setSiteName').value = s.site_name || 'NEXORA';
  document.getElementById('setDefaultLang').value = s.default_lang || 'en';
  document.getElementById('setAnnouncementEn').value = s.announcement_en || '';
  document.getElementById('setAnnouncementAr').value = s.announcement_ar || '';
}

function renderAuditTable(logs) {
  const tbody = document.getElementById('auditTableBody');
  tbody.replaceChildren();
  for (const row of logs) {
    tbody.append(el('tr', {},
      el('td', { text: String(row.created_at || '').replace('T', ' ').slice(0, 19) }),
      el('td', { text: row.actor_email || 'system' }),
      el('td', {}, el('span', { className: 'badge', text: row.action })),
      el('td', { text: row.target || '—' })
    ));
  }
}

function wireEvents() {
  document.querySelectorAll('.tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`panel-${btn.dataset.tab}`).classList.add('active');
    });
  });

  document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('authError', '');
    try {
      const res = await api('/api/auth/login', {
        method: 'POST',
        json: {
          email: document.getElementById('loginEmail').value.trim(),
          password: document.getElementById('loginPassword').value
        }
      });
      currentUser = res.user;
      csrfToken = res.csrf_token;
      document.getElementById('loginPassword').value = '';
      enterDashboard();
    } catch (err) {
      showMsg('authError', err.message);
    }
  });

  document.getElementById('setupForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('authError', '');
    try {
      const res = await api('/api/auth/setup', {
        method: 'POST',
        json: {
          setup_token: document.getElementById('setupToken').value,
          email: document.getElementById('setupEmail').value.trim(),
          password: document.getElementById('setupPassword').value
        }
      });
      currentUser = res.user;
      csrfToken = res.csrf_token;
      document.getElementById('setupToken').value = '';
      document.getElementById('setupPassword').value = '';
      enterDashboard();
    } catch (err) {
      showMsg('authError', err.message);
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {}
    csrfToken = '';
    currentUser = null;
    document.getElementById('dashboard').hidden = true;
    document.getElementById('logoutBtn').hidden = true;
    document.getElementById('authShell').hidden = false;
    await initAuth();
  });

  document.getElementById('gameCancelEditBtn').addEventListener('click', resetGameForm);

  document.getElementById('gameForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('dashError', '');
    showMsg('dashOk', '');
    const id = document.getElementById('gameId').value;
    const rawPlatforms = document.getElementById('gamePlatforms').value
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const primary = document.getElementById('gamePlatform').value;
    const yearVal = document.getElementById('gameYear').value.trim();

    const payload = {
      title: document.getElementById('gameTitle').value.trim(),
      title_ar: document.getElementById('gameTitleAr').value.trim(),
      slug: document.getElementById('gameSlug').value.trim().toLowerCase(),
      primary_platform: primary,
      platforms: rawPlatforms.length ? rawPlatforms : [primary],
      genre: document.getElementById('gameGenre').value.trim().toLowerCase(),
      license_type: document.getElementById('gameLicense').value,
      developer: document.getElementById('gameDeveloper').value.trim(),
      release_year: yearVal ? Number(yearVal) : null,
      source_label: document.getElementById('gameSourceLabel').value.trim(),
      official_url: document.getElementById('gameUrl').value.trim(),
      cover_url: document.getElementById('gameCoverUrl').value.trim() || null,
      summary: document.getElementById('gameSummary').value.trim(),
      summary_ar: document.getElementById('gameSummaryAr').value.trim(),
      featured: document.getElementById('gameFeatured').checked,
      published: document.getElementById('gamePublished').checked
    };

    try {
      if (id) {
        await api(`/api/admin/games/${encodeURIComponent(id)}`, { method: 'PATCH', json: payload });
        showMsg('dashOk', 'Game updated.');
      } else {
        await api('/api/admin/games', { method: 'POST', json: payload });
        showMsg('dashOk', 'Game added.');
      }
      resetGameForm();
      await refreshAll();
    } catch (err) {
      showMsg('dashError', err.message);
    }
  });

  document.getElementById('categoryForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('dashError', '');
    try {
      await api('/api/admin/categories', {
        method: 'POST',
        json: {
          slug: document.getElementById('catSlug').value.trim().toLowerCase(),
          name_en: document.getElementById('catNameEn').value.trim(),
          name_ar: document.getElementById('catNameAr').value.trim()
        }
      });
      e.target.reset();
      showMsg('dashOk', 'Category added.');
      await refreshAll();
    } catch (err) {
      showMsg('dashError', err.message);
    }
  });

  document.getElementById('newsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('dashError', '');
    try {
      await api('/api/admin/news', {
        method: 'POST',
        json: {
          title_en: document.getElementById('newsTitleEn').value.trim(),
          title_ar: document.getElementById('newsTitleAr').value.trim(),
          tag: document.getElementById('newsTag').value.trim() || 'UPDATE',
          official_url: document.getElementById('newsUrl').value.trim() || null,
          body_en: document.getElementById('newsBodyEn').value.trim(),
          body_ar: document.getElementById('newsBodyAr').value.trim()
        }
      });
      e.target.reset();
      showMsg('dashOk', 'News item published.');
      await refreshAll();
    } catch (err) {
      showMsg('dashError', err.message);
    }
  });

  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('dashError', '');
    try {
      await api('/api/admin/settings', {
        method: 'PUT',
        json: {
          site_name: document.getElementById('setSiteName').value.trim(),
          default_lang: document.getElementById('setDefaultLang').value,
          announcement_en: document.getElementById('setAnnouncementEn').value.trim(),
          announcement_ar: document.getElementById('setAnnouncementAr').value.trim()
        }
      });
      showMsg('dashOk', 'Settings saved.');
      await refreshAll();
    } catch (err) {
      showMsg('dashError', err.message);
    }
  });

  document.getElementById('uploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    showMsg('dashError', '');
    const fileInput = document.getElementById('mediaFile');
    const file = fileInput.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await api('/api/admin/upload', { method: 'POST', body: formData });
      const box = document.getElementById('uploadResult');
      box.textContent = `Uploaded! Use this cover URL: ${res.url}`;
      box.hidden = false;
      fileInput.value = '';
      showMsg('dashOk', 'Image uploaded to R2.');
    } catch (err) {
      showMsg('dashError', err.message);
    }
  });
}

wireEvents();
initAuth();
