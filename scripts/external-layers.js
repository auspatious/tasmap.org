export const LIST_REST = 'https://services.thelist.tas.gov.au/arcgis/rest/services/';
export const SG_REST = 'https://data.stategrowth.tas.gov.au/ags/rest/services/';
export const MRT_WMS = 'https://www.mrt.tas.gov.au/erdas-iws/ogc/wms/';
export const HYDRO_REST = 'https://services.arcgis.com/bzFxSiUBPalI1RGS/arcgis/rest/services/';
export const HOBART_REST = 'https://services1.arcgis.com/NHqdsnvwfSTg42I8/arcgis/rest/services/';
export const LAUNCESTON_REST = 'https://services.arcgis.com/yeXpdyjk3azbqItW/arcgis/rest/services/';
export const KINGBOROUGH_REST = 'https://services5.arcgis.com/lWw4rJ1kc3VHNAmD/arcgis/rest/services/';

export const EXTERNAL_CATEGORIES = [
  {
    key: 'heritage-tasmania',
    label: 'Heritage Tasmania',
    attribution: '© Heritage Tasmania / the LIST',
    portalUrl: 'https://heritage.tas.gov.au/',
    preserveOrder: true
  },
  {
    key: 'list-historic',
    label: 'Historical Aerials & Charts (the LIST)',
    attribution: '© the LIST, State of Tasmania',
    portalUrl: 'https://www.thelist.tas.gov.au/',
    preserveOrder: true
  },
  {
    key: 'list-roadkill',
    label: 'Wildlife Roadkill (the LIST)',
    attribution: '© Natural & Cultural Heritage, State of Tasmania',
    portalUrl: 'https://nre.tas.gov.au/'
  },
  {
    key: 'mrt',
    label: 'Mineral Resources Tasmania (MRT)',
    attribution: '© Mineral Resources Tasmania, Dept. of State Growth',
    portalUrl: 'https://www.mrt.tas.gov.au/'
  },
  {
    key: 'fpa-stt',
    label: 'Forestry & Biodiversity (FPA / STT)',
    attribution: '© Forest Practices Authority / Sustainable Timber Tasmania',
    portalUrl: 'https://www.fpa.tas.gov.au/'
  },
  {
    key: 'state-growth',
    label: 'State Growth & Transport',
    attribution: '© Department of State Growth, Tasmania',
    portalUrl: 'https://www.stategrowth.tas.gov.au/'
  },
  {
    key: 'recfit',
    label: 'Renewables (ReCFIT)',
    attribution: '© Renewables, Climate & Future Industries Tasmania',
    portalUrl: 'https://recfit.tas.gov.au/'
  },
  {
    key: 'hydro-tasmania',
    label: 'Hydro Tasmania',
    attribution: '© Hydro Tasmania',
    portalUrl: 'https://www.hydro.com.au/water',
    preserveOrder: true
  },
  {
    key: 'city-of-hobart',
    label: 'City of Hobart',
    attribution: '© City of Hobart',
    portalUrl: 'https://data.hobartcity.com.au/'
  },
  {
    key: 'city-of-launceston',
    label: 'City of Launceston',
    attribution: '© City of Launceston',
    portalUrl: 'https://www.launceston.tas.gov.au/'
  },
  {
    key: 'kingborough-council',
    label: 'Kingborough Council',
    attribution: '© Kingborough Council',
    portalUrl: 'https://www.kingborough.tas.gov.au/'
  }
];

const categoryMeta = new Map(EXTERNAL_CATEGORIES.map(c => [c.key, c]));

function esriLayer(categoryKey, id, title, servicePath, layerId, { base = SG_REST, description = '' } = {}) {
  return {
    id,
    title,
    categoryKey,
    type: 'esri',
    url: `${base}${servicePath}/MapServer`,
    meta: { id: layerId },
    serviceLabel: `${servicePath} (#${layerId})`,
    description
  };
}

function esriTileLayer(categoryKey, id, title, servicePath, description) {
  return {
    id,
    title,
    categoryKey,
    type: 'esri-tile',
    url: `${LIST_REST}${servicePath}/MapServer`,
    serviceLabel: servicePath,
    maxzoom: 18,
    description
  };
}

function mrtWmsLayer(id, title, wmsLayer, description) {
  return {
    id,
    title,
    categoryKey: 'mrt',
    type: 'wms',
    url: MRT_WMS,
    wmsLayer,
    serviceLabel: `MRT WMS (${wmsLayer})`,
    description
  };
}

function geojsonLayer(categoryKey, id, title, base, serviceName, layerId, geomType, color, description) {
  return {
    id,
    title,
    categoryKey,
    type: 'geojson',
    url: `${base}${serviceName}/FeatureServer/${layerId}`,
    serviceLabel: `${serviceName} (#${layerId})`,
    geomType,
    color,
    description
  };
}

const RAW_EXTERNAL_LAYERS = [
  // Heritage Tasmania
  esriLayer('heritage-tasmania', 'ht-register', 'Tasmanian Heritage Register', 'HT/HT_Public', 0, {
    base: LIST_REST,
    description: 'Statutory places entered on the Tasmanian Heritage Register.'
  }),

  // Historical Aerials & Charts (the LIST)
  ...[2026, 2025, 2024, 2023, 2022, 2021, 2020].map(year =>
    esriTileLayer(
      'list-historic',
      `list-aerial-${year}`,
      `Aerial Photo ${year}`,
      `Basemaps/AerialPhoto${year}`,
      `Statewide aerial imagery capture for ${year} from the LIST.`
    )
  ),
  esriTileLayer('list-historic', 'list-aerial-2018-19', 'Historic Aerial Photo 2018–19', 'Raster/AerialPhoto2018_19', 'Statewide aerial photography mosaic for 2018–19.'),
  esriTileLayer('list-historic', 'list-aerial-2016-17', 'Historic Aerial Photo 2016–17', 'Raster/AerialPhoto2016_17', 'Statewide aerial photography mosaic for 2016–17.'),
  esriTileLayer('list-historic', 'list-aerial-2015-16', 'Historic Aerial Photo 2015–16', 'Raster/AerialPhoto2015_16', 'Statewide aerial photography mosaic for 2015–16.'),
  esriTileLayer('list-historic', 'list-aerial-1991-2000', 'Historic Aerial Photo 1991–2000', 'Raster/AerialPhoto1991_2000', 'Tasmanian historical aerial photography mosaic from 1991–2000.'),
  esriTileLayer('list-historic', 'list-aerial-1981-90', 'Historic Aerial Photo 1981–90', 'Raster/AerialPhoto1981_90', 'Tasmanian historical aerial photography mosaic from 1981–90.'),
  esriTileLayer('list-historic', 'list-aerial-1971-80', 'Historic Aerial Photo 1971–80', 'Raster/AerialPhoto1971_80', 'Tasmanian historical aerial photography mosaic from 1971–80.'),
  esriTileLayer('list-historic', 'list-aerial-1961-70', 'Historic Aerial Photo 1961–70', 'Raster/AerialPhoto1961_70', 'Tasmanian historical aerial photography mosaic from 1961–70.'),
  esriTileLayer('list-historic', 'list-aerial-1951-60', 'Historic Aerial Photo 1951–60', 'Raster/AerialPhoto1951_60', 'Tasmanian historical aerial photography mosaic from 1951–60.'),
  esriTileLayer('list-historic', 'list-aerial-1941-50', 'Historic Aerial Photo 1941–50', 'Raster/AerialPhoto1941_50', 'Earliest Tasmanian historical aerial photography mosaic from 1941–50.'),
  esriTileLayer('list-historic', 'list-sprents-book', "Sprent's Book (Historic Survey)", 'Raster/SprentsBook', "Georeferenced survey field books by James Sprent (1830s–1850s)."),
  esriTileLayer('list-historic', 'list-land-district-charts', 'Land District Charts', 'Raster/LandDistrictChart', 'Historic Tasmanian Land District survey charts.'),
  esriTileLayer('list-historic', 'list-town-grant-charts', 'Town Grant Charts', 'Raster/TownGrantCharts', 'Historic Tasmanian town and grant survey charts.'),

  // Mineral Resources Tasmania (MRT) — ArcGIS MapServer
  esriLayer('mrt', 'mrt-landslide-2025', 'Landslide Planning Map 2025 (Hazard Bands)', 'MRT/Landslide_Planning_Map_2025_Hazard_Bands', 2, {
    description: 'MRT 2025 statewide landslide hazard bands.'
  }),
  esriLayer('mrt', 'mrt-landslip-proclaimed', 'Proclaimed Landslip Areas', 'MRT/Geohazards', 4, {
    description: 'Areas proclaimed as Zone A or Zone B landslip hazard under the Building Act / Mineral Resources legislation.'
  }),
  esriLayer('mrt', 'mrt-landslide-polygons', 'Landslide Polygons', 'MRT/Geohazards', 5, {
    description: 'Mapped landslide polygons in Tasmania.'
  }),
  esriLayer('mrt', 'mrt-landslide-points', 'Landslide Points', 'MRT/Geohazards', 1, {
    description: 'Point locations of recorded landslides.'
  }),
  esriLayer('mrt', 'mrt-fossicking-principal', 'Principal Fossicking Areas', 'MRT/FossickingAreas', 1, {
    description: 'Declared Principal Fossicking Areas in Tasmania.'
  }),
  esriLayer('mrt', 'mrt-fossicking-areas', 'Fossicking Areas', 'MRT/FossickingAreas', 4, {
    description: 'General recreational fossicking areas in Tasmania.'
  }),
  esriLayer('mrt', 'mrt-prospecting-access', 'Prospecting Access', 'MRT/ProspectingAccess', 5, {
    description: 'Crown land access categories for mineral prospecting.'
  }),
  esriLayer('mrt', 'mrt-licences', 'Exploration & Retention Licences', 'MRT/Tenements_Land_Management', 3, {
    description: 'Current mineral exploration and retention licences.'
  }),
  esriLayer('mrt', 'mrt-mining-leases', 'Mining Leases', 'MRT/Tenements_Land_Management', 5, {
    description: 'Current mining leases administered by Mineral Resources Tasmania.'
  }),
  esriLayer('mrt', 'mrt-prospectivity-zones', 'Strategic Prospectivity Zones', 'MRT/Tenements_Land_Management', 2, {
    description: 'Strategic Prospectivity Zones under Tasmanian mineral legislation.'
  }),
  esriLayer('mrt', 'mrt-mineral-occurrences', 'Mineral Occurrences', 'MRT/Mineral_Resources_Tasmania_OGC', 3, {
    description: 'Known mineral occurrences and historical workings.'
  }),
  esriLayer('mrt', 'mrt-boreholes', 'Borehole Locations', 'MRT/Boreholes_and_Traces', 0, {
    description: 'Mineral, groundwater, and engineering drillhole collar locations.'
  }),

  // Mineral Resources Tasmania (MRT) — ERDAS Geophysics & Geology WMS
  mrtWmsLayer('mrt-wms-geology-25k', 'Geology 1:25,000 (Raster)', 'All_Tasmania_tas_geology25k.ecw', 'Detailed 1:25,000 geological mapping mosaic across Tasmania.'),
  mrtWmsLayer('mrt-wms-geology-250k', 'Geology 1:250,000 (Raster)', 'All_Tasmania_tas_geology250K.ecw', 'Statewide 1:250,000 regional geological map of Tasmania.'),
  mrtWmsLayer('mrt-wms-geology-500k', 'Geology 1:500,000 (Raster)', 'All_Tasmania_Tas_Geology500k.ecw', 'Overview 1:500,000 geological map of Tasmania.'),
  mrtWmsLayer('mrt-wms-hillshade-10m', 'MRT 10m Hillshade', 'HillShade10m.ecw', 'Shaded relief terrain surface from MRT 10m digital elevation data.'),
  mrtWmsLayer('mrt-wms-magnetics', 'Aeromagnetics (TMI)', 'All_Tasmania_Magnetics.ecw', 'Total Magnetic Intensity geophysical imagery across Tasmania.'),
  mrtWmsLayer('mrt-wms-magnetics-1vd', 'Aeromagnetics 1VD Hi-Res (40m)', 'All_Tasmania_Tas40mRTP1vd.ecw', 'High-resolution 40m first vertical derivative reduced-to-pole aeromagnetics.'),
  mrtWmsLayer('mrt-wms-magnetics-tilt', 'Aeromagnetics Tilt Overlay', 'All_Tasmania_TasMagTiltRTPcolour.ecw', 'Colour-shaded tilt derivative magnetic anomaly overlay.'),
  mrtWmsLayer('mrt-wms-gravity', 'Gravity Residual', 'All_Tasmania_TasResidualImg.ecw', 'Residual Bouguer gravity anomaly imagery across Tasmania.'),
  mrtWmsLayer('mrt-wms-landslide-slide', 'Landslide Deep-Slide Susceptibility', 'Geotechnical_landslide_slide.ecw', 'Geotechnical deep-seated slide landslide susceptibility mapping.'),
  mrtWmsLayer('mrt-wms-landslide-rockfall', 'Landslide Rockfall Susceptibility', 'Geotechnical_landslide_rockfall.ecw', 'Geotechnical rockfall susceptibility mapping.'),
  mrtWmsLayer('mrt-wms-landslide-flow', 'Landslide Shallow-Slide Flow Susceptibility', 'Geotechnical_landslide_flow.ecw', 'Geotechnical shallow-slide and debris-flow susceptibility mapping.'),
  mrtWmsLayer('mrt-wms-gold-prospectivity', 'Gold–Antimony Prospectivity (NE Tas)', 'NETas_OroAu_EnsRF29_Colour.ecw', 'Modelled orogenic gold–antimony prospectivity across North East Tasmania.'),
  mrtWmsLayer('mrt-wms-tin-prospectivity', 'Tin–Tungsten Prospectivity', 'Tas_SnWF_RF27_Prob.ecw', 'Granite-related tin–tungsten–fluorine prospectivity probability surface.'),

  // Forestry & Biodiversity (FPA / STT)
  esriLayer('fpa-stt', 'fpa-plans', 'Forest Practices Plans (Coupes)', 'FPA/Forest_Practices_Plans_Public', 0, {
    description: 'Certified public Forest Practices Plans across Tasmania.'
  }),
  esriLayer('fpa-stt', 'stt-roads', 'Sustainable Timber Tasmania Roads', 'FPApublish/STT_Roads', 22, {
    description: 'Forestry road and track network maintained by Sustainable Timber Tasmania.'
  }),
  esriLayer('fpa-stt', 'fpa-hollows', 'Mature Tree Hollows Habitat Availability', 'FPA/BVD_Hollows_Mature_Habitat_Availability', 0, {
    description: 'Biodiversity Values Database modelled availability of mature tree-hollow habitat.'
  }),
  esriLayer('fpa-stt', 'fpa-crayfish', 'Giant Freshwater Crayfish Habitat Model', 'PUBLIC/BVD_Giant_Freshwater_Crayfish_GFC_model', 0, {
    description: 'Modelled habitat suitability for the Giant Freshwater Crayfish (Astacopsis gouldi).'
  }),
  esriLayer('fpa-stt', 'fpa-emp', 'Forestry Emergency Meeting Points', 'FPApublish/Emergency_Meeting_Points', 0, {
    description: 'Designated emergency meeting points across Tasmanian forestry areas.'
  }),

  // State Growth & Transport
  esriLayer('state-growth', 'sg-roadworks', 'State Roadworks', 'STATE_RDS/Roadworks_State_Roads', 0, {
    description: 'Current and planned roadworks on Tasmanian State Roads.'
  }),
  esriLayer('state-growth', 'sg-crashes', 'Road Crash Locations (since 2009)', 'PUBLIC/CDM_CRASH', 0, {
    description: 'Reported Tasmanian road crash locations since 1 January 2009.'
  }),
  esriLayer('state-growth', 'sg-speedlimits', 'State Road Speed Limits', 'PUBLIC/SPEEDLIMITS', 1, {
    description: 'Speed limit zones across the Tasmanian State Road network.'
  }),
  esriLayer('state-growth', 'sg-roadside-stops', 'State Roadside Stops', 'PUBLIC/ROADSIDESTOPS', 0, {
    description: 'State-owned roadside rest areas and stops.'
  }),
  esriLayer('state-growth', 'sg-cycling-hobart', 'Hobart Principal Urban Cycling Network', 'PROJECTS/Principle_Urban_Cycling_Network_Tas', 0, {
    description: 'Principal Urban Cycling Network routes in Greater Hobart.'
  }),
  esriLayer('state-growth', 'sg-cycling-launceston', 'Launceston Principal Urban Cycling Network', 'PROJECTS/Principle_Urban_Cycling_Network_Tas', 1, {
    description: 'Principal Urban Cycling Network routes in Launceston.'
  }),
  esriLayer('state-growth', 'sg-cycling-nw', 'North West Principal Urban Cycling Network', 'PROJECTS/Principle_Urban_Cycling_Network_Tas', 2, {
    description: 'Principal Urban Cycling Network routes on the North West Coast.'
  }),
  esriLayer('state-growth', 'sg-bus-hobart', 'Metro Bus Stops — Hobart', 'PROJECTS/BUSSTOPS_METROTAS', 0, {
    description: 'Metro Tasmania bus stop locations in Hobart.'
  }),
  esriLayer('state-growth', 'sg-bus-launceston', 'Metro Bus Stops — Launceston', 'PROJECTS/BUSSTOPS_METROTAS', 1, {
    description: 'Metro Tasmania bus stop locations in Launceston.'
  }),
  esriLayer('state-growth', 'sg-bus-burnie', 'Metro Bus Stops — Burnie', 'PROJECTS/BUSSTOPS_METROTAS', 2, {
    description: 'Metro Tasmania bus stop locations in Burnie.'
  }),
  esriLayer('state-growth', 'sg-school-bus', 'School Bus Routes', 'PROJECTS/School_Bus_Routes', 0, {
    description: 'Tasmanian school bus route network.'
  }),
  esriLayer('state-growth', 'sg-school-intake', 'School Intake Areas', 'PROJECTS/SCHOOL_INTAKE_AREAS', 0, {
    description: 'Tasmanian government primary school intake areas.'
  }),
  esriLayer('state-growth', 'sg-load-bridges', 'Load-Limited Bridges', 'HVN/LOADLIMITED_ROADSBRIDGES', 0, {
    description: 'Bridges with heavy vehicle load restrictions.'
  }),
  esriLayer('state-growth', 'sg-clearances', 'Overhead Height Clearances', 'HVN/STRUCTURES_CLEARANCE', 1, {
    description: 'Overhead structure height clearances for heavy vehicles.'
  }),
  esriLayer('state-growth', 'sg-sport-facilities', 'Tasmanian Sport Facilities', 'ActiveTas/Tasmanian_Sport_Facilities', 5, {
    description: 'Public sport and recreation facilities tracked by Active Tasmania.'
  }),

  // Renewables (ReCFIT)
  esriLayer('recfit', 'recfit-rez-2025', 'Indicative Renewable Energy Zones (2025)', 'ReCFIT/Indicative_REZ_boundaries_2025_GIS_data', 6, {
    description: '2025 indicative Renewable Energy Zone boundaries in Tasmania.'
  }),
  esriLayer('recfit', 'recfit-gen-bounds', 'Generation & Storage Project Boundaries', 'ReCFIT/Generation_and_Storage', 2, {
    description: 'Boundaries for major renewable generation and energy storage projects.'
  }),
  esriLayer('recfit', 'recfit-gen-points', 'Generation & Storage Projects', 'ReCFIT/Generation_and_Storage', 0, {
    description: 'Point locations of Tasmanian generation and storage projects.'
  }),
  esriLayer('recfit', 'recfit-nwtd', 'North West Transmission Developments', 'ReCFIT/North_West_Transmission_Developments', 0, {
    description: 'North West Transmission Developments corridors and infrastructure.'
  }),
  esriLayer('recfit', 'recfit-hydrogen', 'Proposed Green Hydrogen Projects', 'ReCFIT/ReCFIT_GreenHydrogen_Key_Features', 9, {
    description: 'Proposed green hydrogen project locations in Tasmania.'
  }),

  // Hydro Tasmania
  geojsonLayer('hydro-tasmania', 'hydro-lake-levels', 'Hydro Lake Levels (Live)', HYDRO_REST, 'HT_Featurelayer_LakeLevels', 0, 'point', '#0284c7', 'Live Hydro Tasmania water level monitoring stations with links to real-time plots.'),
  geojsonLayer('hydro-tasmania', 'hydro-river-flow', 'Hydro River Flow Rates (Live)', HYDRO_REST, 'HT_Featurelayer_RiverFlowRate', 0, 'point', '#0d9488', 'Live river flow rate gauging sites across Hydro Tasmania catchments.'),
  geojsonLayer('hydro-tasmania', 'hydro-rain-gauges', 'Hydro Rain Gauges (Live)', HYDRO_REST, 'HT_Featurelayer_RainGauges', 0, 'point', '#4f46e5', 'Live Hydro Tasmania rainfall telemetry gauges.'),
  geojsonLayer('hydro-tasmania', 'hydro-boat-ramps', 'Hydro Boat Ramps', HYDRO_REST, 'PublicSites_Featurelayer_BoatRamps', 0, 'point', '#0891b2', 'Public boat ramps managed around Hydro Tasmania lakes and waterways.'),
  geojsonLayer('hydro-tasmania', 'hydro-recreation', 'Hydro Campgrounds, Picnic Areas & Toilets', HYDRO_REST, 'PublicSites_Featurelayer_ToiletsCampgroundsPicnicAreasOther', 0, 'point', '#059669', 'Public campgrounds, picnic areas, toilets, and recreation sites on Hydro land.'),
  geojsonLayer('hydro-tasmania', 'hydro-webcams', 'Hydro Webcams', HYDRO_REST, 'PublicSites_Featurelayer_webcams', 0, 'point', '#d97706', 'Public Hydro Tasmania water and dam webcam locations.'),
  geojsonLayer('hydro-tasmania', 'hydro-exclusion-zones', 'Hydro Dam & Canal Exclusion Zones', HYDRO_REST, 'PublicSites_Featurelayer_ExclusionZones', 0, 'polygon', '#dc2626', 'Safety exclusion zones around Hydro Tasmania dams, spillways, and canals.'),

  // City of Hobart
  geojsonLayer('city-of-hobart', 'hobart-flood', 'Flood-Prone Hazard Areas (Hobart)', HOBART_REST, 'C12_0_Flood_Prone_Hazard_Areas_Code', 0, 'polygon', '#2563eb', 'Flood-prone hazard overlay areas within the City of Hobart.'),
  geojsonLayer('city-of-hobart', 'hobart-bushland', 'Bushland & Park Areas (Hobart)', HOBART_REST, 'Bushland_Areas', 0, 'polygon', '#16a34a', 'Municipal bushland reserves and parks in Hobart.'),
  geojsonLayer('city-of-hobart', 'hobart-dog-areas', 'Bushland Dog Areas (Hobart)', HOBART_REST, 'Bushland_Dog_Areas', 0, 'polygon', '#9333ea', 'Designated dog exercise and prohibited zones in Hobart bushland.'),
  geojsonLayer('city-of-hobart', 'hobart-bushcare', 'Bushcare Groups (Hobart)', HOBART_REST, 'Bushcare_Groups', 2, 'polygon', '#15803d', 'Active Hobart Bushcare volunteer group zones.'),
  geojsonLayer('city-of-hobart', 'hobart-car-parks', 'Council Car Parks (Hobart)', HOBART_REST, 'Car_Parks', 0, 'point', '#0284c7', 'City of Hobart off-street public car parks.'),
  geojsonLayer('city-of-hobart', 'hobart-bike-parking', 'Bike Parking (Hobart)', HOBART_REST, 'Bike_Parking', 0, 'point', '#0d9488', 'Public bicycle parking racks and facilities across Hobart.'),
  geojsonLayer('city-of-hobart', 'hobart-major-dev', 'Approved Major Developments (Hobart)', HOBART_REST, 'Approved_Major_Developments', 0, 'point', '#ea580c', 'Major building and planning developments approved in the City of Hobart.'),
  geojsonLayer('city-of-hobart', 'hobart-capital-works', 'Capital Works Projects (Hobart)', HOBART_REST, 'Capital_works_project_map_PMO365_view', 0, 'point', '#d97706', 'Active City of Hobart capital works projects.'),

  // City of Launceston
  geojsonLayer('city-of-launceston', 'launceston-levee-areas', 'Flood Levee Areas (Launceston)', LAUNCESTON_REST, 'Launceston_Flood_Map_WFL1', 2, 'polygon', '#2563eb', 'Launceston flood protection levee zones.'),
  geojsonLayer('city-of-launceston', 'launceston-levee-lines', 'Flood Levee Centrelines (Launceston)', LAUNCESTON_REST, 'Launceston_Flood_Map_WFL1', 1, 'line', '#1d4ed8', 'Alignment of flood protection levees in Launceston.'),
  geojsonLayer('city-of-launceston', 'launceston-flood-gates', 'Flood Gates (Launceston)', LAUNCESTON_REST, 'Launceston_Flood_Map_WFL1', 0, 'point', '#dc2626', 'Flood gate locations across the Launceston levee system.'),
  geojsonLayer('city-of-launceston', 'launceston-smyth-1835', 'Smyth 1835 Historic Buildings (Launceston)', LAUNCESTON_REST, 'Smyth1835_Buildings', 0, 'polygon', '#b45309', 'Historic building footprints digitised from the 1835 Smyth survey of Launceston.'),
  geojsonLayer('city-of-launceston', 'launceston-activity', 'Activity Centres (Launceston)', LAUNCESTON_REST, 'Activity_Centres', 0, 'polygon', '#7c3aed', 'Urban activity centres defined by City of Launceston.'),
  geojsonLayer('city-of-launceston', 'launceston-bbq', 'Public BBQs (Launceston)', LAUNCESTON_REST, 'BBQ', 3, 'point', '#ea580c', 'Public barbecue locations in Launceston parks and reserves.'),
  geojsonLayer('city-of-launceston', 'launceston-bike-parking', 'Bicycle Parking (Launceston)', LAUNCESTON_REST, 'Bicycle_Parking_Infrastructure', 0, 'point', '#0d9488', 'Public bicycle parking facilities in Launceston.'),

  // Kingborough Council
  geojsonLayer('kingborough-council', 'kingborough-tracks', 'Tracks & Trails (Kingborough)', KINGBOROUGH_REST, 'KC_Track', 0, 'line', '#15803d', 'Council-managed walking tracks and trails in Kingborough.'),
  geojsonLayer('kingborough-council', 'kingborough-track-points', 'Track & Trail Points (Kingborough)', KINGBOROUGH_REST, 'KC_TrackandTrails_Point', 0, 'point', '#16a34a', 'Trailheads, lookouts, and track points of interest in Kingborough.'),
  geojsonLayer('kingborough-council', 'kingborough-cycling', 'Cycling Network (Kingborough)', KINGBOROUGH_REST, 'BikeCycling_Network', 0, 'line', '#0d9488', 'Existing and planned cycling routes in Kingborough.'),
  geojsonLayer('kingborough-council', 'kingborough-flood', 'Flood Extent (Kingborough)', KINGBOROUGH_REST, 'Flood_Extent_Layer', 0, 'polygon', '#2563eb', 'Flood extent mapping in Kingborough municipality.'),
  geojsonLayer('kingborough-council', 'kingborough-dog-areas', 'Declared Dog Areas (Kingborough)', KINGBOROUGH_REST, 'Declared_Dog_Areas', 0, 'polygon', '#9333ea', 'Declared on-lead, off-lead, and prohibited dog exercise areas in Kingborough.'),
  geojsonLayer('kingborough-council', 'kingborough-toilets', 'Public Toilets (Kingborough)', KINGBOROUGH_REST, 'KC_Pubilc_Toilet', 0, 'point', '#0284c7', 'Public toilet locations managed by Kingborough Council.'),
  geojsonLayer('kingborough-council', 'kingborough-park-ride', 'Park & Ride (Kingborough)', KINGBOROUGH_REST, 'Park_and_Ride', 0, 'point', '#ea580c', 'Kingborough commuter Park & Ride sites.')
];

export const EXTERNAL_LAYERS = RAW_EXTERNAL_LAYERS.map((layer) => {
  const cat = categoryMeta.get(layer.categoryKey);
  return {
    ...layer,
    categoryLabel: cat?.label || 'Other Sources',
    attribution: layer.attribution || cat?.attribution || '',
    portalUrl: layer.portalUrl || cat?.portalUrl || '',
    searchText: layer.title.toLowerCase(),
    added: false,
    visible: false,
    opacity: layer.defaultOpacity ?? 1
  };
});
