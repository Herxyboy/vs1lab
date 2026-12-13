// File origin: VS1LAB A3

/**
 * This script defines the main router of the GeoTag server.
 * It's a template for exercise VS1lab/Aufgabe3
 * Complete all TODOs in the code documentation.
 */

/**
 * Define module dependencies.
 */

const express = require('express');
const router = express.Router();

const GeoTag = require('../models/geotag');
const GeoTagStore = require('../models/geotag-store');
const GeoTagExamples = require('../models/geotag-examples');

//Zentraler Speicher für die GeoTags
const geoTagStore = new GeoTagStore();
GeoTagExamples.populateStore(geoTagStore);  //Befüllen mit beispielen


//Suchradius in Kilometern
const SEARCH_RADIUS_KM = 100;

//Erster Seitenaufruf
router.get('/', (req, res) => {
    const tags = geoTagStore.getNearbyGeoTags(49.013790, 8.390071, 10000);
    res.render('index', {
        taglist: tags,
        latitude: "",
        longitude: ""
    });
});

//Tagging-Formular Absenden
router.post('/tagging', (req, res) => {
    const name = req.body.name_field_name;
    const latitude = req.body.latitude_field_name;
    const longitude = req.body.longitude_field_name;
    const hashtag = req.body.hashtag_field_name;

    const newTag = new GeoTag(name, latitude, longitude, hashtag);
    geoTagStore.addGeoTag(newTag);

    const nearbyTags = geoTagStore.getNearbyGeoTags(latitude, longitude, SEARCH_RADIUS_KM);

    res.render('index', {
        taglist: nearbyTags,
        latitude: latitude,
        longitude: longitude
    });
});

//Discovery-Formular absenden
router.post('/discovery', (req, res) => {
    const latitude = req.body.latitude_field_name;
    const longitude = req.body.longitude_field_name;
    const searchterm = req.body.name_field_name;

    const matchingTags = geoTagStore.searchNearbyGeoTags(
        latitude,
        longitude,
        SEARCH_RADIUS_KM,
        searchterm
    );

    res.render('index', {
        taglist: matchingTags,
        latitude: latitude,
        longitude: longitude
    });
});

module.exports = router;
