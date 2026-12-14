/* Only the independent flyover. Preserve the authoritative height, terrain
 * and clipped footprint owners, and never turn a prediction into an IGN row. */
(function (root) {
  'use strict';
  const data = root.__SOMA_CENTRE_HEIGHT_DATA__;

  function adjust(record, p, dimension) {
    if (!dimension.valid || dimension.minHeight !== 0 ||
        !['procedural-estimate', 'estimated-from-levels'].includes(dimension.heightSource) ||
        record.sourceReceipt?.sha256 !== data.pbf || record.testOnly ||
        record.v53Synthetic || record.v50Synthetic || !record.contentSHA256 ||
        data.cells[record.cellId] !== record.contentSHA256 ||
        !['yes', 'apartments'].includes(p.building) || p.height != null ||
        p['building:part'] != null || p['roof:height'] != null ||
        p['roof:shape'] != null || p.min_height != null || p['building:min_level'] != null ||
        p.layer != null || p.location != null) return dimension;

    // A transit shelter is not an apartment block. Model only a low canopy.
    // Its clearance and supports have not been surveyed.
    if (p.amenity === 'shelter' && p.shelter_type === 'public_transport' &&
        p.building === 'yes' && !p.wall && p['building:levels'] == null) {
      return {...dimension, height: 2.7, openStructure: true, heightSource: 'estimated-transit-shelter'};
    }
    const estimate = data.estimates[p.canonical_id];
    if (!Number.isFinite(estimate) || estimate <= .05 || estimate > 1000) return dimension;
    const source = dimension.heightSource === 'estimated-from-levels'
      ? 'estimated-local-levels' : 'estimated-local-area';
    return {...dimension, height: estimate, heightSource: source};
  }

  function describe(facts, p) {
    if (facts.heightSource === 'estimated-transit-shelter') {
      facts.sourceTags.amenity = p.amenity;
      facts.sourceTags.shelter_type = p.shelter_type;
      facts.appearance.wallSource = 'modelled-shelter';
      facts.appearance.lightingSource = 'none';
    }
  }

  root.__SOMA_CENTRE_HEIGHTS__ = Object.freeze({adjust, describe});
})(globalThis);
