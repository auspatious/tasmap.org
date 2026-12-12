const GEOMETRY_LABELS = {
  esriGeometryPoint: 'Point',
  esriGeometryMultipoint: 'Multi-point',
  esriGeometryPolyline: 'Line',
  esriGeometryPolygon: 'Polygon',
  esriGeometryEnvelope: 'Extent'
};

const LISTDATA_URL = 'https://listdata.thelist.tas.gov.au/opendata/';
const URL_MATCH_RE = /https?:\/\/[^\s<>"')]+/gi;

function htmlToPlainText(raw) {
  if (!raw) return '';
  const doc = new DOMParser().parseFromString(String(raw), 'text/html');
  return (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function extractUrls(raw) {
  if (!raw) return [];
  return String(raw).match(URL_MATCH_RE) ?? [];
}

function formatScaleRange(minScale, maxScale) {
  const min = Number(minScale) || 0;
  const max = Number(maxScale) || 0;
  if (min > 0 && max > 0) {
    return `1:${max.toLocaleString()} – 1:${min.toLocaleString()}`;
  }
  if (min > 0) {
    return `Zoom in to 1:${min.toLocaleString()}`;
  }
  if (max > 0) {
    return `Zoom out from 1:${max.toLocaleString()}`;
  }
  return 'All zoom levels';
}

function createMetaBadge(label, value) {
  const item = document.createElement('div');
  item.className = 'layer-info-pill';

  const keyEl = document.createElement('span');
  keyEl.className = 'layer-info-pill-label';
  keyEl.textContent = label;

  const valEl = document.createElement('span');
  valEl.className = 'layer-info-pill-value';
  valEl.textContent = value;

  item.append(keyEl, valEl);
  return item;
}

function createExternalLink(href, label) {
  const a = document.createElement('a');
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = label;
  return a;
}

export function initLayerInfo({ isLayerActive, onToggleLayer }) {
  const dialog = document.getElementById('layer-info-dialog');
  const titleEl = document.getElementById('layer-info-title');
  const categoryEl = document.getElementById('layer-info-category');
  const bodyEl = document.getElementById('layer-info-body');
  const closeBtn = document.getElementById('layer-info-close');
  const toggleBtn = document.getElementById('layer-info-toggle-btn');

  const layerMetaCache = new Map();
  const serviceLegendCache = new Map();
  let currentLayer = null;
  let fetchController = null;

  function syncToggleButton() {
    if (!currentLayer || !toggleBtn) return;
    const active = isLayerActive(currentLayer.id);
    toggleBtn.textContent = active ? 'Remove from map' : 'Add to map';
    toggleBtn.classList.toggle('is-remove', active);
  }

  async function fetchLayerMetadata(layer, signal) {
    if (layerMetaCache.has(layer.id)) return layerMetaCache.get(layer.id);
    if (layer.type !== 'esri' && layer.type !== 'geojson') return null;

    const metaUrl = layer.type === 'geojson'
      ? `${layer.url}?f=pjson`
      : `${layer.url}/${layer.meta.id}?f=pjson`;
    const resp = await fetch(metaUrl, { signal });
    if (!resp.ok) throw new Error(`Metadata returned ${resp.status}`);
    const data = await resp.json();
    layerMetaCache.set(layer.id, data);
    return data;
  }

  async function fetchServiceLegend(layer, signal) {
    if (layer.type !== 'esri') return null;
    if (serviceLegendCache.has(layer.url)) return serviceLegendCache.get(layer.url);
    const resp = await fetch(`${layer.url}/legend?f=pjson`, { signal });
    if (!resp.ok) throw new Error(`Legend returned ${resp.status}`);
    const data = await resp.json();
    const map = new Map((data.layers || []).map(entry => [entry.layerId, entry.legend || []]));
    serviceLegendCache.set(layer.url, map);
    return map;
  }

  function renderLoading() {
    const wrap = document.createElement('div');
    wrap.className = 'loading-layers';
    const icon = document.createElement('i');
    icon.className = 'fa-solid fa-spinner fa-spin';
    icon.setAttribute('aria-hidden', 'true');
    wrap.append(icon, ' Loading layer metadata…');
    bodyEl.replaceChildren(wrap);
  }

  function createVectorSwatch(geomType, color) {
    const swatch = document.createElement('span');
    swatch.className = `layer-legend-swatch swatch-${geomType || 'polygon'}`;
    swatch.style.setProperty('--swatch-color', color || '#F24F26');
    return swatch;
  }

  function renderDetails(layer, meta, legendMap, hadError) {
    const frag = document.createDocumentFragment();

    const descRaw = meta?.description || layer.serviceDescription || layer.description || '';
    const descText = htmlToPlainText(descRaw) || 'No description provided.';

    const descHeading = document.createElement('h3');
    descHeading.textContent = 'Description';
    const descP = document.createElement('p');
    descP.textContent = descText;
    frag.append(descHeading, descP);

    if (hadError) {
      const note = document.createElement('p');
      note.className = 'layer-info-note';
      note.textContent = 'Some live metadata could not be loaded right now.';
      frag.appendChild(note);
    }

    const detailsHeading = document.createElement('h3');
    detailsHeading.textContent = 'Details';
    const metaGrid = document.createElement('div');
    metaGrid.className = 'layer-info-meta';

    const geomType = meta?.geometryType
      ? (GEOMETRY_LABELS[meta.geometryType] || meta.geometryType.replace(/^esriGeometry/, ''))
      : (layer.type === 'geojson'
        ? (layer.geomType ? layer.geomType[0].toUpperCase() + layer.geomType.slice(1) : 'Vector')
        : 'Raster / Tile layer');
    metaGrid.appendChild(createMetaBadge('Geometry', geomType));
    metaGrid.appendChild(createMetaBadge('Visible scale', formatScaleRange(meta?.minScale ?? layer.meta?.minScale, meta?.maxScale ?? layer.meta?.maxScale)));
    const serviceLabel = layer.serviceLabel || (layer.rawService ? `Public/${layer.rawService} (#${layer.meta.id})` : layer.categoryLabel);
    metaGrid.appendChild(createMetaBadge('Source', serviceLabel));
    frag.append(detailsHeading, metaGrid);

    const legendItems = layer.meta ? (legendMap?.get(layer.meta.id) || []) : [];
    if (legendItems.length > 0) {
      const legendHeading = document.createElement('h3');
      legendHeading.textContent = `Legend (${legendItems.length})`;
      const legendList = document.createElement('ul');
      legendList.className = 'layer-legend-list';

      for (const item of legendItems) {
        const li = document.createElement('li');
        li.className = 'layer-legend-item';
        if (item.imageData && item.contentType) {
          const img = document.createElement('img');
          img.src = `data:${item.contentType};base64,${item.imageData}`;
          img.alt = item.label || 'Legend symbol';
          img.width = item.width || 20;
          img.height = item.height || 20;
          li.appendChild(img);
        }
        const label = document.createElement('span');
        label.textContent = item.label || layer.title;
        li.appendChild(label);
        legendList.appendChild(li);
      }

      frag.append(legendHeading, legendList);
    } else if (layer.type === 'geojson') {
      const legendHeading = document.createElement('h3');
      legendHeading.textContent = 'Legend';
      const legendList = document.createElement('ul');
      legendList.className = 'layer-legend-list';
      const li = document.createElement('li');
      li.className = 'layer-legend-item';
      li.append(createVectorSwatch(layer.geomType, layer.color));
      const label = document.createElement('span');
      label.textContent = layer.title;
      li.appendChild(label);
      legendList.appendChild(li);
      frag.append(legendHeading, legendList);
    }

    const sourceHeading = document.createElement('h3');
    sourceHeading.textContent = 'Source & Links';
    const copyrightText = htmlToPlainText(meta?.copyrightText || layer.attribution || '') || '© the LIST, State of Tasmania';
    const copyrightP = document.createElement('p');
    copyrightP.textContent = copyrightText;

    const linksList = document.createElement('ul');
    linksList.className = 'layer-info-links';
    const seenUrls = new Set();

    const addLink = (href, label) => {
      if (!href || seenUrls.has(href)) return;
      seenUrls.add(href);
      const li = document.createElement('li');
      li.appendChild(createExternalLink(href, label));
      linksList.appendChild(li);
    };

    if (layer.type === 'esri') {
      addLink(`${layer.url}/${layer.meta.id}`, 'ArcGIS REST layer metadata');
    } else if (layer.type === 'geojson') {
      addLink(layer.url, 'ArcGIS FeatureServer layer');
    } else if (layer.type === 'esri-tile') {
      addLink(layer.url, 'ArcGIS MapServer tile service');
    } else if (layer.type === 'wms') {
      addLink(`${layer.url}?SERVICE=WMS&REQUEST=GetCapabilities`, 'WMS GetCapabilities');
    }

    if (layer.portalUrl) {
      addLink(layer.portalUrl, `${layer.categoryLabel} portal`);
    } else {
      addLink(LISTDATA_URL, 'LISTdata Open Data portal');
    }

    for (const rawUrl of [...extractUrls(meta?.description), ...extractUrls(layer.serviceDescription)]) {
      const cleanUrl = rawUrl.replace(/[.,;:!?)]+$/, '');
      if (!/^https?:\/\//i.test(cleanUrl)) continue;
      addLink(cleanUrl, cleanUrl);
    }

    frag.append(sourceHeading, copyrightP, linksList);
    bodyEl.replaceChildren(frag);
  }

  async function openLayerInfo(layer) {
    if (!dialog || !layer) return;
    fetchController?.abort();
    fetchController = new AbortController();
    const { signal } = fetchController;

    currentLayer = layer;
    titleEl.textContent = layer.title;
    categoryEl.textContent = layer.categoryLabel;
    syncToggleButton();
    renderLoading();

    if (!dialog.open) dialog.showModal();

    const [metaRes, legendRes] = await Promise.allSettled([
      fetchLayerMetadata(layer, signal),
      fetchServiceLegend(layer, signal)
    ]);

    if (signal.aborted || currentLayer?.id !== layer.id) return;

    const meta = metaRes.status === 'fulfilled' ? metaRes.value : null;
    const legendMap = legendRes.status === 'fulfilled' ? legendRes.value : null;
    const hadError = metaRes.status === 'rejected' && metaRes.reason?.name !== 'AbortError';

    renderDetails(layer, meta, legendMap, hadError);
  }

  closeBtn?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog?.addEventListener('close', () => {
    fetchController?.abort();
  });
  toggleBtn?.addEventListener('click', () => {
    if (!currentLayer) return;
    onToggleLayer(currentLayer.id);
    syncToggleButton();
  });

  return { openLayerInfo };
}
