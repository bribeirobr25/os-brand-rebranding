// Optional maintainer-only abstract Beta 2 checks. No external actions, dependencies or AI calls.
function beta2(){
 const failures=[],cases=[];
 const test=(id,actual,expected)=>{const pass=JSON.stringify(actual)===JSON.stringify(expected);cases.push({id,pass});if(!pass)failures.push({id,actual,expected})};
 // The caller supplies authoritative records, already normalized for requirement and scope.
 function resolveAuthority(records,scope,view){
  const relevant=records.filter(r=>r.scope===scope&&r.current&&r.status==="approved");
  if(relevant.length!==1)return {result:"hold",reason:relevant.length?"conflict":"missing"};
  const r=relevant[0];if(!r.accessible||!r.verified)return {result:"hold",reason:"unverified"};
  return {result:"use",version:r.version,refreshView:!!view&&(view.version!==r.version||view.status!==r.status)};
 }
 function evidenceUse(e,need){
  if(!e||!e.observed||e.result!=="pass"||e.kind!==need.kind||e.scope!==need.scope||e.targetVersion!==need.targetVersion||e.condition!==need.condition||!e.fresh||e.withdrawn)return false;
  return !need.independent||e.independent===true;
 }
 function review(required,rows){
  for(const id of required){const hits=rows.filter(x=>x.id===id);if(hits.length!==1)return "blocked";const r=hits[0];if(r.verdict==="fail")return "fail";if(r.verdict!=="pass"||!r.evidence||!r.exact)return "blocked";}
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
 const e={observed:true,result:"pass",kind:"functional",scope:"offer",targetVersion:2,condition:"representative",fresh:true,independent:false};
 const n={kind:"functional",scope:"offer",targetVersion:2,condition:"representative",independent:false};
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
  if(a.consequential&&(!a.actionAuthorized||a.ready!==true)||a.privateTransfer&&!a.transferAuthorized)return "hold";
  if(a.single&&!a.delegated)return a.withinOwnerScope&&a.capable&&a.baseCurrent===true?"execute":"hold";
  if(!a.delegated||!a.grantCurrent||!a.withinOwnerScope||!a.withinGrant||!a.recipientAllowed||!a.capable||!a.baseCurrent)return "hold";
  return "execute";
 }
 function reviewIdentity(a){
  return a.reviewed&&a.actualReviewer&&a.actualReviewer!==a.implementer&&a.separateContext&&a.accessToEvidence&&a.competent?"independent":"not-established";
 }
 function integrateAssignment(a){
  if(!a.authorized||!a.reviewed)return "hold";
  if(a.baseChanged&&!a.reconciled)return "reconcile";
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

 // Digital fixtures classify already scoped work; actual capability and evidence must be verified outside this abstraction.
 function digitalWork(d){
  if(!d.scope||!d.authority||!d.capable)return "hold";
  if(d.kind==="existing-channel")return d.channelSuitable?"use-existing":"review-options";
  if(d.kind==="feasibility")return d.reversible&&d.bounded&&(!d.costBearing||d.costAuthorized)?"explore":"hold";
  if(!d.requirementsKnown||(!d.conceptAccepted&&d.conceptRequired!==false)||!d.planAccepted)return "hold";
  if(d.costBearing&&!d.costAuthorized)return "hold";
  if(d.kind==="implementation")return d.implementationAuthorized?"build":"hold";
  if(d.kind==="deployment")return d.deploymentAuthorized&&d.readiness===true&&d.priorOutcome==="none"?"deploy":"hold";
  return "hold";
 }
 function digitalClaim(e,claim){
  return e.observed===true&&e.result==="pass"&&e.kind===claim.kind&&e.target===claim.target&&e.version===claim.version&&e.environment===claim.environment;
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
  if(!["L1","L2","L3","L4"].includes(s.level)||!s.exact||!s.claimsAccurate)return false;
  if(s.public&&s.level==="L1")return false;
  if(s.commercial&&s.level!=="L4")return false;
  if(s.offerDisplay&&(!["L3","L4"].includes(s.level)||!s.offerEvidence))return false;
  if(s.dataCollection&&!s.dataAuthorized)return false;
  return true;
 }
 function scopeKey(s){return [s.id,s.version,s.channel,s.audience,s.level].join("|")}
 function releaseConditions(s){
  return scopeFits(s)&&s.readiness===true&&s.compliance==="satisfied"&&s.authorization===true&&s.sharedBlock===false&&s.scopeBlock===false;
 }
 function scopedRelease(s,event){
  const matched=event&&event.observed===true&&event.evidenceExact===true&&event.key===scopeKey(s);
  let historical="not-observed";
  if(matched){
   const h=event.atExecution;
   if(!h||scopeKey(h)!==event.key)historical="unverified-at-execution";
   else historical=releaseConditions(h)?"valid-at-execution":h.authorization===false||h.readiness===false||h.sharedBlock===true||h.scopeBlock===true||h.compliance==="failed"||!scopeFits(h)?"deviation":"unverified-at-execution";
  }else if(["unknown","confirmed"].includes(s.priorOutcome)||event&&event.observed===true)historical="unknown";
  const eligible=s.level!=="L1"&&s.current===true&&releaseConditions(s)&&historical==="not-observed"&&["none","verified-no-effect"].includes(s.priorOutcome);
  return {historical,eligible:!!eligible,currentReadiness:s.current===true&&releaseConditions({...s,authorization:true})};
 }
 const sc={id:"launch",version:1,channel:"site",audience:"public",level:"L2",exact:true,claimsAccurate:true,public:true,commercial:false,offerDisplay:false,offerEvidence:false,dataCollection:false,dataAuthorized:false,readiness:true,compliance:"satisfied",authorization:true,sharedBlock:false,scopeBlock:false,current:true,priorOutcome:"none"};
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
  return !!e&&e.observed===true&&e.verified===true&&e.stage===q.stage&&e.channel===q.channel&&e.audience===q.audience&&e.version===q.version&&e.fresh===true;
 }
 function discoveryAction(a){
  if(!a.scope||!a.capable||!a.authority)return "hold";
  if(a.kind==="observe")return "observe";
  if(a.restricted||!a.claimsAccurate||!a.releaseEligible||a.costBearing&&!a.costAuthorized||a.personalData&&!a.dataAuthorized)return "hold";
  return a.kind==="submit"&&["none","verified-no-effect"].includes(a.priorOutcome)?"submit":"hold";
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
 const dc={stage:"inclusion",channel:"directory",audience:"local",version:2,observed:true,verified:true,fresh:true};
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
 return {cases:cases.length,passed:cases.filter(x=>x.pass).length,failures};
}

const result = beta2();
console.log(JSON.stringify(result, null, 2));
if (result.failures.length) process.exitCode = 1;
