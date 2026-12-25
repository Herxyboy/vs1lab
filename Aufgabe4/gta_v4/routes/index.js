// File origin: VS1LAB A3, A4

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

/**
 * The module "geotag" exports a class GeoTagStore. 
 * It represents geotags.
 */
// eslint-disable-next-line no-unused-vars
const GeoTag = require('../models/geotag');

/**
 * The module "geotag-store" exports a class GeoTagStore. 
 * It provides an in-memory store for geotag objects.
 */
// eslint-disable-next-line no-unused-vars
const GeoTagStore = require('../models/geotag-store');

// App routes (A3)
const GeoTagExamples = require('../models/geotag-examples');

//Zentraler Speicher für die GeoTags
const geoTagStore = new GeoTagStore();
GeoTagExamples.populateStore(geoTagStore);  //Befüllen mit beispielen


//Suchradius in Kilometern
const SEARCH_RADIUS_KM = 100;

/**
 * Route '/' for HTTP 'GET' requests.
 * (http://expressjs.com/de/4x/api.html#app.get.method)
 *
 * Requests cary no parameters
 *
 * As response, the ejs-template is rendered without geotag objects.
 */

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

// API routes (A4)

/**
 * Route '/api/geotags' for HTTP 'GET' requests.
 * (http://expressjs.com/de/4x/api.html#app.get.method)
 *
 * Requests contain the fields of the Discovery form as query.
 * (http://expressjs.com/de/4x/api.html#req.query)
 *
 * As a response, an array with Geo Tag objects is rendered as JSON.
 * If 'searchterm' is present, it will be filtered by search term.
 * If 'latitude' and 'longitude' are available, it will be further filtered based on radius.
 */

router.get('/api/geotags', (req, res) => {
    const { searchterm, latitude, longitude, page, limit } = req.query;

    let result;
    if (latitude && longitude) {
        result = geoTagStore.searchNearbyGeoTags(
            latitude,
            longitude,
            SEARCH_RADIUS_KM,
            searchterm
        );
    } else {
        result = geoTagStore.searchGeoTags(searchterm);
    }

    // Pagination nur anwenden, wenn page und/oder limit übergeben wurden
    if (page !== undefined || limit !== undefined) {
        const pageNum = Math.max(1, parseInt(page, 10) || 1);
        const pageLimit = Math.max(1, parseInt(limit, 10) || 5);
        const total = result.length;
        const totalPages = Math.max(1, Math.ceil(total / pageLimit));
        const safePage = Math.min(pageNum, totalPages);

        const start = (safePage - 1) * pageLimit;
        const paginatedTags = result.slice(start, start + pageLimit);

        return res.status(200).json({
            tags: paginatedTags,
            page: safePage,
            limit: pageLimit,
            total: total,
            totalPages: totalPages
        });
    }

    res.status(200).json(result);
});


/**
 * Route '/api/geotags' for HTTP 'POST' requests.
 * (http://expressjs.com/de/4x/api.html#app.post.method)
 *
 * Requests contain a GeoTag as JSON in the body.
 * (http://expressjs.com/de/4x/api.html#req.body)
 *
 * The URL of the new resource is returned in the header as a response.
 * The new resource is rendered as JSON in the response.
 */

router.post('/api/geotags', (req, res) => {
    const { name, latitude, longitude, hashtag } = req.body;

    if (!name || latitude === undefined || longitude === undefined) {
        return res.status(400).json({ error: 'name, latitude and longitude are required' });
    }

    const newTag = new GeoTag(name, latitude, longitude, hashtag || '');
    const savedTag = geoTagStore.addGeoTag(newTag);

    res.location(`/api/geotags/${savedTag.id}`).status(201).json(savedTag);
});


/**
 * Route '/api/geotags/:id' for HTTP 'GET' requests.
 * (http://expressjs.com/de/4x/api.html#app.get.method)
 *
 * Requests contain the ID of a tag in the path.
 * (http://expressjs.com/de/4x/api.html#req.params)
 *
 * The requested tag is rendered as JSON in the response.
 */

router.get('/api/geotags/:id', (req, res) => {
    const tag = geoTagStore.getGeoTagById(req.params.id);

    if (!tag) {
        return res.status(404).json({ error: `GeoTag with id ${req.params.id} not found` });
    }

    res.status(200).json(tag);
});


/**
 * Route '/api/geotags/:id' for HTTP 'PUT' requests.
 * (http://expressjs.com/de/4x/api.html#app.put.method)
 *
 * Requests contain the ID of a tag in the path.
 * (http://expressjs.com/de/4x/api.html#req.params)
 * 
 * Requests contain a GeoTag as JSON in the body.
 * (http://expressjs.com/de/4x/api.html#req.query)
 *
 * Changes the tag with the corresponding ID to the sent value.
 * The updated resource is rendered as JSON in the response. 
 */

router.put('/api/geotags/:id', (req, res) => {

    const updatedTag = geoTagStore.updateGeoTagById(req.params.id, req.body);

    if (!updatedTag) {
        return res.status(404).json({ error: `GeoTag with id ${req.params.id} not found` });
    }

    res.status(200).json(updatedTag);
});


/**
 * Route '/api/geotags/:id' for HTTP 'DELETE' requests.
 * (http://expressjs.com/de/4x/api.html#app.delete.method)
 *
 * Requests contain the ID of a tag in the path.
 * (http://expressjs.com/de/4x/api.html#req.params)
 *
 * Deletes the tag with the corresponding ID.
 * The deleted resource is rendered as JSON in the response.
 */

router.delete('/api/geotags/:id', (req, res) => {
    const deletedTag = geoTagStore.removeGeoTagById(req.params.id);

    if (!deletedTag) {
        return res.status(404).json({ error: `GeoTag with id ${req.params.id} not found` });
    }

    res.status(200).json(deletedTag);

});

module.exports = router;
