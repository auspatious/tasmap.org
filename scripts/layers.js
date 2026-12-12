import {
  CANONICAL_SERVICE_PRIORITY,
  CORE_CATEGORIES,
  HIGHLIGHT_LAYERS,
  LIST_REST,
  POPULAR_LAYER_MATCHERS,
  SELECTABLE_LAYERS,
  SERVICE_CATEGORY_MAP,
  SPECIALISED_CATEGORIES,
  SPECIALISED_SERVICE_PATTERNS
} from './config.js';
import { EXTERNAL_CATEGORIES, EXTERNAL_LAYERS } from './external-layers.js';
import { initLayerInfo } from './layer-info.js';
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

function createPlusIcon() {
  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-plus';
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

function createInfoButton(layer, onOpenInfo) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'layer-info-btn';
  btn.title = 'Layer info & legend';
  btn.setAttribute('aria-label', `Info for ${layer.title}`);

  const icon = document.createElement('i');
  icon.className = 'fa-solid fa-circle-info';
  icon.setAttribute('aria-hidden', 'true');
  btn.appendChild(icon);

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    onOpenInfo(layer);
  });
  return btn;
}

function createBrowseLayerRow(layer, isActive, onToggle, onOpenInfo) {
  const row = document.createElement('div');
  row.className = 'layer-row';
  row.dataset.layerId = layer.id;
  row.dataset.search = layer.searchText;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = isActive ? 'layer-item active' : 'layer-item';
  btn.title = isActive ? 'Remove from map' : 'Add to map';
  btn.setAttribute('aria-pressed', String(isActive));
  btn.setAttribute('aria-label', isActive ? `Remove ${layer.title} from map` : `Add ${layer.title} to map`);

  const check = document.createElement('span');
  check.className = 'layer-check';
  check.appendChild(isActive ? createCheckIcon() : createPlusIcon());

  const name = document.createElement('span');
  name.className = 'layer-name';
  name.textContent = layer.title;

  btn.append(check, name);
  btn.addEventListener('click', () => onToggle(layer.id));

  row.append(btn, createInfoButton(layer, onOpenInfo));
  return row;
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
  let activeLayerIds = [];
  const expandedSettingsIds = new Set();

  const listEl = document.getElementById('layer-list');
  const activeSection = document.getElementById('sidebar-active');
  const activeList = document.getElementById('active-layer-list');
  const activeHeading = activeSection.querySelector('h4');
  const activeClearBtn = document.getElementById('active-clear-btn');
  const filterInput = document.getElementById('filter');
  const filterClear = document.getElementById('searchclear');
  const filterStatus = document.getElementById('filter-status');

  const layerInfo = initLayerInfo({
    isLayerActive: (layerId) => activeLayerIds.includes(layerId),
    onToggleLayer: (layerId) => toggleLayer(layerId)
  });

  function getMapLayerIds(layerId) {
    return [`overlay-layer-${layerId}`, `overlay-layer-${layerId}-outline`].filter(id => map.getLayer(id));
  }

  function addRasterOverlay(srcId, lyrId, sourceSpec, layer) {
    map.addSource(srcId, {
      type: 'raster',
      ...sourceSpec,
      ...(layer.attribution ? { attribution: layer.attribution } : {})
    });
    map.addLayer({
      id: lyrId,
      type: 'raster',
      source: srcId,
      layout: { visibility: layer.visible ? 'visible' : 'none' },
      paint: { 'raster-opacity': layer.opacity ?? 1 }
    });
  }

  function addGeoJsonOverlay(srcId, lyrId, layer) {
    const emptyFc = { type: 'FeatureCollection', features: [] };
    const opacity = layer.opacity ?? 1;
    const color = layer.color || '#F24F26';

    map.addSource(srcId, {
      type: 'geojson',
      data: layer._geojson ?? emptyFc,
      ...(layer.attribution ? { attribution: layer.attribution } : {})
    });

    if (layer.geomType === 'point') {
      map.addLayer({
        id: lyrId,
        type: 'circle',
        source: srcId,
        paint: {
          'circle-radius': 6,
          'circle-color': color,
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 1.5,
          'circle-opacity': opacity,
          'circle-stroke-opacity': opacity
        }
      });
    } else if (layer.geomType === 'line') {
      map.addLayer({
        id: lyrId,
        type: 'line',
        source: srcId,
        paint: { 'line-color': color, 'line-width': 3, 'line-opacity': opacity }
      });
    } else {
      map.addLayer({
        id: lyrId,
        type: 'fill',
        source: srcId,
        paint: { 'fill-color': color, 'fill-opacity': opacity * 0.35 }
      });
      map.addLayer({
        id: `${lyrId}-outline`,
        type: 'line',
        source: srcId,
        paint: { 'line-color': color, 'line-width': 2, 'line-opacity': opacity }
      });
    }

    if (!layer._geojson) {
      fetch(`${layer.url}/query?where=1%3D1&outFields=*&outSR=4326&f=geojson`)
        .then(resp => {
          if (!resp.ok) throw new Error(`Feature query returned ${resp.status}`);
          return resp.json();
        })
        .then(data => {
          if (data?.type !== 'FeatureCollection') {
            throw new Error(data?.error?.message || 'Unexpected GeoJSON response');
          }
          layer._geojson = data;
          const src = map.getSource(srcId);
          if (src) src.setData(data);
        })
        .catch(err => console.warn(`Failed to load vector layer ${layer.title}`, err));
    }
  }

  function addLayerToMap(layer) {
    const srcId = `overlay-${layer.id}`;
    const lyrId = `overlay-layer-${layer.id}`;
    layer.opacity = layer.opacity ?? layer.defaultOpacity ?? 1;
    layer.added = true;
    layer.visible = true;

    if (layer.type === 'esri-tile') {
      addRasterOverlay(srcId, lyrId, {
        tiles: [`${layer.url}/tile/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: layer.maxzoom ?? 18
      }, layer);
    } else if (layer.type === 'wms') {
      const tileUrl = `${layer.url}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap` +
        `&LAYERS=${encodeURIComponent(layer.wmsLayer)}&STYLES=&SRS=EPSG:3857` +
        `&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE`;
      addRasterOverlay(srcId, lyrId, { tiles: [tileUrl], tileSize: 512 }, layer);
    } else if (layer.type === 'geojson') {
      addGeoJsonOverlay(srcId, lyrId, layer);
    } else {
      const tileUrl = `${layer.url}/export?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857` +
        `&size=512,512&format=png32&transparent=true&layers=show:${layer.meta.id}&f=image`;
      addRasterOverlay(srcId, lyrId, { tiles: [tileUrl], tileSize: 512 }, layer);
    }
  }

  function removeLayerFromMap(layerId) {
    for (const id of getMapLayerIds(layerId)) {
      map.removeLayer(id);
    }
    const srcId = `overlay-${layerId}`;
    if (map.getSource(srcId)) map.removeSource(srcId);

    const layer = layersById.get(layerId);
    if (layer) {
      layer.added = false;
      layer.visible = false;
      layer.opacity = layer.defaultOpacity ?? 1;
    }
  }

  function syncMapLayerOrder() {
    const beforeId = [...SELECTABLE_LAYERS, ...HIGHLIGHT_LAYERS].find(id => map.getLayer(id));
    for (let i = activeLayerIds.length - 1; i >= 0; i -= 1) {
      for (const lyrId of getMapLayerIds(activeLayerIds[i])) {
        map.moveLayer(lyrId, beforeId);
      }
    }
  }

  function syncLayersParam() {
    setParam('layers', activeLayerIds.length > 0 ? activeLayerIds.join(';') : null);
  }

  function setLayerVisibility(layerId, visible) {
    const layer = layersById.get(layerId);
    if (!layer) return;

    layer.visible = visible;
    for (const lyrId of getMapLayerIds(layerId)) {
      map.setLayoutProperty(lyrId, 'visibility', visible ? 'visible' : 'none');
    }

    const row = activeList.querySelector(`.active-layer-row[data-layer-id="${CSS.escape(layerId)}"]`);
    if (row) {
      row.classList.toggle('layer-hidden', !visible);
      const checkbox = row.querySelector('.active-vis-checkbox');
      if (checkbox) checkbox.checked = visible;
    }
  }

  function setLayerOpacity(layerId, opacity) {
    const layer = layersById.get(layerId);
    if (!layer) return;

    const clamped = Math.min(1, Math.max(0, opacity));
    layer.opacity = clamped;
    for (const lyrId of getMapLayerIds(layerId)) {
      const mapLayer = map.getLayer(lyrId);
      if (!mapLayer) continue;
      if (mapLayer.type === 'raster') {
        map.setPaintProperty(lyrId, 'raster-opacity', clamped);
      } else if (mapLayer.type === 'circle') {
        map.setPaintProperty(lyrId, 'circle-opacity', clamped);
        map.setPaintProperty(lyrId, 'circle-stroke-opacity', clamped);
      } else if (mapLayer.type === 'line') {
        map.setPaintProperty(lyrId, 'line-opacity', clamped);
      } else if (mapLayer.type === 'fill') {
        map.setPaintProperty(lyrId, 'fill-opacity', clamped * 0.35);
      }
    }
  }

  function zoomToLayerMinScale(layer) {
    const minScale = Number(layer.meta?.minScale) || 0;
    if (minScale <= 0) return;

    const latRad = (map.getCenter().lat * Math.PI) / 180;
    const targetZoom = Math.min(18, Math.log2((591657527.59 * Math.cos(latRad)) / minScale) + 0.4);
    if (map.getZoom() < targetZoom) {
      map.easeTo({ zoom: targetZoom });
    }
  }

  function removeLayer(layerId) {
    const idx = activeLayerIds.indexOf(layerId);
    if (idx === -1) return;

    removeLayerFromMap(layerId);
    activeLayerIds.splice(idx, 1);
    expandedSettingsIds.delete(layerId);
    updateLayerListUI();
    syncLayersParam();
  }

  function toggleLayer(layerId) {
    const layer = layersById.get(layerId);
    if (!layer) return;

    if (activeLayerIds.includes(layerId)) {
      removeLayer(layerId);
      return;
    }

    addLayerToMap(layer);
    activeLayerIds.unshift(layerId);
    syncMapLayerOrder();
    updateLayerListUI();
    syncLayersParam();
  }

  function moveActiveLayer(layerId, delta) {
    const idx = activeLayerIds.indexOf(layerId);
    const nextIdx = idx + delta;
    if (idx === -1 || nextIdx < 0 || nextIdx >= activeLayerIds.length) return;

    const [moved] = activeLayerIds.splice(idx, 1);
    activeLayerIds.splice(nextIdx, 0, moved);
    syncMapLayerOrder();
    updateLayerListUI();
    syncLayersParam();

    const handle = activeList.querySelector(
      `.active-layer-row[data-layer-id="${CSS.escape(layerId)}"] .drag-handle`
    );
    handle?.focus();
  }

  let dragState = null;

  document.addEventListener('pointermove', (e) => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const { row } = dragState;
    const siblings = [...activeList.querySelectorAll('.active-layer-row:not(.dragging)')]
      .filter(el => el.style.display !== 'none');

    const insertBefore = siblings.find((sib) => {
      const rect = sib.getBoundingClientRect();
      return e.clientY < rect.top + rect.height / 2;
    });

    if (insertBefore) {
      if (row.nextElementSibling !== insertBefore) {
        activeList.insertBefore(row, insertBefore);
      }
    } else if (siblings.length > 0 && row.nextElementSibling !== null) {
      activeList.appendChild(row);
    }
  });

  function finishDrag(e) {
    if (!dragState) return;
    if (e?.pointerId !== undefined && e.pointerId !== dragState.pointerId) return;
    dragState.row.classList.remove('dragging');
    dragState = null;

    const domOrder = [...activeList.querySelectorAll('.active-layer-row')]
      .map(el => el.dataset.layerId);
    const remaining = activeLayerIds.filter(id => !domOrder.includes(id));
    activeLayerIds = [...domOrder, ...remaining];
    syncMapLayerOrder();
    syncLayersParam();
  }

  document.addEventListener('pointerup', finishDrag);
  document.addEventListener('pointercancel', finishDrag);
  window.addEventListener('blur', finishDrag);

  function createActiveLayerRow(layer) {
    const row = document.createElement('div');
    row.className = layer.visible ? 'active-layer-row' : 'active-layer-row layer-hidden';
    row.dataset.layerId = layer.id;
    row.dataset.search = layer.searchText;

    const dragHandle = document.createElement('button');
    dragHandle.type = 'button';
    dragHandle.className = 'drag-handle';
    dragHandle.title = 'Drag to reorder (or press Up/Down arrows)';
    dragHandle.setAttribute('aria-label', `Reorder ${layer.title}`);
    const grip = document.createElement('i');
    grip.className = 'fa-solid fa-grip-vertical';
    grip.setAttribute('aria-hidden', 'true');
    dragHandle.appendChild(grip);

    dragHandle.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveActiveLayer(layer.id, -1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        moveActiveLayer(layer.id, 1);
      }
    });

    dragHandle.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      dragState = { row, pointerId: e.pointerId };
      row.classList.add('dragging');
    });

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'active-vis-checkbox';
    checkbox.checked = layer.visible;
    checkbox.title = 'Toggle layer visibility';
    checkbox.setAttribute('aria-label', `Show ${layer.title}`);
    checkbox.addEventListener('change', () => setLayerVisibility(layer.id, checkbox.checked));

    const name = document.createElement('span');
    name.className = 'layer-name';
    name.textContent = layer.title;
    name.addEventListener('click', () => setLayerVisibility(layer.id, !layer.visible));

    const mainBar = document.createElement('div');
    mainBar.className = 'active-layer-main';

    const settingsExpanded = expandedSettingsIds.has(layer.id);
    const settingsBtn = document.createElement('button');
    settingsBtn.type = 'button';
    settingsBtn.className = settingsExpanded ? 'active-settings-btn open' : 'active-settings-btn';
    settingsBtn.title = 'Layer settings';
    settingsBtn.setAttribute('aria-label', `Settings for ${layer.title}`);
    settingsBtn.setAttribute('aria-expanded', String(settingsExpanded));
    const settingsIcon = document.createElement('i');
    settingsIcon.className = 'fa-solid fa-sliders';
    settingsIcon.setAttribute('aria-hidden', 'true');
    settingsBtn.appendChild(settingsIcon);

    const infoBtn = createInfoButton(layer, layerInfo.openLayerInfo);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'active-remove-btn';
    removeBtn.title = 'Remove layer';
    removeBtn.setAttribute('aria-label', `Remove ${layer.title}`);
    const removeIcon = document.createElement('i');
    removeIcon.className = 'fa-solid fa-xmark';
    removeIcon.setAttribute('aria-hidden', 'true');
    removeBtn.appendChild(removeIcon);
    removeBtn.addEventListener('click', () => removeLayer(layer.id));

    mainBar.append(dragHandle, checkbox, name, settingsBtn, infoBtn, removeBtn);

    const settingsPanel = document.createElement('div');
    settingsPanel.className = settingsExpanded ? 'active-layer-settings' : 'active-layer-settings hidden';

    const opacityRow = document.createElement('div');
    opacityRow.className = 'layer-setting-row';
    const opacityLabel = document.createElement('label');
    opacityLabel.textContent = 'Opacity';
    const pct = Math.round((layer.opacity ?? 1) * 100);
    const opacitySlider = document.createElement('input');
    opacitySlider.type = 'range';
    opacitySlider.className = 'opacity-slider';
    opacitySlider.min = '0';
    opacitySlider.max = '100';
    opacitySlider.step = '5';
    opacitySlider.value = String(pct);
    opacitySlider.setAttribute('aria-label', `Opacity for ${layer.title}`);
    const opacityValue = document.createElement('span');
    opacityValue.className = 'opacity-value';
    opacityValue.textContent = `${pct}%`;

    opacitySlider.addEventListener('input', () => {
      const val = Number(opacitySlider.value);
      opacityValue.textContent = `${val}%`;
      setLayerOpacity(layer.id, val / 100);
    });
    opacityRow.append(opacityLabel, opacitySlider, opacityValue);
    settingsPanel.appendChild(opacityRow);

    if (Array.isArray(layer.styles) && layer.styles.length > 1) {
      const styleRow = document.createElement('div');
      styleRow.className = 'layer-setting-row';
      const styleLabel = document.createElement('label');
      styleLabel.textContent = 'Style';
      const styleSelect = document.createElement('select');
      styleSelect.className = 'style-select';
      styleSelect.setAttribute('aria-label', `Style for ${layer.title}`);
      for (const s of layer.styles) {
        const opt = document.createElement('option');
        opt.value = s.name ?? s;
        opt.textContent = s.title ?? s.name ?? s;
        if ((layer.activeStyle ?? '') === opt.value) opt.selected = true;
        styleSelect.appendChild(opt);
      }
      styleRow.append(styleLabel, styleSelect);
      settingsPanel.appendChild(styleRow);
    }

    if (layer.meta?.minScale > 0) {
      const scaleRow = document.createElement('div');
      scaleRow.className = 'layer-scale-row';
      const scaleText = document.createElement('span');
      scaleText.textContent = `Visible from 1:${Number(layer.meta.minScale).toLocaleString()}`;
      const zoomBtn = document.createElement('button');
      zoomBtn.type = 'button';
      zoomBtn.className = 'text-btn';
      zoomBtn.textContent = 'Zoom in';
      zoomBtn.addEventListener('click', () => zoomToLayerMinScale(layer));
      scaleRow.append(scaleText, zoomBtn);
      settingsPanel.appendChild(scaleRow);
    }

    settingsBtn.addEventListener('click', () => {
      const nowHidden = settingsPanel.classList.toggle('hidden');
      const isOpen = !nowHidden;
      settingsBtn.classList.toggle('open', isOpen);
      settingsBtn.setAttribute('aria-expanded', String(isOpen));
      if (isOpen) {
        expandedSettingsIds.add(layer.id);
      } else {
        expandedSettingsIds.delete(layer.id);
      }
    });

    row.append(mainBar, settingsPanel);
    return row;
  }

  function updateLayerListUI() {
    for (const row of listEl.querySelectorAll('.layer-row')) {
      const layer = layersById.get(row.dataset.layerId);
      const isActive = activeLayerIds.includes(row.dataset.layerId);
      const btn = row.querySelector('.layer-item');
      if (!btn) continue;
      btn.classList.toggle('active', isActive);
      btn.title = isActive ? 'Remove from map' : 'Add to map';
      btn.setAttribute('aria-pressed', String(isActive));
      if (layer) {
        btn.setAttribute('aria-label', isActive ? `Remove ${layer.title} from map` : `Add ${layer.title} to map`);
      }
      const check = btn.querySelector('.layer-check');
      if (check) {
        check.replaceChildren(isActive ? createCheckIcon() : createPlusIcon());
      }
    }

    for (const group of listEl.querySelectorAll('.layer-group')) {
      const activeCount = group.querySelectorAll('.layer-group-items .layer-item.active').length;
      const badge = group.querySelector('.group-count');
      if (badge) badge.textContent = activeCount > 0 ? String(activeCount) : '';
    }

    if (activeLayerIds.length === 0) {
      activeList.replaceChildren();
      if (activeHeading) activeHeading.textContent = 'Active Layers';
      activeClearBtn?.classList.add('hidden');
      activeSection.classList.add('hidden');
      return;
    }

    if (activeHeading) activeHeading.textContent = `Active Layers (${activeLayerIds.length})`;
    activeClearBtn?.classList.remove('hidden');
    activeSection.classList.remove('hidden');

    const frag = document.createDocumentFragment();
    for (const id of activeLayerIds) {
      const layer = layersById.get(id);
      if (layer) frag.appendChild(createActiveLayerRow(layer));
    }
    activeList.replaceChildren(frag);
    applyFilter();
  }

  function clearAllActiveLayers() {
    for (const id of activeLayerIds) {
      removeLayerFromMap(id);
    }
    activeLayerIds = [];
    expandedSettingsIds.clear();
    updateLayerListUI();
    syncLayersParam();
  }

  function applyFilter() {
    const tokens = filterInput.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hasQuery = tokens.length > 0;
    const matches = (el) => {
      const text = el.dataset.search ?? '';
      return tokens.every(t => text.includes(t));
    };

    for (const el of activeList.querySelectorAll('.active-layer-row')) {
      el.style.display = (!hasQuery || matches(el)) ? '' : 'none';
    }

    let matchCount = 0;
    let specialisedMatchCount = 0;
    let externalMatchCount = 0;

    for (const group of listEl.querySelectorAll('.layer-group')) {
      const isPopular = group.dataset.group === '__popular__';
      if (isPopular) {
        group.style.display = hasQuery ? 'none' : '';
        continue;
      }

      const inSpecialised = Boolean(group.closest('.specialised-groups'));
      const isExternal = group.dataset.source === 'external';
      let hasVisible = false;
      for (const el of group.querySelectorAll('.layer-group-items .layer-row')) {
        const match = !hasQuery || matches(el);
        el.style.display = match ? '' : 'none';
        if (match) {
          hasVisible = true;
          if (hasQuery) {
            matchCount += 1;
            if (inSpecialised) specialisedMatchCount += 1;
            if (isExternal) externalMatchCount += 1;
          }
        }
      }
      group.style.display = hasVisible ? '' : 'none';
      group.classList.toggle('filter-match', hasQuery && hasVisible);
    }

    const externalDivider = listEl.querySelector('.layer-section-divider');
    if (externalDivider) {
      externalDivider.classList.toggle('hidden', hasQuery && externalMatchCount === 0);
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
    document.getElementById('container')?.classList.remove('sidebar-collapsed');
    filterInput.focus();
  });

  async function discoverEsriLayers(baseURL, startFolder, label) {
    listEl.replaceChildren(createStatusMessage('Loading layers…', true));

    try {
      const nchServiceUrl = `${baseURL}NCH/NCH_Public/MapServer`;
      const [catalogResp, nchResult] = await Promise.all([
        fetch(`${baseURL}${startFolder}?f=pjson`),
        fetch(`${nchServiceUrl}?f=pjson`).then(r => (r.ok ? r.json() : null)).catch(() => null)
      ]);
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
        const serviceDescription = data.serviceDescription || data.description || '';
        return (data.layers || []).map(lyr => ({
          id: `${label}-${service.name}-${lyr.id}`,
          rawService,
          categoryKey: category.key,
          categoryLabel: category.label,
          specialised: category.specialised,
          categoryOrder: category.order,
          title: lyr.name,
          searchText: lyr.name.toLowerCase(),
          serviceDescription,
          meta: lyr,
          url: serviceURL,
          type: 'esri',
          added: false,
          visible: false,
          opacity: 1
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

      const roadkillCat = EXTERNAL_CATEGORIES.find(c => c.key === 'list-roadkill');
      const nchDescription = nchResult?.serviceDescription || nchResult?.description || '';
      const roadkillLayers = (nchResult?.layers || []).map(lyr => ({
        id: `nch-roadkill-${lyr.id}`,
        title: lyr.name,
        categoryKey: 'list-roadkill',
        categoryLabel: roadkillCat?.label || 'Wildlife Roadkill (the LIST)',
        attribution: roadkillCat?.attribution || '',
        portalUrl: roadkillCat?.portalUrl || '',
        serviceLabel: `NCH/NCH_Public (#${lyr.id})`,
        serviceDescription: nchDescription,
        searchText: lyr.name.toLowerCase(),
        meta: lyr,
        url: nchServiceUrl,
        type: 'esri',
        added: false,
        visible: false,
        opacity: 1
      }));

      const allExternalLayers = [
        ...EXTERNAL_LAYERS.map(layer => ({ ...layer })),
        ...roadkillLayers
      ];
      for (const layer of allExternalLayers) {
        layersById.set(layer.id, layer);
      }

      const frag = document.createDocumentFragment();

      const popularLayers = POPULAR_LAYER_MATCHERS
        .map(m => (m.id ? layersById.get(m.id) : layersByServiceTitle.get(`${m.service}::${m.title}`)))
        .filter(Boolean);

      if (popularLayers.length > 0) {
        const { groupEl, itemsEl } = createGroupElement({
          key: '__popular__',
          label: 'Popular Layers',
          collapsed: false,
          isPopular: true
        });
        for (const layer of popularLayers) {
          itemsEl.appendChild(createBrowseLayerRow(layer, false, toggleLayer, layerInfo.openLayerInfo));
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
          itemsEl.appendChild(createBrowseLayerRow(layer, false, toggleLayer, layerInfo.openLayerInfo));
        }
        frag.appendChild(groupEl);
      }

      const externalGroups = EXTERNAL_CATEGORIES.map((cat) => {
        const layers = allExternalLayers.filter(l => l.categoryKey === cat.key);
        if (!cat.preserveOrder) {
          layers.sort((a, b) => a.title.localeCompare(b.title));
        }
        return { ...cat, layers };
      }).filter(group => group.layers.length > 0);

      if (externalGroups.length > 0) {
        const divider = document.createElement('div');
        divider.className = 'layer-section-divider';
        divider.textContent = 'Other Tasmanian Sources';
        frag.appendChild(divider);

        for (const group of externalGroups) {
          const { groupEl, itemsEl } = createGroupElement({
            key: group.key,
            label: group.label,
            collapsed: true,
            totalCount: group.layers.length
          });
          groupEl.dataset.source = 'external';
          for (const layer of group.layers) {
            itemsEl.appendChild(createBrowseLayerRow(layer, false, toggleLayer, layerInfo.openLayerInfo));
          }
          frag.appendChild(groupEl);
        }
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
            itemsEl.appendChild(createBrowseLayerRow(layer, false, toggleLayer, layerInfo.openLayerInfo));
          }
          container.appendChild(groupEl);
        }

        section.append(toggleBtn, container);
        frag.appendChild(section);
      }

      listEl.replaceChildren(frag);

      for (const id of initialLayerIds) {
        const layer = layersById.get(id);
        if (layer && !activeLayerIds.includes(id)) {
          addLayerToMap(layer);
          activeLayerIds.push(id);
        }
      }
      if (activeLayerIds.length > 0) {
        syncMapLayerOrder();
        updateLayerListUI();
      }
    } catch (err) {
      listEl.replaceChildren(createStatusMessage('Failed to load layers.'));
      console.error('Layer discovery failed', err);
    }
  }

  return {
    load: () => discoverEsriLayers(LIST_REST, 'Public', 'list'),
    getActiveLayers: () => activeLayerIds.map(id => layersById.get(id)).filter(Boolean)
  };
}
