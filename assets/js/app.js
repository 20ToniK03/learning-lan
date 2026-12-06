/* ============================================================
   Локальные сети - интерактивность
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Русская форма множественного числа: plural(4, 'раздел', 'раздела', 'разделов')
  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
    return many;
  }
  const STORE = {
    theme: 'ls-theme',
    studied: 'ls-studied-v1',
    last: 'ls-last-chapter'
  };

  /* ---------- Тема ---------- */
  const root = document.documentElement;
  const themeBtn = $('#themeToggle');
  const sunIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const moonIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3a6.5 6.5 0 0 0 9.8 9.8z"/></svg>';

  function applyTheme(theme, persist) {
    root.dataset.theme = theme;
    if (themeBtn) {
      themeBtn.innerHTML = theme === 'dark' ? sunIcon : moonIcon;
      themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему');
    }
    if (persist) localStorage.setItem(STORE.theme, theme);
  }

  let savedTheme = localStorage.getItem(STORE.theme);
  if (!savedTheme) savedTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(savedTheme, false);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      applyTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true);
    });
  }

  /* ---------- Полоса прокрутки: скрыть/показать ---------- */
  const scrollbarBtn = $('#scrollbarToggle');
  function applyScrollbar(hidden, persist) {
    root.classList.toggle('no-scrollbar', hidden);
    if (scrollbarBtn) {
      scrollbarBtn.classList.toggle('active', hidden);
      scrollbarBtn.setAttribute('aria-pressed', String(hidden));
    }
    if (persist) localStorage.setItem('ls-scrollbar', hidden ? 'hidden' : 'shown');
  }
  let scrollbarHidden = localStorage.getItem('ls-scrollbar') === 'hidden';
  applyScrollbar(scrollbarHidden, false);
  if (scrollbarBtn) {
    scrollbarBtn.addEventListener('click', () => {
      applyScrollbar(!root.classList.contains('no-scrollbar'), true);
    });
  }

  /* ---------- Статус главы и заметки ---------- */
  const chapters = $$('.chapter[data-chapter]');
  const total = chapters.length;
  const progressFill = $('#progressFill');
  const progressPct = $('#progressPct');
  const progressCount = $('#progressCount');
  const progressFootCount = $('#progressFootCount');
  const navLinks = $$('.nav-link[data-target]');
  const courseParts = $$('.course-part[data-chapters]');

  const STATUS_KEY = 'ls-status-v1';
  const NOTES_KEY = 'ls-notes-v1';

  function getStatus() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATUS_KEY) || 'null');
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
    } catch (e) {}
    // миграция со старого ключа «изучено»
    try {
      const old = JSON.parse(localStorage.getItem(STORE.studied) || '[]');
      const obj = {};
      (Array.isArray(old) ? old : []).forEach(id => { if (typeof id === 'string') obj[id] = 'studied'; });
      return obj;
    } catch (e) { return {}; }
  }
  function setStatus(id, status) {
    const s = getStatus();
    if (status) s[id] = status; else delete s[id];
    localStorage.setItem(STATUS_KEY, JSON.stringify(s));
  }
  function getNotes() {
    try {
      const n = JSON.parse(localStorage.getItem(NOTES_KEY) || 'null');
      return (n && typeof n === 'object' && !Array.isArray(n)) ? n : {};
    } catch (e) { return {}; }
  }
  function setNote(id, text) {
    const n = getNotes();
    if (text && text.trim()) n[id] = text; else delete n[id];
    localStorage.setItem(NOTES_KEY, JSON.stringify(n));
  }

  function checkIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';
  }
  function circleIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/></svg>';
  }
  function reviewIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
  }
  function noteIcon() {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
  }

  function updateStatusUI() {
    const status = getStatus();
    const notes = getNotes();
    const studiedCount = chapters.filter(c => status[c.dataset.chapter] === 'studied').length;
    const reviewCount = chapters.filter(c => status[c.dataset.chapter] === 'review').length;
    const pct = total ? Math.round(studiedCount / total * 100) : 0;

    if (progressFill) progressFill.style.width = pct + '%';
    if (progressPct) progressPct.textContent = pct + '%';
    if (progressCount) progressCount.textContent = studiedCount + ' из ' + total;
    if (progressFootCount) progressFootCount.textContent = studiedCount + ' / ' + total + ' глав' + (reviewCount ? ' · повторить ' + reviewCount : '');

    chapters.forEach(ch => {
      const id = ch.dataset.chapter;
      const st = status[id] || null;
      ch.classList.toggle('studied', st === 'studied');
      ch.classList.toggle('review', st === 'review');

      const btnStudied = $('.st-studied[data-chapter="' + id + '"]', ch);
      const btnReview = $('.st-review[data-chapter="' + id + '"]', ch);
      const btnNote = $('.st-note[data-chapter="' + id + '"]', ch);

      if (btnStudied) {
        btnStudied.classList.toggle('active', st === 'studied');
        btnStudied.innerHTML = (st === 'studied' ? checkIcon() : circleIcon()) + ' Изучено';
      }
      if (btnReview) {
        btnReview.classList.toggle('active', st === 'review');
        btnReview.innerHTML = reviewIcon() + ' Повторить';
      }
      if (btnNote) btnNote.classList.toggle('has-note', !!notes[id]);

      const nav = $('.nav-link[data-target="' + id + '"]');
      if (nav) {
        nav.classList.toggle('studied', st === 'studied');
        nav.classList.toggle('review', st === 'review');
        nav.classList.toggle('note', !!notes[id]);
        const statusIcon = $('.nav-check', nav);
        if (statusIcon) setStatusIcon(statusIcon, st === 'review' ? 'review' : 'check');
      }
    });

    courseParts.forEach(part => {
      const ids = part.dataset.chapters.split(',').map(s => s.trim()).filter(Boolean);
      const done = ids.filter(id => status[id] === 'studied').length;
      const bar = $('.part-progress i', part);
      const meta = $('.part-meta span:last-child', part);
      if (bar) bar.style.width = (ids.length ? Math.round(done / ids.length * 100) : 0) + '%';
      if (meta) meta.textContent = done + ' / ' + ids.length;
    });
  }

  // Заменяем кнопку «изучено» на группу статусов + добавляем редактор заметки
  chapters.forEach(ch => {
    const id = ch.dataset.chapter;
    const oldBtn = $('.mark-btn[data-chapter="' + id + '"]', ch);
    if (oldBtn) {
      const group = document.createElement('div');
      group.className = 'status-group';
      group.innerHTML =
        '<button class="mark-btn st-studied" data-chapter="' + id + '" type="button">Изучено</button>' +
        '<button class="mark-btn st-review" data-chapter="' + id + '" type="button">Повторить</button>' +
        '<button class="mark-btn st-note" data-chapter="' + id + '" type="button">Заметка</button>';
      oldBtn.replaceWith(group);
    }
    const meta = $('.chapter-meta', ch);
    if (meta) {
      const editor = document.createElement('div');
      editor.className = 'note-editor';
      editor.dataset.chapter = id;
      editor.hidden = true;
      editor.innerHTML = '<textarea class="note-input" id="note-' + id + '" data-chapter="' + id + '" placeholder="Заметка по этой главе (сохраняется автоматически)..."></textarea>';
      meta.insertAdjacentElement('afterend', editor);
    }
  });

  // Иконки статуса и заметки в боковом меню (справа от текста)
  function makeNavIcon(className, pathDs) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    pathDs.forEach(d => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  // Один значок статуса: галочка (изучено) или повторение (повторить) - на одном месте
  function setStatusIcon(icon, type) {
    icon.setAttribute('stroke-linejoin', 'round');
    while (icon.firstChild) icon.removeChild(icon.firstChild);
    const paths = type === 'review'
      ? ['M17 1l4 4-4 4', 'M3 11V9a4 4 0 0 1 4-4h14', 'M7 23l-4-4 4-4', 'M21 13v2a4 4 0 0 1-4 4H3']
      : ['M20 6 9 17l-5-5'];
    paths.forEach(d => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      icon.appendChild(p);
    });
    icon.classList.toggle('is-review', type === 'review');
  }

  navLinks.forEach(a => {
    const icons = document.createElement('span');
    icons.className = 'nav-icons';
    const existingCheck = a.querySelector('.nav-check');
    if (existingCheck) icons.appendChild(existingCheck);
    icons.appendChild(makeNavIcon('nav-note', ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z']));
    a.appendChild(icons);
  });

  // Обработчики статусов и заметок (делегирование)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.st-studied, .st-review, .st-note');
    if (!btn) return;
    const id = btn.dataset.chapter;
    if (btn.classList.contains('st-studied')) {
      setStatus(id, getStatus()[id] === 'studied' ? null : 'studied');
    } else if (btn.classList.contains('st-review')) {
      setStatus(id, getStatus()[id] === 'review' ? null : 'review');
    } else if (btn.classList.contains('st-note')) {
      const ch = document.getElementById(id);
      const editor = $('.note-editor[data-chapter="' + id + '"]', ch || document);
      if (editor) {
        const show = editor.hidden;
        editor.hidden = !show;
        if (show) {
          const input = $('.note-input', editor);
          if (input) { input.value = getNotes()[id] || ''; input.focus(); }
        }
      }
    }
    updateStatusUI();
  });

  document.addEventListener('input', (e) => {
    const ta = e.target.closest('.note-input');
    if (!ta) return;
    setNote(ta.dataset.chapter, ta.value);
    updateStatusUI();
  });

  const resetBtn = $('#resetProgress');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('Сбросить отметки и заметки всех глав?')) {
        localStorage.removeItem(STATUS_KEY);
        localStorage.removeItem(NOTES_KEY);
        localStorage.removeItem(STORE.studied);
        updateStatusUI();
      }
    });
  }

  /* ---------- Оглавление глав ---------- */
  chapters.forEach((ch, ci) => {
    const id = ch.dataset.chapter;
    const body = $('.chapter-body', ch);
    if (!body) return;
    const headings = $$('h2', body);
    if (headings.length < 2) return;
    headings.forEach((h, i) => {
      if (!h.id) h.id = 'sec-' + id + '-' + i;
    });
    const toc = document.createElement('details');
    toc.className = 'chapter-toc';
    toc.innerHTML = '<summary>В этой главе - ' + headings.length + ' ' + plural(headings.length, 'раздел', 'раздела', 'разделов') + '</summary><ol>' +
      headings.map(h => '<li><a href="#' + h.id + '">' + escapeHtml(h.textContent.trim()) + '</a></li>').join('') +
      '</ol>';
    const lead = $('.chapter-lead', ch);
    if (lead && lead.parentNode) lead.parentNode.insertBefore(toc, lead.nextSibling);
    else body.parentNode.insertBefore(toc, body);
  });

  /* ---------- Прокрутка и активная глава ---------- */
  const headerCurrent = $('#headerCurrent');
  let activeId = null;

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    navLinks.forEach(a => a.classList.toggle('active', a.dataset.target === id));
    const ch = id ? document.getElementById(id) : null;
    if (ch && headerCurrent) {
      const title = ch.dataset.title || $('h1', ch)?.textContent || '';
      headerCurrent.textContent = title;
      if (id !== 'start') localStorage.setItem(STORE.last, id);
    }
  }

  const readProgress = $('#readProgress');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0;
      if (readProgress) readProgress.style.width = pct + '%';

      const probe = window.scrollY + 150;
      let current = null;
      for (const ch of chapters) {
        if (ch.offsetTop <= probe) current = ch.dataset.chapter;
      }
      if (current) setActive(current);
      else setActive('start');
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Мобильное меню ---------- */
  const sidebar = $('#sidebar');
  const scrim = $('#scrim');
  const menuToggle = $('#menuToggle');
  function closeMenu() {
    sidebar?.classList.remove('open');
    scrim?.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('no-scroll');
  }
  if (menuToggle && sidebar && scrim) {
    menuToggle.addEventListener('click', () => {
      const open = !sidebar.classList.contains('open');
      sidebar.classList.toggle('open', open);
      scrim.classList.toggle('open', open);
      menuToggle.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('no-scroll', open);
    });
    scrim.addEventListener('click', closeMenu);
    $$('.nav-link', sidebar).forEach(a => a.addEventListener('click', closeMenu));
  }

  /* ---------- Поиск ---------- */
  const searchModal = $('#searchModal');
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');
  const searchOpeners = $$('[data-search-open]');
  const searchClose = $('#searchClose');
  let searchIndex = [];
  let searchActive = -1;
  let searchItems = [];

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  function normalize(str) {
    return String(str).toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  }

  function buildSearchIndex() {
    searchIndex = [];
    chapters.forEach(ch => {
      const chId = ch.dataset.chapter;
      const chTitle = ch.dataset.title || $('h1', ch)?.textContent || '';
      let currentHeading = '';
      $$('.chapter-body h2, .chapter-body h3, .chapter-body p, .chapter-body li, .chapter-body td', ch).forEach(el => {
        if (el.closest('.note-source') || el.closest('.chapter-toc')) return;
        if (el.matches('h2, h3')) {
          currentHeading = el.textContent.trim();
          searchIndex.push({
            el, chapter: chTitle, chapterId: chId, heading: currentHeading,
            text: currentHeading, kind: 'heading'
          });
          return;
        }
        const text = el.textContent.replace(/\s+/g, ' ').trim();
        if (text.length < 28) return;
        searchIndex.push({
          el, chapter: chTitle, chapterId: chId, heading: currentHeading,
          text, kind: 'text'
        });
      });
    });
  }

  function highlight(text, query) {
    const safe = escapeHtml(text);
    if (!query) return safe;
    const tokens = normalize(query).split(' ').filter(t => t.length > 1).map(escapeRegex);
    if (!tokens.length) return safe;
    try {
      return safe.replace(new RegExp('(' + tokens.join('|') + ')', 'gi'), '<mark>$1</mark>');
    } catch (e) { return safe; }
  }

  function renderSearch(query) {
    if (!searchResults) return;
    const q = normalize(query);
    if (!q) {
      searchResults.innerHTML = '<div class="search-hint">Введите тему, термин или вопрос - например «коммутатор», «TTL», «витая пара».</div>';
      searchItems = [];
      searchActive = -1;
      return;
    }
    const tokens = q.split(' ').filter(Boolean);
    const scored = [];
    for (const item of searchIndex) {
      const hay = normalize(item.chapter + ' ' + item.heading + ' ' + item.text);
      if (!tokens.every(t => hay.includes(t))) continue;
      let score = 0;
      const title = normalize(item.chapter + ' ' + item.heading);
      if (title.includes(q)) score += 12;
      for (const t of tokens) {
        if (title.includes(t)) score += 4;
        if (normalize(item.text).includes(t)) score += 1;
      }
      if (item.kind === 'heading') score += 2;
      scored.push({ item, score });
    }
    scored.sort((a, b) => b.score - a.score);
    searchItems = scored.slice(0, 18).map(s => s.item);
    searchActive = -1;
    if (!searchItems.length) {
      searchResults.innerHTML = '<div class="search-hint">Ничего не найдено. Попробуйте другой запрос.</div>';
      return;
    }
    searchResults.innerHTML = searchItems.map((item, i) => {
      let snippet = item.text;
      if (snippet.length > 190) {
        const pos = normalize(snippet).indexOf(tokens[0]);
        const start = Math.max(0, pos > 60 ? pos - 55 : 0);
        snippet = (start > 0 ? '…' : '') + snippet.slice(start, start + 190) + '…';
      }
      return '<button class="search-result" data-index="' + i + '">' +
        '<span class="sr-top"><b>' + escapeHtml(item.chapter) + '</b>' +
        (item.heading && item.kind !== 'heading' ? '<span>· ' + escapeHtml(item.heading) + '</span>' : '') + '</span>' +
        '<span class="sr-title">' + highlight(item.kind === 'heading' ? item.text : (item.heading || item.text), query) + '</span>' +
        (item.kind !== 'heading' ? '<span class="sr-snippet">' + highlight(snippet, query) + '</span>' : '') +
        '</button>';
    }).join('');
  }

  function openSearch() {
    if (!searchModal) return;
    searchModal.classList.add('open');
    document.body.classList.add('no-scroll');
    renderSearch('');
    setTimeout(() => searchInput?.focus(), 30);
  }
  function closeSearch() {
    searchModal?.classList.remove('open');
    document.body.classList.remove('no-scroll');
    if (searchInput) searchInput.value = '';
    searchItems = [];
    searchActive = -1;
  }
  searchOpeners.forEach(btn => btn.addEventListener('click', openSearch));
  searchClose?.addEventListener('click', closeSearch);
  searchModal?.addEventListener('click', e => { if (e.target === searchModal) closeSearch(); });
  searchInput?.addEventListener('input', e => renderSearch(e.target.value));
  searchInput?.addEventListener('keydown', e => {
    if (!searchItems.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      searchActive += e.key === 'ArrowDown' ? 1 : -1;
      if (searchActive < 0) searchActive = searchItems.length - 1;
      if (searchActive >= searchItems.length) searchActive = 0;
      $$('.search-result', searchResults).forEach((el, i) => el.classList.toggle('active', i === searchActive));
      const activeEl = $('.search-result.active', searchResults);
      activeEl?.scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const item = searchItems[searchActive >= 0 ? searchActive : 0];
      if (item) goToSearchItem(item);
    }
  });
  searchResults?.addEventListener('click', e => {
    const btn = e.target.closest('.search-result');
    if (!btn) return;
    const item = searchItems[Number(btn.dataset.index)];
    if (item) goToSearchItem(item);
  });
  function goToSearchItem(item) {
    closeSearch();
    if (!item.el) return;
    const y = item.el.getBoundingClientRect().top + window.scrollY - 96;
    window.scrollTo({ top: y, behavior: 'smooth' });
    item.el.style.transition = 'background .3s';
    item.el.style.background = 'color-mix(in srgb, var(--amber) 16%, transparent)';
    setTimeout(() => { item.el.style.background = ''; }, 1800);
  }

  document.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); openSearch(); return;
    }
    if (!typing && e.key === '/') { e.preventDefault(); openSearch(); return; }
    if (e.key === 'Escape') {
      if (searchModal?.classList.contains('open')) closeSearch();
      closeLightbox();
      closeMenu();
    }
  });

  /* ---------- Лайтбокс ---------- */
  const lightbox = $('#lightbox');
  const lightboxImg = $('#lightboxImg');
  const lightboxCaption = $('#lightboxCaption');
  function openLightbox(img) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = img.currentSrc || img.src;
    lightboxImg.alt = img.alt || '';
    if (lightboxCaption) {
      const fig = img.closest('figure');
      lightboxCaption.textContent = fig?.querySelector('figcaption')?.textContent?.trim() || img.alt || '';
    }
    lightbox.classList.add('open');
    document.body.classList.add('no-scroll');
  }
  function closeLightbox() {
    if (!lightbox?.classList.contains('open')) return;
    lightbox.classList.remove('open');
    document.body.classList.remove('no-scroll');
    if (lightboxImg) lightboxImg.removeAttribute('src');
  }
  document.addEventListener('click', e => {
    const img = e.target.closest('img[data-zoom]');
    if (img) { openLightbox(img); return; }
    if (e.target === lightbox || e.target.closest('.lightbox-close')) closeLightbox();
  });
  $('#lightboxClose')?.addEventListener('click', closeLightbox);

  /* ---------- Продолжить чтение ---------- */
  const continueBtn = $('#continueBtn');
  if (continueBtn) {
    const last = localStorage.getItem(STORE.last);
    if (last && last !== 'start') {
      const ch = document.getElementById(last);
      if (ch) {
        const title = ch.dataset.title || $('h1', ch)?.textContent || '';
        continueBtn.textContent = 'Продолжить: ' + title;
        continueBtn.href = '#' + last;
      }
    }
  }

  /* ---------- Навигация: карточки разделов кликабельны ---------- */
  courseParts.forEach(part => {
    part.addEventListener('click', () => {
      const ids = part.dataset.chapters.split(',').map(s => s.trim()).filter(Boolean);
      const target = ids[0] && document.getElementById(ids[0]);
      if (!target) return;
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      try { history.pushState(null, '', '#' + ids[0]); } catch (err) { /* file:// может запрещать */ }
    });
  });

  /* ---------- Инициализация ---------- */
  // Схемы можно открывать в лайтбоксе, чтобы рассмотреть мелкие подписи
  $$('.diagram img').forEach(img => img.setAttribute('data-zoom', ''));
  buildSearchIndex();
  updateStatusUI();
  renderSearch('');
})();
