# Vegetation Health Assessment - Potohar Plateau

Web GIS Application - Lab Assignment 4
Aaima Ansar (FA23-BRG-005)
Department of Remote Sensing and GIS, COMSATS University Islamabad

An interactive web map of vegetation health in the 22 tehsils of the Potohar Plateau (Islamabad, Rawalpindi,
Attock, Chakwal and Jhelum), with an NDVI analysis in Google Earth Engine.

Live map: https://aaimaansar.github.io/Potohar_Vegetation_WebGIS/

Public data item: https://www.arcgis.com/home/item.html?id=2b4ab0aecff14ca7a78deee7552bd534

## Folder structure

```
index.html, style.css, script.js   web map (ArcGIS Maps SDK for JavaScript 4.34)
scene.js                           drawn landscape, rain and leaves
data/potohar_tehsils_ndvi.geojson  tehsil boundaries with NDVI values
data/ndvi_dry.png, ndvi_post.png   250 m NDVI images shown on the map
gee/ndvi_potohar.js                Earth Engine script (Sentinel-2 NDVI)
screenshots/                       screenshots
```

## 1. Build - dataset

Tehsil boundaries are from geoBoundaries. For each tehsil the mean NDVI was calculated from the MODIS
MOD13Q1 / MYD13Q1 v6.1 products (250 m, 16-day composites). The median of five composites was used for each season:

- dry season: composites starting 1 May to 2 June 2026
- post-monsoon: composites starting 14 September to 16 October 2026

| Field | Meaning |
|---|---|
| tehsil, district | names |
| area_km2 | area in square kilometres |
| ndvi_dry, ndvi_post | mean NDVI of each season |
| ndvi_change | post-monsoon minus dry season |
| health | Poor (below 0.35), Moderate (0.35 - 0.45), Good (0.45 - 0.55), Very good (0.55 and above) |

The class limits were chosen for this dataset, they are not an official standard.

The GeoJSON file was published as the hosted feature layer `Potohar_Tehsils_NDVI_2026` in a free ArcGIS Location
Platform account. Its title, summary, tags, symbology and pop-up were set in the ArcGIS item pages.

![Symbology and pop-up of the hosted layer](screenshots/a03_hosted_layer_style_popup.jpg)

The same GeoJSON file is also shared with everyone as a [public ArcGIS Online item](https://www.arcgis.com/home/item.html?id=2b4ab0aecff14ca7a78deee7552bd534).

Sharing: the hosted layer could not be set to "Everyone (public)" with a free account.

- A free ArcGIS Online public account can share publicly but cannot publish hosted layers. Publishing returned the
  error `ORG_0003 Invalid account` ([account notice](screenshots/a01_public_account_refused.jpg),
  [Esri FAQ](https://doc.esri.com/en/arcgis-online/latest/reference/faq.html)).
- A free Location Platform account can publish, but public sharing is switched off
  ([sharing window](screenshots/a02_public_sharing_disabled.png),
  [Esri help](https://location.arcgis.com/help/layers-and-data-services/)).

The web map therefore opens the layer with an API key, which is the method Esri gives for public apps. Visitors do not
need to sign in. The key only opens this layer, editing is turned off on the layer, and the key expires on
20 December 2027. Anywhere except the live site, the map reads the GeoJSON file in `data/` instead.

## 2. Code - web map

- Three views: dry season, after the rain and the change between them
- "Make it rain" plays the monsoon: rain falls, the map changes from the dry season to the post-monsoon values and the
  tehsil list sorts itself again. It also plays once when the page opens
- Landscape that follows the data: a higher NDVI, of the plateau or of the selected tehsil, grows more trees and grass
- Pop-ups with one plant for each season, one leaf is 0.1 NDVI
- Legend with the number of tehsils in each class, a click spotlights the class on the map
- Layer switches for the tehsil colours and the 250 m NDVI images
- Highest and lowest tehsil and a ranked list, a click zooms to the tehsil
- Zoom, home button, scale bar and basemap toggle (light map or satellite)
- Works on phones and with the keyboard. Visitors who turn off animations on their device get a still page

![Web map](screenshots/w01_home.jpg)

![Make it rain](screenshots/w04_make_it_rain.jpg)

To run it locally, run `python -m http.server 5500` and open http://localhost:5500

## 3. Analyze - NDVI in Google Earth Engine

`gee/ndvi_potohar.js` makes a cloud masked median NDVI from Sentinel-2 surface reflectance for both seasons.

![Sentinel-2 NDVI after the monsoon](screenshots/g01_gee_ndvi_map.png)

| | Dry season | Post-monsoon |
|---|---|---|
| Mean NDVI | 0.29 | 0.39 |
| Standard deviation | 0.13 | 0.17 |

| Post-monsoon NDVI | Area (sq km) | Share |
|---|---|---|
| below 0.2 | 2,242 | 9.7 % |
| 0.2 - 0.4 | 11,156 | 48.2 % |
| 0.4 - 0.6 | 6,529 | 28.2 % |
| 0.6 and above | 3,200 | 13.8 % |

Interpretation:

- The highest NDVI is in the north east (Murree, Kotli Sattian, Kahuta), where the hills are forested.
- Dark bands also follow the ridges in northern Attock and the Salt Range in the south.
- The west and south west (Jand, Pindi Gheb, Talagang) have the lowest values. This is dry, mostly rain-fed land.
- The Rawalpindi - Islamabad urban area is a light patch beside the green Margalla Hills.
- Mean NDVI rises by about 0.10 after the monsoon, so the vegetation depends strongly on rainfall.

The Sentinel-2 means are lower than the MODIS values in the web map (0.36 and 0.45). The two sensors have different
pixel sizes, dates and compositing methods, so the numbers should not be mixed.

## 4. Reflect - platform comparison

ArcGIS Online is designed to need the least effort for publishing: a GeoJSON file is uploaded, and the title, tags,
symbology and pop-ups are set in forms. The limits are in the account. A free public account can store files and make
maps, but it cannot publish a hosted feature layer. A free Location Platform account can publish one, but cannot share
it publicly, so the map needs an API key. The boundaries and NDVI values also had to be prepared before uploading.

The ArcGIS Maps SDK for JavaScript needed HTML, CSS and JavaScript skills, but gave the most control over the result.
The colours, legend, animations, tehsil list and layout were all made in code. Ready-made widgets for the home button,
scale bar and basemap saved time, although errors had to be found and fixed by hand.

Google Earth Engine was the strongest platform for satellite images. A short script filtered, cloud masked and
combined many Sentinel-2 scenes without downloading any of them. Its limits are the computing quota, the need to learn
its own functions, and a basic map display that is less suitable for public users.

Overall, ArcGIS Online suits quick data sharing, the JavaScript SDK suits a customised application, and Earth Engine
suits image analysis. Using them together worked better than any one alone: Earth Engine for the analysis, ArcGIS for
the data and JavaScript for the final presentation.

## Colour palette

- NDVI: `#EAD7A8` `#A9BF6A` `#4F8F46` `#14452F`
- Change: `#E6EBDD` `#A5CDBD` `#4C99A0` `#1A566B`

NDVI runs from sand (sparse) to dark green (dense), as in the
[NASA Earth Observatory NDVI maps](https://www.earthobservatory.nasa.gov/global-maps/MOD_NDVI_M/CERES_NETFLUX_M).
Each class is darker than the one before, which suits ordered data
([ColorBrewer](https://en.wikipedia.org/wiki/ColorBrewer)). Change uses blue-green so it is not mistaken for NDVI.
The Earth Engine screenshots were taken with an earlier purple palette.

## Data sources

- Boundaries: geoBoundaries PAK ADM3 (2017), Open Database License
- NDVI in the web map: NASA MODIS MOD13Q1 / MYD13Q1 v6.1, read from Microsoft Planetary Computer
- NDVI in Earth Engine: Copernicus Sentinel-2 (COPERNICUS/S2_SR_HARMONIZED)
