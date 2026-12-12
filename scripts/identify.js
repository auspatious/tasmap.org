import { HIGHLIGHT_LAYERS, HIDDEN_PROPS, SELECTABLE_LAYERS } from './config.js';

const URL_TOKEN_RE = /(https?:\/\/[^\s<>"']+|(?<![/\w])www\.[^\s<>"']+)/gi;

function createId() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function esriResultToGeoJSON(result) {
  const geom = result.geometry;
  const properties = { ...result.attributes };
  const uuid = createId();
  let geometry = null;

  if (geom) {
    if (geom.x !== undefined && geom.y !== undefined) {
      geometry = { type: 'Point', coordinates: [geom.x, geom.y] };
    } else if (geom.rings) {
      geometry = { type: 'Polygon', coordinates: geom.rings };
    } else if (geom.paths) {
      geometry = {
        type: geom.paths.length > 1 ? 'MultiLineString' : 'LineString',
        coordinates: geom.paths.length > 1 ? geom.paths : geom.paths[0]
      };
    }
  }

  properties._uuid = uuid;
  return { type: 'Feature', geometry, properties, id: uuid, uuid };
}

function appendLinkified(cell, value) {
  if (value == null) return;
  const text = String(value);
  let lastIndex = 0;

  for (const match of text.matchAll(URL_TOKEN_RE)) {
    const rawUrl = match[0];
    const start = match.index;
    if (start > lastIndex) {
      cell.appendChild(document.createTextNode(text.slice(lastIndex, start)));
    }
    const cleanUrl = rawUrl.replace(/[.,;:!?)]+$/, '');
    const trailing = rawUrl.slice(cleanUrl.length);
    const a = document.createElement('a');
    a.href = /^https?:\/\//i.test(cleanUrl) ? cleanUrl : `https://${cleanUrl}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = cleanUrl.startsWith('http') ? 'link' : cleanUrl;
    cell.appendChild(a);
    if (trailing) {
      cell.appendChild(document.createTextNode(trailing));
    }
    lastIndex = start + rawUrl.length;
  }

  if (lastIndex < text.length) {
    cell.appendChild(document.createTextNode(text.slice(lastIndex)));
  }
}

export function initIdentify(map, getActiveLayers) {
  const featuresById = new Map();
  let selectedFeatures = [];
  let hoveredId = null;
  let identifyController = null;

  const dataDetail = document.getElementById('data-detail');
  const container = document.getElementById('container');
  const tabsEl = document.getElementById('data-tabs');
  const contentsEl = document.getElementById('data-tab-contents');
  const closeBtn = document.getElementById('data-detail-close-btn');
  const clearBtn = document.getElementById('data-detail-clear-btn');
  const resizeHandle = document.getElementById('data-detail-resize');

  function setDataDetailOpen(isOpen) {
    dataDetail.classList.toggle('active', isOpen);
    container.classList.toggle('data-detail-open', isOpen);
  }

  function highlightFeatureById(uuid) {
    const feature = featuresById.get(uuid);
    if (!feature?.geometry) return;

    const src = map.getSource('highlight-feature');
    const fc = { type: 'FeatureCollection', features: [feature] };
    if (src) {
      src.setData(fc);
    } else {
      map.addSource('highlight-feature', { type: 'geojson', data: fc });
      map.addLayer({
        id: 'highlight-line',
        type: 'line',
        source: 'highlight-feature',
        paint: { 'line-color': '#FF4500', 'line-width': 5 }
      });
      map.addLayer({
        id: 'highlight-circle',
        type: 'circle',
        source: 'highlight-feature',
        filter: ['==', '$type', 'Point'],
        paint: { 'circle-radius': 12, 'circle-color': '#FF4500', 'circle-opacity': 0.6 }
      });
    }

    contentsEl.querySelector(`tr[data-uuid="${CSS.escape(uuid)}"]`)?.classList.add('highlighted');
  }

  function unhighlightFeatureById(uuid) {
    const src = map.getSource('highlight-feature');
    if (src) src.setData({ type: 'FeatureCollection', features: [] });
    if (uuid) {
      contentsEl.querySelector(`tr[data-uuid="${CSS.escape(uuid)}"]`)?.classList.remove('highlighted');
    }
  }

  function zoomToFeatureById(uuid) {
    const feature = featuresById.get(uuid);
    if (!feature?.geometry) return;

    const bounds = new window.maplibregl.LngLatBounds();
    const extendCoords = (coords) => {
      if (typeof coords[0] === 'number') {
        bounds.extend(coords);
      } else {
        for (const item of coords) extendCoords(item);
      }
    };

    extendCoords(feature.geometry.coordinates);
    if (!bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 60, maxZoom: 17 });
    }
  }

  function addDataToTable(title, layerId, features) {
    const tabId = layerId.replace(/[^a-zA-Z0-9]/g, '');

    for (const li of tabsEl.querySelectorAll('li')) li.classList.remove('active');
    for (const pane of contentsEl.querySelectorAll('.data-pane')) pane.classList.remove('active');

    const li = document.createElement('li');
    li.className = 'active';
    const a = document.createElement('a');
    a.textContent = title;
    a.href = '#';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      for (const t of tabsEl.querySelectorAll('li')) t.classList.remove('active');
      for (const p of contentsEl.querySelectorAll('.data-pane')) p.classList.remove('active');
      li.classList.add('active');
      document.getElementById(`pane-${tabId}`)?.classList.add('active');
    });
    li.appendChild(a);
    tabsEl.appendChild(li);

    const propSet = new Set();
    for (const f of features) {
      for (const key of Object.keys(f.properties)) {
        if (!HIDDEN_PROPS.has(key)) propSet.add(key);
      }
    }
    const propNames = [...propSet];

    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const name of propNames) {
      const th = document.createElement('th');
      th.textContent = name;
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = document.createElement('tbody');
    const rowFrag = document.createDocumentFragment();
    for (const f of features) {
      const tr = document.createElement('tr');
      tr.dataset.uuid = f.uuid;
      for (const name of propNames) {
        const td = document.createElement('td');
        appendLinkified(td, f.properties[name]);
        tr.appendChild(td);
      }
      tr.addEventListener('mouseenter', () => highlightFeatureById(f.uuid));
      tr.addEventListener('mouseleave', () => unhighlightFeatureById(f.uuid));
      tr.addEventListener('click', () => zoomToFeatureById(f.uuid));
      rowFrag.appendChild(tr);
    }
    tbody.appendChild(rowFrag);
    table.appendChild(tbody);

    const pane = document.createElement('div');
    pane.className = 'data-pane active';
    pane.id = `pane-${tabId}`;
    pane.appendChild(table);
    contentsEl.appendChild(pane);
  }

  function addDataToMap(features) {
    selectedFeatures.push(...features);
    const fc = { type: 'FeatureCollection', features: selectedFeatures };
    const src = map.getSource('selected-features');

    if (src) {
      src.setData(fc);
      return;
    }

    map.addSource('selected-features', { type: 'geojson', data: fc });
    map.addLayer({
      id: 'selected-fills',
      type: 'fill',
      source: 'selected-features',
      filter: ['==', '$type', 'Polygon'],
      paint: { 'fill-color': '#FFD700', 'fill-opacity': 0.25 }
    });
    map.addLayer({
      id: 'selected-lines',
      type: 'line',
      source: 'selected-features',
      filter: ['any', ['==', '$type', 'Polygon'], ['==', '$type', 'LineString']],
      paint: { 'line-color': '#FFD700', 'line-width': 3 }
    });
    map.addLayer({
      id: 'selected-circles',
      type: 'circle',
      source: 'selected-features',
      filter: ['==', '$type', 'Point'],
      paint: {
        'circle-radius': 7,
        'circle-color': '#FFD700',
        'circle-stroke-color': '#000',
        'circle-stroke-width': 2,
        'circle-opacity': 0.7
      }
    });
  }

  function clearSelectedFeatures() {
    for (const id of [...SELECTABLE_LAYERS, ...HIGHLIGHT_LAYERS]) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
    if (map.getSource('selected-features')) map.removeSource('selected-features');
    if (map.getSource('highlight-feature')) map.removeSource('highlight-feature');
    featuresById.clear();
    selectedFeatures = [];
    hoveredId = null;
  }

  function clearIdentifyResults() {
    tabsEl.replaceChildren();
    contentsEl.replaceChildren();
    setDataDetailOpen(false);
  }

  async function identifyFeature(layer, lng, lat, mapExtent, imageDisplay, signal) {
    const url = `${layer.url}/identify?` + new URLSearchParams({
      geometry: `${lng},${lat}`,
      geometryType: 'esriGeometryPoint',
      sr: '4326',
      layers: `visible:${layer.meta.id}`,
      tolerance: '10',
      mapExtent,
      imageDisplay,
      returnGeometry: 'true',
      f: 'json'
    });

    try {
      const resp = await fetch(url, { signal });
      if (!resp.ok) throw new Error(`Identify returned ${resp.status}`);
      const data = await resp.json();
      if (signal.aborted || !data.results?.length) return;

      const geojsonFeatures = data.results.map(esriResultToGeoJSON);
      for (const f of geojsonFeatures) featuresById.set(f.uuid, f);
      addDataToTable(layer.title, layer.id, geojsonFeatures);
      addDataToMap(geojsonFeatures);
      setDataDetailOpen(true);
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.warn('Identify failed for', layer.title, err);
      }
    }
  }

  function identifyGeoJsonLayer(layer, point) {
    const renderedIds = [
      `overlay-layer-${layer.id}`,
      `overlay-layer-${layer.id}-outline`
    ].filter(id => map.getLayer(id));
    if (renderedIds.length === 0) return;

    const bbox = [[point.x - 6, point.y - 6], [point.x + 6, point.y + 6]];
    const hits = map.queryRenderedFeatures(bbox, { layers: renderedIds });
    if (hits.length === 0) return;

    const seen = new Set();
    const geojsonFeatures = [];
    for (const hit of hits) {
      const props = hit.properties || {};
      const dedupeKey = props.OBJECTID ?? props.FID ?? JSON.stringify(props);
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const uuid = createId();
      const feature = {
        type: 'Feature',
        geometry: hit.geometry,
        properties: { ...props, _uuid: uuid },
        id: uuid,
        uuid
      };
      featuresById.set(uuid, feature);
      geojsonFeatures.push(feature);
    }

    if (geojsonFeatures.length === 0) return;
    addDataToTable(layer.title, layer.id, geojsonFeatures);
    addDataToMap(geojsonFeatures);
    setDataDetailOpen(true);
  }

  map.on('click', (e) => {
    identifyController?.abort();
    clearIdentifyResults();
    clearSelectedFeatures();

    const activeLayers = getActiveLayers().filter(l => l.visible);
    if (activeLayers.length === 0) return;

    identifyController = new AbortController();
    const { signal } = identifyController;
    const { lng, lat } = e.lngLat;
    const bounds = map.getBounds();
    const canvas = map.getCanvas();
    const mapExtent = `${bounds.getWest()},${bounds.getSouth()},${bounds.getEast()},${bounds.getNorth()}`;
    const imageDisplay = `${canvas.width},${canvas.height},96`;

    for (const layer of activeLayers) {
      if (layer.type === 'esri') {
        identifyFeature(layer, lng, lat, mapExtent, imageDisplay, signal);
      } else if (layer.type === 'geojson') {
        identifyGeoJsonLayer(layer, e.point);
      }
    }
  });

  map.on('mousemove', (e) => {
    const layers = SELECTABLE_LAYERS.filter(id => map.getLayer(id));
    if (layers.length === 0) return;

    const features = map.queryRenderedFeatures(e.point, { layers });
    const uuid = features[0]?.properties?._uuid ?? null;
    if (uuid === hoveredId) return;

    if (hoveredId) unhighlightFeatureById(hoveredId);
    if (uuid) {
      highlightFeatureById(uuid);
      map.getCanvas().style.cursor = 'pointer';
    } else {
      map.getCanvas().style.cursor = '';
    }
    hoveredId = uuid;
  });

  for (const layerId of SELECTABLE_LAYERS) {
    map.on('mouseleave', layerId, () => {
      if (hoveredId) {
        unhighlightFeatureById(hoveredId);
        hoveredId = null;
      }
      map.getCanvas().style.cursor = '';
    });
  }

  closeBtn.addEventListener('click', () => setDataDetailOpen(false));
  clearBtn.addEventListener('click', () => {
    identifyController?.abort();
    clearSelectedFeatures();
    clearIdentifyResults();
  });

  let isResizing = false;
  let startY = 0;
  let startHeight = 0;

  resizeHandle.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    isResizing = true;
    startY = e.clientY;
    startHeight = dataDetail.getBoundingClientRect().height;
    container.classList.add('resizing');
    resizeHandle.setPointerCapture?.(e.pointerId);
  });

  resizeHandle.addEventListener('pointermove', (e) => {
    if (!isResizing) return;
    const maxHeight = Math.max(160, Math.round(window.innerHeight * 0.7));
    const nextHeight = Math.min(maxHeight, Math.max(120, Math.round(startHeight + (startY - e.clientY))));
    container.style.setProperty('--data-detail-height', `${nextHeight}px`);
  });

  function stopResize(e) {
    if (!isResizing) return;
    isResizing = false;
    container.classList.remove('resizing');
    if (resizeHandle.hasPointerCapture?.(e.pointerId)) {
      resizeHandle.releasePointerCapture(e.pointerId);
    }
  }

  resizeHandle.addEventListener('pointerup', stopResize);
  resizeHandle.addEventListener('pointercancel', stopResize);
}
