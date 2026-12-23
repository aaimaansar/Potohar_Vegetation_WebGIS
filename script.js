// Vegetation Health Assessment - Potohar Plateau
// Hosted feature layer of tehsil NDVI shown with the ArcGIS Maps SDK for JavaScript.

// API key that only opens the hosted layer, limited to aaimaansar.github.io, expires 20 December 2027
const apiKey = 'AAPTa3Npaj-o08Ltao9sEI82OQA..bfbRp1DSK2wGNTiEZYwNcy7F1hUaeFlmpdQ-iHVcc4f0CzSUyaPsDxRk_znLLHNYtZU75ZdMp4lXhE2Vdtn5ShHXAz_F5GQyXLBaPtHyPv55N4_C4eJq5F_Ugc7-j4fNcRHroTy3mBpON1kBSKnDGrR433q3ae93wAgHSleosC3vhfcb-OSrXdZk1sm2RYaF5CRgWYgBLu8CnFBTk14gosJhPOt3fWhGZw..AT1_aXJPd9v6';

// hosted feature layer in ArcGIS
const layerUrl = 'https://services1.arcgis.com/EKNbkIb3eUUyvOtm/arcgis/rest/services/Potohar_Tehsils_NDVI_2026/FeatureServer/0';

// the key is limited to the live site, everywhere else the page reads the GeoJSON file
const useHosted = apiKey !== '' && location.hostname === 'aaimaansar.github.io';

// NDVI classes, light = sparse vegetation, dark = dense vegetation
const ndviClasses = [
    { min: -1, max: 0.35, label: 'Poor, below 0.35', colour: '#EAD7A8' },
    { min: 0.35, max: 0.45, label: 'Moderate, 0.35 to 0.45', colour: '#A9BF6A' },
    { min: 0.45, max: 0.55, label: 'Good, 0.45 to 0.55', colour: '#4F8F46' },
    { min: 0.55, max: 1, label: 'Very good, 0.55 and above', colour: '#14452F' }
];

const changeClasses = [
    { min: -1, max: 0.06, label: 'Below 0.06', colour: '#E6EBDD' },
    { min: 0.06, max: 0.09, label: '0.06 to 0.09', colour: '#A5CDBD' },
    { min: 0.09, max: 0.12, label: '0.09 to 0.12', colour: '#4C99A0' },
    { min: 0.12, max: 1, label: '0.12 and above', colour: '#1A566B' }
];

// one entry per button in the top bar, full = NDVI value of a full bar in the list
const views = {
    ndvi_post: { title: 'Post-monsoon NDVI', note: 'September to October 2026', classes: ndviClasses, full: 0.8, sign: '' },
    ndvi_dry: { title: 'Dry season NDVI', note: 'May to June 2026', classes: ndviClasses, full: 0.8, sign: '' },
    ndvi_change: { title: 'NDVI gain after the monsoon', note: 'Post-monsoon minus dry season', classes: changeClasses, full: 0.16, sign: '+' }
};

function classFor(classes, value) {
    return classes.find(function (c) { return value < c.max; }) || classes[classes.length - 1];
}

function currentField() {
    return document.querySelector('input[name="view"]:checked').value;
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
    'esri/core/reactiveUtils',
    'esri/geometry/Extent',
    'esri/identity/IdentityManager',
    'esri/widgets/BasemapToggle',
    'esri/widgets/Home',
    'esri/widgets/LayerList',
    'esri/widgets/Legend',
    'esri/widgets/ScaleBar'
], function (Map, MapView, FeatureLayer, GeoJSONLayer, MediaLayer, ImageElement,
    ExtentAndRotationGeoreference, reactiveUtils, Extent, IdentityManager, BasemapToggle, Home, LayerList, Legend, ScaleBar) {

    // the layer reads its service and its ArcGIS item, both need the key or visitors are asked to sign in
    if (useHosted) {
        [layerUrl.split('/services/')[0] + '/services', 'https://www.arcgis.com/sharing/rest'].forEach(function (server) {
            IdentityManager.registerToken({ server: server, token: apiKey });
        });
    }

    // ---------- layers ----------

    function rendererFor(field) {
        return {
            type: 'class-breaks',
            field: field,
            legendOptions: { title: views[field].title },
            classBreakInfos: views[field].classes.map(function (c) {
                return {
                    // values have 3 decimals, half a step lower puts a value on a limit in the upper class
                    minValue: c.min - 0.0005,
                    maxValue: c.max - 0.0005,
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

    const LayerType = useHosted ? FeatureLayer : GeoJSONLayer;
    const tehsilLayer = new LayerType({
        url: useHosted ? layerUrl : 'data/potohar_tehsils_ndvi.geojson',
        title: 'Tehsil mean NDVI',
        outFields: ['*'],
        opacity: 0.88,
        renderer: rendererFor(currentField()),
        labelingInfo: [{
            labelExpressionInfo: { expression: '$feature.tehsil' },
            symbol: {
                type: 'text',
                color: '#1C2B22',
                haloColor: '#ffffff',
                haloSize: 1.5,
                font: { size: 9.5, weight: 'bold' }
            }
        }],
        popupTemplate: {
            title: '{tehsil}',
            content: [
                { type: 'text', text: '{district} district<br>Vegetation health after the monsoon: <b>{health}</b>' },
                {
                    type: 'fields',
                    fieldInfos: [
                        { fieldName: 'ndvi_post', label: 'Post-monsoon NDVI', format: { places: 3 } },
                        { fieldName: 'ndvi_dry', label: 'Dry season NDVI', format: { places: 3 } },
                        { fieldName: 'ndvi_change', label: 'Change', format: { places: 3 } },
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

    const smallScreen = window.matchMedia('(max-width: 800px)').matches;
    const view = new MapView({
        container: 'map',
        map: map,
        center: [72.75, 33.2],
        zoom: 8,
        constraints: { snapToZoom: false },
        highlights: [{ name: 'default', color: '#FFFFFF', haloColor: '#D9822B', haloOpacity: 1, fillOpacity: 0.1 }],
        // docked in the corner so it does not cover the selected tehsil
        popup: {
            dockEnabled: true,
            dockOptions: { position: smallScreen ? 'bottom-center' : 'top-right', buttonEnabled: false, breakpoint: false },
            visibleElements: { collapseButton: false, actionBar: false }
        }
    });

    const home = new Home({ view: view });
    view.ui.add(home, 'top-left');
    view.ui.add(new ScaleBar({ view: view, unit: 'metric' }), 'bottom-left');
    view.ui.add(new BasemapToggle({ view: view, nextBasemap: 'hybrid' }), 'bottom-right');
    new LayerList({ view: view, container: 'layerList', visibilityAppearance: 'checkbox' });
    new Legend({ view: view, container: 'legend', layerInfos: [{ layer: tehsilLayer, title: '' }] });

    // ---------- side panel ----------

    let features = [];
    let selected = '';

    function markSelected() {
        document.querySelectorAll('#tehsilList button').forEach(function (button) {
            button.setAttribute('aria-current', button.dataset.tehsil === selected);
        });
    }

    // on small screens the popup covers the lower half of the map, so the tehsil is placed in the upper part
    function zoomTarget(extent) {
        if (!smallScreen) {
            return extent.clone().expand(1.9);
        }
        const height = Math.max(extent.height * 2.8, extent.width * 1.3 * view.height / view.width);
        const centre = extent.center;
        return new Extent({
            xmin: centre.x, xmax: centre.x,
            ymin: centre.y - height * 0.78, ymax: centre.y + height * 0.22,
            spatialReference: extent.spatialReference
        });
    }

    function drawPanel() {
        const field = currentField();
        const info = views[field];
        const format = function (value) { return info.sign + value.toFixed(2); };

        features.sort(function (a, b) { return b.attributes[field] - a.attributes[field]; });
        const high = features[0].attributes;
        const low = features[features.length - 1].attributes;

        // larger tehsils count for more in the mean of the plateau
        let sum = 0;
        let area = 0;
        features.forEach(function (feature) {
            sum += feature.attributes[field] * feature.attributes.area_km2;
            area += feature.attributes.area_km2;
        });

        document.getElementById('viewTitle').textContent = info.title;
        document.getElementById('viewNote').textContent = info.note;
        document.getElementById('meanValue').textContent = format(sum / area);
        document.getElementById('highValue').textContent = format(high[field]);
        document.getElementById('highName').textContent = high.tehsil;
        document.getElementById('lowValue').textContent = format(low[field]);
        document.getElementById('lowName').textContent = low.tehsil;

        const list = document.getElementById('tehsilList');
        list.innerHTML = '';
        features.forEach(function (feature) {
            const value = feature.attributes[field];
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.tehsil = feature.attributes.tehsil;
            button.innerHTML = '<span><span class="name"></span> <span class="details"></span></span>'
                + '<span class="value"></span><span class="track"><span class="bar"></span></span>';
            button.querySelector('.name').textContent = feature.attributes.tehsil;
            button.querySelector('.details').textContent = feature.attributes.district;
            button.querySelector('.value').textContent = format(value);
            const bar = button.querySelector('.bar');
            bar.style.width = Math.min(100, value / info.full * 100) + '%';
            bar.style.background = classFor(info.classes, value).colour;
            button.addEventListener('click', function () {
                if (smallScreen) {
                    document.getElementById('map').scrollIntoView({ block: 'start' });
                }
                view.goTo(zoomTarget(feature.geometry.extent)).then(function () {
                    view.openPopup({ features: [feature], location: feature.geometry.centroid });
                });
            });

            const item = document.createElement('li');
            item.appendChild(button);
            list.appendChild(item);
        });
        markSelected();
    }

    document.querySelector('.view-switch').addEventListener('change', function () {
        tehsilLayer.renderer = rendererFor(currentField());
        if (features.length) {
            drawPanel();
        }
    });

    // the list follows the tehsil whose popup is open
    reactiveUtils.watch(
        function () { return view.popup?.visible ? view.popup.selectedFeature : null; },
        function (feature) {
            selected = feature ? feature.attributes.tehsil : '';
            markSelected();
        }
    );

    // ---------- load ----------

    view.when(function () {
        return tehsilLayer.load();
    }).then(function () {
        // the tehsils have their own labels, the place names of the grey map would overlap them
        map.basemap.referenceLayers.removeAll();
        return view.goTo(tehsilLayer.fullExtent.clone().expand(1.08), { animate: false });
    }).then(function () {
        home.viewpoint = view.viewpoint.clone();
        const query = tehsilLayer.createQuery();
        query.outSpatialReference = view.spatialReference;
        return tehsilLayer.queryFeatures(query);
    }).then(function (result) {
        features = result.features;
        drawPanel();
        setMessage('', false);
    }).catch(function (error) {
        setMessage('Could not load the tehsil layer: ' + error.message, true);
    });
});
