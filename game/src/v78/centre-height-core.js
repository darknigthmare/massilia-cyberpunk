/* Additional centre observations belong to the independent flyover only.
 * A LiDAR surface proxy never becomes a surveyed eaves reference. */
(function (root) {
  'use strict';
  const data = root.__SOMA_CENTRE_HEIGHT_DATA__;
  const ign = root.__SOMA_CENTRE_EAVES_DATA__;
  const lidar = root.__SOMA_CENTRE_LIDAR_DATA__;
  const hints = root.__SOMA_ROME_PARTIAL_DATA__;
  if (hints.pbf !== data.pbf || data.cells[hints.cell] !== hints.cellSHA256 ||
      hints.sourceSHA256 !== lidar.sourcesSHA256) throw new Error('Indices partiels incompatibles');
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
    const step = hints.step;
    if (id === step.id && p['soma:geometry_sha256'] === step.geometrySHA256 &&
        step.tiles[record.cellId] && p.building === 'yes' && p.wall == null &&
        p['building:levels'] == null && p.min_height == null && p['building:min_level'] == null &&
        p.layer == null && p.location == null) {
      return step.surfaces.map((surface, level) =>
        ({surface, level, mesh: step.tiles[record.cellId][level]}));
    }
    const wings = lidar.wings;
    if (id === wings.id && record.cellId === 'V52-MC-E05-S01' &&
        p['soma:geometry_sha256'] === wings.geometrySHA256 && p.building === 'apartments' &&
        String(p['building:levels']) === '3' && String(p['roof:levels']) === '1' &&
        p.wall == null && p.min_height == null && p['building:min_level'] == null &&
        p.layer == null && p.location == null)
      return wings.parts.map((part, wing) => ({...part, wing}));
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

  function surfaceTop(surface, e, n) {
    const [x, y] = hints.step.centre;
    return surface.altitude + surface.dx*(e-x) + surface.dy*(n-y);
  }

  function adjoiningTop(a, b, extra) {
    const same = (x, y) => x[0] === y[0] && x[1] === y[1];
    if (extra?.surface) {
      if (!extra.mesh.interiorWallsL93.some(([u, v]) => same(u, a) && same(v, b))) return null;
      // Only the upper side emits the exposed riser. The lower plane is level.
      return surfaceTop(hints.step.surfaces[1-extra.level], ...a);
    }
    if (extra?.sample) {
      if (!extra.mesh.interiorWallsL93.some(([u, v]) => same(u, a) && same(v, b))) return null;
      return lidar.wings.parts[1-extra.wing].sample[0] / 10;
    }
    for (const part of lidar.volumes.parts)
      if (part.mesh.interiorWallsL93.some(([u, v]) => same(u, b) && same(v, a)))
        return part.groundAltitude + part.height;
    return null;
  }

  function roofPlan(p, dimension, extra) {
    if (dimension.heightSource === 'estimated-lidar-step') {
      const surface = extra.surface;
      return {shape: extra.level ? 'skillion' : 'flat', modelled: true, breakLines: [],
        eave: dimension.height, reason: 'estimated-lidar-step',
        heightAt: (e, n) => surfaceTop(surface, e, n) - dimension.groundAltitude};
    }
    if (dimension.heightSource === 'estimated-partial-lidar') {
      const patch = hints.partial[p.canonical_id]?.patch;
      if (!patch || patch.coverageEligible !== false) return null;
      // Preserve the measured gradient only up to the inferred line. Continue
      // at a constant altitude on the unsupported side, with no vertical seam.
      const {centre: [x,y], dx, dy, offset, altitude} = patch;
      const slope = Math.hypot(dx, dy), a = dx/slope, b = dy/slope;
      const foot = altitude + slope*offset - dimension.groundAltitude;
      const side = (e,n) => a*(e-x) + b*(n-y) - offset;
      const cut = [-20,20].map(t => [x+a*offset-b*t, y+b*offset+a*t]);
      return {shape:'skillion', modelled:true, reason:'estimated-partial-lidar',
        eave:foot, breakLines:[cut], ridgeSide:side,
        heightAt:(e,n) => foot + slope*Math.max(0,side(e,n))};
    }
    if (dimension.heightSource !== 'estimated-lidar-roof') return null;
    const gable = lidar.gables[p.canonical_id];
    const plane = gable || lidar.profiles[p.canonical_id];
    if (!plane) return null;
    const {east, north, altitude, dx, dy} = plane;
    const base = dimension.groundAltitude;
    const signed = (e, n) => dx * (e - east) + dy * (n - north);
    if (!gable) return {shape: 'skillion', modelled: true, reason: 'estimated-lidar-plane',
      eave: plane.low - base, breakLines: [], heightAt: (e, n) => altitude - base + signed(e, n)};
    // Infinite ridge in the same metric frame for each clipped fragment.
    // Limit its wall intersection segment to a disc enclosing this fragment.
    let radius = 1;
    for (const mesh of p['soma:mesh53']) for (const ring of mesh.ringsL93)
      for (const [x, y] of ring) radius = Math.max(radius, 1 + Math.hypot(x - east, y - north));
    const scale = radius / Math.hypot(dx, dy);
    const ends = [-scale, scale].map(t => [east - dy*t, north + dx*t]);
    return {shape: 'gabled', modelled: true, reason: 'estimated-lidar-gable',
      eave: gable.low - base, breakLines: [ends], ridgeSide: signed,
      heightAt: (e, n) => altitude - base + (gable.tiltX ?? 0)*(e-east) +
        (gable.tiltY ?? 0)*(n-north) - Math.abs(signed(e, n))};
  }

  // Split only the source triangles crossed by the ridge. Reuse their exact
  // intersection vertices on both sides, keeping courtyards and tile cuts.
  function splitRoof(triangles, plan, projector) {
    if (!plan.ridgeSide) return triangles;
    const result = [];
    for (const tri of triangles) {
      const d = tri.map(v => plan.ridgeSide(...projector.toMetric(v)));
      if (Math.min(...d) >= -1e-8 || Math.max(...d) <= 1e-8) {
        result.push(tri);
        continue;
      }
      const left = [], right = [];
      for (let i = 0; i < 3; i++) {
        const j = (i+1)%3, a = tri[i], b = tri[j];
        if (d[i] <= 1e-8) left.push(a);
        if (d[i] >= -1e-8) right.push(a);
        if (d[i]*d[j] < 0 && Math.min(Math.abs(d[i]), Math.abs(d[j])) > 1e-8) {
          const t = d[i]/(d[i]-d[j]);
          const point = [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])];
          left.push(point);
          right.push(point);
        }
      }
      for (const side of [left, right]) for (let i = 2; i < side.length; i++)
        result.push([side[0], side[i-1], side[i]]);
    }
    return result;
  }

  function adjust(record, p, dimension, extra) {
    if (!dimension.valid || dimension.minHeight !== 0 ||
        !['procedural-estimate', 'estimated-from-levels'].includes(dimension.heightSource) ||
        !bound(record, p) || !p.building || p.building === 'roof' ||
        p.min_height != null || p['building:min_level'] != null ||
        p.layer != null || p.location != null) return dimension;

    const id = p.canonical_id;
    if (extra?.surface && id === hints.step.id) {
      return {...dimension, height: extra.surface.height, groundAltitude: extra.surface.groundNGF,
        heightSource: 'estimated-lidar-step'};
    }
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
    const roof = extra?.sample || lidar.roofs[id] || lidar.annexes[id];
    if (roof) {
      const [top, ground] = roof;
      const height = (top - ground) / 10;
      if (Number.isFinite(ground) && height >= 1.7 && height <= 150)
        return {...dimension, height, groundAltitude: ground / 10, heightSource: 'estimated-lidar-roof'};
    }
    const partial = hints.partial[id];
    if (partial && (record.cellId === hints.cell ||
        (!partial.adjacent && record.cellId === 'V52-MC-E02-S04')) && partial.coverageEligible === false &&
        p['soma:geometry_sha256'] === partial.geometrySHA256 && p.building === 'yes' &&
        !p.wall && p['building:levels'] == null)
      return {...dimension, height: partial.height, groundAltitude: partial.groundNGF,
        heightSource: 'estimated-partial-lidar'};
    if (!['yes', 'apartments'].includes(p.building)) return dimension;
    const estimate = data.estimates[id];
    if (!Number.isFinite(estimate) || estimate <= .05 || estimate > 1000) return dimension;
    const source = dimension.heightSource === 'estimated-from-levels'
      ? 'estimated-local-levels' : 'estimated-local-area';
    return {...dimension, height: estimate, heightSource: source};
  }

  function describe(facts, p, extra) {
    if (facts.heightSource === 'estimated-lidar-step') {
      facts.baseQuality = 'derived-lidar-dtm';
      facts.roof.quality = 'inferred-lidar-step';
      facts.heightKind = 'lidar-median';
      facts.step78 = {level: extra.level, ...extra.surface, centre: hints.step.centre,
        checked: hints.step.bands.reduce((sum, b) => sum+b.within30cm, 0),
        total: hints.step.buildingPoints};
    } else if (extra && !extra.sample) {
      facts.ign78 = {id: extra.ignId, iou: extra.iou ?? lidar.volumes.iou,
        parts: extra.mesh ? lidar.volumes.parts.length : 1};
      const registration = ign.registration[facts.id];
      if (registration) facts.ign78.registration = registration;
    } else if (facts.heightSource === 'estimated-nearby-kiosk') {
      facts.kiosk78 = {comparisonId: 'osm/way/69135715'};
      facts.sourceTags.craft = p.craft;
    } else if (facts.heightSource === 'estimated-partial-lidar') {
      facts.baseQuality = 'derived-lidar-dtm';
      facts.partial78 = hints.partial[facts.id];
      if (facts.partial78.patch) {
        facts.roof.quality = 'inferred-partial-lidar';
        facts.heightKind = 'lidar-median';
      }
    } else if (facts.heightSource === 'estimated-lidar-roof') {
      const small = lidar.annexes[facts.id];
      const [top, , points, used, total, spread] = extra?.sample || small || lidar.roofs[facts.id];
      facts.baseQuality = 'derived-lidar-dtm';
      facts.lidar78 = {class: 6, points, topNGF: top/10, spread: spread/10,
        coverage: small ? used : Math.round(100*used/total), direct: !!small};
      if (extra?.sample) facts.lidar78.wing = extra.wing;
      const gable = lidar.gables[facts.id];
      const plane = gable || lidar.profiles[facts.id];
      if (plane) {
        facts.heightKind = 'lidar-median';
        facts.roof.quality = gable ? 'inferred-lidar-gable' : 'inferred-lidar-plane';
        facts.lidar78.plane = plane;
        facts.lidar78.gabled = !!gable;
      }
    } else if (['estimated-transit-shelter', 'estimated-lidar-shelter'].includes(facts.heightSource)) {
      if (facts.heightSource === 'estimated-lidar-shelter') facts.canopy78 = lidar.shelters[facts.id];
      facts.sourceTags.amenity = p.amenity;
      facts.sourceTags.shelter_type = p.shelter_type;
      facts.appearance.wallSource = 'modelled-shelter';
      facts.appearance.lightingSource = 'none';
    }
  }

  root.__SOMA_CENTRE_HEIGHTS__ = Object.freeze({references, adjoiningTop, adjust, roofPlan, splitRoof, describe});
})(globalThis);
