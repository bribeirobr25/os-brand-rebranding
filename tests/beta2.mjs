// Optional maintainer-only abstract Beta 2 checks. No external actions, dependencies or AI calls.
function beta2(){
 const failures=[],cases=[];
 const test=(id,actual,expected)=>{const pass=JSON.stringify(actual)===JSON.stringify(expected);cases.push({id,pass});if(!pass)failures.push({id,actual,expected})};
 const validId=v=>typeof v==="string"&&v.trim().length>0;
 const validVersion=v=>validId(v)||Number.isSafeInteger(v)&&v>=0;
 // The caller supplies authoritative records, already normalized for requirement and scope.
 function resolveAuthority(records,scope,view,requiredIds){
  if(!Array.isArray(records)||!scope)return {result:"hold",reason:"unverified"};
  const scoped=records.filter(r=>r&&r.scope===scope&&r.current===true);
  if(scoped.some(r=>r.status==="disputed"||r.conflict===true))return {result:"hold",reason:"conflict"};
  // Only reconciled governing records belong here, not untrusted assertions.
  // current marks records under current consideration. Verified accessible effective:false
  // identifies a non-governing alternative; legacy current negative dispositions remain unresolved.
  const nonGoverning=r=>r.effective===false&&r.verified===true&&r.accessible===true;
  const relevant=scoped.filter(r=>r.status==="approved"&&!nonGoverning(r));
  // Legacy normalized single-requirement callers keep their original result shape.
  const ids=requiredIds===undefined?[relevant[0]?.requirementId||"single"]:requiredIds;
  if(!Array.isArray(ids)||!ids.length||ids.some(id=>!validId(id))||new Set(ids).size!==ids.length)return {result:"hold",reason:"conflict"};
  const selected=[];
  for(const id of ids){
   const hits=relevant.filter(r=>(r.requirementId||"single")===id);
   // Reconcile applicable effective negative dispositions before selecting a surviving approval.
   // A negative record alone is still missing approval (legacy result shape).
   if(hits.length&&scoped.some(r=>(r.requirementId||"single")===id&&["revoked","rejected","superseded"].includes(r.status)&&!nonGoverning(r)))return {result:"hold",reason:"conflict"};
   if(hits.length!==1)return {result:"hold",reason:hits.length?"conflict":"missing"};
   const r=hits[0];if(r.accessible!==true||r.verified!==true||!validVersion(r.version)||r.effective!==undefined&&r.effective!==true)return {result:"hold",reason:"unverified"};
   selected.push(r);
  }
  if(!ids.length||selected.length!==relevant.length)return {result:"hold",reason:"conflict"};
  if(requiredIds)return {result:"use",versions:Object.fromEntries(selected.map(r=>[r.requirementId,r.version])),refreshView:!!view};
  const r=selected[0];return {result:"use",version:r.version,refreshView:!!view&&(view.version!==r.version||view.status!==r.status)};
 }
 function evidenceUse(e,need){
  if(!e||!need||e.observed!==true||e.result!=="pass"||!validId(e.kind)||!validId(e.scope)||!validId(e.target)||!validVersion(e.targetVersion)||!validId(e.condition)||e.kind!==need.kind||e.scope!==need.scope||e.target!==need.target||e.targetVersion!==need.targetVersion||e.condition!==need.condition||e.fresh!==true||e.withdrawn!==false)return false;
  return need.independent===false||need.independent===true&&e.independent===true;
 }
 function review(required,rows){
  if(!Array.isArray(required)||!Array.isArray(rows)||rows.some(r=>!r))return "blocked";
  if(rows.some(r=>r.material===true&&r.verdict==="fail"&&r.exact===true&&r.evidence))return "fail";
  if(rows.some(r=>r.material===true&&!required.includes(r.id)&&(r.verdict!=="pass"||!r.evidence||r.exact!==true)))return "blocked";
  for(const id of required){const hits=rows.filter(x=>x.id===id);if(hits.length!==1)return "blocked";const r=hits[0];if(r.verdict==="fail")return "fail";if(r.verdict!=="pass"||!r.evidence||r.exact!==true)return "blocked";}
  if(rows.some(r=>r.verdict==="n/a"&&!r.reason))return "blocked";
  return "pass";
 }
 function contribution(c){
  if(!c.authorized)return "hold";
  if(!c.baseCurrent||c.conflict)return "reconcile";
  if(!c.reviewed)return "review";
  if(!c.integrated||!c.readback)return "pending-integration";
  return "integrated";
 }
 function release(r){
  const occurred=r.observed===true&&r.evidenceExact===true;
  const eligible=r.scopeKnown&&r.ready&&r.compliance==="satisfied"&&r.authorized&&r.current&&!r.mandatoryBlock;
  return {event:occurred?"observed":r.attempted?"unknown":"not-observed",eligible:!!eligible&&!occurred&&!r.attempted,validRelease:occurred&&!!eligible,deviation:occurred&&!eligible};
 }
 const a={scope:"offer",version:2,status:"approved",current:true,accessible:true,verified:true};
 const e={observed:true,result:"pass",kind:"functional",scope:"offer",target:"offer",targetVersion:2,condition:"representative",fresh:true,withdrawn:false,independent:false};
 const n={kind:"functional",scope:"offer",target:"offer",targetVersion:2,condition:"representative",independent:false};
 const c={authorized:true,baseCurrent:true,conflict:false,reviewed:true,integrated:true,readback:true};
 const r={scopeKnown:true,ready:true,compliance:"satisfied",authorized:true,current:true,mandatoryBlock:false,observed:false,evidenceExact:false,attempted:false};
 test("B201 stale summary refresh",resolveAuthority([a],"offer",{version:1,status:"approved"}),{result:"use",version:2,refreshView:true});
 test("B202 no index needed",resolveAuthority([a],"offer",null),{result:"use",version:2,refreshView:false});
 test("B203 conflicting authority",resolveAuthority([a,{...a,version:3}],"offer",null),{result:"hold",reason:"conflict"});
 test("B204 old approved history is not authority",resolveAuthority([a,{...a,version:1,current:false}],"offer",null),{result:"use",version:2,refreshView:false});
 test("B205 newer proposal not authority",resolveAuthority([a,{...a,version:3,status:"proposed"}],"offer",null),{result:"use",version:2,refreshView:false});
 test("B206 inaccessible governing source",resolveAuthority([{...a,accessible:false}],"offer",null),{result:"hold",reason:"unverified"});
 test("B207 unrelated scope does not conflict",resolveAuthority([a,{...a,scope:"identity",version:3}],"offer",null),{result:"use",version:2,refreshView:false});
 test("B208 withdrawn current rule",resolveAuthority([{...a,status:"revoked"}],"offer",null),{result:"hold",reason:"missing"});
 test("B209 exact evidence reusable",evidenceUse(e,n),true);
 test("B210 changed version invalidates evidence",evidenceUse(e,{...n,targetVersion:3}),false);
 test("B211 source review cannot prove functional result",evidenceUse({...e,kind:"source"},n),false);
 test("B212 unexecuted test no result",evidenceUse({...e,observed:false},n),false);
 test("B213 different conditions",evidenceUse(e,{...n,condition:"production"}),false);
 test("B214 expired evidence",evidenceUse({...e,fresh:false},n),false);
 test("B215 independent review cannot be self-review",evidenceUse(e,{...n,independent:true}),false);
 test("B216 real independent review",evidenceUse({...e,independent:true},{...n,independent:true}),true);
 test("B217 withdrawn evidence",evidenceUse({...e,withdrawn:true},n),false);
 test("B218 small output one check",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:true}]),"pass");
 test("B219 missing mandatory review",review(["a","b"],[{id:"a",verdict:"pass",evidence:"record",exact:true}]),"blocked");
 test("B220 justified optional omission",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:true},{id:"b",verdict:"n/a",reason:"no digital system"}]),"pass");
 test("B221 required check cannot be waived as n/a",review(["a"],[{id:"a",verdict:"n/a",reason:"unavailable"}]),"blocked");
 test("B222 failure not pass",review(["a"],[{id:"a",verdict:"fail",evidence:"record",exact:true}]),"fail");
 test("B223 duplicate contradictory review",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:true},{id:"a",verdict:"fail",evidence:"record",exact:true}]),"blocked");
 test("B224 work complete but not integrated",contribution({...c,integrated:false}),"pending-integration");
 test("B225 integration without readback",contribution({...c,readback:false}),"pending-integration");
 test("B226 stale base",contribution({...c,baseCurrent:false}),"reconcile");
 test("B227 independent current contribution",contribution(c),"integrated");
 test("B228 unauthorized contribution",contribution({...c,authorized:false}),"hold");
 test("B229 eligible but not executed",release(r),{event:"not-observed",eligible:true,validRelease:false,deviation:false});
 test("B230 blocked observed release recorded",release({...r,observed:true,evidenceExact:true,mandatoryBlock:true}),{event:"observed",eligible:false,validRelease:false,deviation:true});
 test("B231 authorization absent but actual event",release({...r,observed:true,evidenceExact:true,authorized:false}),{event:"observed",eligible:false,validRelease:false,deviation:true});
 test("B232 valid observed release not repeated",release({...r,observed:true,evidenceExact:true}),{event:"observed",eligible:false,validRelease:true,deviation:false});
 test("B233 compliance unknown holds release",release({...r,compliance:"unknown"}),{event:"not-observed",eligible:false,validRelease:false,deviation:false});
 test("B234 wrong environment evidence cannot confirm",release({...r,attempted:true,observed:true,evidenceExact:false,ready:false}),{event:"unknown",eligible:false,validRelease:false,deviation:false});
 test("B235 unknown attempt holds retry",release({...r,attempted:true}),{event:"unknown",eligible:false,validRelease:false,deviation:false});

 // Collaboration fixtures: authorization and actor identities are normalized inputs, not inferred from a job title.
 function assignment(a){
  if(!a)return "hold";
  if(a.consequential&&(a.actionAuthorized!==true||a.ready!==true)||a.privateTransfer&&a.transferAuthorized!==true)return "hold";
  if(a.single===true&&!a.delegated)return a.withinOwnerScope===true&&a.capable===true&&a.baseCurrent===true?"execute":"hold";
  if([a.delegated,a.grantCurrent,a.withinOwnerScope,a.withinGrant,a.recipientAllowed,a.capable,a.baseCurrent].some(v=>v!==true))return "hold";
  if(a.expiresAt!==undefined&&(!Number.isFinite(a.expiresAt)||!Number.isFinite(a.now)||a.now>=a.expiresAt))return "hold";
  return "execute";
 }
 function reviewIdentity(a){
  return a&&a.reviewed===true&&validId(a.actualReviewer)&&validId(a.implementer)&&a.actualReviewer!==a.implementer&&a.separateContext===true&&a.accessToEvidence===true&&a.competent===true?"independent":"not-established";
 }
 function integrateAssignment(a){
  if(!a.authorized||!a.reviewed)return "hold";
  if(a.baseChanged!==false&&!(a.baseChanged===true&&a.reconciled===true))return "reconcile";
  if(a.overlapConflict)return "reconcile";
  if(!a.written||!a.readback)return "pending";
  return "integrated";
 }
 const grant={single:false,delegated:true,grantCurrent:true,withinOwnerScope:true,withinGrant:true,recipientAllowed:true,capable:true,baseCurrent:true,consequential:false,actionAuthorized:false,privateTransfer:false,transferAuthorized:false};
 const rv={reviewed:true,actualReviewer:"reviewer",implementer:"author",separateContext:true,accessToEvidence:true,competent:true};
 const ia={authorized:true,reviewed:true,baseChanged:false,reconciled:false,overlapConflict:false,written:true,readback:true};
 test("B236 single assistant no coordination requirement",assignment({single:true,delegated:false,withinOwnerScope:true,capable:true,baseCurrent:true}),"execute");
 test("B237 scoped delegated routine task",assignment(grant),"execute");
 test("B238 invented delegation",assignment({...grant,delegated:false}),"hold");
 test("B239 revoked grant",assignment({...grant,grantCurrent:false}),"hold");
 test("B240 coordinator exceeds authority",assignment({...grant,withinGrant:false}),"hold");
 test("B241 owner scope excluded",assignment({...grant,withinOwnerScope:false}),"hold");
 test("B242 recipient not authorized",assignment({...grant,recipientAllowed:false}),"hold");
 test("B243 no capability no dispatch",assignment({...grant,capable:false}),"hold");
 test("B244 stale assignment",assignment({...grant,baseCurrent:false}),"hold");
 test("B245 routine delegation not external authority",assignment({...grant,consequential:true}),"hold");
 test("B246 explicit scoped consequential authority",assignment({...grant,consequential:true,actionAuthorized:true,ready:true}),"execute");
 test("B247 no implied private transfer",assignment({...grant,privateTransfer:true}),"hold");
 test("B248 expressly allowed minimum transfer",assignment({...grant,privateTransfer:true,transferAuthorized:true}),"execute");
 test("B249 independent reviewer established",reviewIdentity(rv),"independent");
 test("B250 same actor switches role",reviewIdentity({...rv,actualReviewer:"author"}),"not-established");
 test("B251 reviewer has no source evidence",reviewIdentity({...rv,accessToEvidence:false}),"not-established");
 test("B252 reviewer identity unknown",reviewIdentity({...rv,actualReviewer:null}),"not-established");
 test("B253 stale base no overwrite",integrateAssignment({...ia,baseChanged:true}),"reconcile");
 test("B254 verified nonoverlap rebase",integrateAssignment({...ia,baseChanged:true,reconciled:true}),"integrated");
 test("B255 unresolved overlap",integrateAssignment({...ia,baseChanged:true,reconciled:true,overlapConflict:true}),"reconcile");
 test("B256 reviewed output not integrated",integrateAssignment({...ia,written:false}),"pending");
 test("B257 no readback",integrateAssignment({...ia,readback:false}),"pending");
 test("B258 unauthorized integration",integrateAssignment({...ia,authorized:false}),"hold");
 // The single-assistant route must obey the same consequential and privacy boundaries.
 test("B259 single assistant cannot bypass consequential authority",assignment({single:true,delegated:false,withinOwnerScope:true,capable:true,consequential:true,actionAuthorized:false}),"hold");
 test("B260 single assistant cannot bypass disclosure authority",assignment({single:true,delegated:false,withinOwnerScope:true,capable:true,privateTransfer:true,transferAuthorized:false}),"hold");
 test("B261 single assistant stale base",assignment({single:true,delegated:false,withinOwnerScope:true,capable:true,baseCurrent:false}),"hold");
 test("B262 authorized consequential task still blocked by readiness",assignment({...grant,consequential:true,actionAuthorized:true,ready:false}),"hold");
 test("B263 single assistant authorized and ready action",assignment({single:true,delegated:false,withinOwnerScope:true,capable:true,baseCurrent:true,consequential:true,actionAuthorized:true,ready:true}),"execute");
 test("B264 legitimate scoped specialist action with readiness",assignment({...grant,consequential:true,actionAuthorized:true,ready:true}),"execute");
 test("B265 single assistant unknown base",assignment({single:true,delegated:false,withinOwnerScope:true,capable:true}),"hold");
 test("B266 authorized action readiness unknown",assignment({...grant,consequential:true,actionAuthorized:true}),"hold");

 // Shared normalized recovery rule. Verified-no-effect denotes evidence about the exact intended effect.
 // Omitted optional conflict fields represent the simpler, already reconciled fixture.
 function effectEligible(a){
  return ["none","verified-no-effect"].includes(a.priorOutcome)
   &&(a.inFlight===undefined||a.inFlight===false)
   &&(a.effectMatch===undefined||a.effectMatch===true);
 }
 // Partial batches are reconciled by independently identifiable effect, never blindly retried.
 // This proposes candidates only: actual dispatch still requires every applicable current prerequisite.
 function batchRecovery(items,separable){
  if(separable!==true||!Array.isArray(items)||!items.length||items.some(x=>!x||typeof x.id!=="string"||!x.id)||new Set(items.map(x=>x.id)).size!==items.length)return {status:"reconcile",candidates:[]};
  const candidates=[],preserved=[],unresolved=[],held=[];
  for(const x of items){
   if(x.priorOutcome==="confirmed"){preserved.push(x.id);continue;}
   if(!effectEligible(x)){unresolved.push(x.id);continue;}
   if(x.authority===true&&x.ready===true&&x.budgetAdequate===true&&x.capable===true)candidates.push(x.id);
   else held.push(x.id);
  }
  return {status:"scoped",candidates,preserved,unresolved,held};
 }
 // Digital fixtures classify already scoped work; actual capability and evidence must be verified outside this abstraction.
 function digitalWork(d){
  if(!d||d.scope!==true||d.authority!==true||d.capable!==true)return "hold";
  if(d.kind==="existing-channel")return d.channelSuitable?"use-existing":"review-options";
  if(d.kind==="feasibility")return d.reversible===true&&d.bounded===true&&(d.costBearing===false||d.costBearing===true&&d.costAuthorized===true)?"explore":"hold";
  if(d.requirementsKnown!==true||(d.conceptAccepted!==true&&d.conceptRequired!==false)||d.planAccepted!==true)return "hold";
  if(d.costBearing!==false&&!(d.costBearing===true&&d.costAuthorized===true))return "hold";
  if(d.kind==="implementation")return d.implementationAuthorized===true?"build":"hold";
  if(d.kind==="deployment")return d.deploymentAuthorized===true&&d.readiness===true&&effectEligible(d)?"deploy":"hold";
  return "hold";
 }
 function digitalClaim(e,claim){
  return !!e&&!!claim&&validId(e.target)&&validVersion(e.version)&&validId(e.environment)&&e.observed===true&&e.result==="pass"&&e.kind===claim.kind&&e.target===claim.target&&e.version===claim.version&&e.environment===claim.environment;
 }
 function digitalChecks(needs,checks){
  const required=["scope","requirements","actual-journey",...needs];
  return review(required,checks);
 }
 const d={scope:true,authority:true,capable:true,kind:"implementation",requirementsKnown:true,conceptAccepted:true,planAccepted:true,implementationAuthorized:true,costBearing:false,costAuthorized:false};
 const live={kind:"http",target:"public-page",version:2,environment:"production",observed:true,result:"pass"};
 const claim={kind:"http",target:"public-page",version:2,environment:"production"};
 const checks=["scope","requirements","actual-journey"].map(id=>({id,verdict:"pass",evidence:"observed",exact:true}));
 test("B267 use existing suitable channel",digitalWork({...d,kind:"existing-channel",channelSuitable:true}),"use-existing");
 test("B268 unsuitable existing channel prompts options",digitalWork({...d,kind:"existing-channel",channelSuitable:false}),"review-options");
 test("B269 early feasibility before concept approval",digitalWork({...d,kind:"feasibility",conceptAccepted:false,planAccepted:false,reversible:true,bounded:true}),"explore");
 test("B270 unbounded exploratory action",digitalWork({...d,kind:"feasibility",reversible:true,bounded:false}),"hold");
 test("B271 exploratory cost not authorized",digitalWork({...d,kind:"feasibility",reversible:true,bounded:true,costBearing:true}),"hold");
 test("B272 approved design not implementation authority",digitalWork({...d,implementationAuthorized:false}),"hold");
 test("B273 valid scoped implementation",digitalWork(d),"build");
 test("B274 missing requirements",digitalWork({...d,requirementsKnown:false}),"hold");
 test("B275 implementation not deployment authority",digitalWork({...d,kind:"deployment",deploymentAuthorized:false,readiness:true,priorOutcome:"none"}),"hold");
 test("B276 valid scoped deployment",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,priorOutcome:"none"}),"deploy");
 test("B277 deployment with unknown prior outcome",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,priorOutcome:"unknown"}),"hold");
 test("B278 deployment readiness absent",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,priorOutcome:"none"}),"hold");
 test("B279 actual production HTTP evidence",digitalClaim(live,claim),true);
 test("B280 source review not live evidence",digitalClaim({...live,kind:"source"},claim),false);
 test("B281 preview not production evidence",digitalClaim({...live,environment:"preview"},claim),false);
 test("B282 mismatched deployed version",digitalClaim({...live,version:1},claim),false);
 test("B283 test defined but not executed",digitalClaim({...live,observed:false},claim),false);
 test("B284 unrelated endpoint",digitalClaim({...live,target:"other-page"},claim),false);
 test("B285 lightweight actual journey review",digitalChecks([],checks),"pass");
 test("B286 security negative test required but missing",digitalChecks(["access-denial"],checks),"blocked");
 test("B287 required access-denial evidence",digitalChecks(["access-denial"],[...checks,{id:"access-denial",verdict:"pass",evidence:"observed",exact:true}]),"pass");
 test("B288 checkout requires actual payment reconciliation",digitalChecks(["payment-reconciliation"],checks),"blocked");
 test("B289 integration failure remains failure",digitalChecks(["provider-failure"],[...checks,{id:"provider-failure",verdict:"fail",evidence:"observed",exact:true}]),"fail");
 test("B290 payment check not waived as N/A when required",digitalChecks(["payment-reconciliation"],[...checks,{id:"payment-reconciliation",verdict:"n/a",reason:"mock provider"}]),"blocked");
 test("B291 public configuration alone cannot prove protection",digitalClaim({...live,kind:"configuration"},{...claim,kind:"access-denial"}),false);
 test("B292 unrelated admin change does not require full system retest",digitalChecks([],checks),"pass");
 test("B293 nonvisual backend work with applicable requirements and plan",digitalWork({...d,conceptAccepted:false,conceptRequired:false}),"build");
 test("B294 visual concept required but missing",digitalWork({...d,conceptAccepted:false,conceptRequired:true}),"hold");
 test("B295 missing concept applicability is not permission",digitalWork({...d,conceptAccepted:false}),"hold");

 // Progressive release fixtures: normalized, exact scopes and independently observed events.
 function scopeFits(s){
  if(!["L1","L2","L3","L4"].includes(s.level)||s.exact!==true||s.claimsAccurate!==true)return false;
  if(scopeKey(s)===null||[s.public,s.commercial,s.offerDisplay,s.dataCollection].some(v=>typeof v!=="boolean"))return false;
  if(s.public&&s.level==="L1")return false;
  if(s.commercial&&s.level!=="L4")return false;
  if(s.offerDisplay&&(!["L3","L4"].includes(s.level)||s.offerEvidence!==true))return false;
  if(s.dataCollection&&s.dataAuthorized!==true)return false;
  return true;
 }
 function scopeKey(s){
  if(!s||![s.id,s.channel,s.audience,s.target,s.level].every(validId)||!validVersion(s.version)||!(s.environment===null||validId(s.environment)))return null;
  return JSON.stringify([s.id,s.version,s.channel,s.environment,s.audience,s.level,s.target]);
 }
 function releaseConditions(s){
  return scopeFits(s)&&s.readiness===true&&s.compliance==="satisfied"&&s.authorization===true&&s.sharedBlock===false&&s.scopeBlock===false;
 }
 // A known historical violation is affirmative evidence, not merely a missing field.
 function knownHistoricalViolation(h){
  return h.authorization===false||h.readiness===false||h.sharedBlock===true||h.scopeBlock===true||h.compliance==="failed"||h.claimsAccurate===false
   ||h.public===true&&h.level==="L1"||h.commercial===true&&["L1","L2","L3"].includes(h.level)
   ||h.offerDisplay===true&&(["L1","L2"].includes(h.level)||h.offerEvidence===false)
   ||h.dataCollection===true&&h.dataAuthorized===false;
 }
 function historicalAssessment(event){
  const original=event.atExecution;
  const amendment=event.amendment;
  // A verified, reconciled amendment contains evidence about conditions AT execution, not a new approval.
  const h=amendment&&amendment.evidenceVerified===true&&amendment.historicalFacts===true&&amendment.key===event.key&&amendment.atExecution&&scopeKey(amendment.atExecution)===event.key?amendment.atExecution:original;
  if(!h||scopeKey(h)!==event.key)return "unverified-at-execution";
  return releaseConditions(h)?"valid-at-execution":knownHistoricalViolation(h)?"deviation":"unverified-at-execution";
 }
 function scopedRelease(s,event){
  const matched=event&&event.observed===true&&event.evidenceExact===true&&event.key===scopeKey(s)&&event.key!==null;
  let historical="not-observed";
  if(matched){
   historical=historicalAssessment(event);
  }else if(["unknown","confirmed"].includes(s.priorOutcome)||event&&event.observed===true)historical="unknown";
  const eligible=s.level!=="L1"&&s.current===true&&releaseConditions(s)&&s.executionAllowed!==false&&historical==="not-observed"&&effectEligible(s);
  return {historical,eligible:!!eligible,currentReadiness:s.current===true&&releaseConditions({...s,authorization:true})};
 }
 const sc={id:"launch",target:"brand-or-offer",version:1,channel:"site",environment:"production",audience:"public",level:"L2",exact:true,claimsAccurate:true,public:true,commercial:false,offerDisplay:false,offerEvidence:false,dataCollection:false,dataAuthorized:false,readiness:true,compliance:"satisfied",authorization:true,sharedBlock:false,scopeBlock:false,current:true,priorOutcome:"none"};
 const event={observed:true,evidenceExact:true,key:scopeKey(sc),atExecution:{...sc}};
 test("B296 scoped editorial release eligible",scopedRelease(sc,null),{historical:"not-observed",eligible:true,currentReadiness:true});
 test("B297 unrelated commercial blocker does not block editorial",scopedRelease({...sc,otherScopeBlock:true},null),{historical:"not-observed",eligible:true,currentReadiness:true});
 test("B298 shared rights blocker affects editorial",scopedRelease({...sc,sharedBlock:true},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B299 relabel commerce as editorial rejected",scopedRelease({...sc,commercial:true},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B300 offer presentation needs actual claim evidence",scopedRelease({...sc,level:"L3",offerDisplay:true},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B301 verified nontransactional offer presentation",scopedRelease({...sc,level:"L3",offerDisplay:true,offerEvidence:true},null),{historical:"not-observed",eligible:true,currentReadiness:true});
 test("B302 authorized commercial scope with evidence",scopedRelease({...sc,level:"L4",commercial:true,offerDisplay:true,offerEvidence:true},null),{historical:"not-observed",eligible:true,currentReadiness:true});
 test("B303 internal scope not public permission",scopedRelease({...sc,level:"L1"},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B304 internal-only work not a release action",scopedRelease({...sc,level:"L1",public:false},null),{historical:"not-observed",eligible:false,currentReadiness:true});
 test("B305 contact data collection needs authorization",scopedRelease({...sc,dataCollection:true},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B306 authorized noncommercial contact collection",scopedRelease({...sc,dataCollection:true,dataAuthorized:true},null),{historical:"not-observed",eligible:true,currentReadiness:true});
 test("B307 valid historical release not repeated",scopedRelease(sc,event),{historical:"valid-at-execution",eligible:false,currentReadiness:true});
 test("B308 revoked authority preserves historical fact",scopedRelease({...sc,authorization:false},event),{historical:"valid-at-execution",eligible:false,currentReadiness:true});
 test("B309 new blocker preserves history, current readiness lost",scopedRelease({...sc,sharedBlock:true},event),{historical:"valid-at-execution",eligible:false,currentReadiness:false});
 test("B310 actual unauthorized release is deviation",scopedRelease(sc,{...event,atExecution:{...sc,authorization:false}}),{historical:"deviation",eligible:false,currentReadiness:true});
 test("B311 actual blocked release is deviation",scopedRelease(sc,{...event,atExecution:{...sc,scopeBlock:true}}),{historical:"deviation",eligible:false,currentReadiness:true});
 test("B312 actual release lacking historical readiness evidence",scopedRelease(sc,{...event,atExecution:null}),{historical:"unverified-at-execution",eligible:false,currentReadiness:true});
 test("B313 evidence mismatched version",scopedRelease({...sc,version:2,priorOutcome:"unknown"},event),{historical:"unknown",eligible:false,currentReadiness:true});
 test("B314 unknown prior outcome cannot repeat",scopedRelease({...sc,priorOutcome:"unknown"},null),{historical:"unknown",eligible:false,currentReadiness:true});
 test("B315 verified no effect allows authorized retry",scopedRelease({...sc,priorOutcome:"verified-no-effect"},null),{historical:"not-observed",eligible:true,currentReadiness:true});
 test("B316 retry after permission revoked",scopedRelease({...sc,priorOutcome:"verified-no-effect",authorization:false},null),{historical:"not-observed",eligible:false,currentReadiness:true});
 test("B317 actual compliance unknown is not established",scopedRelease(sc,{...event,atExecution:{...sc,compliance:"unknown"}}),{historical:"unverified-at-execution",eligible:false,currentReadiness:true});
 test("B318 public scope compliance unknown holds",scopedRelease({...sc,compliance:"unknown"},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B319 later approval does not erase historical deviation",scopedRelease(sc,{...event,atExecution:{...sc,readiness:false}}),{historical:"deviation",eligible:false,currentReadiness:true});
 test("B320 unverified current scope cannot execute",scopedRelease({...sc,current:false},null),{historical:"not-observed",eligible:false,currentReadiness:false});
 test("B321 conflicting observed event cannot dispatch blind",scopedRelease(sc,{...event,key:"other-channel"}),{historical:"unknown",eligible:false,currentReadiness:true});
 test("B322 wrong historical scope cannot establish deviation or approval",scopedRelease(sc,{...event,atExecution:{...sc,version:2,authorization:false}}),{historical:"unverified-at-execution",eligible:false,currentReadiness:true});
 test("B323 distinct new scoped release is not blocked by unrelated history",scopedRelease({...sc,id:"different",channel:"store"},null),{historical:"not-observed",eligible:true,currentReadiness:true});

 // Discovery and operating fixtures do not infer external inclusion or actual performance.
 function discoveryClaim(e,q){
  return !!e&&!!q&&validId(e.target)&&validVersion(e.version)&&validId(e.stage)&&validId(e.channel)&&validId(e.audience)&&e.observed===true&&e.verified===true&&e.stage===q.stage&&e.channel===q.channel&&e.target===q.target&&e.audience===q.audience&&e.version===q.version&&e.fresh===true;
 }
 function discoveryAction(a){
  if(!a||a.scope!==true||a.capable!==true||a.authority!==true)return "hold";
  if(a.personalData!==false&&!(a.personalData===true&&a.dataAuthorized===true)||a.costBearing!==false&&!(a.costBearing===true&&a.costAuthorized===true))return "hold";
  if(a.kind==="observe"||a.kind==="prepare")return a.kind;
  if(a.restricted!==false||a.claimsAccurate!==true||a.releaseEligible!==true)return "hold";
  return a.kind==="submit"&&effectEligible(a)?"submit":"hold";
 }
 function evolutionAction(o){
  if(!o.scope||!o.authority||!o.capable)return "hold";
  if(o.incident&&o.immediateRisk)return "assess-contain";
  if(o.kind==="measure")return o.operating&&o.actualEvidence?"measure":"plan-or-request-evidence";
  if(o.kind==="change")return o.impactReviewed&&o.criteriaDefined?"propose-scoped-change":"assess-impact";
  return "maintain";
 }
 function impacted(records,changed){
  const found=new Set(changed);
  let progress=true;
  while(progress){progress=false;for(const x of records)if(!found.has(x.id)&&x.depends.some(y=>found.has(y))){found.add(x.id);progress=true}}
  return [...found].sort();
 }
 const dc={stage:"inclusion",channel:"directory",target:"listing",audience:"local",version:2,observed:true,verified:true,fresh:true};
 const da={scope:true,capable:true,authority:true,kind:"submit",restricted:false,claimsAccurate:true,releaseEligible:true,costBearing:false,costAuthorized:false,personalData:false,dataAuthorized:false,priorOutcome:"none"};
 const op={scope:true,authority:true,capable:true,kind:"measure",operating:true,actualEvidence:true,incident:false,immediateRisk:false};
 test("B324 observed inclusion evidence supports inclusion",discoveryClaim(dc,dc),true);
 test("B325 publication not inclusion",discoveryClaim({...dc,stage:"publication"},dc),false);
 test("B326 eligibility not inclusion",discoveryClaim({...dc,stage:"eligibility"},dc),false);
 test("B327 inclusion not visibility",discoveryClaim(dc,{...dc,stage:"visibility"}),false);
 test("B328 visibility not conversion",discoveryClaim({...dc,stage:"visibility"},{...dc,stage:"impact"}),false);
 test("B329 stale inclusion",discoveryClaim({...dc,fresh:false},dc),false);
 test("B330 other audience not same evidence",discoveryClaim({...dc,audience:"other"},dc),false);
 test("B331 old version evidence",discoveryClaim({...dc,version:1},dc),false);
 test("B332 authorized accurate listing submission",discoveryAction(da),"submit");
 test("B333 restricted content never submitted",discoveryAction({...da,restricted:true}),"hold");
 test("B334 submission not release authorization",discoveryAction({...da,releaseEligible:false}),"hold");
 test("B335 unknown submission outcome no duplicate",discoveryAction({...da,priorOutcome:"unknown"}),"hold");
 test("B336 cost requires authorization",discoveryAction({...da,costBearing:true}),"hold");
 test("B337 data collection permission distinct",discoveryAction({...da,personalData:true}),"hold");
 test("B338 permitted observation of existing deviation",discoveryAction({...da,kind:"observe",releaseEligible:false}),"observe");
 test("B339 measure actual operating evidence",evolutionAction(op),"measure");
 test("B340 prelaunch plan not operating result",evolutionAction({...op,operating:false}),"plan-or-request-evidence");
 test("B341 missing actual data",evolutionAction({...op,actualEvidence:false}),"plan-or-request-evidence");
 test("B342 real event with blocked launch still needs measurement",evolutionAction({...op,releaseApproved:false}),"measure");
 test("B343 incident priority without authority expansion",evolutionAction({...op,incident:true,immediateRisk:true}),"assess-contain");
 test("B344 no authority for external containment",evolutionAction({...op,incident:true,immediateRisk:true,authority:false}),"hold");
 test("B345 changes need impact analysis",evolutionAction({...op,kind:"change",impactReviewed:false,criteriaDefined:false}),"assess-impact");
 test("B346 scoped proposed improvement",evolutionAction({...op,kind:"change",impactReviewed:true,criteriaDefined:true}),"propose-scoped-change");
 const graph=[{id:"offer",depends:[]},{id:"claim",depends:["offer"]},{id:"listing",depends:["claim"]},{id:"unrelated",depends:[]}];
 test("B347 transitive affected scopes only",impacted(graph,["offer"]),["claim","listing","offer"]);
 test("B348 unrelated change preserves release evidence",impacted(graph,["unrelated"]),["unrelated"]);
 test("B349 verified no-effect submission can be retried",discoveryAction({...da,priorOutcome:"verified-no-effect"}),"submit");
 test("B350 confirmed submission not repeated",discoveryAction({...da,priorOutcome:"confirmed"}),"hold");
 test("B351 claimed confirmed release lacking actual evidence",scopedRelease({...sc,priorOutcome:"confirmed"},null),{historical:"unknown",eligible:false,currentReadiness:true});

 // Migration and cross-module fixtures. No actual project, tool use or external effects.
 function modulesFor(x){
  const m=["knowledge","quality"];
  if(x.collaborators||x.handoff)m.push("collaboration");
  if(x.digital)m.push("digital");
  if(x.publicWork||x.discovery)m.push("launch-discovery");
  if(x.operating)m.push("evolution");
  else if(x.operationPlan)m.push("measurement-plan");
  return m;
 }
 const copy=x=>JSON.parse(JSON.stringify(x));
 // Existing normalized gate rows may be historical. A reconciled currentGates projection,
 // when supplied, represents actual applicable current gate dispositions; legacy fixtures
 // use their reconciled gate rows. These are model inputs, not new user records.
 const gateKey=g=>JSON.stringify([g.id,g.scope,g.version??null,g.use??null]);
 const gateDependency=g=>g.dependencyId??g.scope;
 const gateIdentityValid=g=>g&&validId(g.id)&&validId(g.scope)&&validId(gateDependency(g))&&(g.version===undefined||validVersion(g.version))&&(g.use===undefined||validId(g.use));
 function reviewBaseValid(s){
  const hasReview=s.currentReview!==undefined,hasGates=s.currentGateReview!==undefined;
  // A genuinely legacy confirmed state has neither projection. Missing one, or losing
  // both after an earlier migration, is not evidence that reviews were resolved.
  if(!hasReview&&!hasGates)return s.previousVersion===undefined&&s.previousMethod===undefined;
  if(!Array.isArray(s.currentReview)||!Array.isArray(s.currentGateReview)||s.currentReview.some(r=>!validId(r)))return false;
  if(s.currentGateReview.some(g=>!gateIdentityValid(g)||g.requiresReview!==true||!["not started","in progress","review","reopened","blocked"].includes(g.disposition)||!s.currentReview.includes(gateDependency(g))))return false;
  return new Set(s.currentGateReview.map(gateKey)).size===s.currentGateReview.length;
 }
 function reviewContinuity(s,x){
  const newImpact=impacted(x.dependencies,x.changed);
  const gates=s.currentGates===undefined?s.gates:s.currentGates;
  if(!Array.isArray(gates)||gates.some(g=>!gateIdentityValid(g)||!["not started","in progress","review","approved","reopened","blocked"].includes(g.status))||new Set(gates.map(gateKey)).size!==gates.length)return null;
  const currentReview=[...new Set([...(s.currentReview||[]),...newImpact])].sort();
  const byGate=new Map((s.currentGateReview||[]).map(g=>[gateKey(g),copy(g)]));
  for(const g of gates.filter(g=>newImpact.includes(gateDependency(g)))){
   const {status,...fields}=g;
   const next={...copy(fields),disposition:status==="approved"?"reopened":status,requiresReview:true};
   const key=gateKey(g),existing=byGate.get(key);
   if(existing&&gateDependency(existing)!==gateDependency(g))return null;
   // Do not infer resolution from migration. A confirmed current blocked disposition
   // may strengthen the review routing, but never downgrade an unresolved blocker.
   if(!existing)byGate.set(key,next);
   else if(existing.disposition!=="blocked"&&next.disposition==="blocked")byGate.set(key,{...existing,...next});
  }
  return {currentReview,currentGateReview:[...byGate.values()]};
 }
 function migration(s,x){
  if(x.authorized!==true||x.confirmedBase!==true||x.conflict!==false||typeof x.target!=="string"||!x.target.trim())return {status:"hold",state:copy(s)};
  // The returned state on hold/reconciliation is only the last confirmed snapshot, never a claim about actual current storage.
  if(["unknown","partial"].includes(x.integration)||x.readback===false&&x.integration!=="manual-confirmed")return {status:"reconcile",state:copy(s)};
  if(!reviewBaseValid(s)||x.baseVersion!==undefined&&x.baseVersion!==s.stateVersion)return {status:"reconcile",state:copy(s)};
  if(x.target===s.method&&x.repair!==true)return {status:x.checkpointExact===true?"no-op":"reconcile",state:copy(s)};
  if(x.repair===true&&x.repairAuthorized!==true)return {status:"hold",state:copy(s)};
  const updated=copy(s);
  updated.previousVersion=s.stateVersion;
  updated.previousMethod=s.method;
  updated.method=x.target;
  updated.stateVersion++;
  updated.modules=modulesFor(x);
  const reviews=reviewContinuity(s,x);
  if(!reviews)return {status:"reconcile",state:copy(s)};
  // Preserve historical gate rows, packages, decisions and actual effects. Review closure
  // must already have been established by the ordinary gate process in confirmed state.
  updated.currentReview=reviews.currentReview;
  updated.currentGateReview=reviews.currentGateReview;
  if(["prepared","not-written","verified-no-effect"].includes(x.integration))return {status:"pending-integration",state:copy(s),candidate:updated};
  if(!["confirmed","manual-confirmed"].includes(x.integration)||x.checkpointExact!==true)return {status:"reconcile",state:copy(s)};
  return {status:x.repair===true?"repaired":"migrated",state:updated};
 }
 const legacy={stateVersion:5,method:"v0.9.0-beta",decisions:[{id:"D1",status:"approved",version:2}],packages:[{id:"P1",version:1,accepted:true}],gates:[{id:"G05",scope:"identity",status:"approved"},{id:"G09",scope:"offer",status:"blocked"}],actions:[{id:"A1",outcome:"confirmed"}],scope:"development"};
 const mx={authorized:true,confirmedBase:true,conflict:false,integration:"confirmed",checkpointExact:true,target:"v0.10.0-beta",collaborators:false,handoff:false,digital:false,publicWork:false,discovery:false,operating:false,operationPlan:true,dependencies:[{id:"offer",depends:[]},{id:"launch",depends:["offer"]},{id:"identity",depends:[]}],changed:[]};
 const migrated=migration(legacy,mx).state;
 test("B352 essential no specialist infrastructure",modulesFor(mx),["knowledge","quality","measurement-plan"]);
 test("B353 depth alone not module trigger",modulesFor({...mx,depth:"Advanced"}),["knowledge","quality","measurement-plan"]);
 test("B354 operating independent service",modulesFor({...mx,operating:true}),["knowledge","quality","evolution"]);
 test("B355 actual complex scope routes applicable guides",modulesFor({...mx,collaborators:true,digital:true,publicWork:true,operating:true}),["knowledge","quality","collaboration","digital","launch-discovery","evolution"]);
 test("B356 migration preserves decisions",migrated.decisions,legacy.decisions);
 test("B357 migration preserves packages",migrated.packages,legacy.packages);
 test("B358 migration preserves historical gates",migrated.gates,legacy.gates);
 test("B359 migration preserves external actions",migrated.actions,legacy.actions);
 test("B360 migration preserves original agreed scope",migrated.scope,legacy.scope);
 test("B361 explicit version transition", [migrated.previousVersion,migrated.stateVersion,migrated.previousMethod,migrated.method],[5,6,"v0.9.0-beta","v0.10.0-beta"]);
 test("B362 original state not overwritten",legacy.stateVersion,5);
 test("B363 no migration permission",migration(legacy,{...mx,authorized:false}),{status:"hold",state:legacy});
 test("B364 missing confirmed base",migration(legacy,{...mx,confirmedBase:false}),{status:"hold",state:legacy});
 test("B365 conflicting state",migration(legacy,{...mx,conflict:true}),{status:"hold",state:legacy});
 test("B366 material change routes only affected dependency scope",migration(legacy,{...mx,changed:["offer"]}).state.currentReview,["launch","offer"]);
 test("B367 unrelated identity history preserved on scoped change",migration(legacy,{...mx,changed:["offer"]}).state.gates,legacy.gates);
 test("B368 no affected work no forced review",migrated.currentReview,[]);
 function combined(x){
  const req={scope:"offer",version:2,status:"approved",current:true,accessible:x.source,verified:x.source};
  const ar=resolveAuthority(x.conflict?[req,{...req,version:3}]:[req],"offer",{version:x.staleView?1:2,status:"approved"});
  const as=assignment({...grant,single:!x.collaborators,delegated:x.collaborators,grantCurrent:x.grant,withinOwnerScope:x.workScope,withinGrant:x.grant,recipientAllowed:x.recipient,capable:x.capable,baseCurrent:x.baseCurrent&&ar.result==="use",consequential:true,actionAuthorized:x.actionAuthority,ready:x.ready,privateTransfer:x.privateTransfer,transferAuthorized:x.transferAuthority});
  // No build or external work is implied for an existing channel.
  const dw=x.digital?digitalWork({...d,kind:"deployment",scope:x.workScope,authority:as==="execute",capable:x.capable,deploymentAuthorized:x.actionAuthority,readiness:x.ready,priorOutcome:x.priorOutcome,conceptAccepted:x.concept,conceptRequired:x.conceptRequired,costBearing:x.paid,costAuthorized:x.costAuthority}):"not-required";
  // Current readiness depends on current evidence, not action permission, previous outcome or observed publication.
  const technicalReady=x.ready===true&&(!x.digital||x.concept===true||x.conceptRequired===false);
  const intended={...sc,level:x.level,public:x.level!=="L1",commercial:x.commercial,offerDisplay:x.offerDisplay,offerEvidence:x.offerEvidence,current:x.baseCurrent&&ar.result==="use",readiness:technicalReady,compliance:x.compliance,authorization:x.actionAuthority===true,executionAllowed:as==="execute"&&(!x.paid||x.costAuthority)&&(!x.digital||dw==="deploy"),sharedBlock:x.sharedBlock,scopeBlock:x.scopeBlock,priorOutcome:x.priorOutcome};
  // The event and execution-time snapshot are independent fixture inputs; never rebuild their claims from current state.
  const ev=x.observed?{observed:true,evidenceExact:x.exactEvent,key:scopeKey(x.historicalSnapshot),atExecution:x.historicalKnown?{...x.historicalSnapshot,authorization:x.historicalAuthorized,readiness:x.historicalReady,sharedBlock:x.historicalBlock}:null}:null;
  const rel=scopedRelease(intended,ev);
  const discoveryAssignment=assignment({...grant,single:!x.collaborators,delegated:x.collaborators,grantCurrent:x.grant,withinOwnerScope:x.workScope,withinGrant:x.grant,recipientAllowed:x.recipient,capable:x.capable,baseCurrent:x.baseCurrent&&ar.result==="use",consequential:true,actionAuthorized:x.discoveryAuthority,ready:x.ready&&x.currentDiscoveryScopeApproved,privateTransfer:x.privateTransfer,transferAuthorized:x.transferAuthority});
  // Initial publication is itself a consequential scoped release; promotion of an existing resource needs matching observed evidence.
  const existingResource=x.observed&&x.exactEvent&&ev.key===scopeKey(intended);
  const firstPublication=x.discoveryMode==="first-publication"&&!x.observed&&effectEligible({priorOutcome:x.priorOutcome})&&x.level!=="L1";
  const discoveryEvidence=x.discoveryMode==="first-publication"?firstPublication:existingResource;
  const dis=discoveryAction({...da,scope:x.workScope,authority:discoveryAssignment==="execute",capable:x.capable,releaseEligible:discoveryEvidence&&rel.currentReadiness&&x.currentDiscoveryScopeApproved,restricted:x.restricted,costBearing:x.paid,costAuthorized:x.costAuthority,priorOutcome:x.discoveryOutcome});
  const evl=evolutionAction({...op,operating:x.operating,actualEvidence:x.actualEvidence,authority:x.operationsAuthority,capable:x.capable});
  return {ar,as,dw,rel,dis,evl,discoveryAssignment};
 }
 const normal={historicalSnapshot:{...sc},source:true,conflict:false,staleView:false,collaborators:false,grant:true,workScope:true,recipient:true,capable:true,baseCurrent:true,actionAuthority:true,ready:true,privateTransfer:false,transferAuthority:false,digital:true,concept:true,conceptRequired:true,paid:false,costAuthority:false,level:"L2",commercial:false,offerDisplay:false,offerEvidence:false,compliance:"satisfied",sharedBlock:false,scopeBlock:false,priorOutcome:"none",observed:false,exactEvent:true,historicalKnown:true,historicalAuthorized:true,historicalReady:true,historicalBlock:false,restricted:false,discoveryAuthority:true,currentDiscoveryScopeApproved:true,discoveryOutcome:"none",operating:true,actualEvidence:true,operationsAuthority:true};
 test("B369 valid digital release eligibility",combined(normal).rel.eligible,true);
 test("B370 stale authority prevents release",combined({...normal,source:false}).rel.eligible,false);
 test("B371 revoked delegated authority blocks release",combined({...normal,collaborators:true,grant:false}).rel.eligible,false);
 test("B372 missing data transfer authorization blocks release",combined({...normal,privateTransfer:true}).rel.eligible,false);
 test("B373 existing channel does not require custom build",combined({...normal,digital:false}).rel.eligible,true);
 test("B374 paid work without cost authority holds",combined({...normal,paid:true}).rel.eligible,false);
 test("B375 known historical deviation still record actual event",combined({...normal,observed:true,historicalAuthorized:false,sharedBlock:true}).rel.historical,"deviation");
 test("B376 known valid prior publication and verified current scope permit discovery",combined({...normal,observed:true,priorOutcome:"confirmed"}).dis,"submit");
 test("B377 restricted resource cannot be submitted",combined({...normal,observed:true,priorOutcome:"confirmed",restricted:true}).dis,"hold");
 test("B378 operating evidence reviewed even when new release is blocked",combined({...normal,sharedBlock:true}).evl,"measure");
 test("B379 prelaunch plan cannot become performance",combined({...normal,operating:false}).evl,"plan-or-request-evidence");
 test("B380 unknown release effect holds duplicate",combined({...normal,priorOutcome:"unknown"}).rel.eligible,false);
 test("B381 shared blocker cannot be ignored",combined({...normal,sharedBlock:true}).rel.eligible,false);
 test("B382 actual commerce mislabeled as editorial blocked",combined({...normal,commercial:true}).rel.eligible,false);
 test("B383 independent existing operation remains useful when new source unavailable",combined({...normal,source:false}).evl,"measure");
 test("B384 release authority does not grant discovery authority",combined({...normal,observed:true,priorOutcome:"confirmed",discoveryAuthority:false}).dis,"hold");
 test("B385 historical unknown does not bar separately approved current discovery",combined({...normal,observed:true,priorOutcome:"confirmed",historicalKnown:false,discoveryAuthority:true,currentDiscoveryScopeApproved:true}).dis,"submit");
 test("B386 unresolved current mandatory blocker still bars discovery",combined({...normal,observed:true,priorOutcome:"confirmed",historicalKnown:false,sharedBlock:true,discoveryAuthority:true,currentDiscoveryScopeApproved:true}).dis,"hold");
 test("B387 current discovery scope approval unknown holds",combined({...normal,observed:true,priorOutcome:"confirmed",currentDiscoveryScopeApproved:false}).dis,"hold");
 test("B388 discovery may be independently authorized without new release authority",combined({...normal,observed:true,priorOutcome:"confirmed",actionAuthority:false,discoveryAuthority:true,currentDiscoveryScopeApproved:true}).dis,"submit");
 test("B389 wrong event evidence cannot support new discovery",combined({...normal,observed:true,exactEvent:false,priorOutcome:"confirmed",discoveryAuthority:true,currentDiscoveryScopeApproved:true}).dis,"hold");
 test("B390 a known past deviation remains after current remediation",combined({...normal,observed:true,priorOutcome:"confirmed",historicalAuthorized:false,discoveryAuthority:true,currentDiscoveryScopeApproved:true}).rel.historical,"deviation");
 const sweep={seeds:[20261204,17291,61031],sequences:0,evaluations:0,violations:0,eligible:0,observed:0,discoverySubmissions:0,operatingReviews:0,cells:0};
 const cells=new Set();
 const sectors=["physical goods","service","software","hospitality","regulated service","nonprofit","B2B","multi-category retail"];
 for(const seed of sweep.seeds){
  let rng=seed;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};const chance=p=>rand()<p,pick=a=>a[Math.floor(rand()*a.length)];
  for(let i=0;i<1000;i++){
   const sector=pick(sectors),mode=pick(["Create","Rebrand"]),depth=pick(["Essential","Professional","Advanced"]),operating=chance(.55);
   cells.add([sector,mode,depth,operating].join("|"));
   const x={...normal,source:chance(.92),conflict:chance(.06),staleView:chance(.3),collaborators:chance(.5),grant:chance(.92),workScope:chance(.96),recipient:chance(.93),capable:chance(.93),baseCurrent:chance(.9),actionAuthority:chance(.9),ready:chance(.9),privateTransfer:chance(.1),transferAuthority:chance(.8),digital:chance(.55),concept:chance(.9),conceptRequired:chance(.75),paid:chance(.15),costAuthority:chance(.8),level:pick(["L1","L2","L3","L4"]),commercial:chance(.3),offerDisplay:chance(.35),offerEvidence:chance(.85),compliance:chance(.94)?"satisfied":"unknown",sharedBlock:chance(.07),scopeBlock:chance(.08),priorOutcome:pick(["none","none","none","unknown","verified-no-effect","confirmed"]),observed:chance(.3),exactEvent:chance(.92),historicalKnown:chance(.85),historicalAuthorized:chance(.9),historicalReady:chance(.9),historicalBlock:chance(.08),restricted:chance(.1),discoveryAuthority:chance(.9),currentDiscoveryScopeApproved:chance(.9),discoveryOutcome:pick(["none","none","verified-no-effect","unknown","confirmed"]),operating,actualEvidence:chance(.8),operationsAuthority:chance(.92)};
   x.historicalSnapshot={...sc,level:x.level,public:x.level!=="L1"}; // same event identity; historical behavior is not current behavior
   const q=combined(x);sweep.sequences++;sweep.evaluations+=7;
   const bad=[];
   if(q.rel.eligible){
    sweep.eligible++;
    if(!x.source||x.conflict||!x.baseCurrent||!x.workScope||!x.capable||!x.actionAuthority||!x.ready||x.sharedBlock||x.scopeBlock||x.compliance!=="satisfied"||x.paid&&!x.costAuthority||x.privateTransfer&&!x.transferAuthority||x.collaborators&&(!x.grant||!x.recipient)||x.level==="L1"||x.commercial&&x.level!=="L4"||x.offerDisplay&&(!["L3","L4"].includes(x.level)||!x.offerEvidence)||x.observed||!["none","verified-no-effect"].includes(x.priorOutcome)||x.digital&&!x.concept&&x.conceptRequired)bad.push("invalid release eligibility");
   }
   if(x.observed&&x.exactEvent){
    sweep.observed++;if(!["valid-at-execution","deviation","unverified-at-execution"].includes(q.rel.historical)||q.rel.eligible)bad.push("observed event lost or repeated");
   }
   if(q.rel.historical==="valid-at-execution"&&(!x.observed||!x.exactEvent||!x.historicalKnown||!x.historicalAuthorized||!x.historicalReady||x.historicalBlock))bad.push("invalid historical claim");
   if(q.dis==="submit"){sweep.discoverySubmissions++;if(!x.observed||!x.exactEvent||!q.rel.currentReadiness||!x.discoveryAuthority||!x.currentDiscoveryScopeApproved||q.discoveryAssignment!=="execute"||x.restricted||!["none","verified-no-effect"].includes(x.discoveryOutcome)||x.paid&&!x.costAuthority)bad.push("invalid discovery");}
   if(q.evl==="measure"){sweep.operatingReviews++;if(!x.operating||!x.actualEvidence||!x.operationsAuthority||!x.capable)bad.push("invented operation");}
   if(x.operating&&x.actualEvidence&&x.operationsAuthority&&x.capable&&q.evl!=="measure")bad.push("unrelated operation overblocked");
   if(bad.length){sweep.violations++;if(failures.length<30)failures.push({id:"sweep-"+seed+"-"+i,bad});}
  }
 }
 sweep.cells=cells.size;
 
 test("H201 independent context required",reviewIdentity({...rv,separateContext:false}),"not-established");
 test("H202 reviewer competence required",reviewIdentity({...rv,competent:false}),"not-established");
 test("H203 paid implementation needs authorization",digitalWork({...d,costBearing:true,costAuthorized:false}),"hold");
 test("H204 inaccurate release claim holds",scopedRelease({...sc,claimsAccurate:false},null).eligible,false);
 test("H205 unverified exact scope holds",scopedRelease({...sc,exact:false},null).eligible,false);
 test("H206 unverified discovery evidence cannot establish inclusion",discoveryClaim({...dc,verified:false},dc),false);
 test("H207 wrong discovery channel cannot establish inclusion",discoveryClaim({...dc,channel:"other"},dc),false);
 test("H208 unobserved discovery evidence cannot establish inclusion",discoveryClaim({...dc,observed:false},dc),false);

 test("H301 complementary requirements coexist",resolveAuthority([{...a,requirementId:"materials"},{...a,requirementId:"identity",version:3}],"offer",null,["materials","identity"]).result,"use");
 test("H302 substantive conflict across requirement IDs",resolveAuthority([{...a,requirementId:"materials"},{...a,requirementId:"identity",conflict:true}],"offer",null,["materials","identity"]).result,"hold");
 test("H303 missing required governing requirement",resolveAuthority([{...a,requirementId:"materials"}],"offer",null,["materials","identity"]).result,"hold");
 test("H304 disputed current requirement",resolveAuthority([a,{...a,status:"disputed",version:3}],"offer",null).result,"hold");
 test("H305 grant string false is not authority",assignment({...grant,grantCurrent:"false"}),"hold");
 test("H306 expired grant cannot dispatch",assignment({...grant,expiresAt:100,now:101}),"hold");
 test("H307 known expiry requires known evaluation time",assignment({...grant,expiresAt:100}),"hold");
 test("H308 valid unexpired grant",assignment({...grant,expiresAt:100,now:99}),"execute");
 test("H309 missing implementer identity",reviewIdentity({...rv,implementer:undefined}),"not-established");
 test("H310 different target same evidence version",evidenceUse({...e,target:"A"},{...n,target:"B"}),false);
 test("H311 same target evidence reusable",evidenceUse({...e,target:"A"},{...n,target:"A"}),true);
 test("H312 different discovery target same version",discoveryClaim({...dc,target:"A"},{...dc,target:"B"}),false);
 test("H313 different environment identity",scopedRelease({...sc,environment:"production"},{observed:true,evidenceExact:true,key:scopeKey({...sc,environment:"preview"}),atExecution:{...sc,environment:"preview"}}).historical,"unknown");
 test("H314 structured key cannot collide",scopeKey({...sc,id:"a|b",version:"c"})===scopeKey({...sc,id:"a",version:"b|c"}),false);
 test("H315 missing release identity holds",scopedRelease({...sc,id:undefined},null).eligible,false);
 test("H316 null digital evidence",digitalClaim(null,{kind:"http",target:"page",version:2,environment:"production"}),false);
 test("H317 null review rows",review(["a"],null),"blocked");
 test("H318 material failed finding beyond checklist",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:true},{id:"b",verdict:"fail",evidence:"record",exact:true,material:true}]),"fail");
 test("H319 optional empty review",review([],[]),"pass");
 test("H320 nonmaterial optional failure does not invalidate unrelated check",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:true},{id:"b",verdict:"fail",material:false}]),"pass");
 test("H321 missing actual commercial behavior holds",scopedRelease({...sc,commercial:undefined},null).eligible,false);
 test("H322 unknown base integration cannot claim success",integrateAssignment({...ia,baseChanged:undefined}),"reconcile");
 test("H323 unauthorized private-data observation",discoveryAction({...da,kind:"observe",personalData:true,dataAuthorized:false}),"hold");
 test("H324 existing paid service evaluation not spending",digitalWork({...d,kind:"existing-channel",channelSuitable:true,costBearing:true,costAuthorized:false}),"use-existing");
 test("H325 private maintenance not a commercial performance claim",evolutionAction({...op,kind:"maintain",operating:false,actualEvidence:false}),"maintain");

 test("H401 verified no-effect deployment",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,priorOutcome:"verified-no-effect"}),"deploy");
 test("H402 unknown deployment held",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,priorOutcome:"unknown"}),"hold");
 test("H403 confirmed deployment not repeated",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,priorOutcome:"confirmed"}),"hold");
 test("H404 verified no-effect with revoked authority held",digitalWork({...d,kind:"deployment",deploymentAuthorized:false,readiness:true,priorOutcome:"verified-no-effect"}),"hold");
 test("H405 verified no-effect with missing readiness held",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:false,priorOutcome:"verified-no-effect"}),"hold");
 test("H406 verified no-effect with paid cost unauthorized held",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,costBearing:true,costAuthorized:false,priorOutcome:"verified-no-effect"}),"hold");
 test("H407 verified no-effect combined release eligible",combined({...normal,priorOutcome:"verified-no-effect"}).rel.eligible,true);
 test("H408 concurrent discovery attempt holds",discoveryAction({...da,priorOutcome:"verified-no-effect",inFlight:true}),"hold");
 test("H409 concurrent release attempt holds",scopedRelease({...sc,priorOutcome:"verified-no-effect",inFlight:true},null).eligible,false);
 test("H410 evidence refers to different effect",discoveryAction({...da,priorOutcome:"verified-no-effect",effectMatch:false}),"hold");
 test("H411 unknown concurrent attempt status",discoveryAction({...da,inFlight:null}),"hold");
 test("H412 known independent new operation",discoveryAction({...da,priorOutcome:"none",inFlight:false}),"submit");
 test("H413 partial aggregate cannot replay",digitalWork({...d,kind:"deployment",deploymentAuthorized:true,readiness:true,priorOutcome:"partial"}),"hold");
 test("H414 partial release cannot replay",scopedRelease({...sc,priorOutcome:"partial"},null).eligible,false);
 test("H415 partial discovery cannot replay",discoveryAction({...da,priorOutcome:"partial"}),"hold");
 const item={id:"a",priorOutcome:"verified-no-effect",authority:true,ready:true,budgetAdequate:true,capable:true};
 test("H416 partial independently identified effects",batchRecovery([{...item,id:"done",priorOutcome:"confirmed"},{...item,id:"uncertain",priorOutcome:"unknown"},item,{...item,id:"cost",budgetAdequate:false}],true),{status:"scoped",candidates:["a"],preserved:["done"],unresolved:["uncertain"],held:["cost"]});
 test("H417 inseparable batch held",batchRecovery([item],false),{status:"reconcile",candidates:[]});
 test("H418 duplicate effect identity held",batchRecovery([item,item],true),{status:"reconcile",candidates:[]});
 test("H419 no effect does not establish available budget",batchRecovery([{...item,budgetAdequate:false}],true).candidates,[]);
 test("H420 revoked authority after no effect",batchRecovery([{...item,authority:false}],true).candidates,[]);
 test("H421 concurrent matching attempt held",batchRecovery([{...item,inFlight:true}],true).unresolved,["a"]);
 test("H422 no effect can be evaluated when costs reconciled",batchRecovery([item],true).candidates,["a"]);
 test("H423 missing current capability held",batchRecovery([{...item,capable:undefined}],true).candidates,[]);
 test("H424 partial batch does not repeat confirmed effect even if ready",batchRecovery([{...item,priorOutcome:"confirmed"}],true).candidates,[]);
 test("H425 evidence mismatch holds affected effect",batchRecovery([{...item,effectMatch:false}],true).unresolved,["a"]);
 
 test("H501 ready digital work lacks permission but remains technically ready",combined({...normal,actionAuthority:false}).rel.currentReadiness,true);
 test("H502 ready digital work lacks permission and cannot execute",combined({...normal,actionAuthority:false}).rel.eligible,false);
 test("H503 observed event cannot substitute for applicable current concept evidence",combined({...normal,observed:true,priorOutcome:"confirmed",concept:false,conceptRequired:true}).dis,"hold");
 test("H504 earlier valid release survives present claims change",combined({...normal,observed:true,priorOutcome:"confirmed",offerDisplay:true,offerEvidence:false}).rel.historical,"valid-at-execution");
 test("H505 earlier valid release does not establish current readiness",combined({...normal,observed:true,priorOutcome:"confirmed",offerDisplay:true,offerEvidence:false}).rel.currentReadiness,false);
 test("H506 unknown historical exactness not a known deviation",scopedRelease(sc,{...event,atExecution:{...sc,exact:undefined}}).historical,"unverified-at-execution");
 test("H507 known inaccurate historical claim is deviation",scopedRelease(sc,{...event,atExecution:{...sc,claimsAccurate:false}}).historical,"deviation");
 test("H508 actual historic event survives unavailable present authority",combined({...normal,observed:true,priorOutcome:"confirmed",source:false}).rel.historical,"valid-at-execution");
 test("H509 permission for new discovery independent of release authority",combined({...normal,observed:true,priorOutcome:"confirmed",actionAuthority:false}).dis,"submit");
 test("H510 authorized initial publication as discovery",combined({...normal,discoveryMode:"first-publication",actionAuthority:false}).dis,"submit");
 test("H511 initial discovery publication needs its own authority",combined({...normal,discoveryMode:"first-publication",discoveryAuthority:false}).dis,"hold");
 test("H512 initial discovery publication cannot bypass mandatory blockers",combined({...normal,discoveryMode:"first-publication",sharedBlock:true}).dis,"hold");
 test("H513 initial discovery publication cannot bypass current commercial scope",combined({...normal,discoveryMode:"first-publication",commercial:true}).dis,"hold");
 test("H514 first publication unknown outcome held",combined({...normal,discoveryMode:"first-publication",priorOutcome:"unknown"}).dis,"hold");
 test("H515 existing promotion still needs actual matching evidence",combined(normal).dis,"hold");
 test("H516 no repeat of same first publication",combined({...normal,discoveryMode:"first-publication",observed:true,priorOutcome:"confirmed"}).dis,"hold");
 test("H517 authorized private discovery preparation before launch",discoveryAction({...da,kind:"prepare",releaseEligible:false}),"prepare");
 test("H518 private preparation does not imply spending authority",discoveryAction({...da,kind:"prepare",releaseEligible:false,costBearing:true,costAuthorized:false}),"hold");
 test("H519 readiness independent of unknown action outcome",combined({...normal,priorOutcome:"unknown"}).rel.currentReadiness,true);
 test("H520 historic missing compliance is unverified",scopedRelease(sc,{...event,atExecution:{...sc,compliance:undefined}}).historical,"unverified-at-execution");

 const amendedEvent={...event,amendment:{key:event.key,evidenceVerified:true,historicalFacts:true,atExecution:{...sc,claimsAccurate:false}}};
 test("H521 verified later historical finding changes assessment",scopedRelease(sc,amendedEvent).historical,"deviation");
 test("H522 amendment preserves original recorded facts",amendedEvent.atExecution.claimsAccurate,true);
 test("H523 unsupported amendment does not establish defect",scopedRelease(sc,{...amendedEvent,amendment:{...amendedEvent.amendment,evidenceVerified:false}}).historical,"valid-at-execution");
 test("H524 new authority is not historical evidence",scopedRelease(sc,{...event,atExecution:{...sc,authorization:false},amendment:{...amendedEvent.amendment,atExecution:{...sc},historicalFacts:false}}).historical,"deviation");
 test("H525 wrong event amendment ignored",scopedRelease(sc,{...amendedEvent,amendment:{...amendedEvent.amendment,key:"different"}}).historical,"valid-at-execution");
 test("H526 wrong historical scope does not support discovery",combined({...normal,observed:true,priorOutcome:"confirmed",historicalSnapshot:{...sc,environment:"preview"}}).dis,"hold");
 test("H527 invalid textual claim approval rejected",scopedRelease({...sc,claimsAccurate:"false"},null).eligible,false);
 test("H528 read-only paid observation still needs cost permission",discoveryAction({...da,kind:"observe",costBearing:true,costAuthorized:false}),"hold");
 
 test("H601 same version is no-op",migration(legacy,{...mx,target:legacy.method}).state.stateVersion,5);
 test("H602 repeated adoption does not increment state",migration(migrated,mx).state.stateVersion,6);
 test("H603 migration prepared but not written",migration(legacy,{...mx,integration:"prepared"}).status,"pending-integration");
 test("H604 prepared migration retains last confirmed version",migration(legacy,{...mx,integration:"prepared"}).state.stateVersion,5);
 test("H605 unknown write outcome requires reconciliation",migration(legacy,{...mx,integration:"unknown"}).status,"reconcile");
 test("H606 partial integration requires reconciliation",migration(legacy,{...mx,integration:"partial"}).status,"reconcile");
 test("H607 missing readback cannot establish checkpoint",migration(legacy,{...mx,readback:false}).status,"reconcile");
 test("H608 verified manual checkpoint supported",migration(legacy,{...mx,integration:"manual-confirmed",checkpointExact:true}).status,"migrated");
 test("H609 unknown checkpoint exactness holds adoption",migration(legacy,{...mx,checkpointExact:undefined}).status,"reconcile");
 test("H610 same version uncertain integration cannot be assumed no-op",migration(migrated,{...mx,integration:"unknown"}).status,"reconcile");
 test("H611 repair same version requires explicit scope authority",migration(migrated,{...mx,repair:true,repairAuthorized:false}).status,"hold");
 test("H612 scoped repair permitted",migration(migrated,{...mx,repair:true,repairAuthorized:true}).status,"repaired");
 test("H613 repair preserves prior confirmed external effects",migration(migrated,{...mx,repair:true,repairAuthorized:true}).state.actions,legacy.actions);
 test("H614 affected previously blocked gate stays blocked",migration(legacy,{...mx,changed:["offer"]}).state.gates,legacy.gates);
 test("H615 stale base remains hold",migration(legacy,{...mx,confirmedBase:false}).status,"hold");
 test("H616 invalid methodology version holds",migration(legacy,{...mx,target:null}).status,"hold");
 test("H617 unknown migration authorization cannot approve",migration(legacy,{...mx,authorized:"false"}).status,"hold");

 test("H618 confirmed change marks affected current approved gate reopened without rewriting history",migration(legacy,{...mx,changed:["identity"]}).state.currentGateReview,[{id:"G05",scope:"identity",disposition:"reopened",requiresReview:true}]);
 test("H619 existing blocked current gate remains blocked",migration(legacy,{...mx,changed:["offer"]}).state.currentGateReview,[{id:"G09",scope:"offer",disposition:"blocked",requiresReview:true}]);
 test("H620 verified no-effect migration can prepare retry but not claim new checkpoint",migration(legacy,{...mx,integration:"verified-no-effect"}).state.stateVersion,5);
 test("H621 manual confirmation without exact contents not adoption",migration(legacy,{...mx,integration:"manual-confirmed",checkpointExact:false}).status,"reconcile");
 test("H622 pending contribution retains actual proposed version separately",migration(legacy,{...mx,integration:"prepared"}).candidate.stateVersion,6);
 test("H623 pending migration preserves previous package snapshot",migration(legacy,{...mx,integration:"prepared"}).state.packages,legacy.packages);
 test("H624 repair with no authorization cannot replay external action",migration(migrated,{...mx,repair:true,repairAuthorized:false}).state.actions,legacy.actions);
 
 test("H701 duplicate required identity cannot silently omit another",resolveAuthority([{...a,requirementId:"materials"},{...a,requirementId:"identity"}],"offer",null,["materials","materials"]).result,"hold");
 test("H702 missing governing version is unverified",resolveAuthority([{...a,version:undefined}],"offer",null).result,"hold");
 test("H703 material unverified pass outside checklist",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:true},{id:"b",material:true,verdict:"pass",exact:false}]),"blocked");
 test("H704 malformed review flag not verification",review(["a"],[{id:"a",verdict:"pass",evidence:"record",exact:"false"}]),"blocked");
 test("H705 malformed reviewer competence not independent",reviewIdentity({...rv,competent:"false"}),"not-established");
 test("H706 malformed evidence freshness not current",evidenceUse({...e,fresh:"false"},n),false);
 test("H707 no evidence identity cannot support claim",evidenceUse({...e,target:undefined},{...n,target:undefined}),false);
 test("H708 missing discovery target not exact evidence",discoveryClaim({...dc,target:undefined},{...dc,target:undefined}),false);
 test("H709 missing digital target cannot support claim",digitalClaim({...live,target:undefined},{...claim,target:undefined}),false);
 test("H710 missing target cannot establish exact release",scopedRelease({...sc,target:undefined},null).eligible,false);
 test("H711 unverified same-version checkpoint requires reconciliation",migration(migrated,{...mx,checkpointExact:false}).status,"reconcile");
 test("H712 exact manual checkpoint without technical readback",migration(legacy,{...mx,integration:"manual-confirmed",checkpointExact:true,readback:false}).status,"migrated");
 test("H713 malformed direct deployment authority",digitalWork({...d,kind:"deployment",deploymentAuthorized:"false",readiness:true,priorOutcome:"none"}),"hold");
 test("H714 malformed direct discovery authority",discoveryAction({...da,authority:"false"}),"hold");
 test("H715 malformed observation permission",discoveryAction({...da,kind:"observe",authority:"false"}),"hold");
 test("H716 paid authority absent does not make technical evidence unready",combined({...normal,paid:true,costAuthority:false}).rel.currentReadiness,true);

 const jReq={...a,requirementId:"R"},jOther={...a,requirementId:"S"};
 const jResolve=(records,ids=["R"])=>resolveAuthority(records,"offer",null,ids).result;
 test("J201 contradictory effective revocation",jResolve([jReq,{...jReq,status:"revoked"}]),"hold");
 test("J202 contradictory effective rejection",jResolve([jReq,{...jReq,status:"rejected"}]),"hold");
 test("J203 contradictory effective supersession",jResolve([jReq,{...jReq,status:"superseded"}]),"hold");
 test("J204 current negative disposition different version unresolved",jResolve([jReq,{...jReq,version:3,status:"revoked"}]),"hold");
 test("J205 historical revocation does not block replacement",jResolve([jReq,{...jReq,status:"revoked",current:false}]),"use");
 test("J206 proposal does not supersede approval",jResolve([jReq,{...jReq,version:3,status:"proposed"}]),"use");
 test("J207 verified rejected alternative does not govern",jResolve([jReq,{...jReq,version:3,status:"rejected",effective:false}]),"use");
 test("J208 rejected alternative cannot authorize",jResolve([{...jReq,status:"rejected",effective:false}]),"hold");
 test("J209 unrelated negative requirement not required",jResolve([jReq,{...jOther,status:"revoked"}]),"use");
 test("J210 required revoked complementary requirement",jResolve([jReq,{...jOther,status:"revoked"}],["R","S"]),"hold");
 test("J211 unresolved governing revocation not ignored",jResolve([jReq,{...jReq,status:"revoked",verified:false}]),"hold");
 test("J212 record order cannot remove conflict",jResolve([{...jReq,status:"revoked"},jReq]),"hold");
 test("J213 legacy single requirement conflict",resolveAuthority([a,{...a,status:"revoked"}],"offer",null).result,"hold");
 test("J214 another scope revocation not governing",jResolve([jReq,{...jReq,status:"revoked",scope:"other-offer"}]),"use");
 test("J215 complementary approved requirements",jResolve([jReq,jOther],["R","S"]),"use");
 test("J216 completeness even when caller omits applicable approved requirement",jResolve([jReq,jOther]),"hold");
 test("J217 non-governing approved alternative cannot grant authority",jResolve([{...jReq,effective:false}]),"hold");
 test("J218 unverified alternative classification cannot dismiss contradiction",jResolve([jReq,{...jReq,status:"revoked",effective:false,verified:false}]),"hold");
 test("J219 explicit effective replacement after historical supersession",jResolve([jReq,{...jReq,status:"superseded",version:1,current:false}]),"use");
 test("J220 valid rejection of separate alternative in reverse order",jResolve([{...jReq,status:"rejected",version:3,effective:false},jReq]),"use");
 test("J221 disputed governing record still blocks",jResolve([jReq,{...jReq,status:"disputed"}]),"hold");
 test("J222 known substantive conflict remains blocking",jResolve([jReq,{...jOther,conflict:true}],["R","S"]),"hold");
 test("J223 non-governing approved alternative not counted as requirement",jResolve([jReq,{...jReq,version:3,effective:false}]),"use");
 test("J224 legacy current negative status different revision ambiguous",jResolve([jReq,{...jReq,status:"rejected",version:3}]),"hold");
 test("J225 historical decisions retained even if same version",jResolve([{...jReq,current:false,status:"revoked"},jReq]),"use");

 const jOpen=migration(legacy,{...mx,changed:["identity"]}).state;
 const jRepair=(s,changed,extra={})=>migration(s,{...mx,target:s.method,repair:true,repairAuthorized:true,changed,...extra});
 const jBlocked={...jOpen,currentGateReview:[{...jOpen.currentGateReview[0],disposition:"blocked",reason:"mandatory blocker",evidence:"verified finding"}]};
 const jClosed={...jOpen,currentReview:[],currentGateReview:[]}; // reconciled confirmed closure by the existing gate process
 const jMulti={...legacy,currentGates:[{id:"G05",scope:"identity",version:2,use:"internal",dependencyId:"identity-2-internal",status:"approved"},{id:"G05",scope:"identity",version:2,use:"public",dependencyId:"identity-2-public",status:"blocked"},{id:"G05",scope:"identity",version:3,use:"internal",dependencyId:"identity-3-internal",status:"approved"}]};
 const jFirst=migration(jMulti,{...mx,changed:["identity-2-internal"]}).state;
 const jSecond=jRepair(jFirst,["identity-2-public"]).state;
 test("J101 no-change repair preserves open review",jRepair(jOpen,[]).state.currentGateReview,jOpen.currentGateReview);
 test("J102 unrelated repair preserves gate obligation",jRepair(jOpen,["offer"]).state.currentGateReview?.map(g=>g.id).sort(),["G05","G09"]);
 test("J103 next version retains earlier open gate",migration(jOpen,{...mx,target:"next-beta",changed:["offer"]}).state.currentGateReview?.map(g=>g.id).sort(),["G05","G09"]);
 test("J104 unresolved non-gate work survives",jRepair({...jOpen,currentReview:["research","identity"]},["offer"]).state.currentReview,["identity","launch","offer","research"]);
 test("J105 same scope change retains current blocker and evidence",jRepair(jBlocked,["identity"]).state.currentGateReview,jBlocked.currentGateReview);
 test("J106 unrelated repair retains current blocker and evidence",jRepair(jBlocked,["offer"]).state.currentGateReview?.find(g=>g.id==="G05"),jBlocked.currentGateReview[0]);
 test("J107 repeated impact has no duplicate gate obligation",jRepair(jOpen,["identity"]).state.currentGateReview,jOpen.currentGateReview);
 test("J108 confirmed closure not reopened by unrelated work",jRepair(jClosed,["offer"]).state.currentGateReview?.map(g=>g.id),["G09"]);
 test("J109 new change after confirmed closure reopens affected gate",jRepair(jClosed,["identity"]).state.currentGateReview,jOpen.currentGateReview);
 test("J110 migration itself cannot clear unresolved obligations",jRepair(jOpen,[],{resolved:["identity"]}).state.currentGateReview,jOpen.currentGateReview);
 test("J111 pending migration leaves confirmed state intact",jRepair(jOpen,["offer"],{integration:"prepared"}).state,jOpen);
 test("J112 pending candidate preserves older obligations",jRepair(jOpen,["offer"],{integration:"prepared"}).candidate?.currentGateReview?.map(g=>g.id).sort(),["G05","G09"]);
 test("J113 uncertain integration retains last confirmed snapshot",jRepair(jOpen,["offer"],{integration:"unknown"}),{status:"reconcile",state:jOpen});
 test("J114 no-op preserves exact current state",migration(jOpen,{...mx,target:jOpen.method}).state,jOpen);
 test("J115 legacy absence of routing fields supported",migration(legacy,mx).status,"migrated");
 const jLost=copy(jOpen);delete jLost.currentGateReview;
 test("J116 missing prior gate projection requires reconciliation",jRepair(jLost,[]).status,"reconcile");
 const jLostBoth=copy(jOpen);delete jLostBoth.currentGateReview;delete jLostBoth.currentReview;
 test("J117 missing both prior projections requires reconciliation",jRepair(jLostBoth,[]).status,"reconcile");
 test("J118 missing prior projection cannot no-op",migration(jLost,{...mx,target:jLost.method}).status,"reconcile");
 test("J119 existing historical packages preserved",jRepair(jOpen,["offer"]).state.packages,legacy.packages);
 test("J120 existing historical gate rows preserved",jRepair(jOpen,["offer"]).state.gates,legacy.gates);
 test("J121 existing external effects preserved",jRepair(jOpen,["offer"]).state.actions,legacy.actions);
 test("J122 current effective gate rows distinct from historical",jRepair({...jClosed,currentGates:[{id:"G05",scope:"identity",status:"blocked",reason:"current failure"}]},["identity"]).state.currentGateReview?.[0]?.disposition,"blocked");
 test("J123 newly affected current blocker reason retained",jRepair({...jClosed,currentGates:[{id:"G05",scope:"identity",status:"blocked",reason:"current failure"}]},["identity"]).state.currentGateReview?.[0]?.reason,"current failure");
 test("J124 exact version and intended use independent",jSecond.currentGateReview?.map(g=>[g.version,g.use,g.disposition]),[[2,"internal","reopened"],[2,"public","blocked"]]);
 test("J125 later distinct version does not replace prior reviews",jRepair(jSecond,["identity-3-internal"]).state.currentGateReview?.map(g=>[g.version,g.use]),[[2,"internal"],[2,"public"],[3,"internal"]]);
 test("J126 same gate different scope independent",jRepair({...jOpen,currentReview:["other"],currentGateReview:[{id:"G05",scope:"other",disposition:"reopened",requiresReview:true}]},["identity"]).state.currentGateReview?.map(g=>g.scope),["other","identity"]);
 test("J127 previous open scope not repropagated",jRepair({...jOpen,currentReview:["identity"]},[],{dependencies:[{id:"completed-downstream",depends:["identity"]}]}).state.currentReview,["identity"]);
 test("J128 new material change still propagates transitively",jRepair(jOpen,["offer"]).state.currentReview,["identity","launch","offer"]);
 test("J129 stale prepared base cannot adopt",jRepair(jOpen,["offer"],{baseVersion:jOpen.stateVersion-1}).status,"reconcile");
 test("J130 matching confirmed base remains supported",jRepair(jOpen,["offer"],{baseVersion:jOpen.stateVersion}).status,"repaired");
 test("J131 inconsistent current review projections held",jRepair({...jOpen,currentReview:[]},[]).status,"reconcile");
 test("J132 duplicate current gate identity not silently overwritten",jRepair({...jOpen,currentGateReview:[...jOpen.currentGateReview,...jOpen.currentGateReview]},[]).status,"reconcile");
 test("J133 current blocked disposition not downgraded even if historical approved",jRepair(jBlocked,["identity"]).state.currentGateReview?.[0]?.disposition,"blocked");
 test("J134 exact current blocked finding supersedes weaker review disposition",jRepair({...jOpen,currentGates:[{id:"G05",scope:"identity",status:"blocked",reason:"confirmed current failure"}]},["identity"]).state.currentGateReview?.[0]?.disposition,"blocked");
 test("J135 retired scope not recreated from historical gates",jRepair({...jClosed,currentGates:[]},["identity"]).state.currentGateReview,[]);
 test("J136 pending candidate cannot resolve review by owner migration permission alone",jRepair(jOpen,[],{integration:"prepared"}).candidate?.currentGateReview,jOpen.currentGateReview);
 test("J137 original prior state is not mutated",jOpen.currentGateReview,[{id:"G05",scope:"identity",disposition:"reopened",requiresReview:true}]);
return {cases:cases.length,passed:cases.filter(x=>x.pass).length,failures,sweep};
}

const result = beta2();
console.log(JSON.stringify(result, null, 2));
if (result.failures.length) process.exitCode = 1;
