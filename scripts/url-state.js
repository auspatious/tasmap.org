import { BASEMAP_CONFIGS, DEFAULT_BASEMAP, DEFAULT_VIEW } from './config.js';

export function getParam(name) {
  return new URLSearchParams(location.search).get(name);
}

export function setParam(name, value) {
  const url = new URL(location.href);
  if (value) {
    url.searchParams.set(name, value);
  } else {
    url.searchParams.delete(name);
  }
  history.replaceState(null, '', url);
}

export function getInitialBasemap() {
  const requested = getParam('baseLayer') || DEFAULT_BASEMAP;
  return BASEMAP_CONFIGS.some(b => b.id === requested) ? requested : DEFAULT_BASEMAP;
}

export function getInitialLayerIds() {
  const raw = getParam('layers');
  return raw ? raw.split(';').filter(Boolean) : [];
}

export function parseInitialView(hash = location.hash) {
  if (!hash) return DEFAULT_VIEW;
  const parts = hash.replace(/^#/, '').split('/');
  if (parts.length !== 3) return DEFAULT_VIEW;

  const zoom = Number.parseFloat(parts[0]);
  const lat = Number.parseFloat(parts[1]);
  const lng = Number.parseFloat(parts[2]);

  if (!Number.isFinite(zoom) || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return DEFAULT_VIEW;
  }
  return { zoom, center: [lng, lat] };
}

export function syncViewHash(map) {
  const { lng, lat } = map.getCenter();
  const zoom = map.getZoom().toFixed(1);
  const url = new URL(location.href);
  url.hash = `#${zoom}/${lat.toFixed(4)}/${lng.toFixed(4)}`;
  history.replaceState(null, '', url);
}
