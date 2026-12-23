// Vegetation Health Assessment - Potohar Plateau
// NDVI from Sentinel-2 for the dry and post-monsoon seasons of 2026
// Run in the Google Earth Engine Code Editor: https://code.earthengine.google.com

// study area: Islamabad, Rawalpindi, Attock, Chakwal and Jhelum
// (outline of the tehsil layer, simplified)
var potohar = ee.Geometry.Polygon([[
    [72.7, 32.395], [72.663, 32.395], [72.65, 32.591], [72.588, 32.606], [72.561, 32.661], [72.539, 32.666],
    [72.542, 32.691], [72.51, 32.668], [72.484, 32.665], [72.418, 32.613], [72.339, 32.694], [72.279, 32.69],
    [72.152, 32.713], [72.158, 32.658], [72.044, 32.594], [71.988, 32.58], [71.982, 32.555], [71.961, 32.555],
    [71.94, 32.534], [71.93, 32.54], [71.94, 32.559], [71.899, 32.652], [71.913, 32.684], [71.893, 32.699],
    [71.89, 32.747], [71.973, 32.804], [71.967, 32.837], [71.917, 32.858], [71.896, 32.891], [71.877, 32.983],
    [71.787, 33.002], [71.714, 33.04], [71.713, 33.112], [71.753, 33.154], [71.761, 33.183], [71.759, 33.201],
    [71.712, 33.246], [71.709, 33.287], [71.731, 33.32], [71.717, 33.343], [71.733, 33.365], [71.831, 33.41],
    [71.871, 33.411], [71.867, 33.448], [71.961, 33.524], [71.969, 33.54], [71.954, 33.565], [71.977, 33.583],
    [71.985, 33.667], [72.04, 33.754], [72.082, 33.766], [72.072, 33.784], [72.104, 33.786], [72.193, 33.761],
    [72.22, 33.772], [72.246, 33.765], [72.231, 33.895], [72.324, 33.948], [72.381, 33.958], [72.381, 33.973],
    [72.403, 33.975], [72.402, 33.992], [72.44, 34.004], [72.449, 33.994], [72.543, 33.999], [72.552, 33.962],
    [72.645, 33.94], [72.655, 33.926], [72.63, 33.916], [72.607, 33.875], [72.639, 33.879], [72.646, 33.865],
    [72.699, 33.872], [72.708, 33.903], [72.735, 33.908], [72.725, 33.922], [72.771, 33.952], [72.787, 33.94],
    [72.792, 33.889], [72.836, 33.887], [72.84, 33.852], [72.821, 33.826], [72.845, 33.836], [72.871, 33.815],
    [72.854, 33.799], [72.827, 33.803], [72.83, 33.768], [72.873, 33.764], [72.949, 33.731], [73.05, 33.786],
    [73.108, 33.784], [73.241, 33.826], [73.26, 33.849], [73.269, 33.837], [73.304, 33.847], [73.399, 33.976],
    [73.421, 33.964], [73.486, 34.017], [73.525, 34.013], [73.52, 34.0], [73.544, 33.955], [73.595, 33.892],
    [73.567, 33.798], [73.599, 33.74], [73.601, 33.699], [73.578, 33.666], [73.573, 33.631], [73.622, 33.579],
    [73.634, 33.54], [73.612, 33.492], [73.631, 33.456], [73.583, 33.402], [73.58, 33.358], [73.609, 33.335],
    [73.628, 33.242], [73.671, 33.211], [73.671, 33.152], [73.626, 33.132], [73.624, 33.114], [73.654, 33.081],
    [73.746, 33.057], [73.796, 33.001], [73.791, 32.975], [73.66, 32.87], [73.594, 32.746], [73.529, 32.69],
    [73.261, 32.588], [73.21, 32.588], [73.079, 32.546], [72.997, 32.545], [72.949, 32.506], [72.874, 32.487],
    [72.804, 32.429], [72.747, 32.424], [72.7, 32.395]
]]);

// keep vegetation, bare soil and unclassified pixels of the scene classification,
// this removes cloud, cloud shadow, water and snow
function maskAndNdvi(image) {
  var scl = image.select('SCL');
  var good = scl.eq(4).or(scl.eq(5)).or(scl.eq(7));
  return image.updateMask(good).normalizedDifference(['B8', 'B4']).rename('NDVI');
}

// median NDVI of all scenes between two dates
function seasonNdvi(start, end) {
  return ee.ImageCollection('COPERNICUS/S2_SR_HARMONIZED')
    .filterBounds(potohar)
    .filterDate(start, end)
    .filter(ee.Filter.lt('CLOUDY_PIXEL_PERCENTAGE', 20))
    .map(maskAndNdvi)
    .median()
    .clip(potohar);
}

var dry = seasonNdvi('2026-05-01', '2026-06-18');
var post = seasonNdvi('2026-09-14', '2026-11-01');
var change = post.subtract(dry);

// ---------- map ----------

var ndviVis = {min: 0.1, max: 0.8, palette: ['F5E2AB', 'AA87AF', '66547C', '463A5D']};

Map.centerObject(potohar, 8);
Map.addLayer(dry, ndviVis, 'NDVI dry season (May - Jun 2026)', false);
Map.addLayer(change, {min: -0.2, max: 0.4, palette: ['F5E2AB', 'FFFFFF', '463A5D']},
  'NDVI change (post-monsoon minus dry)', false);
Map.addLayer(post, ndviVis, 'NDVI post-monsoon (Sep - Oct 2026)');
Map.addLayer(ee.Image().byte().paint(potohar, 1, 2), {palette: ['463A5D']}, 'Study area');

// ---------- statistics ----------

// scale 250 m keeps the calculation short, the map itself is drawn from 10 m bands
function printMean(image, label) {
  print(label, image.reduceRegion({
    reducer: ee.Reducer.mean().combine(ee.Reducer.stdDev(), '', true),
    geometry: potohar,
    scale: 250,
    maxPixels: 1e9
  }));
}
printMean(dry, 'Dry season NDVI');
printMean(post, 'Post-monsoon NDVI');

// area (km2) of each health class after the monsoon
// 1: below 0.2, 2: 0.2 - 0.4, 3: 0.4 - 0.6, 4: 0.6 and above
var classes = post.gte(0.2).add(post.gte(0.4)).add(post.gte(0.6)).add(1).rename('class');
print('Area by class (km2)', ee.Image.pixelArea().divide(1e6).addBands(classes).reduceRegion({
  reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'class'}),
  geometry: potohar,
  scale: 250,
  maxPixels: 1e9
}));

print(ui.Chart.image.histogram({image: post, region: potohar, scale: 500, maxBuckets: 40})
  .setOptions({title: 'Post-monsoon NDVI', colors: ['66547C'], legend: {position: 'none'}}));
