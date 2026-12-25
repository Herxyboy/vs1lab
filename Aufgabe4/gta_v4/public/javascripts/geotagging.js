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

// This is the real API.
// If there are problems with it, comment out the line.
GEOLOCATION_API = navigator.geolocation;

/**
 * TODO: 'updateLocation'
 * A function to retrieve the current location and update the page.
 * It is called once the page has been fully loaded.
 */
 function initMapWithCoordinates(lat, lon) {
        const mapElement = document.getElementById("map");
        const taglistJson = mapElement.dataset.tags;
        const taglist = taglistJson ? JSON.parse(taglistJson) : [];

        const mapManager = new MapManager();
        mapManager.initMap(lat, lon);
        mapManager.updateMarkers(lat, lon, taglist);

        const img = mapElement.getElementsByTagName("img")[0].remove();
        const p = mapElement.getElementsByTagName("p")[0].remove();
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

// Wait for the page to fully load its DOM content, then call updateLocation
document.addEventListener("DOMContentLoaded", () => {
    updateLocation();
});