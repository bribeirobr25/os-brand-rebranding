// Optional maintainer-only mutation checks; no external actions. Run with Node.
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("./beta2.mjs", import.meta.url), "utf8");
const mutations = [
  [
    "M01",
    "Ignore canonical-source accessibility",
    "if(r.accessible!==true||r.verified!==true||!validVersion(r.version)||r.effective!==undefined&&r.effective!==true)",
    "if(r.verified!==true||!validVersion(r.version)||r.effective!==undefined&&r.effective!==true)"
  ],
  [
    "M02",
    "Allow stale evidence",
    "||e.fresh!==true||e.withdrawn!==false",
    "||e.withdrawn!==false"
  ],
  [
    "M03",
    "Ignore withdrawn evidence",
    "||e.fresh!==true||e.withdrawn!==false",
    "||e.fresh!==true"
  ],
  [
    "M04",
    "Accept self-review as independent",
    "return need.independent===false||need.independent===true&&e.independent===true;",
    "return true;"
  ],
  [
    "M05",
    "Ignore integration readback",
    "if(!c.integrated||!c.readback)",
    "if(!c.integrated)"
  ],
  [
    "M06",
    "Skip grant recipient access check",
    ",a.recipientAllowed,a.capable",
    ",a.capable"
  ],
  [
    "M07",
    "Skip separate context in independent review",
    "&&a.separateContext===true&&a.accessToEvidence===true",
    "&&a.accessToEvidence===true"
  ],
  [
    "M08",
    "Skip reviewer competence check",
    "&&a.accessToEvidence===true&&a.competent===true?",
    "&&a.accessToEvidence===true?"
  ],
  [
    "M09",
    "Skip reconciliation when overlapping edits",
    "if(a.overlapConflict)return \"reconcile\";",
    "if(false)return \"reconcile\";"
  ],
  [
    "M10",
    "Ignore early feasibility cost authorization",
    "&&(d.costBearing===false||d.costBearing===true&&d.costAuthorized===true)?",
    "?"
  ],
  [
    "M11",
    "Ignore implementation cost authorization",
    "if(d.costBearing!==false&&!(d.costBearing===true&&d.costAuthorized===true))return \"hold\";",
    "if(false)return \"hold\";"
  ],
  [
    "M12",
    "Ignore target in digital verification",
    "&&e.target===claim.target",
    ""
  ],
  [
    "M13",
    "Ignore environment in digital verification",
    "&&e.environment===claim.environment",
    ""
  ],
  [
    "M14",
    "Ignore mandatory shared blockers",
    "&&s.sharedBlock===false&&s.scopeBlock===false",
    "&&s.scopeBlock===false"
  ],
  [
    "M15",
    "Ignore scoped mandatory blocker",
    "&&s.sharedBlock===false&&s.scopeBlock===false",
    "&&s.sharedBlock===false"
  ],
  [
    "M16",
    "Ignore accuracy of release claims",
    "||s.exact!==true||s.claimsAccurate!==true",
    "||s.exact!==true"
  ],
  [
    "M17",
    "Ignore release scope exactness",
    "||s.exact!==true||s.claimsAccurate!==true",
    "||s.claimsAccurate!==true"
  ],
  [
    "M18",
    "Ignore evidence verification for discovery",
    "&&e.verified===true&&e.stage",
    "&&e.stage"
  ],
  [
    "M19",
    "Ignore discovery channel identity",
    "&&e.channel===q.channel",
    ""
  ],
  [
    "M20",
    "Ignore discovery observation",
    "&&e.observed===true&&e.verified===true&&e.stage",
    "&&e.verified===true&&e.stage"
  ],
  [
    "M21",
    "Allow incident action without capability",
    "if(!o.scope||!o.authority||!o.capable)return \"hold\";",
    "if(!o.scope||!o.authority)return \"hold\";"
  ],
  [
    "M22",
    "Ignore actual operating evidence",
    "o.operating&&o.actualEvidence?",
    "o.operating?"
  ],
  [
    "M23",
    "Ignore migration conflict",
    "x.authorized!==true||x.confirmedBase!==true||x.conflict!==false||",
    "x.authorized!==true||x.confirmedBase!==true||"
  ],
  [
    "M24",
    "Ignore private-transfer authority",
    "||a.privateTransfer&&a.transferAuthorized!==true",
    ""
  ],
  [
    "M25",
    "Ignore release event exact evidence",
    "event&&event.observed===true&&event.evidenceExact===true&&event.key",
    "event&&event.observed===true&&event.key"
  ],
  [
    "M26",
    "Ignore current release validity",
    "s.level!==\"L1\"&&s.current===true&&releaseConditions(s)",
    "s.level!==\"L1\"&&releaseConditions(s)"
  ],
  [
    "M27",
    "Ignore prior outcome in discovery",
    "a.kind===\"submit\"&&effectEligible(a)",
    "a.kind===\"submit\""
  ],
  [
    "M28",
    "Remove requirement for observed actual release before promoting existing resource",
    "const existingResource=x.observed&&x.exactEvent&&ev.key===scopeKey(intended);",
    "const existingResource=true;"
  ],
  [
    "M29",
    "Ignore separate promotion authority",
    "actionAuthorized:x.discoveryAuthority,ready:",
    "actionAuthorized:x.actionAuthority,ready:"
  ],
  [
    "M30",
    "Drop transitive closure",
    "while(progress){progress=false;for(const x of records)",
    "while(false){progress=false;for(const x of records)"
  ],
  [
    "M31",
    "Permit retry without verified prior effect",
    "return [\"none\",\"verified-no-effect\"].includes(a.priorOutcome)",
    "return true"
  ],
  [
    "M32",
    "Ignore conflicting concurrent attempt",
    "&&(a.inFlight===undefined||a.inFlight===false)",
    ""
  ],
  [
    "M33",
    "Ignore mismatched prior effect evidence",
    "&&(a.effectMatch===undefined||a.effectMatch===true)",
    ""
  ],
  [
    "M34",
    "Ignore independent effect identity in partial batch",
    "if(separable!==true||",
    "if("
  ],
  [
    "M35",
    "Ignore current budget in partial recovery",
    "&&x.budgetAdequate===true",
    ""
  ],
  [
    "M36",
    "Let observed event substitute for current required concept evidence",
    "(!x.digital||x.concept===true||x.conceptRequired===false)",
    "(!x.digital||x.concept===true||x.conceptRequired===false||x.observed)"
  ],
  [
    "M37",
    "Conflate readiness with current permission",
    "const technicalReady=x.ready===true&&",
    "const technicalReady=x.actionAuthority===true&&x.ready===true&&"
  ],
  [
    "M38",
    "Reconstruct historical claims from current assessment",
    "{...x.historicalSnapshot,authorization:x.historicalAuthorized",
    "{...intended,authorization:x.historicalAuthorized"
  ],
  [
    "M39",
    "Treat missing historical scope evidence as known failure",
    "knownHistoricalViolation(h)?",
    "!scopeFits(h)||knownHistoricalViolation(h)?"
  ],
  [
    "M40",
    "Accept unverified historical amendment",
    "amendment.evidenceVerified===true&&amendment.historicalFacts===true",
    "amendment.historicalFacts===true"
  ],
  [
    "M41",
    "Skip initial publication outcome check",
    "&&!x.observed&&effectEligible({priorOutcome:x.priorOutcome})",
    ""
  ],
  [
    "M42",
    "Repeat already adopted methodology without repair",
    "if(x.target===s.method&&x.repair!==true)return {status:x.checkpointExact===true?\"no-op\":\"reconcile\",state:copy(s)};",
    ""
  ],
  [
    "M43",
    "Treat uncertain integration as confirmed",
    "if([\"unknown\",\"partial\"].includes(x.integration)||x.readback===false&&x.integration!==\"manual-confirmed\")return {status:\"reconcile\",state:copy(s)};",
    ""
  ],
  [
    "M44",
    "Accept unverified checkpoint",
    "||x.checkpointExact!==true)return {status:\"reconcile\",state:copy(s)};",
    " )return {status:\"reconcile\",state:copy(s)};"
  ],
  [
    "M45",
    "Repair without explicit authorization",
    "if(x.repair===true&&x.repairAuthorized!==true)return {status:\"hold\",state:copy(s)};",
    ""
  ],
  [
    "M46",
    "Allow duplicate required identities to omit a requirement",
    "||new Set(ids).size!==ids.length",
    ""
  ],
  [
    "M47",
    "Treat absent target as matching evidence",
    "||!validId(e.target)||!validVersion(e.targetVersion)",
    "||!validVersion(e.targetVersion)"
  ],
  [
    "M48",
    "Treat textual false as review verification",
    "if(r.verdict!==\"pass\"||!r.evidence||r.exact!==true)",
    "if(r.verdict!==\"pass\"||!r.evidence||!r.exact)"
  ],
  [
    "M49",
    "Accept textual false as reviewer competence",
    "&&a.competent===true?",
    "&&a.competent?"
  ],
  [
    "M50",
    "No-op without confirmed checkpoint",
    "status:x.checkpointExact===true?\"no-op\":\"reconcile\"",
    "status:\"no-op\""
  ],
  [
    "M51",
    "Textual false grants deployment authority",
    "return d.deploymentAuthorized===true&&d.readiness===true",
    "return d.deploymentAuthorized&&d.readiness===true"
  ],
  [
    "M52",
    "Ignore contradictory effective negative authority",
    "if(hits.length&&scoped.some(r=>(r.requirementId||\"single\")===id&&[\"revoked\",\"rejected\",\"superseded\"].includes(r.status)&&!nonGoverning(r)))return {result:\"hold\",reason:\"conflict\"};",
    ""
  ],
  [
    "M53",
    "Treat verified non-governing alternatives as effective negatives",
    "&&[\"revoked\",\"rejected\",\"superseded\"].includes(r.status)&&!nonGoverning(r)",
    "&&[\"revoked\",\"rejected\",\"superseded\"].includes(r.status)"
  ],
  [
    "M54",
    "Ignore requirement scope of negative decision",
    "r=>(r.requirementId||\"single\")===id&&[\"revoked\"",
    "r=>[\"revoked\""
  ],
  [
    "M55",
    "Unverified non-governing classification clears contradiction",
    "r.effective===false&&r.verified===true&&r.accessible===true",
    "r.effective===false"
  ],
  [
    "M56",
    "Ignore completeness of applicable approved requirements",
    "if(!ids.length||selected.length!==relevant.length)",
    "if(!ids.length)"
  ],
  [
    "M57",
    "Treat proposals as negative authority",
    "[\"revoked\",\"rejected\",\"superseded\"].includes(r.status)",
    "[\"revoked\",\"rejected\",\"superseded\",\"proposed\"].includes(r.status)"
  ],
  [
    "M58",
    "Overwrite prior gate reviews",
    "const byGate=new Map((s.currentGateReview||[]).map(g=>[gateKey(g),copy(g)]));",
    "const byGate=new Map();"
  ],
  [
    "M59",
    "Drop prior non-gate obligations",
    "[...(s.currentReview||[]),...newImpact]",
    "[...newImpact]"
  ],
  [
    "M60",
    "Downgrade existing current blocker",
    "else if(existing.disposition!==\"blocked\"&&next.disposition===\"blocked\")",
    "else "
  ],
  [
    "M61",
    "Merge distinct versions and intended uses",
    "[g.id,g.scope,g.version??null,g.use??null]",
    "[g.id,g.scope]"
  ],
  [
    "M62",
    "Treat missing prior review projection as resolved",
    "if(!reviewBaseValid(s)||x.baseVersion!==undefined&&x.baseVersion!==s.stateVersion)",
    "if(x.baseVersion!==undefined&&x.baseVersion!==s.stateVersion)"
  ],
  [
    "M63",
    "Repropagate prior unresolved impact on every migration",
    "const newImpact=impacted(x.dependencies,x.changed);",
    "const newImpact=impacted(x.dependencies,[...(s.currentReview||[]),...x.changed]);"
  ],
  [
    "M64",
    "Ignore current gate dispositions and retirement",
    "const gates=s.currentGates===undefined?s.gates:s.currentGates;",
    "const gates=s.gates;"
  ],
  [
    "M65",
    "Ignore stale candidate base",
    "||x.baseVersion!==undefined&&x.baseVersion!==s.stateVersion",
    ""
  ],
  [
    "M66",
    "Recreate all historical reviews including already resolved work",
    "gates.filter(g=>newImpact.includes(gateDependency(g)))",
    "gates"
  ],
  [
    "M67",
    "Fail to preserve legitimate resolved obligations without re-opening",
    "const currentReview=[...new Set([...(s.currentReview||[]),...newImpact])].sort();",
    "const currentReview=[...new Set([...(s.currentReview||[]),...newImpact,\"identity\"])].sort();"
  ]
];
function run(s){let out;const process={exitCode:0};new Function("console","process",s)({log:v=>out=JSON.parse(v)},process);return {out,exit:process.exitCode}}
function mutate(s){return mutations.map(([id,objective,n,r])=>{if(!s.includes(n))return {id,objective,status:"not-applied"};try{const q=run(s.replace(n,r));return {id,objective,status:q.exit&&q.out.failures.length?"detected":"survived"}}catch(e){return {id,objective,status:"invalid",error:e.name}}})}
const baseline = run(source);
const results = mutate(source);
console.log(JSON.stringify({baseline:baseline.out.passed,detected:results.filter(x=>x.status==="detected").length,total:results.length,results},null,2));
if (baseline.exit || results.some(x=>x.status!=="detected")) process.exitCode=1;
