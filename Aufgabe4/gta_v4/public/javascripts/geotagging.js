// File origin: VS1LAB A2

/* eslint-disable no-unused-vars */

// This script is executed when the browser loads index.html.

// "console.log" writes to the browser's console. 
// The console window must be opened explicitly in the browser.
// Try to find this output in the browser...
console.log("The geoTagging script is going to start...");

// Here the API used for geolocations is selected
// The following declaration is a 'mockup' that always works and returns a fixed position.
var GEOLOCATION_API = {
    getCurrentPosition: function(onsuccess) {
        onsuccess({
            "coords": {
                "latitude": 49.013790,
                "longitude": 8.390071,
                "altitude": null,
                "accuracy": 39,
                "altitudeAccuracy": null,
                "heading": null,
                "speed": null
            },
            "timestamp": 1775140116396
        });
    }
};

// This is the real API
// If there are problems with it, comment out the line
GEOLOCATION_API = navigator.geolocation;

let mapManager = null;

/**
 * TODO: 'updateLocation'
 * A function to retrieve the current location and update the page
 * It is called once the page has been fully loaded
 */
 function initMapWithCoordinates(lat, lon) {
    const mapElement = document.getElementById("map");
    const taglistJson = mapElement.dataset.tags;
    const taglist = taglistJson ? JSON.parse(taglistJson) : [];

    const img = mapElement.getElementsByTagName("img")[0];
    if (img) img.remove();
    const p = mapElement.getElementsByTagName("p")[0];
    if (p) p.remove();

    mapManager = new MapManager();
    mapManager.initMap(lat, lon);
    mapManager.updateMarkers(lat, lon, taglist);
}

function updateLocation() {
    const lat = document.getElementById("tag-latitude").value;
    const lon = document.getElementById("tag-longitude").value;

    if (lat && lon) {
        initMapWithCoordinates(lat, lon);
    } else {
        console.log("lol");
        LocationHelper.findLocation(helper => {
            const newLat = helper.latitude;
            const newLon = helper.longitude;

            document.getElementById("tag-latitude").value = newLat;
            document.getElementById("tag-longitude").value = newLon;
            document.getElementById("discovery-latitude").value = newLat;
            document.getElementById("discovery-longitude").value = newLon;

            initMapWithCoordinates(newLat, newLon);
        });
    }
}

/**
 * Aktualisiert Ergebnisliste und Karten-Marker
 */
function updateDiscovery(lat, lon, tags) {
    const resultsList = document.getElementById("discoveryResults");
    resultsList.innerHTML = "";

    for (const tag of tags) {
        const li = document.createElement("li");
        li.textContent = `${tag.name} (${tag.latitude}, ${tag.longitude}) ${tag.hashtag}`;
        resultsList.appendChild(li);
    }

    if (mapManager) {
        mapManager.updateMarkers(lat, lon, tags);
    }
}

/**
 * Ruft GeoTags per AJAX (HTTP GET mit Query-Parametern) vom Server ab
 */
async function fetchNearbyTags(lat, lon, searchterm = "") {
    const params = new URLSearchParams();
    if (searchterm) params.append("searchterm", searchterm);
    if (lat && lon) {
        params.append("latitude", lat);
        params.append("longitude", lon);
    }

    try {
        const response = await fetch(`/api/geotags?${params.toString()}`, {
            method: "GET"
        });
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const tags = await response.json();
        updateDiscovery(lat, lon, tags);
    } catch (err) {
        console.error("Fehler beim Laden der GeoTags:", err);
    }
}

/**
 * Sendet einen neuen GeoTag per AJAX (HTTP POST als JSON) an den Server
 */
async function createGeoTag(event) {
    event.preventDefault(); // Verhindert das Neuladen der Seite

    const name = document.getElementById("tag-name").value;
    const latitude = parseFloat(document.getElementById("tag-latitude").value);
    const longitude = parseFloat(document.getElementById("tag-longitude").value);
    const hashtag = document.getElementById("tag-hashtag").value;

    const newTag = { name, latitude, longitude, hashtag };

    try {
        const response = await fetch("/api/geotags", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newTag)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        // Eingabefelder für Name & Hashtag leeren
        document.getElementById("tag-name").value = "";
        document.getElementById("tag-hashtag").value = "";

        // Discovery-Liste und Karte mit aktuellem Suchbegriff aktualisieren
        const searchterm = document.getElementById("discovery-search").value;
        await fetchNearbyTags(latitude, longitude, searchterm);
    } catch (err) {
        console.error("Fehler beim Anlegen des GeoTags:", err);
    }
}

/**
 * Handler für das Discovery-Suchformular.
 */
async function searchGeoTags(event) {
    event.preventDefault(); //Verhindert das Neuladen der Seite

    const lat = parseFloat(document.getElementById("discovery-latitude").value);
    const lon = parseFloat(document.getElementById("discovery-longitude").value);
    const searchterm = document.getElementById("discovery-search").value;

    await fetchNearbyTags(lat, lon, searchterm);
}

/**
 * Ermittelt die aktuelle Position und initialisiert die Karte.
 */
function updateLocation() {
    const lat = document.getElementById("tag-latitude").value;
    const lon = document.getElementById("tag-longitude").value;

    if (lat && lon) {
        initMapWithCoordinates(lat, lon);
    } else {
        LocationHelper.findLocation(helper => {
            const newLat = helper.latitude;
            const newLon = helper.longitude;

            document.getElementById("tag-latitude").value = newLat;
            document.getElementById("tag-longitude").value = newLon;
            document.getElementById("discovery-latitude").value = newLat;
            document.getElementById("discovery-longitude").value = newLon;

            initMapWithCoordinates(newLat, newLon);
        });
    }
}

// Wait for the page to fully load its DOM content, then call updateLocation
document.addEventListener("DOMContentLoaded", () => {

    updateLocation();

    document.getElementById("tag-form").addEventListener("submit", createGeoTag);
    document.getElementById("discoveryFilterForm").addEventListener("submit", searchGeoTags);
});