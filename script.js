// Vegetation Health Assessment - Potohar Plateau
// Hosted feature layer of tehsil NDVI shown with the ArcGIS Maps SDK for JavaScript.
// The landscape, rain and leaves are in scene.js

// API key that only opens the hosted layer, limited to aaimaansar.github.io, expires 20 December 2027
const apiKey = 'AAPTa4LzVnUiqKtgIQGMkW5R4fQ..o1zanGITH7tzTqKzqIsiBIwJ7w3qErzS5nVAA_jRLjLYrbd3Qpsqsnw50NkFBq2MkDRPj9apbgXQ0j6wR87RVeool2yyS6s2eVhVjTmwOVI1tm3-E50FvBTMZw3GNMTaDNR3Xrx1KLD2efHw9O9exCxIpPmhvPzqIBSHZlFhtWpiSoZp1xTbQDd9A8vn4dvLvXB8qkyXnmhUaAfUrGEIlgVoit8k-2xFAT1_FOWCrad0';

// hosted feature layer in ArcGIS
const layerUrl = 'https://services3.arcgis.com/cIOdDBZd6ZYKjYAF/arcgis/rest/services/Potohar_Tehsils_NDVI_2026/FeatureServer/0';

// the key is limited to the live site, everywhere else the page reads the GeoJSON file
const useHosted = apiKey !== '' && location.hostname === 'aaimaansar.github.io';

// NDVI classes, light = sparse vegetation, dark = dense vegetation
const ndviClasses = [
    { min: -1, max: 0.35, name: 'Poor', range: 'below 0.35', colour: '#EAD7A8' },
    { min: 0.35, max: 0.45, name: 'Moderate', range: '0.35 to 0.45', colour: '#A9BF6A' },
    { min: 0.45, max: 0.55, name: 'Good', range: '0.45 to 0.55', colour: '#4F8F46' },
    { min: 0.55, max: 1, name: 'Very good', range: '0.55 and above', colour: '#14452F' }
];

const changeClasses = [
    { min: -1, max: 0.06, name: 'Small gain', range: 'below 0.06', colour: '#E6EBDD' },
    { min: 0.06, max: 0.09, name: 'Fair gain', range: '0.06 to 0.09', colour: '#A5CDBD' },
    { min: 0.09, max: 0.12, name: 'Big gain', range: '0.09 to 0.12', colour: '#4C99A0' },
    { min: 0.12, max: 1, name: 'Biggest gain', range: '0.12 and above', colour: '#1A566B' }
];

// one entry per button of the switch, full = value of a full bar in the list, scene = field the landscape follows
const views = {
    ndvi_dry: {
        note: 'Mean NDVI, May to June 2026', classes: ndviClasses, full: 0.8, sign: '', scene: 'ndvi_dry',
        race: 'Greenest first, before the monsoon.'
    },
    ndvi_post: {
        note: 'Mean NDVI, September to October 2026', classes: ndviClasses, full: 0.8, sign: '', scene: 'ndvi_post',
        race: 'Greenest first, after the monsoon.'
    },
    ndvi_change: {
        note: 'NDVI gained between the two seasons', classes: changeClasses, full: 0.16, sign: '+', scene: 'ndvi_post',
        race: 'Biggest gain first.'
    }
};

// values have 3 decimals, half a step lower puts a value on a limit in the upper class
const halfStep = 0.0005;

function byId(id) {
    return document.getElementById(id);
}

function classFor(classes, value) {
    return classes.find(function (c) { return value < c.max - halfStep; }) || classes[classes.length - 1];
}

function currentField() {
    return document.querySelector('input[name="view"]:checked').value;
}

function format(field, value) {
    return views[field].sign + value.toFixed(2);
}

function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function setMessage(text, isError) {
    byId('message').textContent = text;
    byId('message').className = isError ? 'message error' : 'message';
}

scene.show(0.25);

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
    'esri/widgets/ScaleBar'
], function (Map, MapView, FeatureLayer, GeoJSONLayer, MediaLayer, ImageElement,
    ExtentAndRotationGeoreference, reactiveUtils, Extent, IdentityManager, BasemapToggle, Home, ScaleBar) {

    // the layer reads its service and its ArcGIS item, both need the key or visitors are asked to sign in
    if (useHosted) {
        [layerUrl.split('/services/')[0] + '/services', 'https://www.arcgis.com/sharing/rest'].forEach(function (server) {
            IdentityManager.registerToken({ server: server, token: apiKey });
        });
    }

    let features = [];
    let selected = '';
    let spotlight = -1;
    let rainRun = 0;

    // ---------- layers ----------

    // the hosted layer draws the borders and names and answers clicks, the colours are in one layer per view below it
    const LayerType = useHosted ? FeatureLayer : GeoJSONLayer;
    const tehsilLayer = new LayerType({
        url: useHosted ? layerUrl : 'data/potohar_tehsils_ndvi.geojson',
        title: 'Tehsil mean NDVI',
        outFields: ['*'],
        renderer: {
            type: 'simple',
            symbol: { type: 'simple-fill', color: [255, 255, 255, 0.01], outline: { color: '#ffffff', width: 1.3 } }
        },
        labelingInfo: [{
            labelExpressionInfo: { expression: '$feature.tehsil' },
            symbol: {
                type: 'text',
                color: '#143D2B',
                haloColor: '#ffffff',
                haloSize: 1.5,
                font: { size: 9.5, weight: 'bold' }
            }
        }],
        popupTemplate: { title: '{tehsil}', outFields: ['*'], content: popupContent }
    });

    const colourLayers = {};

    function addColourLayers() {
        Object.keys(views).forEach(function (field, i) {
            colourLayers[field] = new FeatureLayer({
                source: features.map(function (feature) {
                    return { geometry: feature.geometry, attributes: feature.attributes };
                }),
                fields: tehsilLayer.fields,
                objectIdField: tehsilLayer.objectIdField,
                geometryType: 'polygon',
                spatialReference: view.spatialReference,
                popupEnabled: false,
                opacity: 0,
                renderer: {
                    type: 'class-breaks',
                    field: field,
                    classBreakInfos: views[field].classes.map(function (c) {
                        return {
                            minValue: c.min - halfStep,
                            maxValue: c.max - halfStep,
                            symbol: { type: 'simple-fill', color: c.colour, outline: { color: c.colour, width: 0.5 } }
                        };
                    })
                }
            });
            map.add(colourLayers[field], i);
        });
    }

    // 250 m NDVI images, extent in Web Mercator metres
    const imageExtent = {
        xmin: 7981607.5, ymin: 3813031, xmax: 8216527.5, ymax: 4032831,
        spatialReference: { wkid: 3857 }
    };

    function ndviImage(file) {
        return new MediaLayer({
            visible: false,
            opacity: 0,
            source: [new ImageElement({
                image: file,
                georeference: new ExtentAndRotationGeoreference({ extent: new Extent(imageExtent) })
            })]
        });
    }

    const images = {
        ndvi_dry: ndviImage('data/ndvi_dry.png'),
        ndvi_post: ndviImage('data/ndvi_post.png')
    };

    // ---------- map ----------

    const map = new Map({
        basemap: 'gray-vector',
        layers: [images.ndvi_dry, images.ndvi_post, tehsilLayer]
    });

    const smallScreen = window.matchMedia('(max-width: 800px)');
    function dockOptions() {
        return { position: smallScreen.matches ? 'bottom-center' : 'top-right', buttonEnabled: false, breakpoint: false };
    }
    const view = new MapView({
        container: 'map',
        map: map,
        center: [72.75, 33.2],
        zoom: 6,
        constraints: { snapToZoom: false },
        highlights: [
            { name: 'default', color: '#FFFFFF', haloColor: '#D9822B', haloOpacity: 1, fillOpacity: 0.1 },
            { name: 'temporary', color: '#FFFFFF', haloColor: '#FFFFFF', haloOpacity: 1, fillOpacity: 0.25 }
        ],
        // docked at the edge so it does not cover the selected tehsil
        popup: {
            dockEnabled: true,
            dockOptions: dockOptions(),
            visibleElements: { collapseButton: false, actionBar: false }
        }
    });

    // a turned phone or resized window can change the layout
    smallScreen.addEventListener('change', function () { view.popup.dockOptions = dockOptions(); });

    const home = new Home({ view: view });
    view.ui.add(home, 'top-left');
    view.ui.add(new ScaleBar({ view: view, unit: 'metric' }), 'bottom-left');
    view.ui.add(new BasemapToggle({ view: view, nextBasemap: 'hybrid' }), 'bottom-right');

    function moveTo(target, duration) {
        return view.goTo(target, { animate: !reducedMotion.matches, duration: duration, easing: 'ease-in-out' })
            .catch(function (error) {
                // a move that is replaced by a newer one is not a problem
                if (error.name !== 'AbortError' && error.name !== 'view:goto-interrupted') {
                    throw error;
                }
            });
    }

    function popupContent(event) {
        const a = event.graphic.attributes;
        const rank = 1 + features.filter(function (f) { return f.attributes.ndvi_post > a.ndvi_post; }).length;
        const box = document.createElement('div');
        box.className = 'pop';
        box.innerHTML = '<p>' + a.district + ' district. Vegetation health after the monsoon: <b>' + a.health + '</b></p>'
            + '<div class="pop-plants">'
            + '<figure>' + plantDrawing(a.ndvi_dry, classFor(ndviClasses, a.ndvi_dry).colour)
            + '<figcaption>Dry season<b>' + a.ndvi_dry.toFixed(3) + '</b></figcaption></figure>'
            + '<span class="pop-gain">+' + a.ndvi_change.toFixed(3) + '</span>'
            + '<figure>' + plantDrawing(a.ndvi_post, classFor(ndviClasses, a.ndvi_post).colour)
            + '<figcaption>After the rain<b>' + a.ndvi_post.toFixed(3) + '</b></figcaption></figure></div>'
            + '<p class="pop-foot">One leaf is 0.1 NDVI. Rank ' + rank + ' of ' + features.length + ' after the monsoon, '
            + Math.round(a.area_km2).toLocaleString('en') + ' sq km.</p>';
        return box;
    }

    // ---------- colours on the map ----------

    function fade(key, layer, target, duration) {
        const from = layer.opacity;
        // the new colours come in first and the old ones leave late, so the map does not flash pale in between
        const ease = target > from ? easeOut : function (t) { return t * t * t; };
        tween(key, from === target ? 0 : duration, function (t) {
            layer.opacity = from + (target - from) * ease(t);
        });
    }

    function drawLayers(duration) {
        const field = currentField();
        const detail = byId('detailSwitch').checked && field !== 'ndvi_change';
        Object.keys(colourLayers).forEach(function (key) {
            fade('colour' + key, colourLayers[key], key === field && byId('coloursSwitch').checked ? 0.92 : 0, duration);
        });
        Object.keys(images).forEach(function (key) {
            // an image is only loaded when it is needed for the first time
            if (detail && key === field) {
                images[key].visible = true;
            }
            fade('image' + key, images[key], detail && key === field ? 1 : 0, duration);
        });
        byId('ramp').classList.toggle('open', detail);
        byId('detailSwitch').disabled = field === 'ndvi_change';
    }

    function drawSpotlight() {
        const field = currentField();
        const c = views[field].classes[spotlight];
        Object.keys(colourLayers).forEach(function (key) {
            colourLayers[key].featureEffect = c && key === field ? {
                filter: { where: key + ' >= ' + (c.min - halfStep) + ' AND ' + key + ' < ' + (c.max - halfStep) },
                excludedEffect: 'grayscale(80%) opacity(22%)'
            } : null;
        });
        document.querySelectorAll('#legend button').forEach(function (button, i) {
            button.setAttribute('aria-pressed', i === spotlight);
        });
        document.querySelectorAll('#tehsilList button').forEach(function (button) {
            const value = attributesOf(button.dataset.tehsil)[field];
            button.classList.toggle('dim', Boolean(c) && classFor(views[field].classes, value) !== c);
        });
    }

    // ---------- panel ----------

    function attributesOf(tehsil) {
        return features.find(function (f) { return f.attributes.tehsil === tehsil; }).attributes;
    }

    // larger tehsils count for more in the mean of the plateau
    function plateauMean(field) {
        let sum = 0;
        let area = 0;
        features.forEach(function (feature) {
            sum += feature.attributes[field] * feature.attributes.area_km2;
            area += feature.attributes.area_km2;
        });
        return sum / area;
    }

    let heroNumber = 0;

    // big number and landscape, for the selected tehsil or the whole plateau
    function drawHero(duration) {
        const field = currentField();
        const a = selected ? attributesOf(selected) : null;
        const value = a ? a[field] : plateauMean(field);
        const from = heroNumber;
        byId('heroTitle').textContent = selected || 'Plateau average';
        byId('heroNote').textContent = views[field].note;
        tween('hero', duration, function (t) {
            heroNumber = t === 1 ? value : from + (value - from) * easeOut(t);
            byId('heroValue').textContent = format(field, heroNumber);
        });
        scene.show(a ? a[views[field].scene] : plateauMean(views[field].scene));
    }

    function drawLegend() {
        const field = currentField();
        const box = byId('legend');
        box.innerHTML = '';
        views[field].classes.forEach(function (c, i) {
            const count = features.filter(function (f) { return classFor(views[field].classes, f.attributes[field]) === c; }).length;
            const button = document.createElement('button');
            button.type = 'button';
            button.disabled = count === 0;
            button.style.setProperty('--colour', c.colour);
            button.style.animationDelay = i * 60 + 'ms';
            button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20C2 9 9 3 21 3c0 12-7 19-17 17z"/></svg>'
                + '<b>' + c.name + '</b><span>' + c.range + '</span><i>' + count + (count === 1 ? ' tehsil' : ' tehsils') + '</i>';
            button.addEventListener('click', function () {
                spotlight = spotlight === i ? -1 : i;
                drawSpotlight();
            });
            box.appendChild(button);
        });
    }

    function select(tehsil) {
        const feature = features.find(function (f) { return f.attributes.tehsil === tehsil; });
        if (smallScreen.matches) {
            byId('map').scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'auto' : 'smooth' });
        }
        moveTo(zoomTarget(feature.geometry.extent), 900).then(function () {
            view.openPopup({ features: [feature], location: feature.geometry.centroid });
        });
    }

    const rows = {};

    function addRows() {
        features.forEach(function (feature) {
            const a = feature.attributes;
            const item = document.createElement('li');
            item.innerHTML = '<button type="button"><span class="rank"></span><span class="name"></span><span class="district"></span>'
                + '<span class="value"></span><span class="track"><span class="bar"></span></span></button>';
            const button = item.firstChild;
            button.dataset.tehsil = a.tehsil;
            button.querySelector('.name').textContent = a.tehsil;
            button.querySelector('.district').textContent = a.district;
            button.addEventListener('click', function () { select(a.tehsil); });
            rows[a.tehsil] = item;
        });
    }

    // the rows slide from their old place to the new one
    function drawRace() {
        const field = currentField();
        const list = byId('tehsilList');
        const before = {};
        Object.keys(rows).forEach(function (key) {
            before[key] = rows[key].isConnected ? rows[key].offsetTop : null;
        });
        features.sort(function (a, b) { return b.attributes[field] - a.attributes[field]; });
        features.forEach(function (feature, i) {
            const a = feature.attributes;
            const row = rows[a.tehsil];
            row.querySelector('.rank').textContent = i + 1;
            row.querySelector('.value').textContent = format(field, a[field]);
            const bar = row.querySelector('.bar');
            bar.style.width = Math.min(100, a[field] / views[field].full * 100) + '%';
            bar.style.backgroundColor = classFor(views[field].classes, a[field]).colour;
            list.appendChild(row);
        });
        byId('raceNote').textContent = views[field].race + ' Pick one to fly there.';
        if (reducedMotion.matches) {
            return;
        }
        Object.keys(rows).forEach(function (key) {
            const move = before[key] === null ? 0 : before[key] - rows[key].offsetTop;
            if (move) {
                rows[key].animate([{ transform: 'translateY(' + move + 'px)' }, { transform: 'none' }],
                    { duration: 800, easing: 'cubic-bezier(0.3, 1.25, 0.5, 1)' });
            }
        });
    }

    function drawExtremes() {
        const field = currentField();
        [['highButton', features[0]], ['lowButton', features[features.length - 1]]].forEach(function (pair) {
            const button = byId(pair[0]);
            button.querySelector('b').textContent = format(field, pair[1].attributes[field]);
            button.querySelector('i').textContent = pair[1].attributes.tehsil;
        });
    }

    function drawAll(duration) {
        spotlight = -1;
        document.body.dataset.view = currentField();
        drawLayers(duration);
        drawHero(duration);
        drawRace();
        drawExtremes();
        drawLegend();
        drawSpotlight();
    }

    function setView(field, duration) {
        document.querySelector('input[name="view"][value="' + field + '"]').checked = true;
        drawAll(duration);
    }

    // the popup covers the top right of the map, on small screens the bottom, so the tehsil is placed beside it
    function zoomTarget(extent) {
        const small = smallScreen.matches;
        const height = Math.max(extent.height * (small ? 3.4 : 1.9), extent.width * (small ? 1.3 : 1.9) * view.height / view.width);
        const below = small ? 0.8 : 0.34;
        const centre = extent.center;
        return new Extent({
            xmin: centre.x, xmax: centre.x,
            ymin: centre.y - height * below, ymax: centre.y + height * (1 - below),
            spatialReference: extent.spatialReference
        });
    }

    // ---------- make it rain ----------

    function stopRain() {
        rainRun++;
        weather.stopRain();
        byId('rainButton').disabled = false;
    }

    // plays the monsoon: dry season, rain, green plateau. Any other choice of the visitor ends it
    async function makeItRain() {
        const run = ++rainRun;
        byId('rainButton').disabled = true;
        if (currentField() !== 'ndvi_dry') {
            setView('ndvi_dry', 500);
            await wait(1000);
        }
        if (run !== rainRun) { return; }
        weather.startRain();
        await wait(1100);
        if (run !== rainRun) { return; }
        setView('ndvi_post', 1800);
        await wait(2000);
        if (run !== rainRun) { return; }
        stopRain();
        const box = document.querySelector('.scene').getBoundingClientRect();
        if (box.bottom > 0) {
            weather.burst(box.left + box.width * 0.3, box.bottom - 40, '#4F8F46', 10);
            weather.burst(box.left + box.width * 0.75, box.bottom - 40, '#A9BF6A', 10);
        }
    }

    byId('rainButton').addEventListener('click', makeItRain);

    document.querySelector('.view-switch').addEventListener('change', function () {
        if (features.length) {
            stopRain();
            drawAll(700);
        }
    });

    byId('coloursSwitch').addEventListener('change', function () { drawLayers(500); });
    byId('detailSwitch').addEventListener('change', function () { drawLayers(500); });
    byId('highButton').addEventListener('click', function () { select(features[0].attributes.tehsil); });
    byId('lowButton').addEventListener('click', function () { select(features[features.length - 1].attributes.tehsil); });

    // ---------- pointer and selection ----------

    const tooltip = byId('tooltip');
    let hover = null;
    let hoverName = '';
    let hitRunning = false;

    function clearHover() {
        if (hover) {
            hover.remove();
        }
        hover = null;
        hoverName = '';
        tooltip.classList.remove('show');
        byId('map').style.cursor = '';
    }

    view.on('pointer-move', function (event) {
        if (event.pointerType === 'touch' || hitRunning || !features.length) {
            return;
        }
        hitRunning = true;
        view.hitTest(event, { include: tehsilLayer }).then(async function (hit) {
            const graphic = hit.results.length ? hit.results[0].graphic : null;
            if (!graphic) {
                clearHover();
                return;
            }
            const feature = features.find(function (f) {
                return f.attributes[tehsilLayer.objectIdField] === graphic.attributes[tehsilLayer.objectIdField];
            });
            const a = feature.attributes;
            const field = currentField();
            tooltip.style.transform = 'translate(' + Math.min(event.x + 16, view.width - 190) + 'px, ' + Math.max(8, event.y - 58) + 'px)';
            tooltip.style.setProperty('--colour', classFor(views[field].classes, a[field]).colour);
            tooltip.textContent = a.tehsil + ' ' + format(field, a[field]);
            if (a.tehsil !== hoverName) {
                clearHover();
                hoverName = a.tehsil;
                const layerView = await view.whenLayerView(tehsilLayer);
                // the selected tehsil keeps its own outline
                if (hoverName === a.tehsil && selected !== a.tehsil) {
                    hover = layerView.highlight(feature, { name: 'temporary' });
                }
            }
            byId('map').style.cursor = 'pointer';
            tooltip.classList.add('show');
        }).catch(clearHover).finally(function () { hitRunning = false; });
    });
    byId('map').addEventListener('pointerleave', clearHover);

    // panel, landscape and list follow the tehsil whose popup is open
    reactiveUtils.watch(
        function () { return view.popup?.visible ? view.popup.selectedFeature : null; },
        function (feature) {
            const tehsil = feature ? feature.attributes.tehsil : '';
            if (tehsil === selected || !features.length) {
                return;
            }
            selected = tehsil;
            clearHover();
            Object.keys(rows).forEach(function (key) {
                rows[key].firstChild.setAttribute('aria-current', key === selected);
            });
            drawHero(700);
            if (selected) {
                const full = features.find(function (f) { return f.attributes.tehsil === selected; });
                const point = view.toScreen(full.geometry.centroid);
                const box = byId('map').getBoundingClientRect();
                const field = currentField();
                weather.burst(box.left + point.x, box.top + point.y, classFor(views[field].classes, full.attributes[field]).colour, 14);
                showBesidePopup(full, point);
            }
        }
    );

    // a tehsil that was clicked on the map can end up behind its own popup, then the map moves
    async function showBesidePopup(feature, point) {
        // the first popup takes a moment to appear
        let cover = null;
        for (let i = 0; i < 20 && !(cover && cover.height > 100); i++) {
            await wait(150);
            cover = document.querySelector('.esri-popup__main-container')?.getBoundingClientRect();
        }
        if (!cover || selected !== feature.attributes.tehsil) {
            return;
        }
        const box = byId('map').getBoundingClientRect();
        const x = box.left + point.x;
        const y = box.top + point.y;
        if (x > cover.left && x < cover.right && y > cover.top && y < cover.bottom) {
            moveTo(zoomTarget(feature.geometry.extent), 900);
        }
    }

    // ---------- load ----------

    view.when(function () {
        return tehsilLayer.load();
    }).then(function () {
        // the tehsils have their own labels, the place names of the grey map would overlap them
        map.basemap.referenceLayers.removeAll();
        // warm paper instead of cold grey
        map.basemap.baseLayers.forEach(function (layer) { layer.effect = 'sepia(22%)'; });
        const query = tehsilLayer.createQuery();
        query.outSpatialReference = view.spatialReference;
        return tehsilLayer.queryFeatures(query);
    }).then(function (result) {
        features = result.features;
        addColourLayers();
        addRows();
        drawAll(700);
        setMessage('', false);
        byId('rainButton').disabled = false;
        return moveTo(tehsilLayer.fullExtent.clone().expand(1.08), 1400);
    }).then(function () {
        // the home button returns to the whole plateau, also when the visitor moved the map during the opening
        const extent = tehsilLayer.fullExtent.clone().expand(1.08);
        home.goToOverride = function () { return moveTo(extent, 700); };
        // the season plays once by itself, unless the visitor already chose something
        if (!reducedMotion.matches && rainRun === 0 && !selected) {
            makeItRain();
        }
    }).catch(function (error) {
        setMessage('Could not load the tehsil layer: ' + error.message, true);
    });
});
