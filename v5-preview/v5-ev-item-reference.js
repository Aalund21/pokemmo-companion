(function(root, factory){
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.V5EVItemReference = api;
})(globalThis, function(){
  "use strict";
  const forum = "https://forums.pokemmo.com/index.php?/topic/";
  const sources = Object.freeze({
    trainingLink: forum + "150494-changelog-15102022-pokemmos-10th-anniversary-part-3/&do=findComment&comment=1945694",
    shareMacho: forum + "131840-ev-training-bracelets-questions/",
    itemDex: forum + "111967-pokemmo-item-dex-2nd-edition/&do=findComment&comment=1738707",
    braces: forum + "117438-simple-breeding-guide/",
    noPowerEV: forum + "82170-pt-guia-para-iniciantes-no-pokemmo/&do=findComment&comment=1540609",
    reamplifier: forum + "176330-why-you-should-use-the-exp-reamplifier-testing-its-properties-and-revealing-its-secrets/"
  });
  const powerStats = Object.freeze({
    "power-weight":"hp", "power-bracer":"atk", "power-belt":"def",
    "power-lens":"spa", "power-band":"spd", "power-anklet":"spe"
  });

  // Raw award before caps, not a verified game result or a battle-count promise.
  // Explicit eligibility refers to the individual member and this battle award,
  // not to party membership or ability to gain XP.
  function modelRecipient(input = {}){
    const review = reason => ({status:"review", multiplier:null, rawEV:null, reason});
    if (!input || typeof input !== "object") return review("missing-recipient");
    const {held, reamplifier, eligible, participated, baseEV} = input;
    const breedingBrace = typeof held === "string" && Object.prototype.hasOwnProperty.call(powerStats, held);
    if (!["none","exp-share","macho-brace","training-link"].includes(held) && !breedingBrace)
      return review("unreviewed-held-item");
    if (reamplifier !== "off") return review(reamplifier === "on" ? "active-reamplifier" : "unreviewed-reamplifier");
    if (eligible !== true) return review("unreviewed-award-eligibility");
    if (typeof participated !== "boolean") return review("unreviewed-participation");
    if (!Number.isSafeInteger(baseEV) || baseEV < 0 || baseEV > Math.floor(Number.MAX_SAFE_INTEGER / 2))
      return review("invalid-base-ev");

    const remote = held === "exp-share" || held === "training-link";
    const multiplier = !participated && !remote ? 0 :
      held === "macho-brace" || held === "training-link" ? 2 : 1;
    return {
      status: "modeled",
      multiplier,
      rawEV: multiplier * baseEV,
      blocksXP: held === "training-link",
      halvesBattleSpeed: held === "macho-brace",
      breedingStat: breedingBrace ? powerStats[held] : null
    };
  }

  return Object.freeze({sources, powerStats, modelRecipient});
});
