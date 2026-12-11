import {
  BASEMAP_CONFIGS,
  BASEMAP_THUMBS,
  DEFAULT_BASEMAP,
  SKY_CONFIG,
  TERRAIN_EXAGGERATION,
  TERRAIN_URL
} from './config.js';
import { initIdentify } from './identify.js';
import { initLayers } from './layers.js';
import { initSearch } from './search.js';
import { initShare } from './share.js';
import { getInitialBasemap, getInitialLayerIds, parseInitialView, setParam, syncViewHash } from './url-state.js';

const { maplibregl, MaplibreGLBasemapsControl } = window;

const initialBase = getInitialBasemap();
const initialLayerIds = getInitialLayerIds();
const { zoom, center } = parseInitialView();

const map = new maplibregl.Map({
  container: 'map',
  style: { version: 8, sources: {}, layers: [] },
  center,
  zoom,
  maxZoom: 20,
  maxPitch: 85,
  attributionControl: false
});

map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-left');
map.addControl(new maplibregl.GeolocateControl({
  positionOptions: { enableHighAccuracy: true },
  trackUserLocation: true,
  showUserHeading: true
}), 'top-left');
map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');

const attributionControl = new maplibregl.AttributionControl({ compact: true });
map.addControl(attributionControl, 'bottom-right');

const basemapControl = new MaplibreGLBasemapsControl({
  basemaps: BASEMAP_CONFIGS,
  initialBasemap: initialBase,
  expandDirection: 'top'
});
map.addControl(basemapControl, 'bottom-right');
map.addControl(new maplibregl.TerrainControl({ source: 'terrainDEM', exaggeration: TERRAIN_EXAGGERATION }), 'top-left');

let userToggledAttribution = false;
const attribEl = attributionControl._container;
if (attribEl) {
  attribEl.querySelector('.maplibregl-ctrl-attrib-button')?.addEventListener('click', () => {
    userToggledAttribution = true;
  }, { once: true });
}

function collapseAttribution() {
  if (userToggledAttribution || !attribEl) return;
  attribEl.classList.add('maplibregl-compact');
  attribEl.classList.remove('maplibregl-compact-show');
  attribEl.removeAttribute('open');
}
collapseAttribution();
map.once('idle', collapseAttribution);

let activeBaseMap = initialBase;
const basemapObserver = new MutationObserver(() => {
  const active = BASEMAP_CONFIGS.find(b => {
    const layer = map.getLayer(b.id);
    return layer && map.getLayoutProperty(b.id, 'visibility') === 'visible';
  });
  if (active && active.id !== activeBaseMap) {
    activeBaseMap = active.id;
    setParam('baseLayer', active.id === DEFAULT_BASEMAP ? null : active.id);
  }
});

const layers = initLayers(map, initialLayerIds);
initIdentify(map, layers.getActiveLayers);
initSearch(map);
initShare(map, {
  getBasemap: () => activeBaseMap,
  getActiveLayers: layers.getActiveLayers
});

// Sidebar toggle + sliding overlay state
const containerEl = document.getElementById('container');
const sidebar = document.getElementById('sidebar');
function setSidebarOpen(isOpen) {
  sidebar.classList.toggle('hidden', !isOpen);
  containerEl.classList.toggle('sidebar-collapsed', !isOpen);
}
function toggleSidebar() {
  setSidebarOpen(sidebar.classList.contains('hidden'));
}

document.getElementById('sidebar-hide-btn').addEventListener('click', toggleSidebar);
document.getElementById('sidebar-toggle-btn').addEventListener('click', toggleSidebar);
document.getElementById('list-btn').addEventListener('click', toggleSidebar);

if (window.innerWidth <= 768) {
  setSidebarOpen(false);
}

new ResizeObserver(() => map.resize()).observe(document.getElementById('map'));

// About dialog
const aboutDialog = document.getElementById('about-dialog');
document.getElementById('about-btn').addEventListener('click', () => aboutDialog.showModal());
document.getElementById('about-close').addEventListener('click', () => aboutDialog.close());
aboutDialog.addEventListener('click', (e) => {
  if (e.target === aboutDialog) aboutDialog.close();
});

// Reset map confirmation dialog
const resetDialog = document.getElementById('reset-dialog');
document.getElementById('reset-btn')?.addEventListener('click', (e) => {
  e.preventDefault();
  resetDialog?.showModal();
});
document.getElementById('reset-close')?.addEventListener('click', () => resetDialog?.close());
document.getElementById('reset-cancel-btn')?.addEventListener('click', () => resetDialog?.close());
document.getElementById('reset-confirm-btn')?.addEventListener('click', () => {
  window.location.assign('/');
});
resetDialog?.addEventListener('click', (e) => {
  if (e.target === resetDialog) resetDialog.close();
});

map.on('moveend', () => syncViewHash(map));

map.on('load', () => {
  map.addSource('terrainDEM', {
    type: 'raster-dem',
    url: TERRAIN_URL,
    encoding: 'terrarium'
  });
  map.setTerrain({ source: 'terrainDEM', exaggeration: TERRAIN_EXAGGERATION });
  map.setSky(SKY_CONFIG);

  const container = basemapControl._container;
  if (container) {
    for (const img of container.querySelectorAll('img.basemap')) {
      const meta = BASEMAP_THUMBS[img.dataset.id];
      if (meta) {
        img.src = meta.img;
        img.title = meta.label;
        img.alt = meta.label;
      }
    }
    basemapObserver.observe(container, { attributes: true, subtree: true });
  }

  layers.load();
  collapseAttribution();
});
