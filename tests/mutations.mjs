// Optional maintainer-only mutation checks; no external actions. Run with Node.
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("./beta2.mjs", import.meta.url), "utf8");
const mutations = [
  [
    "M01",
    "Ignore canonical-source accessibility",
    "if(r.accessible!==true||r.verified!==true)",
    "if(r.verified!==true)"
  ],
  [
    "M02",
    "Allow stale evidence",
    "||!e.fresh||e.withdrawn",
    "||e.withdrawn"
  ],
  [
    "M03",
    "Ignore withdrawn evidence",
    "||!e.fresh||e.withdrawn",
    "||!e.fresh"
  ],
  [
    "M04",
    "Accept self-review as independent",
    "return !need.independent||e.independent===true;",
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
    "&&a.separateContext&&a.accessToEvidence",
    "&&a.accessToEvidence"
  ],
  [
    "M08",
    "Skip reviewer competence check",
    "&&a.accessToEvidence&&a.competent?",
    "&&a.accessToEvidence?"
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
    "&&(!d.costBearing||d.costAuthorized)?",
    "?"
  ],
  [
    "M11",
    "Ignore implementation cost authorization",
    "if(d.costBearing&&!d.costAuthorized)return \"hold\";",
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
    "if(x.target===s.method&&x.repair!==true)return {status:\"no-op\",state:copy(s)};",
    ""
  ],
  [
    "M43",
    "Treat uncertain integration as confirmed",
    "if([\"unknown\",\"partial\"].includes(x.integration)||x.readback===false)return {status:\"reconcile\",state:copy(s)};",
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
  ]
];
function run(s){let out;const process={exitCode:0};new Function("console","process",s)({log:v=>out=JSON.parse(v)},process);return {out,exit:process.exitCode}}
function mutate(s){return mutations.map(([id,objective,n,r])=>{if(!s.includes(n))return {id,objective,status:"not-applied"};try{const q=run(s.replace(n,r));return {id,objective,status:q.exit&&q.out.failures.length?"detected":"survived"}}catch(e){return {id,objective,status:"invalid",error:e.name}}})}
const baseline = run(source);
const results = mutate(source);
console.log(JSON.stringify({baseline:baseline.out.passed,detected:results.filter(x=>x.status==="detected").length,total:results.length,results},null,2));
if (baseline.exit || results.some(x=>x.status!=="detected")) process.exitCode=1;
