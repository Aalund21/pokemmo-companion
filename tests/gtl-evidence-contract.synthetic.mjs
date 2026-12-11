// Synthetic acceptance contract only; not wired to app. No file reads, uploads or live access.
// trustedReview and permission flags are test fixtures, NOT client-authoritative production controls.
// credit means eligible transaction candidate, not a public score or profit calculation.
// evidenceKey is a fixture; production requires trusted deduplication across sources and accounts.
// assetKey must be canonical/allowlisted by production backend before any publication.
function evaluate(row, policy, existingKeys = []) {
  const blocked = reason => ({status:"blocked",reason,credit:false,price:null});
  if (!row || !policy || !row.characterScope || row.characterScope !== policy.characterScope) return blocked("scope");
  if (!["manual","screenshot","persistent-log","live"].includes(row.source)) return blocked("source");
  if (["persistent-log","live"].includes(row.source) && policy.approvedLogAccess !== true) return blocked("permission");
  if (!["purchase","sale","listing","cancel","collect","transfer"].includes(row.kind)) return blocked("kind");
  if (!Number.isSafeInteger(row.quantity) || row.quantity < 1 || !Number.isSafeInteger(row.total) || row.total < 1 || typeof row.assetKey !== "string" || !row.assetKey.trim()) return blocked("invalid");
  if (row.source === "manual") return {status:"personal-only",credit:false,price:null};
  const eventTime = typeof row.occurredAt === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(row.occurredAt) ? Date.parse(row.occurredAt) : NaN;
  if (!Number.isFinite(eventTime)) return {status:"pending-time",credit:false,price:null};
  if (!row.evidenceKey || typeof row.evidenceKey !== "string") return {status:"pending-evidence",credit:false,price:null};
  if (existingKeys.includes(row.evidenceKey)) return {status:"duplicate-review",credit:false,price:null};
  if (policy.trustedReview !== true) return {status:"pending-review",credit:false,price:null};
  const completed = ["purchase","sale"].includes(row.kind);
  const priceEligible = completed || row.kind === "listing";
  const credit = completed && Number.isFinite(policy.windowStart) && Number.isFinite(policy.windowEnd) && eventTime >= policy.windowStart && eventTime < policy.windowEnd;
  const price = priceEligible && policy.priceConsent === true && policy.publicPricePermission === true
    ? {assetKey:row.assetKey,quantity:row.quantity,total:row.total,observedAt:new Date(eventTime).toISOString(),type:completed?"completed":"asking"} : null;
  return {status:"reviewed",credit,price};
}

function runTests(evaluate) {
  const row={characterScope:"synthetic-A",source:"screenshot",kind:"sale",quantity:2,total:200,assetKey:"synthetic-item",occurredAt:"2026-12-02T01:00:00Z",importedAt:"2026-12-03T01:00:00Z",evidenceKey:"synthetic-1",counterparty:"never-publish",appOpen:false};
  const p={characterScope:"synthetic-A",windowStart:Date.parse("2026-12-01T00:00:00Z"),windowEnd:Date.parse("2026-12-03T00:00:00Z"),trustedReview:true,priceConsent:true,publicPricePermission:true};
  const cases=[
    ["offline sale uses occurrence not import",evaluate(row,p).credit===true],
    ["manual remains personal",evaluate({...row,source:"manual"},p).status==="personal-only"],
    ["screenshot cannot self-verify",evaluate(row,{...p,trustedReview:false}).status==="pending-review"],
    ["unapproved live blocked",evaluate({...row,source:"live"},p).status==="blocked"],
    ["unapproved persistent file blocked",evaluate({...row,source:"persistent-log"},p).status==="blocked"],
    ["approved offline import",evaluate({...row,source:"persistent-log"},{...p,approvedLogAccess:true}).credit===true],
    ["reimport duplicate",evaluate(row,p,["synthetic-1"]).status==="duplicate-review"],
    ["unknown time zone pending",evaluate({...row,occurredAt:"2026-12-02T01:00:00"},p).status==="pending-time"],
    ["exclusive period boundary",evaluate({...row,occurredAt:"2026-12-03T00:00:00Z"},p).credit===false],
    ["profile mismatch blocked",evaluate({...row,characterScope:"synthetic-B"},p).status==="blocked"],
    ["listing is not sale",evaluate({...row,kind:"listing"},p).credit===false && evaluate({...row,kind:"listing"},p).price.type==="asking"],
    ["cancellation not sale",evaluate({...row,kind:"cancel"},p).credit===false && evaluate({...row,kind:"cancel"},p).price===null],
    ["collection not second sale",evaluate({...row,kind:"collect"},p).credit===false && evaluate({...row,kind:"collect"},p).price===null],
    ["transfer not purchase",evaluate({...row,kind:"transfer"},p).credit===false],
    ["opt out preserves eligible credit",evaluate(row,{...p,priceConsent:false}).credit===true && evaluate(row,{...p,priceConsent:false}).price===null],
    ["no public permission means no price export",evaluate(row,{...p,publicPricePermission:false}).price===null],
    ["price projection excludes private fields",Object.keys(evaluate(row,p).price).sort().join(",")==="assetKey,observedAt,quantity,total,type"],
    ["invalid quantity rejected",evaluate({...row,quantity:0},p).status==="blocked"],
    ["missing evidence pending",evaluate({...row,evidenceKey:""},p).status==="pending-evidence"]
  ];
  for (const [name,ok] of cases) if(!ok) throw new Error(name);
  return cases.length;
}

console.log('GTL evidence contract: '+runTests(evaluate)+' checks passed');
