---
layout: page
title: 'Apps'
title-chn: '软件库'
nav_id: apps
---

<div class="app-store-shell">
  <div class="app-store-header">
    <h1><span class="eng">Apps</span><span class="chn">软件库</span></h1>
    <p>
      <span class="eng">Access the popular apps at Bear Resort!</span
      ><span class="chn">查看小熊乐园的劲爆软件！</span>
    </p>
  </div>

  <nav class="category-tabs" role="group" aria-label="App filters">
    <button class="category-tab active" data-category="all" aria-pressed="true" type="button">
      <span class="eng">All</span><span class="chn">全部</span>
    </button>
    <button class="category-tab" data-category="onsite" aria-pressed="false" type="button">
      <span class="eng">On-site</span><span class="chn">站内</span>
    </button>
    <button class="category-tab" data-category="sister" aria-pressed="false" type="button">
      <span class="eng">Sister sites</span><span class="chn">姊妹站点</span>
    </button>
  </nav>

  <div class="app-search-wrap">
    <input
      class="app-search"
      id="app-search"
      type="search"
      autocomplete="off"
      placeholder="Search apps…"
      data-placeholder-eng="Search apps…"
      data-placeholder-chn="搜索软件…"
    />
  </div>

  <div class="app-store" id="app-list">
    {% for app in site.data.apps %}
      {% include app-row.html app=app %}
    {% endfor %}
    {% for app in site.data.sister-sites %}
      {% include app-row.html app=app %}
    {% endfor %}
  </div>

  <p class="app-no-results" id="app-no-results">
    <span class="eng">No apps match your search.</span>
    <span class="chn">没有匹配的软件。</span>
  </p>
</div>

<script src="{{ '/assets/js/apps-filter.js' | relative_url }}"></script>
