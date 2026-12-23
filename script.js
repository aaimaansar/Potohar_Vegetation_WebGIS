// Vegetation Health Assessment - Potohar Plateau
// Hosted feature layer of tehsil NDVI shown with the ArcGIS Maps SDK for JavaScript.

// API key that only opens the hosted layer, limited to aaimaansar.github.io, expires 20 December 2027
// left empty the page reads the same data from data/potohar_tehsils_ndvi.geojson
const apiKey = 'AAPTa3Npaj-o08Ltao9sEI82OQA..bfbRp1DSK2wGNTiEZYwNcy7F1hUaeFlmpdQ-iHVcc4f0CzSUyaPsDxRk_znLLHNYtZU75ZdMp4lXhE2Vdtn5ShHXAz_F5GQyXLBaPtHyPv55N4_C4eJq5F_Ugc7-j4fNcRHroTy3mBpON1kBSKnDGrR433q3ae93wAgHSleosC3vhfcb-OSrXdZk1sm2RYaF5CRgWYgBLu8CnFBTk14gosJhPOt3fWhGZw..AT1_aXJPd9v6';

// hosted feature layer in ArcGIS
const layerUrl = 'https://services1.arcgis.com/EKNbkIb3eUUyvOtm/arcgis/rest/services/Potohar_Tehsils_NDVI_2026/FeatureServer/0';

// NDVI classes, light = sparse vegetation, dark = dense vegetation
const classes = [
    { min: -1, max: 0.35, label: 'Poor (below 0.35)', colour: '#F5E2AB' },
    { min: 0.35, max: 0.45, label: 'Moderate (0.35 - 0.45)', colour: '#AA87AF' },
    { min: 0.45, max: 0.55, label: 'Good (0.45 - 0.55)', colour: '#66547C' },
    { min: 0.55, max: 1, label: 'Very good (0.55 and above)', colour: '#463A5D' }
];

const seasons = {
    ndvi_post: 'Post-monsoon NDVI (Sep - Oct 2026)',
    ndvi_dry: 'Dry season NDVI (May - Jun 2026)'
};

function classFor(value) {
    return classes.find(function (c) { return value < c.max; }) || classes[classes.length - 1];
}

function setMessage(text, isError) {
    const message = document.getElementById('message');
    message.textContent = text;
    message.className = isError ? 'message error' : 'message';
}

require([
    'esri/Map',
    'esri/views/MapView',
    'esri/layers/FeatureLayer',
    'esri/layers/GeoJSONLayer',
    'esri/layers/MediaLayer',
    'esri/layers/support/ImageElement',
    'esri/layers/support/ExtentAndRotationGeoreference',
    'esri/geometry/Extent',
    'esri/identity/IdentityManager',
    'esri/widgets/BasemapToggle',
    'esri/widgets/Home',
    'esri/widgets/LayerList',
    'esri/widgets/Legend',
    'esri/widgets/ScaleBar'
], function (Map, MapView, FeatureLayer, GeoJSONLayer, MediaLayer, ImageElement,
    ExtentAndRotationGeoreference, Extent, IdentityManager, BasemapToggle, Home, LayerList, Legend, ScaleBar) {

    // the layer reads its service and its ArcGIS item, both need the key or visitors are asked to sign in
    if (apiKey) {
        [layerUrl.split('/services/')[0] + '/services', 'https://www.arcgis.com/sharing/rest'].forEach(function (server) {
            IdentityManager.registerToken({ server: server, token: apiKey });
        });
    }

    // ---------- layers ----------

    function rendererFor(field) {
        return {
            type: 'class-breaks',
            field: field,
            legendOptions: { title: seasons[field] },
            classBreakInfos: classes.map(function (c) {
                return {
                    minValue: c.min,
                    maxValue: c.max,
                    label: c.label,
                    symbol: {
                        type: 'simple-fill',
                        color: c.colour,
                        outline: { color: '#ffffff', width: 1 }
                    }
                };
            })
        };
    }

    const LayerType = apiKey ? FeatureLayer : GeoJSONLayer;
    const tehsilLayer = new LayerType({
        url: apiKey ? layerUrl : 'data/potohar_tehsils_ndvi.geojson',
        title: 'Tehsil mean NDVI',
        outFields: ['*'],
        opacity: 0.85,
        renderer: rendererFor('ndvi_post'),
        labelingInfo: [{
            labelExpressionInfo: { expression: '$feature.tehsil' },
            symbol: {
                type: 'text',
                color: '#463A5D',
                haloColor: '#ffffff',
                haloSize: 1.5,
                font: { size: 9, weight: 'bold' }
            }
        }],
        popupTemplate: {
            title: '{tehsil} tehsil',
            content: [
                { type: 'text', text: '{district} district. Vegetation health after the monsoon: <b>{health}</b>' },
                {
                    type: 'fields',
                    fieldInfos: [
                        { fieldName: 'ndvi_post', label: 'Post-monsoon NDVI', format: { places: 2 } },
                        { fieldName: 'ndvi_dry', label: 'Dry season NDVI', format: { places: 2 } },
                        { fieldName: 'ndvi_change', label: 'Change', format: { places: 2 } },
                        { fieldName: 'area_km2', label: 'Area (sq km)', format: { places: 0, digitSeparator: true } }
                    ]
                }
            ]
        }
    });

    // 250 m NDVI images, extent in Web Mercator metres
    function ndviImage(file, title) {
        return new MediaLayer({
            title: title,
            visible: false,
            source: [new ImageElement({
                image: file,
                georeference: new ExtentAndRotationGeoreference({
                    extent: new Extent(imageExtent)
                })
            })]
        });
    }

    const imageExtent = {
        xmin: 7981607.5, ymin: 3813031, xmax: 8216527.5, ymax: 4032831,
        spatialReference: { wkid: 3857 }
    };
    const dryImage = ndviImage('data/ndvi_dry.png', 'NDVI 250 m, dry season');
    const postImage = ndviImage('data/ndvi_post.png', 'NDVI 250 m, post-monsoon');

    // ---------- map ----------

    const map = new Map({
        basemap: 'gray-vector',
        layers: [tehsilLayer, dryImage, postImage]
    });

    const view = new MapView({
        container: 'map',
        map: map,
        center: [72.75, 33.2],
        zoom: 8,
        constraints: { snapToZoom: false },
        popup: { dockOptions: { breakpoint: { width: 500, height: 400 } } }
    });

    const home = new Home({ view: view });
    view.ui.add(home, 'top-left');
    view.ui.add(new ScaleBar({ view: view, unit: 'metric' }), 'bottom-left');
    view.ui.add(new BasemapToggle({ view: view, nextBasemap: 'hybrid' }), 'bottom-right');
    new LayerList({ view: view, container: 'layerList', visibilityAppearance: 'checkbox' });
    new Legend({ view: view, container: 'legend', layerInfos: [{ layer: tehsilLayer, title: '' }] });

    // ---------- tehsil list ----------

    let features = [];

    function drawList() {
        const field = document.getElementById('seasonSelect').value;
        const list = document.getElementById('tehsilList');
        list.innerHTML = '';

        features.sort(function (a, b) { return b.attributes[field] - a.attributes[field]; });
        features.forEach(function (feature) {
            const button = document.createElement('button');
            button.type = 'button';
            button.innerHTML = '<span class="dot"></span><span><span class="name"></span>'
                + '<span class="details"></span></span><span class="value"></span>';
            button.querySelector('.dot').style.background = classFor(feature.attributes[field]).colour;
            button.querySelector('.name').textContent = feature.attributes.tehsil;
            button.querySelector('.details').textContent = feature.attributes.district + ' district';
            button.querySelector('.value').textContent = feature.attributes[field].toFixed(2);
            button.addEventListener('click', function () {
                view.goTo(feature.geometry.extent.clone().expand(1.6)).then(function () {
                    view.openPopup({ features: [feature], location: feature.geometry.centroid });
                });
            });

            const item = document.createElement('li');
            item.appendChild(button);
            list.appendChild(item);
        });
    }

    document.getElementById('seasonSelect').addEventListener('change', function (event) {
        tehsilLayer.renderer = rendererFor(event.target.value);
        drawList();
    });

    // ---------- load ----------

    view.when(function () {
        return tehsilLayer.load();
    }).then(function () {
        return view.goTo(tehsilLayer.fullExtent, { animate: false });
    }).then(function () {
        home.viewpoint = view.viewpoint.clone();
        const query = tehsilLayer.createQuery();
        query.outSpatialReference = view.spatialReference;
        return tehsilLayer.queryFeatures(query);
    }).then(function (result) {
        features = result.features;
        drawList();
        setMessage('Click a tehsil to see its NDVI. Turn on the 250 m NDVI images in the layer list.', false);
    }).catch(function (error) {
        setMessage('Could not load the tehsil layer: ' + error.message, true);
    });
});
