(function () {
  const searchInput = document.getElementById('app-search');
  const rows = [...document.querySelectorAll('#app-list .app-row')];
  const noResults = document.getElementById('app-no-results');
  const tabs = [...document.querySelectorAll('.category-tab')];
  let activeCategory = 'all';

  if (!searchInput || rows.length === 0) return;

  rows.forEach((row) => {
    const parts = [
      ...row.querySelectorAll('.app-name .eng, .app-name .chn, .app-desc .eng, .app-desc .chn'),
    ]
      .map((el) => el.textContent.trim().toLowerCase())
      .filter(Boolean);
    row.dataset.search = parts.join(' ');
  });

  function updateSearchPlaceholder() {
    const langBtn = document.getElementById('lang');
    const isEng = !langBtn || langBtn.textContent === 'Eng';
    searchInput.placeholder = isEng
      ? searchInput.dataset.placeholderEng
      : searchInput.dataset.placeholderChn;
  }

  function filterApps() {
    const query = searchInput.value.trim().toLowerCase();
    let visibleCount = 0;

    rows.forEach((row) => {
      const category = row.dataset.category;
      const categoryMatch = activeCategory === 'all' || category === activeCategory;
      const searchMatch = !query || row.dataset.search.includes(query);
      const matches = categoryMatch && searchMatch;
      row.hidden = !matches;
      if (matches) visibleCount += 1;
    });

    noResults?.classList.toggle('visible', visibleCount === 0);
  }

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCategory = tab.dataset.category;
      tabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
      filterApps();
    });
  });

  searchInput.addEventListener('input', filterApps);

  document.getElementById('lang')?.addEventListener('click', () => {
    setTimeout(updateSearchPlaceholder, 0);
  });

  updateSearchPlaceholder();
})();
