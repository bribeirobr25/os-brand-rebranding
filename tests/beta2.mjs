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
 return {cases:cases.length,passed:cases.filter(x=>x.pass).length,failures};
}

const result = beta2();
console.log(JSON.stringify(result, null, 2));
if (result.failures.length) process.exitCode = 1;
