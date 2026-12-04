(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.V5UnovaHordeReference = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  const reviewedOn = '2026-12-04';
  const changelog = 'https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/';
  const sources = Object.freeze({
    basculin: Object.freeze([
      'https://pokemmo.shoutwiki.com/wiki/EV_Training',
      'https://www.pikammo.fr/Pokemmo/en/locations/unova-route-1',
    ]),
    litwick: Object.freeze([
      'https://mmobreeder.com/pokemon/litwick',
      'https://forums.pokemmo.com/index.php?/topic/200046-egg-group-breeders-catching-guide/&do=findComment&comment=2239356',
    ]),
    druddigon: Object.freeze([
      'https://pikammo.fr/Pokemmo/en/pokedex/druddigon',
      'https://mmobreeder.com/locations/unova-dragonspiral-tower',
    ]),
    route10: Object.freeze([
      'https://www.pikammo.fr/Pokemmo/en/locations/unova-route-10',
      'https://pikammo.fr/Pokemmo/en/pokedex/sawk',
    ]),
  });
  const year = Object.freeze(['spring', 'summer', 'autumn', 'winter']);
  const entries = Object.freeze([
    ['route1-basculin-surf', 'unova:route-1', null, 'surf', year, 'Basculin', 'spe', 2, 'basculin', 'Requires usable Surf; exact form and current pool not verified.'],
    ['celestial-litwick-first-encounter-floor', 'unova:celestial-tower', '2f', 'inside', year, 'Litwick', 'spa', 1, 'litwick', 'First encounter floor above the lobby; source floor numbering differs. Not a claim about upper floors.'],
    ['dragonspiral-druddigon-entrance-tall', 'unova:dragonspiral-tower', 'entrance', 'tall-grass', ['spring', 'summer', 'autumn'], 'Druddigon', 'atk', 2, 'druddigon', 'Entrance grass is distinct from the interior 1F and the Outside section.'],
    ['dragonspiral-druddigon-entrance-summer', 'unova:dragonspiral-tower', 'entrance', 'source-shaking-grass', ['summer'], 'Druddigon', 'atk', 2, 'druddigon', 'Habitat label as published; does not imply a Phenomenon or a verified trigger.'],
    ['route10-herdier-winter', 'unova:route-10', 'route', 'tall-grass', ['winter'], 'Herdier', 'atk', 2, 'route10', 'Route section only; do not generalize to the Badge Check Gates.'],
    ['route10-sawk-winter', 'unova:route-10', 'route', 'tall-grass', ['winter'], 'Sawk', 'atk', 2, 'route10', 'Herdier and Sawk are distinct candidates, not a documented mixed composition.'],
    ['route10-bouffalant-gates-winter', 'unova:route-10', 'badge-check-gates', 'source-shaking-grass', ['winter'], 'Bouffalant', 'atk', 2, 'route10', 'Gate section only; habitat label is not a verified trigger.'],
  ].map(([id, areaId, subarea, habitat, seasons, species, stat, evPerDefeat, sourceKey, note]) => Object.freeze({
    id, areaId, subarea, habitat, seasons: Object.freeze(seasons), species, stat, evPerDefeat,
    hordeSize: 5, sourceUrls: sources[sourceKey], note,
  })));

  function assess({ areaId, subarea, habitat, season } = {}) {
    return entries.filter(row => row.areaId === areaId).flatMap(row => {
      if ((subarea && row.subarea && row.subarea !== subarea) || (habitat && row.habitat !== habitat)) return [];
      const missing = [];
      if (row.subarea && !subarea) missing.push('subarea');
      if (!habitat) missing.push('habitat');
      if (row.seasons.length < year.length && !year.includes(season)) missing.push('season');
      const state = year.includes(season) && !row.seasons.includes(season)
        ? 'outside-source-season'
        : missing.length ? 'missing-context' : 'source-conditions-match';
      return [Object.freeze({
        ...row, state, missing: Object.freeze(missing), evidence: 'community-reference',
        baseYieldIfAllDefeated: row.hordeSize * row.evPerDefeat,
        routeEligible: false, autoCreditEligible: false,
        spawnChance: null, currentFullPoolVerified: false,
      })];
    });
  }

  return Object.freeze({ reviewedOn, changelog, entries, assess });
});
