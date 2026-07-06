import { applyLanguageVisibility } from '/assets/js/lang.js';

const emojiPage = document.querySelector('.emoji-page');
const decks = JSON.parse(document.getElementById('emoji-decks-data').textContent);
const deckListEl = document.getElementById('deckList');
const detailEl = document.getElementById('deckDetail');

let selectedId = decks[0]?.id ?? null;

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
  applyLanguageVisibility(emojiPage);
}

function qrUrl(link) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(link)}`;
}

function renderDetail(deck) {
  if (!deck) {
    detailEl.innerHTML = '';
    return;
  }

  detailEl.innerHTML =
    `<h2 class="deck-detail-title"><span class="eng">${deck.name_eng}</span><span class="chn">${deck.name_chn}</span></h2>` +
    `<p class="deck-detail-intro"><span class="eng">${deck.intro_eng}</span><span class="chn">${deck.intro_chn}</span></p>` +
    `<p class="deck-detail-author"><span class="eng">Author: ${deck.author_eng}</span><span class="chn">作者：${deck.author_chn}</span></p>` +
    `<div class="deck-download-block">` +
    `<div class="deck-download-visual">` +
    `<img class="deck-qr" src="${qrUrl(deck.download_url)}" width="200" height="200" alt="QR code" />` +
    `</div>` +
    `<a class="deck-download-link" href="${deck.download_url}" target="_blank" rel="noopener">` +
    `<span class="eng">Download sticker pack</span><span class="chn">下载表情包</span>` +
    `</a>` +
    `</div>`;

  detailEl.classList.add('visible');
  syncLanguage();
}

function updateSelection() {
  deckListEl.querySelectorAll('.deck-row').forEach((row) => {
    row.classList.toggle('selected', row.dataset.id === selectedId);
    row.setAttribute('aria-pressed', row.dataset.id === selectedId ? 'true' : 'false');
  });
}

function selectDeck(id) {
  selectedId = id;
  updateSelection();
  renderDetail(decks.find((d) => d.id === id) ?? null);
}

deckListEl.addEventListener('click', (e) => {
  const row = e.target.closest('.deck-row');
  if (!row?.dataset.id) return;
  selectDeck(row.dataset.id);
});

document.getElementById('lang')?.addEventListener('click', () => {
  setTimeout(syncLanguage, 0);
});

if (selectedId) selectDeck(selectedId);
else syncLanguage();
