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
    (tagsHtml ? '<div class="detail-tags">' + tagsHtml + '</div>' : '') +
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

function selectCharacter(id) {
  selectedId = id;
  updateGridSelection();
  renderDetail(getSelectedCharacter());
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
selectCharacter('beary');
syncLanguage();
