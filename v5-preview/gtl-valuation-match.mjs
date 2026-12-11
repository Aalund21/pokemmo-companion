// Offline candidate assessment only. No network, persistence or publishing.
// Verified/authorized flags must be supplied by a trusted integration, never accepted as client proof.
// Canonical IDs, immutable listing identity, attribute completeness, provider allowlisting and consent must be validated upstream. Trait tokens require a reviewed provider schema; empty array asserts none.
// Candidate-only is not a confirmed sale and must not feed confirmed sales aggregates.
// This conservative version requires equal asking/paid totals; different prices require separate reviewed evidence.
export function assessPokemonValuation(transaction, observations, policy = {}) {
  const result = (status, extra = {}) => ({status, confirmedSale: null, estimate: null, ...extra});
  const positive = n => Number.isSafeInteger(n) && n > 0;
  const token = s => typeof s === "string" && /^[a-z0-9][a-z0-9_.:-]{0,79}$/.test(s);
  const timestamp = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s) ? Date.parse(s) : NaN;
  const vector = (v, max) => Array.isArray(v) && v.length === 6 && Array.from(v).every(x => Number.isInteger(x) && x >= 0 && x <= max);
  const fields = ["species","form","level","ivs","evs","nature","ability","gender","shiny","alpha","traits"];
  const complete = a => a && token(a.species) && token(a.form) && Number.isInteger(a.level) && a.level >= 1 && a.level <= 100 && vector(a.ivs,31) && vector(a.evs,252) && a.evs.reduce((x,y)=>x+y,0)<=510 && token(a.nature) && token(a.ability) && ["male","female","genderless"].includes(a.gender) && typeof a.shiny==="boolean" && typeof a.alpha==="boolean" && Array.isArray(a.traits) && Array.from(a.traits).every(token);
  const comparable = (key,v) => key==="traits" && Array.isArray(v) ? JSON.stringify([...new Set(v)].sort()) : JSON.stringify(v);
  const consistent = (known,a) => fields.every(k => known?.[k] == null || comparable(k,known[k])===comparable(k,a[k]));
  const attributes = a => Object.fromEntries(fields.map(k=>[k,Array.isArray(a[k])?[...a[k]]:a[k]]));
  const t = transaction;
  if (!t || t.verifiedCompleted !== true || !["sale","purchase"].includes(t.kind) || !positive(t.total) || t.currency !== "pokeyen" || !token(t.species) || !Number.isFinite(timestamp(t.occurredAt))) return result("unverified-transaction");
  if (policy.providerAuthorized !== true || policy.staffAuthorized !== true) return result("provider-disabled");
  const horizon = policy.maxAgeMs;
  if (!positive(horizon) || !Array.isArray(observations)) return result("invalid-policy");
  const known = t.attributes ?? {};
  if (known.species != null && known.species !== t.species) return result("conflicting-transaction");
  const ident = t.identity;
  const trustedIdentity = x => x?.verified === true && token(x.namespace) && token(x.id);
  const sameIdentity = o => trustedIdentity(ident) && trustedIdentity(o.identity) && ident.namespace===o.identity.namespace && ident.id===o.identity.id;
  const eligible = observations.filter(o=>o && o.sourceVerified===true && token(o.provider) && token(o.observationId) && o.kind==="listing" && Number.isFinite(timestamp(o.observedAt)));
  const valid = o => o.currency===t.currency && o.askingTotal===t.total && o.attributes?.species===t.species && complete(o.attributes) && consistent(known,o.attributes) && timestamp(o.observedAt)<=timestamp(t.occurredAt) && timestamp(t.occurredAt)-timestamp(o.observedAt)<=horizon;
  const matched = eligible.filter(sameIdentity);
  const payload = o => ({total:t.total,currency:t.currency,occurredAt:new Date(timestamp(t.occurredAt)).toISOString(),attributes:attributes(o.attributes),provider:o.provider,observedAt:new Date(timestamp(o.observedAt)).toISOString()});
  if (matched.length) {
    if (matched.some(o=>!valid(o))) return result("identity-conflict");
    if (matched.some(o=>!consistent(matched[0].attributes,o.attributes))) return result("identity-conflict");
    const newest = [...matched].sort((a,b)=>timestamp(b.observedAt)-timestamp(a.observedAt)||a.observationId.localeCompare(b.observationId))[0];
    return result("confirmed",{confirmedSale:payload(newest)});
  }
  const candidates = eligible.filter(o=>valid(o) && !(trustedIdentity(ident) && trustedIdentity(o.identity) && ident.namespace===o.identity.namespace && ident.id!==o.identity.id));
  if (candidates.length===1) return result("candidate-only",{estimate:payload(candidates[0])});
  return result(candidates.length ? "ambiguous" : "insufficient-data");
}
