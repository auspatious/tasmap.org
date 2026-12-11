export function initSearch(map) {
  let searchTimeout = null;
  let searchController = null;
  let currentResults = [];
  let activeIndex = -1;

  const searchBox = document.getElementById('searchbox');
  const searchResults = document.getElementById('search-results');
  const searchContainer = searchBox.closest('.search-container');
  const searchToggle = document.getElementById('search-toggle-btn');

  function closeResults() {
    searchResults.classList.remove('active');
    searchResults.replaceChildren();
    currentResults = [];
    activeIndex = -1;
  }

  function selectResult(result) {
    if (result.boundingbox) {
      const [s, n, w, e] = result.boundingbox.map(Number);
      map.fitBounds([[w, s], [e, n]], { padding: 40 });
    } else {
      map.flyTo({ center: [Number.parseFloat(result.lon), Number.parseFloat(result.lat)], zoom: 14 });
    }
    searchBox.value = result.display_name;
    closeResults();
    searchContainer.classList.remove('expanded');
  }

  function updateActiveOption(nextIndex) {
    const items = searchResults.querySelectorAll('.search-result-item');
    if (items.length === 0) return;

    activeIndex = (nextIndex + items.length) % items.length;
    items.forEach((el, idx) => {
      const selected = idx === activeIndex;
      el.classList.toggle('active', selected);
      el.setAttribute('aria-selected', String(selected));
      if (selected) el.scrollIntoView({ block: 'nearest' });
    });
  }

  function renderResults(results) {
    currentResults = results;
    activeIndex = -1;

    if (results.length === 0) {
      closeResults();
      return;
    }

    const frag = document.createDocumentFragment();
    for (const r of results) {
      const div = document.createElement('div');
      div.className = 'search-result-item';
      div.setAttribute('role', 'option');
      div.setAttribute('aria-selected', 'false');
      div.textContent = r.display_name;
      div.addEventListener('click', () => selectResult(r));
      frag.appendChild(div);
    }

    searchResults.replaceChildren(frag);
    searchResults.classList.add('active');
  }

  async function searchNominatim(query) {
    searchController?.abort();
    searchController = new AbortController();

    const url = 'https://nominatim.openstreetmap.org/search?' + new URLSearchParams({
      format: 'json',
      q: query,
      viewbox: '143.5,-39.5,149,-44',
      bounded: '0',
      limit: '8',
      countrycodes: 'au'
    });

    try {
      const resp = await fetch(url, {
        headers: { 'Accept': 'application/json' },
        signal: searchController.signal
      });
      if (!resp.ok) throw new Error(`Search returned ${resp.status}`);
      const results = await resp.json();
      renderResults(results);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.warn('Search failed', err);
      }
    }
  }

  searchToggle.addEventListener('click', () => {
    searchContainer.classList.toggle('expanded');
    if (searchContainer.classList.contains('expanded')) {
      searchBox.focus();
    } else {
      closeResults();
    }
  });

  searchBox.addEventListener('input', () => {
    clearTimeout(searchTimeout);
    const q = searchBox.value.trim();
    if (q.length < 3) {
      searchController?.abort();
      closeResults();
      return;
    }
    searchTimeout = setTimeout(() => searchNominatim(q), 350);
  });

  searchBox.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' && currentResults.length > 0) {
      e.preventDefault();
      updateActiveOption(activeIndex + 1);
    } else if (e.key === 'ArrowUp' && currentResults.length > 0) {
      e.preventDefault();
      updateActiveOption(activeIndex <= 0 ? currentResults.length - 1 : activeIndex - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = activeIndex >= 0 ? currentResults[activeIndex] : currentResults[0];
      if (target) selectResult(target);
    } else if (e.key === 'Escape') {
      closeResults();
      searchContainer.classList.remove('expanded');
      searchBox.blur();
    }
  });

  searchBox.addEventListener('focus', () => searchBox.select());

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-container')) {
      closeResults();
      searchContainer.classList.remove('expanded');
    }
  });
}
