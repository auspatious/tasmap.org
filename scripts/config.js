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
  'OBJECTID', 'OBJECTID_1', 'FID', 'GlobalID',
  'Shape', 'Shape.STLength()', 'Shape.STArea()', 'Shape_Length', 'Shape_Area',
  'ET_CREATOR', 'ET_CREATED', 'ET_EDITOR', 'ET_MODIFIED',
  'CreationDate', 'Creator', 'EditDate', 'Editor'
]);

export const SELECTABLE_LAYERS = ['selected-fills', 'selected-lines', 'selected-circles'];
export const HIGHLIGHT_LAYERS = ['highlight-line', 'highlight-circle'];

export const CORE_CATEGORIES = [
  { key: 'cadastre', label: 'Property & Cadastre' },
  { key: 'planning', label: 'Planning' },
  { key: 'topography', label: 'Topography & Water' },
  { key: 'environment', label: 'Parks & Environment' },
  { key: 'emergency', label: 'Emergency & Hazards' },
  { key: 'infrastructure', label: 'Infrastructure & Services' },
  { key: 'marine', label: 'Marine & Fisheries' },
  { key: 'geology', label: 'Geology, Soils & Biosecurity' }
];

export const SPECIALISED_CATEGORIES = [
  { key: 'census', label: 'ABS Census' },
  { key: 'agriculture', label: 'Agricultural Suitability' },
  { key: 'flood-calibration', label: 'Flood Model Calibrations' },
  { key: 'reference', label: 'Reference & WFS' }
];

export const SERVICE_CATEGORY_MAP = {
  CadastreParcels: 'cadastre',
  CadastreAndAdministrative: 'cadastre',
  CadastreAndAdministrativeV2: 'cadastre',
  Planning: 'planning',
  PlanningOnline: 'planning',
  TopographyAndRelief: 'topography',
  PWSPublic: 'environment',
  NaturalEnvironment: 'environment',
  NaturalEnvironmentV2: 'environment',
  NVAdata: 'environment',
  EmergencyManagementPublic: 'emergency',
  SES_FloodMapping: 'emergency',
  ClimateChange: 'emergency',
  Infrastructure: 'infrastructure',
  Education: 'infrastructure',
  MarineAndCoastal: 'marine',
  MarineAndCoastalV2: 'marine',
  WildFisheries: 'marine',
  GeologicalAndSoils: 'geology',
  MAXBiosecurityPublic: 'geology',
  ABS_2021: 'census',
  ABS_2016: 'census',
  ABS_2011: 'census',
  EnterpriseSuitabilityMapping2018: 'agriculture',
  EnterpriseSuitabilityMapping2030: 'agriculture',
  EnterpriseSuitabilityMapping2050: 'agriculture',
  SES_FloodMapping_Calibration1: 'flood-calibration',
  SES_FloodMapping_Calibration2: 'flood-calibration',
  Indexes: 'reference',
  OpenDataWFS: 'reference',
  SearchService: 'reference'
};

export const SPECIALISED_SERVICE_PATTERNS = [
  { pattern: /^ABS_/i, key: 'census' },
  { pattern: /^EnterpriseSuitabilityMapping/i, key: 'agriculture' },
  { pattern: /_Calibration\d*$/i, key: 'flood-calibration' }
];

export const CANONICAL_SERVICE_PRIORITY = [
  'CadastreParcels',
  'CadastreAndAdministrative',
  'CadastreAndAdministrativeV2',
  'PlanningOnline',
  'Planning',
  'TopographyAndRelief',
  'PWSPublic',
  'NaturalEnvironment',
  'NaturalEnvironmentV2',
  'EmergencyManagementPublic',
  'SES_FloodMapping',
  'Infrastructure',
  'MarineAndCoastal',
  'MarineAndCoastalV2'
];

export const POPULAR_LAYER_MATCHERS = [
  { service: 'CadastreParcels', title: 'Cadastral Parcels' },
  { service: 'PlanningOnline', title: 'Tasmanian Planning Scheme Zones' },
  { service: 'PlanningOnline', title: 'Tasmanian Planning Scheme Code Overlay' },
  { service: 'CadastreAndAdministrative', title: 'Public Land Classification' },
  { service: 'CadastreAndAdministrative', title: 'Tasmanian Reserve Estate' },
  { service: 'TopographyAndRelief', title: '10m Contours' },
  { service: 'EmergencyManagementPublic', title: 'Fire History Last' },
  { service: 'SES_FloodMapping', title: '1 PCT AEP Hazard Riverine Flooding' },
  { service: 'Infrastructure', title: 'TasWater Water Serviced Land' },
  { service: 'CadastreAndAdministrative', title: 'Local Government Areas' }
];
