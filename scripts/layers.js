import {
  CANONICAL_SERVICE_PRIORITY,
  CORE_CATEGORIES,
  LIST_REST,
  POPULAR_LAYER_MATCHERS,
  SERVICE_CATEGORY_MAP,
  SPECIALISED_CATEGORIES,
  SPECIALISED_SERVICE_PATTERNS
} from './config.js';
import { setParam } from './url-state.js';

const categoryByKey = new Map([
  ...CORE_CATEGORIES.map((c, index) => [c.key, { ...c, specialised: false, order: index }]),
  ...SPECIALISED_CATEGORIES.map((c, index) => [c.key, { ...c, specialised: true, order: index }])
]);

function humaniseServiceName(rawService) {
  return rawService
    .replace(/^Public\//, '')
    .replace(/(?:V\d+|Public)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim() || rawService;
}

function resolveCategory(rawService) {
  const mappedKey = SERVICE_CATEGORY_MAP[rawService];
  if (mappedKey && categoryByKey.has(mappedKey)) {
    return categoryByKey.get(mappedKey);
  }

  for (const { pattern, key } of SPECIALISED_SERVICE_PATTERNS) {
    if (pattern.test(rawService) && categoryByKey.has(key)) {
      return categoryByKey.get(key);
    }
  }

  return {
    key: `dynamic-${rawService}`,
    label: humaniseServiceName(rawService),
    specialised: false,
    order: CORE_CATEGORIES.length + 1
  };
}

function normalizeTitle(title) {
  return title.trim().replace(/\s+/g, ' ').toLowerCase();
}

function servicePriority(rawService) {
  const idx = CANONICAL_SERVICE_PRIORITY.indexOf(rawService);
  return idx === -1 ? CANONICAL_SERVICE_PRIORITY.length : idx;
}

function createStatusMessage(text, spin = false) {
  const el = document.createElement('div');
  el.className = 'loading-layers';
  if (spin) {
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-spinner fa-spin';
    icon.setAttribute('aria-hidden', 'true');
    el.append(icon, ' ', text);
  } else {
    el.textContent = text;
  }
  return el;
}

function createCheckIcon() {
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-check';
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function createLayerButton(layer, isActive, onToggle) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = isActive ? 'layer-item active' : 'layer-item';
  btn.dataset.layerId = layer.id;
  btn.dataset.search = layer.searchText;
  btn.setAttribute('aria-pressed', String(isActive));

  const check = document.createElement('span');
  check.className = 'layer-check';
  if (isActive) check.appendChild(createCheckIcon());

  const name = document.createElement('span');
  name.className = 'layer-name';
  name.textContent = layer.title;

  btn.append(check, name);
  btn.addEventListener('click', () => onToggle(layer.id));
  return btn;
}

function createGroupElement({ key, label, collapsed = true, isPopular = false, totalCount = null }) {
  const groupEl = document.createElement('div');
  groupEl.className = collapsed ? 'layer-group collapsed' : 'layer-group';
  groupEl.dataset.group = key;

  const header = document.createElement('button');
  header.type = 'button';
  header.className = 'layer-group-header';
  header.setAttribute('aria-expanded', String(!collapsed));

  const chevron = document.createElement('i');
  chevron.className = 'fa-solid fa-chevron-down group-chevron';
  chevron.setAttribute('aria-hidden', 'true');

  const titleWrap = document.createElement('span');
  titleWrap.className = 'group-title';
  if (isPopular) {
    const star = document.createElement('i');
    star.className = 'fa-solid fa-star popular-star';
    star.setAttribute('aria-hidden', 'true');
    titleWrap.append(star, ' ', label);
  } else {
    titleWrap.textContent = label;
    if (totalCount !== null) {
      const total = document.createElement('span');
      total.className = 'group-total';
      total.textContent = ` (${totalCount})`;
      titleWrap.appendChild(total);
    }
  }

  const countSpan = document.createElement('span');
  countSpan.className = 'group-count';

  header.append(chevron, titleWrap, countSpan);

  const itemsEl = document.createElement('div');
  itemsEl.className = 'layer-group-items';

  header.addEventListener('click', () => {
    const isNowCollapsed = groupEl.classList.toggle('collapsed');
    header.setAttribute('aria-expanded', String(!isNowCollapsed));
  });

  groupEl.append(header, itemsEl);
  return { groupEl, itemsEl };
}

export function initLayers(map, initialLayerIds) {
  const layersById = new Map();
  const activeLayerIds = new Set();

  const listEl = document.getElementById('layer-list');
  const activeSection = document.getElementById('sidebar-active');
  const activeList = document.getElementById('active-layer-list');
  const activeHeading = activeSection.querySelector('h4');
  const activeClearBtn = document.getElementById('active-clear-btn');
  const filterInput = document.getElementById('filter');
  const filterClear = document.getElementById('searchclear');
  const filterStatus = document.getElementById('filter-status');

  function addLayerToMap(layer) {
    const srcId = `overlay-${layer.id}`;
    const lyrId = `overlay-layer-${layer.id}`;
    const tileUrl = `${layer.url}/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857` +
      `&size=512,512&format=png32&transparent=true&layers=show:${layer.meta.id}&f=image`;

    map.addSource(srcId, { type: 'raster', tiles: [tileUrl], tileSize: 512 });
    map.addLayer({ id: lyrId, type: 'raster', source: srcId });

    layer.added = true;
    layer.visible = true;
  }

  function removeLayerFromMap(layerId) {
    const lyrId = `overlay-layer-${layerId}`;
    const srcId = `overlay-${layerId}`;
    if (map.getLayer(lyrId)) map.removeLayer(lyrId);
    if (map.getSource(srcId)) map.removeSource(srcId);

    const layer = layersById.get(layerId);
    if (layer) {
      layer.added = false;
      layer.visible = false;
    }
  }

  function updateLayerListUI() {
    for (const el of listEl.querySelectorAll('.layer-item')) {
      const isActive = activeLayerIds.has(el.dataset.layerId);
      el.classList.toggle('active', isActive);
      el.setAttribute('aria-pressed', String(isActive));
      const check = el.querySelector('.layer-check');
      if (check) {
        if (isActive) {
          check.replaceChildren(createCheckIcon());
        } else {
          check.replaceChildren();
        }
      }
    }

    for (const group of listEl.querySelectorAll('.layer-group')) {
      const activeCount = group.querySelectorAll('.layer-group-items .layer-item.active').length;
      const badge = group.querySelector('.group-count');
      if (badge) badge.textContent = activeCount > 0 ? String(activeCount) : '';
    }

    if (activeLayerIds.size === 0) {
      activeList.replaceChildren();
      if (activeHeading) activeHeading.textContent = 'Active Layers';
      activeClearBtn?.classList.add('hidden');
      activeSection.classList.add('hidden');
      return;
    }

    if (activeHeading) activeHeading.textContent = `Active Layers (${activeLayerIds.size})`;
    activeClearBtn?.classList.remove('hidden');
    activeSection.classList.remove('hidden');

    const frag = document.createDocumentFragment();
    for (const id of activeLayerIds) {
      const layer = layersById.get(id);
      if (layer) frag.appendChild(createLayerButton(layer, true, toggleLayer));
    }
    activeList.replaceChildren(frag);
    applyFilter();
  }

  function toggleLayer(layerId) {
    const layer = layersById.get(layerId);
    if (!layer) return;

    if (activeLayerIds.has(layerId)) {
      removeLayerFromMap(layerId);
      activeLayerIds.delete(layerId);
    } else {
      addLayerToMap(layer);
      activeLayerIds.add(layerId);
    }
    updateLayerListUI();
    setParam('layers', activeLayerIds.size > 0 ? [...activeLayerIds].join(';') : null);
  }

  function clearAllActiveLayers() {
    for (const id of activeLayerIds) {
      removeLayerFromMap(id);
    }
    activeLayerIds.clear();
    updateLayerListUI();
    setParam('layers', null);
  }

  function applyFilter() {
    const tokens = filterInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hasQuery = tokens.length > 0;
    const matches = (el) => {
      const text = el.dataset.search ?? '';
      return tokens.every(t => text.includes(t));
    };

    for (const el of activeList.querySelectorAll('.layer-item')) {
      el.style.display = (!hasQuery || matches(el)) ? '' : 'none';
    }

    let matchCount = 0;
    let specialisedMatchCount = 0;

    for (const group of listEl.querySelectorAll('.layer-group')) {
      const isPopular = group.dataset.group === '__popular__';
      if (isPopular) {
        group.style.display = hasQuery ? 'none' : '';
        continue;
      }

      const inSpecialised = Boolean(group.closest('.specialised-groups'));
      let hasVisible = false;
      for (const el of group.querySelectorAll('.layer-group-items .layer-item')) {
        const match = !hasQuery || matches(el);
        el.style.display = match ? '' : 'none';
        if (match) {
          hasVisible = true;
          if (hasQuery) {
            matchCount += 1;
            if (inSpecialised) specialisedMatchCount += 1;
          }
        }
      }
      group.style.display = hasVisible ? '' : 'none';
      group.classList.toggle('filter-match', hasQuery && hasVisible);
    }

    const specialisedToggle = listEl.querySelector('.specialised-toggle');
    const specialisedGroups = listEl.querySelector('.specialised-groups');
    if (specialisedToggle) {
      specialisedToggle.classList.toggle('hidden', hasQuery);
    }
    if (specialisedGroups) {
      specialisedGroups.classList.toggle('has-filter-match', hasQuery && specialisedMatchCount > 0);
    }

    if (filterStatus) {
      if (!hasQuery) {
        filterStatus.classList.add('hidden');
        filterStatus.textContent = '';
      } else {
        filterStatus.classList.remove('hidden');
        filterStatus.textContent = matchCount > 0
          ? `${matchCount} matching layer${matchCount === 1 ? '' : 's'}`
          : 'No matching layers';
      }
    }
  }

  filterInput.addEventListener('input', applyFilter);
  filterInput.addEventListener('focus', () => filterInput.select());
  filterInput.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && filterInput.value) {
      filterInput.value = '';
      applyFilter();
    }
  });
  filterClear.addEventListener('click', () => {
    filterInput.value = '';
    applyFilter();
  });
  activeClearBtn?.addEventListener('click', clearAllActiveLayers);

  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    const active = document.activeElement;
    if (active && (active.matches('input, textarea, select') || active.isContentEditable)) return;
    e.preventDefault();
    document.getElementById('sidebar')?.classList.remove('hidden');
    filterInput.focus();
  });

  async function discoverEsriLayers(baseURL, startFolder, label) {
    listEl.replaceChildren(createStatusMessage('Loading layers…', true));

    try {
      const catalogResp = await fetch(`${baseURL}${startFolder}?f=pjson`);
      if (!catalogResp.ok) throw new Error(`Catalog request failed (${catalogResp.status})`);
      const catalog = await catalogResp.json();
      const services = (catalog.services || []).filter(s => s.type === 'MapServer');

      const settled = await Promise.allSettled(services.map(async (service) => {
        const rawService = service.name.replace(/^Public\//, '');
        const category = resolveCategory(rawService);
        const serviceURL = `${baseURL}${service.name}/MapServer`;
        const resp = await fetch(`${serviceURL}?f=pjson`);
        if (!resp.ok) throw new Error(`${serviceURL} returned ${resp.status}`);
        const data = await resp.json();
        return (data.layers || []).map(lyr => ({
          id: `${label}-${service.name}-${lyr.id}`,
          rawService,
          categoryKey: category.key,
          categoryLabel: category.label,
          specialised: category.specialised,
          categoryOrder: category.order,
          title: lyr.name,
          searchText: `${lyr.name} ${category.label} ${rawService}`.toLowerCase(),
          meta: lyr,
          url: serviceURL,
          type: 'esri',
          added: false,
          visible: false
        }));
      }));

      const allDiscovered = settled.flatMap((res, i) => {
        if (res.status === 'fulfilled') return res.value;
        console.warn(`Failed to load ${services[i].name}`, res.reason);
        return [];
      });

      const layersByServiceTitle = new Map();
      for (const layer of allDiscovered) {
        layersById.set(layer.id, layer);
        const key = `${layer.rawService}::${layer.title}`;
        if (!layersByServiceTitle.has(key)) {
          layersByServiceTitle.set(key, layer);
        }
      }

      // Deduplicate repeated layer titles within merged categories (respecting canonical service priority)
      const prioritised = [...allDiscovered].sort((a, b) =>
        servicePriority(a.rawService) - servicePriority(b.rawService)
      );
      const hasCadastreParcels = prioritised.some(
        l => l.categoryKey === 'cadastre' && normalizeTitle(l.title) === 'cadastral parcels'
      );

      const categoryBuckets = new Map();
      for (const layer of prioritised) {
        const norm = normalizeTitle(layer.title);
        if (hasCadastreParcels && layer.categoryKey === 'planning' && norm === 'cadastral parcels') {
          continue;
        }
        let bucket = categoryBuckets.get(layer.categoryKey);
        if (!bucket) {
          bucket = {
            key: layer.categoryKey,
            label: layer.categoryLabel,
            specialised: layer.specialised,
            order: layer.categoryOrder,
            seenTitles: new Set(),
            layers: []
          };
          categoryBuckets.set(layer.categoryKey, bucket);
        }
        if (bucket.seenTitles.has(norm)) continue;
        bucket.seenTitles.add(norm);
        bucket.layers.push(layer);
      }

      const sortedBuckets = [...categoryBuckets.values()].sort((a, b) =>
        a.order - b.order || a.label.localeCompare(b.label)
      );
      for (const bucket of sortedBuckets) {
        bucket.layers.sort((a, b) => a.title.localeCompare(b.title));
      }

      const coreBuckets = sortedBuckets.filter(b => !b.specialised);
      const specialisedBuckets = sortedBuckets.filter(b => b.specialised);

      const frag = document.createDocumentFragment();

      const popularLayers = POPULAR_LAYER_MATCHERS
        .map(m => layersByServiceTitle.get(`${m.service}::${m.title}`))
        .filter(Boolean);

      if (popularLayers.length > 0) {
        const { groupEl, itemsEl } = createGroupElement({
          key: '__popular__',
          label: 'Popular Layers',
          collapsed: false,
          isPopular: true
        });
        for (const layer of popularLayers) {
          itemsEl.appendChild(createLayerButton(layer, false, toggleLayer));
        }
        frag.appendChild(groupEl);
      }

      for (const bucket of coreBuckets) {
        const { groupEl, itemsEl } = createGroupElement({
          key: bucket.key,
          label: bucket.label,
          collapsed: true,
          totalCount: bucket.layers.length
        });
        for (const layer of bucket.layers) {
          itemsEl.appendChild(createLayerButton(layer, false, toggleLayer));
        }
        frag.appendChild(groupEl);
      }

      if (specialisedBuckets.length > 0) {
        const totalSpecialised = specialisedBuckets.reduce((sum, b) => sum + b.layers.length, 0);
        const section = document.createElement('div');
        section.className = 'specialised-section';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'specialised-toggle';
        toggleBtn.setAttribute('aria-expanded', 'false');

        const toggleChevron = document.createElement('i');
        toggleChevron.className = 'fa-solid fa-chevron-right';
        toggleChevron.setAttribute('aria-hidden', 'true');

        const toggleLabel = document.createElement('span');
        toggleLabel.textContent = `Show specialised & archive datasets (${totalSpecialised})`;

        toggleBtn.append(toggleChevron, toggleLabel);

        const container = document.createElement('div');
        container.className = 'specialised-groups hidden';

        toggleBtn.addEventListener('click', () => {
          const isHidden = container.classList.toggle('hidden');
          const expanded = !isHidden;
          toggleBtn.setAttribute('aria-expanded', String(expanded));
          toggleChevron.className = expanded ? 'fa-solid fa-chevron-down' : 'fa-solid fa-chevron-right';
          toggleLabel.textContent = expanded
            ? `Hide specialised & archive datasets (${totalSpecialised})`
            : `Show specialised & archive datasets (${totalSpecialised})`;
        });

        for (const bucket of specialisedBuckets) {
          const { groupEl, itemsEl } = createGroupElement({
            key: bucket.key,
            label: bucket.label,
            collapsed: true,
            totalCount: bucket.layers.length
          });
          for (const layer of bucket.layers) {
            itemsEl.appendChild(createLayerButton(layer, false, toggleLayer));
          }
          container.appendChild(groupEl);
        }

        section.append(toggleBtn, container);
        frag.appendChild(section);
      }

      listEl.replaceChildren(frag);

      for (const id of initialLayerIds) {
        if (layersById.has(id)) toggleLayer(id);
      }
    } catch (err) {
      listEl.replaceChildren(createStatusMessage('Failed to load layers.'));
      console.error('Layer discovery failed', err);
    }
  }

  return {
    load: () => discoverEsriLayers(LIST_REST, 'Public', 'list'),
    getActiveLayers: () => [...activeLayerIds].map(id => layersById.get(id)).filter(Boolean)
  };
}
