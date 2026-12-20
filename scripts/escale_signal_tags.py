"""Preserve road membership and directional tags for Escale signal nodes."""
import osmium


def signal_tags(pbf, towns, routes, tags):
    # A traffic_signals node near a crossing need not control this route.
    # Require the actual node reference on the source way, not just proximity.
    signals = {}
    ways = {}
    for code, town in towns.items():
        town['signals'] = {}
        for kind, _, _, node in town['objects']:
            if kind == 'signal':
                signals[node] = code
                ways[routes[code]['way']] = code
    if not signals:
        return

    directions = {'forward': 1, 'backward': -1, 'both': 0}
    nodes = osmium.FileProcessor(str(pbf), osmium.osm.NODE)
    for node in nodes.with_filter(osmium.filter.IdFilter(list(signals))):
        tag = node.tags.get('traffic_signals:direction', node.tags.get('direction'))
        # 0 includes unspecified directions. These are interpreted in game.
        towns[signals[node.id]]['signals'][str(node.id)] = [False, directions.get(tag, 0)]
    if sum(len(t['signals']) for t in towns.values()) != len(signals):
        raise ValueError('Nœud de feu introuvable dans l’extrait OSM')

    source = osmium.FileProcessor(str(pbf), osmium.osm.WAY)
    for way in source.with_filter(osmium.filter.IdFilter(list(ways))):
        heads = towns[ways[way.id]]['signals']
        # escale_routes.cjs reverses the geometry only for oneway=-1.
        sign = -1 if tags[str(way.id)]['direction'] == -1 else 1
        for node in way.nodes:
            key = str(node.ref)
            if key in heads:
                heads[key] = [True, sign * heads[key][1]]
        del ways[way.id]
    if ways:
        raise ValueError('Voie avec feu introuvable dans l’extrait OSM')
