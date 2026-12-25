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
//GEOLOCATION_API = navigator.geolocation;

let mapManager = null;

const ITEMS_PER_PAGE = 5;
let currentPage = 1;
let totalPages = 1;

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

      fetchNearbyTags(lat, lon, "", 1);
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
 * Zeichnet die Pagination-Buttons unter der Ergebnisliste.
 */
function renderPagination(lat, lon, searchterm, page, maxPages, shownCount, limit) {
    const container = document.getElementById("pagination");
    if (!container) return;
    container.innerHTML = "";

    currentPage = page;
    totalPages = maxPages;

    // Zurück-Pfeil (auf Seite 1 deaktiviert)
    const prevBtn = document.createElement("button");
    prevBtn.textContent = "«";
    prevBtn.disabled = page <= 1;
    prevBtn.addEventListener("click", () => {
        if (currentPage > 1) {
            fetchNearbyTags(lat, lon, searchterm, currentPage - 1);
        }
    });
    container.appendChild(prevBtn);

    // Seitennummern
    for (let i = 1; i <= maxPages; i++) {
        const pageBtn = document.createElement("button");
        pageBtn.textContent = i;
        if (i === page) {
            pageBtn.classList.add("active");
        }
        pageBtn.addEventListener("click", () => {
            if (i !== currentPage) {
                fetchNearbyTags(lat, lon, searchterm, i);
            }
        });
        container.appendChild(pageBtn);
    }

    // Vor-Pfeil (auf letzter Seite deaktiviert)
    const nextBtn = document.createElement("button");
    nextBtn.textContent = "»";
    nextBtn.disabled = page >= maxPages;
    nextBtn.addEventListener("click", () => {
        if (currentPage < totalPages) {
            fetchNearbyTags(lat, lon, searchterm, currentPage + 1);
        }
    });
    container.appendChild(nextBtn);

    // Anzeige z. B. "5/5" oder "1/5"
    const info = document.createElement("span");
    info.className = "pagination__info";
    info.textContent = `${shownCount}/${limit}`;
    container.appendChild(info);
}

/**
 * Ruft GeoTags per AJAX (HTTP GET mit Query-Parametern) vom Server ab
 */
async function fetchNearbyTags(lat, lon, searchterm = "", page = 1) {
    const params = new URLSearchParams();
    if (searchterm) params.append("searchterm", searchterm);
    if (lat && lon) {
        params.append("latitude", lat);
        params.append("longitude", lon);
    }
    params.append("page", page);
    params.append("limit", ITEMS_PER_PAGE);

    try {
        const response = await fetch(`/api/geotags?${params.toString()}`, {
            method: "GET"
        });
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        const data = await response.json();
        updateDiscovery(lat, lon, data.tags);
        renderPagination(lat, lon, searchterm, data.page, data.totalPages, data.tags.length, data.limit);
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

    fetchNearbyTags("", "", "", 1);

    updateLocation();

    document.getElementById("tag-form").addEventListener("submit", createGeoTag);
    document.getElementById("discoveryFilterForm").addEventListener("submit", searchGeoTags);
});