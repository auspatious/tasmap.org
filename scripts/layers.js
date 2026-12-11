import { LIST_REST } from './config.js';
import { setParam } from './url-state.js';

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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

function createGroupElement(groupName) {
  const groupEl = document.createElement('div');
  groupEl.className = 'layer-group';
  groupEl.dataset.group = groupName;

  const header = document.createElement('button');
  header.type = 'button';
  header.className = 'layer-group-header';
  header.setAttribute('aria-expanded', 'true');

  const chevron = document.createElement('i');
  chevron.className = 'fa-solid fa-chevron-down group-chevron';
  chevron.setAttribute('aria-hidden', 'true');

  const titleSpan = document.createElement('span');
  titleSpan.className = 'group-title';
  titleSpan.textContent = groupName;

  const countSpan = document.createElement('span');
  countSpan.className = 'group-count';

  header.append(chevron, titleSpan, countSpan);

  const itemsEl = document.createElement('div');
  itemsEl.className = 'layer-group-items';

  header.addEventListener('click', () => {
    const collapsed = groupEl.classList.toggle('collapsed');
    header.setAttribute('aria-expanded', String(!collapsed));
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
  const filterInput = document.getElementById('filter');
  const filterClear = document.getElementById('searchclear');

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
      activeSection.classList.add('hidden');
      return;
    }

    if (activeHeading) activeHeading.textContent = `Active Layers (${activeLayerIds.size})`;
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

  function applyFilter() {
    const query = filterInput.value.trim();
    let rex;
    try {
      rex = new RegExp(filterInput.value, 'i');
    } catch {
      rex = new RegExp(escapeRegExp(filterInput.value), 'i');
    }
    const hasQuery = query.length > 0;

    for (const el of activeList.querySelectorAll('.layer-item')) {
      const name = el.querySelector('.layer-name')?.textContent ?? '';
      el.style.display = rex.test(name) ? '' : 'none';
    }

    for (const group of listEl.querySelectorAll('.layer-group')) {
      let hasVisible = false;
      for (const el of group.querySelectorAll('.layer-group-items .layer-item')) {
        const name = el.querySelector('.layer-name')?.textContent ?? '';
        const match = rex.test(name);
        el.style.display = match ? '' : 'none';
        if (match) hasVisible = true;
      }
      group.style.display = hasVisible ? '' : 'none';
      group.classList.toggle('filter-match', hasQuery && hasVisible);
    }
  }

  filterInput.addEventListener('input', applyFilter);
  filterInput.addEventListener('focus', () => filterInput.select());
  filterClear.addEventListener('click', () => {
    filterInput.value = '';
    applyFilter();
  });

  async function discoverEsriLayers(baseURL, startFolder, label) {
    listEl.replaceChildren(createStatusMessage('Loading layers…', true));

    try {
      const catalogResp = await fetch(`${baseURL}${startFolder}?f=pjson`);
      if (!catalogResp.ok) throw new Error(`Catalog request failed (${catalogResp.status})`);
      const catalog = await catalogResp.json();
      const services = (catalog.services || []).filter(s => s.type === 'MapServer');

      const settled = await Promise.allSettled(services.map(async (service) => {
        const serviceURL = `${baseURL}${service.name}/MapServer`;
        const resp = await fetch(`${serviceURL}?f=pjson`);
        if (!resp.ok) throw new Error(`${serviceURL} returned ${resp.status}`);
        const data = await resp.json();
        return (data.layers || []).map(lyr => ({
          id: `${label}-${service.name}-${lyr.id}`,
          group: service.name.replace(/^Public\//, ''),
          title: lyr.name,
          meta: lyr,
          url: serviceURL,
          type: 'esri',
          added: false,
          visible: false
        }));
      }));

      const layers = settled.flatMap((res, i) => {
        if (res.status === 'fulfilled') return res.value;
        console.warn(`Failed to load ${services[i].name}`, res.reason);
        return [];
      });

      layers.sort((a, b) => a.group.localeCompare(b.group) || a.title.localeCompare(b.title));

      const frag = document.createDocumentFragment();
      let currentGroup = null;
      let currentItemsEl = null;

      for (const layer of layers) {
        layersById.set(layer.id, layer);

        if (layer.group !== currentGroup) {
          currentGroup = layer.group;
          const { groupEl, itemsEl } = createGroupElement(currentGroup);
          currentItemsEl = itemsEl;
          frag.appendChild(groupEl);
        }

        currentItemsEl.appendChild(createLayerButton(layer, false, toggleLayer));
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
