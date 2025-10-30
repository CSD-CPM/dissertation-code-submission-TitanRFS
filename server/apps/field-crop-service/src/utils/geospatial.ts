import { Polygon, Point, Coordinate } from '../schemas/common.schemas';

export class GeospatialHelper {
    /**
     * Calculate area of a polygon in hectares using the shoelace formula
     */
    static calculateAreaHa(polygon: Polygon): number {
        try {
            if (!polygon.coordinates || polygon.coordinates.length === 0) {
                throw new Error('Invalid polygon coordinates');
            }

            const ring = polygon.coordinates[0]; // Use outer ring
            if (ring.length < 4) {
                throw new Error('Polygon must have at least 4 points');
            }

            // Convert to radians and calculate area using spherical excess
            let area = 0;
            const earthRadius = 6378137; // Earth radius in meters

            for (let i = 0; i < ring.length - 1; i++) {
                const [lon1, lat1] = ring[i];
                const [lon2, lat2] = ring[i + 1];

                const lat1Rad = (lat1 * Math.PI) / 180;
                const lat2Rad = (lat2 * Math.PI) / 180;
                const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

                area += deltaLon * (2 + Math.sin(lat1Rad) + Math.sin(lat2Rad));
            }

            area = Math.abs(area * earthRadius * earthRadius) / 2;
            const areaHa = area / 10000; // Convert to hectares

            return Math.round(areaHa * 100) / 100; // Round to 2 decimal places
        } catch (error) {
            throw new Error('Invalid polygon geometry');
        }
    }

    /**
     * Calculate centroid of a polygon
     */
    static calculateCentroid(polygon: Polygon): Coordinate {
        try {
            if (!polygon.coordinates || polygon.coordinates.length === 0) {
                throw new Error('Invalid polygon coordinates');
            }

            const ring = polygon.coordinates[0]; // Use outer ring
            let totalLat = 0;
            let totalLon = 0;
            let count = 0;

            for (const [lon, lat] of ring) {
                if (count < ring.length - 1) { // Skip the last point (same as first)
                    totalLon += lon;
                    totalLat += lat;
                    count++;
                }
            }

            return {
                lat: Math.round((totalLat / count) * 1000000) / 1000000, // Round to 6 decimal places
                lon: Math.round((totalLon / count) * 1000000) / 1000000,
            };
        } catch (error) {
            throw new Error('Invalid polygon geometry');
        }
    }

    /**
     * Validate polygon geometry
     */
    static validatePolygon(polygon: Polygon): boolean {
        try {
            // Check if polygon has at least one ring
            if (!polygon.coordinates || polygon.coordinates.length === 0) {
                return false;
            }

            // Check each ring
            for (const ring of polygon.coordinates) {
                // Ring must have at least 4 points (first and last must be the same)
                if (ring.length < 4) {
                    return false;
                }

                // First and last coordinates must be the same (closed ring)
                const first = ring[0];
                const last = ring[ring.length - 1];
                if (first[0] !== last[0] || first[1] !== last[1]) {
                    return false;
                }

                // Validate coordinate ranges
                for (const coord of ring) {
                    const [lon, lat] = coord;
                    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) {
                        return false;
                    }
                }
            }

            return true;
        } catch (error) {
            return false;
        }
    }

    /**
     * Convert GeoJSON Polygon to PostGIS WKT format with SRID
     */
    static polygonToPostGIS(polygon: Polygon): string {
        try {
            const rings = polygon.coordinates.map(ring => {
                const coords = ring.map(coord => `${coord[0]} ${coord[1]}`).join(', ');
                return `(${coords})`;
            }).join(', ');

            return `SRID=4326;POLYGON(${rings})`;
        } catch (error) {
            throw new Error('Invalid polygon geometry');
        }
    }

    /**
     * Convert PostGIS WKT to GeoJSON Polygon
     */
    static postGISToPolygon(wkt: string): Polygon | null {
        try {
            // Remove SRID prefix if present
            const cleanWkt = wkt.replace(/^SRID=\d+;/, '');

            // Simple WKT parser for POLYGON format
            const match = cleanWkt.match(/POLYGON\s*\(\s*\((.*)\)\s*\)/i);
            if (!match) {
                return null;
            }

            const coordsString = match[1];
            const coordinates = coordsString
                .split(',')
                .map(coord => {
                    const [lon, lat] = coord.trim().split(/\s+/).map(Number);
                    return [lon, lat] as [number, number];
                });

            return {
                type: 'Polygon',
                coordinates: [coordinates],
            };
        } catch (error) {
            return null;
        }
    }

    /**
     * Check if a point is within a polygon using ray casting algorithm
     */
    static isPointInPolygon(point: Point, polygon: Polygon): boolean {
        try {
            const [x, y] = point.coordinates;
            const ring = polygon.coordinates[0]; // Use outer ring

            let inside = false;
            for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
                const [xi, yi] = ring[i];
                const [xj, yj] = ring[j];

                if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
                    inside = !inside;
                }
            }

            return inside;
        } catch (error) {
            return false;
        }
    }

    /**
     * Create a bounding box from a polygon
     */
    static getBoundingBox(polygon: Polygon): [number, number, number, number] {
        try {
            const ring = polygon.coordinates[0]; // Use outer ring
            let minLon = Infinity, minLat = Infinity;
            let maxLon = -Infinity, maxLat = -Infinity;

            for (const [lon, lat] of ring) {
                minLon = Math.min(minLon, lon);
                minLat = Math.min(minLat, lat);
                maxLon = Math.max(maxLon, lon);
                maxLat = Math.max(maxLat, lat);
            }

            return [minLon, minLat, maxLon, maxLat]; // [minLon, minLat, maxLon, maxLat]
        } catch (error) {
            throw new Error('Invalid polygon geometry');
        }
    }

    /**
     * Simplify polygon geometry (basic Douglas-Peucker algorithm)
     */
    static simplifyPolygon(polygon: Polygon, tolerance: number = 0.001): Polygon {
        try {
            const ring = polygon.coordinates[0];
            const simplified = this.douglasPeucker(ring as [number, number][], tolerance);

            // Ensure the polygon is closed
            if (simplified.length > 0 &&
                (simplified[0][0] !== simplified[simplified.length - 1][0] ||
                    simplified[0][1] !== simplified[simplified.length - 1][1])) {
                simplified.push(simplified[0]);
            }

            return {
                type: 'Polygon',
                coordinates: [simplified],
            };
        } catch (error) {
            throw new Error('Invalid polygon geometry');
        }
    }

    /**
     * Douglas-Peucker line simplification algorithm
     */
    private static douglasPeucker(points: [number, number][], tolerance: number): [number, number][] {
        if (points.length <= 2) return points;

        let maxDistance = 0;
        let maxIndex = 0;
        const end = points.length - 1;

        for (let i = 1; i < end; i++) {
            const distance = this.perpendicularDistance(points[i], points[0], points[end]);
            if (distance > maxDistance) {
                maxDistance = distance;
                maxIndex = i;
            }
        }

        if (maxDistance > tolerance) {
            const left = this.douglasPeucker(points.slice(0, maxIndex + 1), tolerance);
            const right = this.douglasPeucker(points.slice(maxIndex), tolerance);
            return left.slice(0, -1).concat(right);
        } else {
            return [points[0], points[end]];
        }
    }

    /**
     * Calculate perpendicular distance from point to line
     */
    private static perpendicularDistance(
        point: [number, number],
        lineStart: [number, number],
        lineEnd: [number, number]
    ): number {
        const [x0, y0] = point;
        const [x1, y1] = lineStart;
        const [x2, y2] = lineEnd;

        const A = x2 - x1;
        const B = y2 - y1;
        const C = x1 - x0;
        const D = y1 - y0;

        const dot = A * C + B * D;
        const lenSq = A * A + B * B;

        if (lenSq === 0) return Math.sqrt(C * C + D * D);

        const param = dot / lenSq;
        let xx, yy;

        if (param < 0) {
            xx = x1;
            yy = y1;
        } else if (param > 1) {
            xx = x2;
            yy = y2;
        } else {
            xx = x1 + param * A;
            yy = y1 + param * B;
        }

        const dx = x0 - xx;
        const dy = y0 - yy;
        return Math.sqrt(dx * dx + dy * dy);
    }
}