import { applyLanguageVisibility } from '/assets/js/lang.js';
import { CHARACTERS, COMING_SOON, FACTION_ICONS } from './database.js';

const registerPage = document.querySelector('.register-page');

function syncNavInsets() {
  const topNav = document.querySelector('.topnav');
  const botNav = document.querySelector('.botnav');
  const top = topNav ? topNav.offsetHeight : 49;
  const bottom = botNav ? botNav.offsetHeight : 37;
  document.documentElement.style.setProperty('--register-top', `${top}px`);
  document.documentElement.style.setProperty('--register-bottom', `${bottom}px`);
}

syncNavInsets();
window.addEventListener('resize', syncNavInsets);

function syncLanguage() {
  applyLanguageVisibility(registerPage);
}

const subtitleTrigger = document.getElementById('subtitleTrigger');
const subtitleDialog = document.getElementById('subtitleDialog');
const subtitleDialogClose = document.getElementById('subtitleDialogClose');

function openSubtitleDialog() {
  if (!subtitleDialog) return;
  subtitleDialog.classList.add('open');
  subtitleDialog.setAttribute('aria-hidden', 'false');
  syncLanguage();
  subtitleDialogClose?.focus();
}

function closeSubtitleDialog() {
  if (!subtitleDialog) return;
  subtitleDialog.classList.remove('open');
  subtitleDialog.setAttribute('aria-hidden', 'true');
  subtitleTrigger?.focus();
}

registerPage?.addEventListener('click', (e) => {
  const trigger = e.target.closest('#subtitleTrigger');
  if (trigger) {
    e.preventDefault();
    openSubtitleDialog();
    return;
  }
  if (e.target.closest('#subtitleDialogClose')) {
    e.preventDefault();
    closeSubtitleDialog();
    return;
  }
  if (e.target === subtitleDialog) {
    closeSubtitleDialog();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && subtitleDialog?.classList.contains('open')) {
    closeSubtitleDialog();
  }
});

function categoryIcons(categories) {
  return [...new Set(categories.map((c) => FACTION_ICONS[c]).filter(Boolean))];
}

function tagIcons(tag) {
  if (tag.icons) return tag.icons;
  const text = `${tag.eng} ${tag.chn}`.toLowerCase();
  const icons = [];
  if (text.includes('ursalino') || text.includes('熊手')) icons.push(FACTION_ICONS.ursalinos);
  if (text.includes('meowstar') || text.includes('喵星人')) icons.push(FACTION_ICONS.meowstars);
  if (text.includes('admin') || text.includes('管理员')) icons.push(FACTION_ICONS.admins);
  return [...new Set(icons)];
}

function iconImgsHtml(icons, className) {
  return icons.map((src) => `<img class="${className}" src="${src}" alt="">`).join('');
}

function slotBadgesHtml(categories) {
  const icons = categoryIcons(categories);
  if (!icons.length) return '';
  return `<div class="slot-badges">${iconImgsHtml(icons, 'slot-badge')}</div>`;
}

let activeCategory = 'all';
let selectedId = null;

const gridEl = document.getElementById('charGrid');
const detailEl = document.getElementById('charDetail');
const emptyEl = document.getElementById('detailEmpty');

function buildGridSlot(c) {
  const slot = document.createElement('button');
  slot.className =
    'char-slot' +
    (selectedId === c.id ? ' selected' : '') +
    (c.slotStyle === 'static' ? ' slot-static' : '');
  slot.type = 'button';
  slot.setAttribute('aria-label', c.nameEng);
  slot.dataset.id = c.id;

  if (c.image) {
    slot.innerHTML =
      '<img class="slot-portrait" src="' +
      c.image +
      '" alt="' +
      c.nameEng +
      '">' +
      slotBadgesHtml(c.categories);
  } else {
    slot.classList.add('placeholder-slot');
    slot.innerHTML =
      '<span class="placeholder-icon">' +
      (c.placeholder || '🐻') +
      '</span>' +
      slotBadgesHtml(c.categories);
  }

  return slot;
}

function getSelectedCharacter() {
  return CHARACTERS.find((c) => c.id === selectedId) || null;
}

function getDetailImage(c) {
  return c.imageAnimated || c.image;
}

function usesAnimatedPortrait(c) {
  return Boolean(c.imageAnimated);
}

function attachPortraitFallback(wrap, img, char) {
  if (!char.imageAnimated || !char.image || img.dataset.fallback) return;
  img.addEventListener(
    'error',
    () => {
      if (img.dataset.fallback) return;
      img.dataset.fallback = '1';
      img.src = char.image;
    },
    { once: true }
  );
}

function tagHtml(tag) {
  const icons = tagIcons(tag);
  const iconPart = icons.length ? iconImgsHtml(icons, 'detail-tag-icon') : '';
  return (
    `<span class="detail-tag${tag.dual ? ' dual' : ''}">` +
    iconPart +
    `<span class="eng">${tag.eng}</span><span class="chn">${tag.chn}</span></span>`
  );
}

const EMOJI_DECK_LABELS = {
  s1: { eng: 'Emoji · S1', chn: '表情包 · S1' },
  s2: { eng: 'Emoji · S2', chn: '表情包 · S2' },
  s3: { eng: 'Emoji · S3', chn: '表情包 · S3' },
  s4: { eng: 'Emoji · S4', chn: '表情包 · S4' },
  s5: { eng: 'Emoji · S5', chn: '表情包 · S5' },
  s6: { eng: 'Emoji · S6', chn: '表情包 · S6' },
  s7: { eng: 'Emoji · S7', chn: '表情包 · S7' },
  s8: { eng: 'Emoji · S8', chn: '表情包 · S8' },
  s9: { eng: 'Emoji · S9', chn: '表情包 · S9' },
};

function emojiLinksHtml(char) {
  const decks = char.emojiDecks || [];
  if (!decks.length) return '';
  return decks
    .map((id) => {
      const label = EMOJI_DECK_LABELS[id] || {
        eng: `Emoji · ${id}`,
        chn: `表情包 · ${id}`,
      };
      return (
        `<a class="detail-emoji-btn" href="/emoji/?deck=${encodeURIComponent(id)}">` +
        `<span class="eng">${label.eng}</span>` +
        `<span class="chn">${label.chn}</span>` +
        `</a>`
      );
    })
    .join('');
}

function visibleCharacters() {
  if (activeCategory === 'all') return CHARACTERS;
  return CHARACTERS.filter((c) => c.categories.includes(activeCategory));
}

function renderGrid() {
  const chars = visibleCharacters();
  gridEl.innerHTML = '';

  chars.forEach((c) => {
    gridEl.appendChild(buildGridSlot(c));
  });

  if (activeCategory === 'ursalinos' || activeCategory === 'meowstars') {
    const soon = document.createElement('div');
    soon.className = 'coming-soon-slot';
    const label = COMING_SOON[activeCategory];
    soon.innerHTML =
      '<span><span class="eng">' +
      label.eng +
      '</span><span class="chn">' +
      label.chn +
      '</span></span>';
    gridEl.appendChild(soon);
  }

  syncLanguage();
}

function updateGridSelection() {
  gridEl.querySelectorAll('.char-slot').forEach((slot) => {
    slot.classList.toggle('selected', slot.dataset.id === selectedId);
  });
}

function renderDetail(char) {
  if (!char) {
    detailEl.classList.remove('visible');
    emptyEl.style.display = '';
    return;
  }

  emptyEl.style.display = 'none';
  detailEl.classList.add('visible');

  let portraitHtml;
  const wrapClass = usesAnimatedPortrait(char)
    ? 'detail-portrait-wrap animated portrait-' + char.id
    : 'detail-portrait-wrap';
  if (getDetailImage(char)) {
    portraitHtml =
      '<img class="detail-portrait" src="' +
      getDetailImage(char) +
      '" alt="' +
      char.nameEng +
      '">';
  } else {
    portraitHtml =
      '<div class="detail-portrait placeholder">' + (char.placeholder || '🐻') + '</div>';
  }

  const tagsHtml = (char.tags || []).map((t) => tagHtml(t)).join('');
  const emojiHtml = emojiLinksHtml(char);
  const tagsRowHtml =
    tagsHtml || emojiHtml ? `<div class="detail-tags">${tagsHtml}${emojiHtml}</div>` : '';

  const linksHtml = (char.links || [])
    .map(
      (l) =>
        '<a href="' +
        l.href +
        '" target="_blank" rel="noopener"><span class="eng">' +
        l.eng +
        '</span><span class="chn">' +
        l.chn +
        '</span></a>'
    )
    .join(' · ');

  const bioHtml = char.bio
    .map(
      (b) =>
        '<li><span class="eng">' + b.eng + '</span><span class="chn">' + b.chn + '</span></li>'
    )
    .join('');

  detailEl.innerHTML =
    '<div class="' +
    wrapClass +
    '">' +
    portraitHtml +
    '</div>' +
    '<h2 class="detail-name"><span class="eng">' +
    char.nameEng +
    '</span> <span class="chn">' +
    char.nameChn +
    '</span></h2>' +
    tagsRowHtml +
    (linksHtml ? '<div class="detail-links">' + linksHtml + '</div>' : '') +
    '<ul class="detail-bio">' +
    bioHtml +
    '</ul>';

  detailEl.style.animation = 'none';
  void detailEl.offsetWidth;
  detailEl.style.animation = '';

  const portraitWrap = detailEl.querySelector('.detail-portrait-wrap');
  const portraitImg = portraitWrap?.querySelector('img.detail-portrait');
  if (portraitWrap && portraitImg) {
    attachPortraitFallback(portraitWrap, portraitImg, char);
  }

  syncLanguage();
}

function selectCharacter(id, { syncUrl = true } = {}) {
  selectedId = id;
  updateGridSelection();
  renderDetail(getSelectedCharacter());
  const slot = gridEl.querySelector(`.char-slot[data-id="${id}"]`);
  slot?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  if (syncUrl && id) {
    const url = new URL(window.location.href);
    url.searchParams.set('char', id);
    window.history.replaceState({}, '', url);
  }
}

function charIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('char');
  if (fromQuery && CHARACTERS.some((c) => c.id === fromQuery)) return fromQuery;
  const hash = window.location.hash.replace(/^#/, '');
  if (hash && CHARACTERS.some((c) => c.id === hash)) return hash;
  return null;
}

gridEl.addEventListener('click', (e) => {
  const slot = e.target.closest('button.char-slot');
  if (!slot?.dataset.id) return;
  selectCharacter(slot.dataset.id);
});

document.querySelectorAll('.category-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeCategory = tab.dataset.category;
    document.querySelectorAll('.category-tab').forEach((t) => {
      const isActive = t === tab;
      t.classList.toggle('active', isActive);
      t.setAttribute('aria-pressed', isActive);
    });

    const visible = visibleCharacters();
    if (selectedId && !visible.find((c) => c.id === selectedId)) {
      selectedId = null;
    }
    renderGrid();
    renderDetail(getSelectedCharacter());
    syncLanguage();
  });
});

renderGrid();
selectCharacter(charIdFromUrl() ?? 'beary');
syncLanguage();
