export const LIST_BASE = 'https://services.thelist.tas.gov.au/arcgis/rest/services/Basemaps';
export const LIST_REST = 'https://services.thelist.tas.gov.au/arcgis/rest/services/';

export const TERRAIN_URL = 'https://tiles.mapterhorn.com/tilejson.json';
export const TERRAIN_EXAGGERATION = 1.5;

export const DEFAULT_VIEW = { zoom: 8, center: [146.78, -42.07] };
export const DEFAULT_BASEMAP = 'Topographic';

export const BASEMAP_CONFIGS = [
  {
    id: 'Topographic',
    tiles: [`${LIST_BASE}/Topographic/MapServer/tile/{z}/{y}/{x}`],
    sourceExtraParams: {
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Basemap © <a href="https://www.thelist.tas.gov.au">the LIST</a>, State of Tasmania'
    }
  },
  {
    id: 'Imagery',
    tiles: [`${LIST_BASE}/Orthophoto/MapServer/tile/{z}/{y}/{x}`],
    sourceExtraParams: {
      tileSize: 256,
      maxzoom: 19,
      attribution: 'Imagery © <a href="https://www.thelist.tas.gov.au">the LIST</a>, State of Tasmania'
    }
  },
  {
    id: 'Hillshade',
    tiles: [`${LIST_BASE}/Hillshade/MapServer/tile/{z}/{y}/{x}`],
    sourceExtraParams: {
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Hillshade © <a href="https://www.thelist.tas.gov.au">the LIST</a>, State of Tasmania'
    }
  },
  {
    id: 'Tasmap-25K',
    tiles: [`${LIST_BASE}/Tasmap25K/MapServer/tile/{z}/{y}/{x}`],
    sourceExtraParams: {
      tileSize: 256,
      maxzoom: 18,
      attribution: 'Tasmap25K © <a href="https://www.thelist.tas.gov.au">the LIST</a>, State of Tasmania'
    }
  }
];

export const BASEMAP_THUMBS = {
  'Topographic': { img: 'images/basemaps/topographic.jpg', label: 'Topographic' },
  'Imagery':     { img: 'images/basemaps/imagery.jpg',     label: 'Imagery' },
  'Hillshade':   { img: 'images/basemaps/hillshade.jpg',   label: 'Hillshade' },
  'Tasmap-25K':  { img: 'images/basemaps/tasmap25k.jpg',   label: 'Tasmap 25K' }
};

export const SKY_CONFIG = {
  'sky-color': '#199EF3',
  'horizon-color': '#f0f8ff',
  'fog-color': '#ffffff',
  'fog-ground-blend': 0.5,
  'sky-horizon-blend': 0.5
};

export const HIDDEN_PROPS = new Set([
  '_uuid', 'bbox', 'SHAPE.LEN', 'SHAPE', 'SHAPE.AREA', 'LIST_GUID',
  'OBJECTID', 'Shape', 'Shape.STLength()', 'Shape.STArea()',
  'Shape_Length', 'Shape_Area'
]);

export const SELECTABLE_LAYERS = ['selected-fills', 'selected-lines', 'selected-circles'];
export const HIGHLIGHT_LAYERS = ['highlight-line', 'highlight-circle'];
