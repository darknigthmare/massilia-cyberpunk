/* Additional centre observations belong to the independent flyover only.
 * A LiDAR surface proxy never becomes a surveyed eaves reference. */
(function (root) {
  'use strict';
  const data = root.__SOMA_CENTRE_HEIGHT_DATA__;
  const ign = root.__SOMA_CENTRE_EAVES_DATA__;
  const lidar = root.__SOMA_CENTRE_LIDAR_DATA__;
  if (ign.pbf !== data.pbf || lidar.pbf !== data.pbf || lidar.eavesProof !== ign.proofSHA256)
    throw new Error('Sources du centre incompatibles');

  function bound(record, p) {
    return record.sourceReceipt?.sha256 === data.pbf && !record.testOnly &&
      !record.v53Synthetic && !record.v50Synthetic && !!record.contentSHA256 &&
      data.cells[record.cellId] === record.contentSHA256 &&
      ign.cells[record.cellId] === record.contentSHA256 &&
      p.height == null && p['building:part'] == null &&
      p['roof:height'] == null && p['roof:shape'] == null;
  }

  function validEaves({height, groundAltitude, ignId}) {
    return Number.isFinite(height) && height > .05 && height <= 1000 &&
      Number.isFinite(groundAltitude) && /^BATIMENT\d+$/.test(ignId);
  }

  // One building may have several eaves. Each part is picked separately,
  // while counts and the source outline still refer to the same OSM way.
  function references(record, p) {
    if (!bound(record, p)) return null;
    const id = p.canonical_id;
    const volumes = lidar.volumes;
    if (id === volumes.id && record.cellId === 'V52-MC-E05-S01' &&
        p['soma:geometry_sha256'] === volumes.geometrySHA256 &&
        volumes.iou >= .995 && volumes.parts.length === 6 && volumes.parts.every(validEaves))
      return volumes.parts;
    const row = ign.eaves[id];
    if (!row) return null;
    const [height, groundAltitude, ignId, iou, margin, reciprocal] = row;
    const ref = {height, groundAltitude, ignId, iou};
    return validEaves(ref) && iou >= .9 && margin >= .15 && reciprocal >= .15 ? [ref] : null;
  }

  function adjoiningTop(a, b) {
    const same = (x, y) => x[0] === y[0] && x[1] === y[1];
    for (const part of lidar.volumes.parts)
      if (part.mesh.interiorWallsL93.some(([u, v]) => same(u, b) && same(v, a)))
        return part.groundAltitude + part.height;
    return null;
  }

  function roofPlan(p, dimension) {
    if (dimension.heightSource !== 'estimated-lidar-roof') return null;
    const plane = lidar.profiles[p.canonical_id];
    if (!plane) return null;
    // Coordinates are global Lambert-93 even on a clipped fragment. The
    // native roof and wall builders both sample this function.
    const {east, north, altitude, dx, dy} = plane;
    const base = dimension.groundAltitude;
    return {shape: 'skillion', modelled: true, reason: 'estimated-lidar-plane',
      eave: plane.low - base, breakLines: [], heightAt(e, n) {
        return altitude - base + dx * (e - east) + dy * (n - north);
      }};
  }

  function adjust(record, p, dimension) {
    if (!dimension.valid || dimension.minHeight !== 0 ||
        !['procedural-estimate', 'estimated-from-levels'].includes(dimension.heightSource) ||
        !bound(record, p) || !p.building || p.building === 'roof' ||
        p.min_height != null || p['building:min_level'] != null ||
        p.layer != null || p.location != null) return dimension;

    const id = p.canonical_id;
    if (p.amenity === 'shelter' && p.shelter_type === 'public_transport' &&
        p.building === 'yes' && !p.wall && p['building:levels'] == null) {
      const hint = lidar.shelters[id];
      return {...dimension, height: hint?.height ?? 2.7, openStructure: true,
        heightSource: hint ? 'estimated-lidar-shelter' : 'estimated-transit-shelter'};
    }
    // The 2021 returns here belong to the former layout of Castellane.
    // Use only the relative eaves height of a nearby kiosk as a visual proxy.
    if (id === 'osm/way/1323220765' && p.building === 'kiosk' &&
        p.craft === 'key_cutter' && !p.wall && p['building:levels'] == null)
      return {...dimension, height: 2.8, heightSource: 'estimated-nearby-kiosk'};
    const roof = lidar.roofs[id] || lidar.annexes[id];
    if (roof) {
      const [top, ground] = roof;
      const height = (top - ground) / 10;
      if (Number.isFinite(ground) && height >= 1.7 && height <= 150)
        return {...dimension, height, groundAltitude: ground / 10, heightSource: 'estimated-lidar-roof'};
    }
    if (!['yes', 'apartments'].includes(p.building)) return dimension;
    const estimate = data.estimates[id];
    if (!Number.isFinite(estimate) || estimate <= .05 || estimate > 1000) return dimension;
    const source = dimension.heightSource === 'estimated-from-levels'
      ? 'estimated-local-levels' : 'estimated-local-area';
    return {...dimension, height: estimate, heightSource: source};
  }

  function describe(facts, p, extra) {
    if (extra) {
      facts.ign78 = {id: extra.ignId, iou: extra.iou ?? lidar.volumes.iou,
        parts: extra.mesh ? lidar.volumes.parts.length : 1};
      const registration = ign.registration[facts.id];
      if (registration) facts.ign78.registration = registration;
    } else if (facts.heightSource === 'estimated-nearby-kiosk') {
      facts.kiosk78 = {comparisonId: 'osm/way/69135715'};
      facts.sourceTags.craft = p.craft;
    } else if (facts.heightSource === 'estimated-lidar-roof') {
      const small = lidar.annexes[facts.id];
      const [top, , points, used, total, spread] = small || lidar.roofs[facts.id];
      facts.baseQuality = 'derived-lidar-dtm';
      facts.lidar78 = {class: 6, points, topNGF: top/10, spread: spread/10,
        coverage: small ? used : Math.round(100*used/total), direct: !!small};
      const plane = lidar.profiles[facts.id];
      if (plane) {
        facts.heightKind = 'lidar-median';
        facts.roof.quality = 'inferred-lidar-plane';
        facts.lidar78.plane = plane;
      }
    } else if (['estimated-transit-shelter', 'estimated-lidar-shelter'].includes(facts.heightSource)) {
      if (facts.heightSource === 'estimated-lidar-shelter') facts.canopy78 = lidar.shelters[facts.id];
      facts.sourceTags.amenity = p.amenity;
      facts.sourceTags.shelter_type = p.shelter_type;
      facts.appearance.wallSource = 'modelled-shelter';
      facts.appearance.lightingSource = 'none';
    }
  }

  root.__SOMA_CENTRE_HEIGHTS__ = Object.freeze({references, adjoiningTop, adjust, roofPlan, describe});
})(globalThis);
