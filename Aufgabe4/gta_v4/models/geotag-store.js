// File origin: VS1LAB A3

/**
 * This script is a template for exercise VS1lab/Aufgabe3
 * Complete all TODOs in the code documentation.
 */

/**
 * A class for in-memory-storage of geotags
 * 
 * Use an array to store a multiset of geotags.
 * - The array must not be accessible from outside the store.
 * 
 * Provide a method 'addGeoTag' to add a geotag to the store.
 * 
 * Provide a method 'removeGeoTag' to delete geo-tags from the store by name.
 * 
 * Provide a method 'getNearbyGeoTags' that returns all geotags in the proximity of a location.
 * - The location is given as a parameter.
 * - The proximity is computed by means of a radius around the location.
 * 
 * Provide a method 'searchNearbyGeoTags' that returns all geotags in the proximity of a location that match a keyword.
 * - The proximity constrained is the same as for 'getNearbyGeoTags'.
 * - Keyword matching should include partial matches from name or hashtag fields. 
 */
class InMemoryGeoTagStore{

    #geoTags = [];
    #nextId = 1;

    addGeoTag(geotag) {
        geotag.id = this.#nextId++;
        this.#geoTags.push(geotag);
        return geotag;
    }

    removeGeoTag(name) {
        this.#geoTags = this.#geoTags.filter(tag => tag.name !== name);
    }

    getAllGeoTags() {
        return [...this.#geoTags];
    }

    getNearbyGeoTags(latitude, longitude, radius) {
        const lat1 = parseFloat(latitude);
        const lon1 = parseFloat(longitude);
        const r = parseFloat(radius);

        return this.#geoTags.filter(tag => {
            const distance = this.#calculateDistanceKm(lat1, lon1, tag.latitude, tag.longitude);
            return distance <= r;
        });
    }

    searchNearbyGeoTags(latitude, longitude, radius, keyword) {
        const nearbyTags = this.getNearbyGeoTags(latitude, longitude, radius);

        if (!keyword || keyword.trim() === "") {
            return nearbyTags;
        }

        const lowerKeyword = keyword.toLowerCase();
        return nearbyTags.filter(tag => {
            const nameMatch = tag.name && tag.name.toLowerCase().includes(lowerKeyword);
            const hashtagMatch = tag.hashtag && tag.hashtag.toLowerCase().includes(lowerKeyword);
            return nameMatch || hashtagMatch;
        });
    }

    #calculateDistanceKm(lat1, lon1, lat2, lon2) {
        const earthRadiusKm = 6371;
        const dLat = this.#degToRad(lat2 - lat1);
        const dLon = this.#degToRad(lon2 - lon1);

        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.#degToRad(lat1)) * Math.cos(this.#degToRad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return earthRadiusKm * c;
    }

    #degToRad(deg) {
        return deg * (Math.PI / 180);
    }

    searchGeoTags(keyword) {
        if (!keyword || keyword.trim() === "") {
            return this.getAllGeoTags();
        }
        const lowerKeyword = keyword.toLowerCase();
        return this.#geoTags.filter(tag => {
            const nameMatch = tag.name && tag.name.toLowerCase().includes(lowerKeyword);
            const hashtagMatch = tag.hashtag && tag.hashtag.toLowerCase().includes(lowerKeyword);
            return nameMatch || hashtagMatch;
        });
    }

    getGeoTagById(id) {
        const numericId = parseInt(id, 10);
        return this.#geoTags.find(tag => tag.id === numericId) || null;
    }

    updateGeoTagById(id, updatedData) {
        const tag = this.getGeoTagById(id);
        if (!tag) {
            return null;
        }
        if (updatedData.name !== undefined) tag.name = updatedData.name;
        if (updatedData.latitude !== undefined) tag.latitude = parseFloat(updatedData.latitude);
        if (updatedData.longitude !== undefined) tag.longitude = parseFloat(updatedData.longitude);
        if (updatedData.hashtag !== undefined) tag.hashtag = updatedData.hashtag;
        return tag;
    }

    removeGeoTagById(id) {
        const numericId = parseInt(id, 10);
        const index = this.#geoTags.findIndex(tag => tag.id === numericId);
        if (index === -1) {
            return null;
        }
        const [removed] = this.#geoTags.splice(index, 1);
        return removed;
    }
}

module.exports = InMemoryGeoTagStore
