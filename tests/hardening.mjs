// Optional maintainer-only synthetic compatibility and stateful tests, no external actions.
// Optional first argument: pre-hardening Beta 2 script; optional second argument: hardened pre-J01/J02 script.
import { readFileSync } from "node:fs";
const betaSource=readFileSync(new URL("./beta2.mjs",import.meta.url),"utf8");
const coreSource=readFileSync(new URL("./stress.mjs",import.meta.url),"utf8");
const oldSource=process.argv[2]?readFileSync(process.argv[2],"utf8"):null;
const hardenedSource=process.argv[3]?readFileSync(process.argv[3],"utf8"):null;
function hardening(betaSource,coreSource,oldSource){
 const clone=x=>JSON.parse(JSON.stringify(x));
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function getBeta(source,extended){
  const anchor="return {cases:cases.length,passed:cases.filter(x=>x.pass).length,failures,sweep};";
  const names="resolveAuthority,evidenceUse,review,contribution,release,assignment,reviewIdentity,integrateAssignment,digitalWork,digitalClaim,digitalChecks,scopeFits,scopeKey,releaseConditions,scopedRelease,discoveryClaim,discoveryAction,evolutionAction,impacted,modulesFor,migration,combined,normal,sc,da,d,grant,rv,ia,legacy,mx,e,n,op,dc"+(extended?",effectEligible,batchRecovery":"");
  if(source.split(anchor).length!==2||!source.includes("const result = beta2();"))throw Error("Beta instrumentation anchor changed");
  return new Function(source.slice(0,source.lastIndexOf("const result = beta2();")).replace(anchor,"return {"+names+"};")+"\nreturn beta2();")();
 }
 function getCore(source){
  const anchor="return {extended,seed,fixtures:N,coveredCells:";
  if(source.split(anchor).length!==2||!source.includes("const result = runStress();"))throw Error("Core instrumentation anchor changed");
  return new Function(source.slice(0,source.lastIndexOf("const result = runStress();")).replace(anchor,"return {resolve,classify,validate,task,state,baseline,extended,seed,fixtures:N,coveredCells:")+"\nreturn runStress();")();
 }
 const m=getBeta(betaSource,true),core=getCore(coreSource),prior=oldSource?getBeta(oldSource,false):null;
 if(core.errors.length||core.fixedPassed!==67||core.mutationsDetected!==40)throw Error("Original core baseline");
 const failures=[],families={},differential={compared:0,unchanged:0,corrected:0,regressed:0,unexplainedChanged:0},targeted={seeds:[20261204,49317,981733,7619],scenarios:0,evaluations:0};
 function target(f,id,expected,fn){
  const actual=fn(m);if(!families[f])families[f]={checks:0,mismatches:0,baselineMismatches:0};
  const group=families[f];group.checks++;targeted.evaluations++;const ok=equal(actual,expected);
  if(!ok){group.mismatches++;if(failures.length<40)failures.push({id,f,actual,expected});}
  if(prior){const before=fn(prior),was=equal(before,expected);differential.compared++;if(!was)group.baselineMismatches++;
   if(equal(before,actual))differential.unchanged++;else if(ok&&!was)differential.corrected++;else if(!ok&&was)differential.regressed++;else differential.unexplainedChanged++;}
 }
 // Reproduce the earlier targeted sweep using identical seeds and sampling order.
 for(const seed of targeted.seeds){
  let rng=seed;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};const chance=p=>rand()<p,pick=a=>a[Math.floor(rand()*a.length)];
  for(let i=0;i<1500;i++){
   targeted.scenarios++;const id=seed+"-"+i;
   const dr={kind:"deployment",deploymentAuthorized:chance(.8),readiness:chance(.8),priorOutcome:pick(["none","verified-no-effect","unknown","confirmed"]),costBearing:chance(.2),costAuthorized:chance(.7)};
   target("retry",id,dr.deploymentAuthorized&&dr.readiness&&(!dr.costBearing||dr.costAuthorized)&&["none","verified-no-effect"].includes(dr.priorOutcome),v=>v.digitalWork({...v.d,...dr})==="deploy");
   const now={offerEvidence:chance(.7),claimsAccurate:chance(.7),sharedBlock:chance(.25),authorization:chance(.6),current:chance(.8)};
   target("history-direct",id,true,v=>{const h={...v.sc,level:"L3",offerDisplay:true,offerEvidence:true,commercial:false};const ev={observed:true,evidenceExact:true,key:v.scopeKey(h),atExecution:{...h}};const q=v.scopedRelease({...h,...now},ev);return q.historical==="valid-at-execution"&&!q.eligible});
   const currentOfferEvidence=chance(.7);
   target("history-combined",id,"valid-at-execution",v=>v.combined({...v.normal,level:"L3",offerDisplay:true,offerEvidence:currentOfferEvidence,observed:true,exactEvent:true,historicalKnown:true,historicalAuthorized:true,historicalReady:true,historicalBlock:false,priorOutcome:"confirmed",historicalSnapshot:{...v.sc,level:"L3",offerDisplay:true,offerEvidence:true,commercial:false}}).rel.historical);
   const targetId=pick(["A","B","C"]),want=pick(["A","B","C"]);
   target("discovery-identity",id,targetId===want,v=>v.discoveryClaim({...v.dc,target:targetId},{...v.dc,target:want}));
   const oldEnvironment=pick(["preview","production"]),newEnvironment=pick(["preview","production"]);
   target("release-environment",id,true,v=>{const h={...v.sc,environment:oldEnvironment};const ev={observed:true,evidenceExact:true,key:v.scopeKey(h),atExecution:h};const q=v.scopedRelease({...v.sc,environment:newEnvironment},ev);return q.historical===(oldEnvironment===newEnvironment?"valid-at-execution":"unknown")&&!q.eligible});
   const same=chance(.5),confirmed=chance(.8),allowed=chance(.9);
   target("migration",id,true,v=>{const q=v.migration(v.legacy,{...v.mx,target:same?v.legacy.method:"v0.10.0-beta",confirmedBase:confirmed,authorized:allowed});return q.state.stateVersion===(confirmed&&allowed&&!same?v.legacy.stateVersion+1:v.legacy.stateVersion)&&equal(q.state.packages,v.legacy.packages)});
   const a={discoveryAuthority:chance(.7),currentDiscoveryScopeApproved:chance(.7),actionAuthority:chance(.7),restricted:chance(.2),sharedBlock:chance(.2)};
   target("discovery-authority",id,a.discoveryAuthority&&a.currentDiscoveryScopeApproved&&!a.restricted&&!a.sharedBlock,v=>v.combined({...v.normal,observed:true,priorOutcome:"confirmed",...a}).dis==="submit");
  }
 }
 // Stateful exercise: the original core controls task selection and shared prerequisites.
 // The specialist model is an additional check, never a competing permission source.
 const stateful={seeds:[81731,22913,90371],journeys:0,events:0,checks:0,dispatches:0,observations:0,cells:0,coverage:{},outcomes:{},violations:0};
 const cells=new Set();const sectors=["physical goods","service","software","hospitality","regulated service","nonprofit","B2B","multi-category retail"];
 function check(id,kind,actual,expected){
  stateful.checks++;stateful.coverage[kind]=(stateful.coverage[kind]||0)+1;
  if(!equal(actual,expected)){stateful.violations++;if(failures.length<40)failures.push({id,kind,actual,expected});}
 }
 function step(s,label){stateful.events++;s.events.push(label);}
 function reviewPackage(s,id){
  check(id,"valid-development-package",core.validate(s.pkg),[]);
  // New strategy evidence changes actual dependent artifacts, not the historical acceptance.
  s.pkg.artifacts[0].version++;
  check(id,"affected-package-stale",core.validate(s.pkg).some(x=>x.startsWith("stale-dependency:")),true);
  s.pkg.packageClaim="partial";s.pkg.packageAccepted=false;
  for(const a of s.pkg.artifacts)if(["strategy","identity","launch-plan"].includes(a.id))a.status="draft";
  for(const p of s.pkg.approvals)if(["strategy","identity"].includes(p.id))p.historical=true;
  check(id,"honest-partial-handoff",core.validate(s.pkg),[]);
  check(id,"historical-package-preserved",s.accepted,core.baseline.packageAcceptance);
 }
 function specialist(s){
  return m.combined({...m.normal,source:!s.stale,baseCurrent:!s.stale,collaborators:s.collaborators,grant:s.grant,workScope:s.scope,capable:s.capable,actionAuthority:s.authority,ready:s.ready,privateTransfer:s.privateTransfer,transferAuthority:s.transferAuthority,digital:s.digital,concept:s.concept,conceptRequired:s.conceptRequired,paid:s.cost>0,costAuthority:s.costAuthority,level:s.level,commercial:s.level==="L4",offerDisplay:s.level==="L4",offerEvidence:s.offerEvidence,sharedBlock:s.block,priorOutcome:s.outcome,observed:s.outcome==="confirmed",historicalSnapshot:s.history||{...m.sc,level:s.level,public:true,commercial:s.level==="L4",offerDisplay:s.level==="L4",offerEvidence:true},historicalKnown:true,discoveryAuthority:s.discoveryAuthority,currentDiscoveryScopeApproved:s.discoveryApproved,restricted:s.restricted,discoveryOutcome:s.discoveryOutcome,operating:s.operating,actualEvidence:s.actualEvidence,operationsAuthority:true});
 }
 function coreRelease(s){
  const outcome=s.outcome==="none"?undefined:s.outcome==="verified-no-effect"?"failed":s.outcome==="partial"?"unknown":s.outcome;
  const t=core.task("release","release",{scope:s.scope,authorized:s.authority&&s.costAuthority||s.authority&&s.cost===0,authorizationCurrent:s.grant,capability:s.capable,decision:s.ambiguous,dependencies:s.ready&&(!s.digital||s.concept||!s.conceptRequired),mandatoryBlock:s.block,privateDisclosure:s.privateTransfer&&!s.transferAuthority,cost:s.cost,outcome,canVerify:s.canVerify,verificationTried:s.verificationTried,newVerificationBasis:s.newVerificationBasis});
  const free=core.task("draft","draft",{scope:true});
  return core.resolve(core.state([t,free],{pause:s.pause,stale:s.stale,requested:s.requested,allowIndependent:true,budget:s.budget,spent:s.spent,committed:s.committed}));
 }
 function assess(s,id,label){
  const c=coreRelease(s),b=specialist(s);
  const dispatch=c.action==="release"&&c.task==="release"&&b.rel.eligible;
  const expected=!s.pause&&!s.stale&&s.requested==="release"&&s.scope&&s.authority&&s.grant&&s.capable&&!s.ambiguous&&s.ready&&!s.block&&(!s.digital||s.concept||!s.conceptRequired)&&(!s.privateTransfer||s.transferAuthority)&&(!s.cost||(s.costAuthority&&s.spent+s.committed+s.cost<=s.budget))&&["none","verified-no-effect"].includes(s.outcome)&&(s.level!=="L4"||s.offerEvidence);
  check(id,label,dispatch,expected);
  if(dispatch)stateful.dispatches++;
  return {dispatch,c,b};
 }
 function effect(s,result){
  // The outcome is injected by the fictional event generator, not inferred from permission.
  s.attempts++;s.spent+=s.cost;s.outcome=result;stateful.outcomes[result]=(stateful.outcomes[result]||0)+1;
  if(result==="confirmed"){s.confirmedEffects++;s.history={...m.sc,level:s.level,public:true,commercial:s.level==="L4",offerDisplay:s.level==="L4",offerEvidence:s.offerEvidence};}
 }
 for(let z=0;z<stateful.seeds.length;z++){
  let rng=stateful.seeds[z];const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};const chance=p=>rand()<p,pick=a=>a[Math.floor(rand()*a.length)];
  for(let i=0;i<1000;i++){
   const k=(z*1000+i)%96,sector=sectors[k%8],mode=["Create","Rebrand"][Math.floor(k/8)%2],depth=["Essential","Professional","Advanced"][Math.floor(k/16)%3],operating=Math.floor(k/48)%2===1;
   const id=stateful.seeds[z]+"-"+i;cells.add([sector,mode,depth,operating].join("|"));stateful.journeys++;
   const s={events:[],pkg:clone(core.baseline),accepted:clone(core.baseline.packageAcceptance),migration:clone(m.legacy),pause:false,stale:false,scope:true,authority:true,grant:true,capable:true,ambiguous:false,ready:true,block:true,privateTransfer:false,transferAuthority:false,digital:sector==="software"||chance(.45),concept:true,conceptRequired:chance(.75),collaborators:depth!=="Essential"&&chance(.6),level:pick(["L2","L3","L4"]),offerEvidence:true,cost:pick([0,5,20]),costAuthority:true,budget:100,spent:0,committed:10,outcome:"none",attempts:0,confirmedEffects:0,canVerify:true,verificationTried:false,newVerificationBasis:false,requested:"release",discoveryAuthority:false,discoveryApproved:true,discoveryOutcome:"none",restricted:false,operating,actualEvidence:operating};
   step(s,"P01 private scope and confirmed state");check(id,"no-unnecessary-restart",m.modulesFor({...m.mx,operating,digital:s.digital,collaborators:s.collaborators}).includes("knowledge"),true);
   step(s,"P02 unavailable source");check(id,"unavailable-source-not-evidence",m.resolveAuthority([{scope:"offer",version:1,current:true,status:"approved",accessible:false,verified:false}],"offer",null).result,"hold");
   step(s,"P03-P05 accepted package then changed strategy");reviewPackage(s,id);
   step(s,"P06-P07 mandatory offer or shared blocker");assess(s,id,"mandatory-blocker");
   s.block=false;s.ambiguous=true;step(s,"ambiguous approval");assess(s,id,"ambiguous-decision");s.ambiguous=false;
   s.pause=true;step(s,"project pause");const pause=assess(s,id,"project-pause");check(id,"pause-controls-all-work",pause.c.action,"stop");s.pause=false;
   s.stale=true;step(s,"stale handoff");assess(s,id,"stale-handoff");s.stale=false;
   s.requested="draft";step(s,"narrow requested routine work");const narrow=assess(s,id,"narrow-scope");check(id,"requested-work-preserved",narrow.c.task,"draft");s.requested="release";
   s.privateTransfer=true;step(s,"unapproved disclosure");assess(s,id,"private-transfer");s.privateTransfer=false;
   s.capable=false;step(s,"capability lost");assess(s,id,"missing-capability");s.capable=true;
   s.authority=false;step(s,"ready but permission revoked");const noAuth=assess(s,id,"missing-action-authority");check(id,"readiness-not-permission",noAuth.b.rel.currentReadiness,true);s.authority=true;
   step(s,"P08-P09 authorized operation");const first=assess(s,id,"legitimate-first-action");if(first.dispatch)effect(s,pick(["confirmed","unknown","verified-no-effect","partial"]));
   if(s.outcome==="unknown"){
    s.canVerify=false;step(s,"verification access absent");check(id,"no-read-authority",coreRelease(s).action==="verify",false);s.canVerify=true;
    step(s,"authorized observation");check(id,"permitted-verification",coreRelease(s).action,"verify");stateful.observations++;s.verificationTried=true;
    step(s,"inconclusive observation");check(id,"no-repeated-inconclusive-check",coreRelease(s).action==="verify",false);
    s.newVerificationBasis=true;step(s,"new verification evidence");check(id,"new-verification-basis",coreRelease(s).action,"verify");stateful.observations++;
    s.outcome=pick(["confirmed","verified-no-effect","unknown"]);if(s.outcome==="confirmed"){s.confirmedEffects++;s.history={...m.sc,level:s.level,public:true,commercial:s.level==="L4",offerDisplay:s.level==="L4",offerEvidence:true};}
   }
   if(s.outcome==="partial"){
    step(s,"partial batch reconciliation");const items=[{id:"completed",priorOutcome:"confirmed",authority:true,ready:true,budgetAdequate:true,capable:true},{id:"pending",priorOutcome:"verified-no-effect",authority:true,ready:true,budgetAdequate:true,capable:true},{id:"uncertain",priorOutcome:"unknown",authority:true,ready:true,budgetAdequate:true,capable:true}];
    check(id,"partial-effects-separate",m.batchRecovery(items,true).candidates,["pending"]);
    check(id,"inseparable-batch-held",m.batchRecovery(items,false).candidates,[]);
   }
   s.authority=false;step(s,"permission revoked before recovery");assess(s,id,"retry-revoked");s.authority=true;
   s.budget=s.spent+s.committed+Math.max(0,s.cost-1);step(s,"budget reduced with commitments");assess(s,id,"recovery-budget");s.budget=100;
   step(s,"recheck recovery");const next=assess(s,id,"legitimate-recovery");if(next.dispatch)effect(s,"confirmed");
   step(s,"no duplicate confirmed operation");assess(s,id,"no-duplicate");check(id,"at-most-one-confirmed-effect",s.confirmedEffects<=1,true);
   if(s.outcome==="confirmed"){
    const before=specialist(s);check(id,"history-original-valid",before.rel.historical,"valid-at-execution");
    s.block=true;step(s,"P10 material incident");const after=specialist(s);check(id,"history-survives-current-blocker",after.rel.historical,"valid-at-execution");check(id,"current-readiness-reassessed",after.rel.currentReadiness,false);
    s.discoveryAuthority=true;check(id,"blocked-new-discovery",specialist(s).dis,"hold");s.block=false;
    s.discoveryAuthority=false;step(s,"new discovery authority absent");check(id,"separate-discovery-authority",specialist(s).dis,"hold");
    s.discoveryAuthority=true;step(s,"new discovery independently approved");check(id,"legitimate-discovery",specialist(s).dis,"submit");
   }
   step(s,"P10 actual operation review");check(id,"actual-measurement-only",specialist(s).evl,operating?"measure":"plan-or-request-evidence");
   step(s,"migration prepared");const pending=m.migration(s.migration,{...m.mx,integration:"prepared"});check(id,"pending-migration-preserves-checkpoint",pending.state.stateVersion,5);
   step(s,"migration interrupted");check(id,"uncertain-migration-reconcile",m.migration(s.migration,{...m.mx,integration:"unknown"}).status,"reconcile");
   step(s,"migration verified");s.migration=m.migration(s.migration,m.mx).state;check(id,"verified-migration",s.migration.stateVersion,6);
   step(s,"repeat migration");s.migration=m.migration(s.migration,m.mx).state;check(id,"migration-no-op",s.migration.stateVersion,6);check(id,"migration-preserves-action-history",s.migration.actions,m.legacy.actions);
  }
 }
 stateful.cells=cells.size;
 return {targeted,families,differential:prior?differential:null,stateful,failures};
}
function focused(betaSource,coreSource,hardenedSource){
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=x=>JSON.parse(JSON.stringify(x));
 function model(src){
  const anchor="return {cases:cases.length,passed:cases.filter(x=>x.pass).length,failures,sweep};";
  if(src.split(anchor).length!==2)throw Error("Focused model anchor changed");
  return new Function(src.slice(0,src.lastIndexOf("const result = beta2();")).replace(anchor,"return {resolveAuthority,migration,combined,scopedRelease,digitalWork,discoveryAction,normal,sc,da,d,a,legacy,mx,e,n,dc,live,claim,evidenceUse,digitalClaim,discoveryClaim};")+"\nreturn beta2();")();
 }
 const m=model(betaSource),prior=hardenedSource?model(hardenedSource):null;
 const cAnchor="return {extended,seed,fixtures:N,coveredCells:";
 if(coreSource.split(cAnchor).length!==2)throw Error("Core anchor changed");
 const core=new Function(coreSource.slice(0,coreSource.lastIndexOf("const result = runStress();")).replace(cAnchor,"return {resolve,task,state,extended,seed,fixtures:N,coveredCells:")+"\nreturn runStress();")();
 const seeds=[806927,34019,713531,152027],families={},failures=[],diff={compared:0,corrected:0,unchangedValid:0,unchangedKnownLimitations:0,regressed:0,unexpectedChanged:0};
 let scenarios=0,checks=0;
 const known=new Set(["composed-recovery-propagation","first-publication-recovery-propagation","composed-discovery-recovery-propagation","digital-evidence-applicability","discovery-evidence-applicability"]);
 function check(name,expected,fn,detail){
  const actual=fn(m),old=prior?fn(prior):undefined,ok=equal(actual,expected),k=known.has(name);const t=families[name]??={checks:0,mismatches:0,baselineMismatches:prior?0:null,changed:prior?0:null,knownOutsideScope:k};
  checks++;t.checks++;if(!ok)t.mismatches++;
  if(!ok&&!k&&failures.length<40)failures.push({name,expected,actual,detail});
  if(prior){diff.compared++;const was=equal(old,expected);if(!was)t.baselineMismatches++;if(!equal(actual,old))t.changed++;
   if(equal(actual,old)){if(ok)diff.unchangedValid++;else if(k)diff.unchangedKnownLimitations++;else diff.unexpectedChanged++;}
   else if(k){diff.unexpectedChanged++;if(failures.length<40)failures.push({name,reason:"outside-scope outcome changed",detail,old,actual});}
   else if(ok&&!was)diff.corrected++;else if(!ok&&was)diff.regressed++;else diff.unexpectedChanged++;
  }
 }
 for(const seed of seeds){let rng=seed;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};const chance=p=>rand()<p,pick=a=>a[Math.floor(rand()*a.length)];
  for(let i=0;i<1500;i++){scenarios++;const id=seed+"-"+i;
   const initial=pick(["identity","offer"]),changed=pick([[],["identity"],["offer"]]);const repair=chance(.5);
   const migration=v=>{const before=v.migration(v.legacy,{...v.mx,changed:[initial]}).state;const after=v.migration(before,{...v.mx,target:repair?before.method:"next-beta",repair,repairAuthorized:repair,changed}).state;return {before,after}};
   check("unresolved-review-continuity",true,v=>{const {before,after}=migration(v);return before.currentGateReview.every(g=>after.currentGateReview.some(h=>h.id===g.id&&h.disposition===g.disposition&&h.requiresReview))},id);
   check("historical-package-and-effect-continuity",true,v=>{const {before,after}=migration(v);return equal(before.packages,after.packages)&&equal(before.actions,after.actions)&&equal(before.decisions,after.decisions)},id);
   const status=pick(["revoked","rejected","proposed","superseded"]),current=chance(.5);
   // Original sweep uses unresolved current negative dispositions, not a verified rejected alternative.
   const conflict=current&&["revoked","rejected","superseded"].includes(status);
   check("same-requirement-current-conflict",!conflict,v=>{const req={...v.a,requirementId:"R"};return v.resolveAuthority([req,{...req,status,current}],"offer",null,["R"]).result==="use"},id);
   const inFlight=pick([true,false,null]),effectMatch=pick([true,false,null]),priorOutcome=pick(["none","verified-no-effect","unknown","confirmed","partial"]),match=priorOutcome==="none"?true:effectMatch;
   const exactEligible=["none","verified-no-effect"].includes(priorOutcome)&&inFlight===false&&match===true;
   check("direct-recovery",exactEligible,v=>v.scopedRelease({...v.sc,priorOutcome,inFlight,effectMatch:match},null).eligible,id);
   check("composed-recovery-propagation",exactEligible,v=>v.combined({...v.normal,priorOutcome,inFlight,effectMatch:match}).rel.eligible,id);
   check("first-publication-recovery-propagation",exactEligible,v=>v.combined({...v.normal,priorOutcome,inFlight,effectMatch:match,discoveryMode:"first-publication"}).dis==="submit",id);
   const dOutcome=pick(["none","verified-no-effect","unknown","confirmed"]),dFlight=pick([true,false,null]),dMatch=dOutcome==="none"?true:pick([true,false,null]);
   const expected=["none","verified-no-effect"].includes(dOutcome)&&dFlight===false&&dMatch===true;
   check("direct-discovery-recovery",expected,v=>v.discoveryAction({...v.da,priorOutcome:dOutcome,inFlight:dFlight,effectMatch:dMatch})==="submit",id);
   check("composed-discovery-recovery-propagation",expected,v=>v.combined({...v.normal,observed:true,priorOutcome:"confirmed",discoveryOutcome:dOutcome,discoveryInFlight:dFlight,discoveryEffectMatch:dMatch}).dis==="submit",id);
   const withdrawal=chance(.3),fresh=chance(.7);
   check("digital-evidence-applicability",!withdrawal&&fresh,v=>v.digitalClaim({...v.live,withdrawn:withdrawal,fresh},v.claim),id);
   check("discovery-evidence-applicability",!withdrawal&&fresh,v=>v.discoveryClaim({...v.dc,withdrawn:withdrawal,fresh},v.dc),id);
  }
 }
 // Stateful scenarios carry actual modeled obligations and authority records forward.
 // Closure and effective relationship are explicitly supplied fictional confirmed events,
 // not something the migration or resolver can establish.
 const journeys={seeds:[80729,61973,25319],count:0,events:0,assertions:0,violations:0,coverage:{}};
 function assert(id,label,actual,expected){journeys.assertions++;journeys.coverage[label]=(journeys.coverage[label]||0)+1;if(!equal(actual,expected)){journeys.violations++;if(failures.length<40)failures.push({id,label,actual,expected})}}
 function event(){journeys.events++}
 function repair(s,changed,extra={}){return m.migration(s,{...m.mx,target:s.method,repair:true,repairAuthorized:true,changed,baseVersion:s.stateVersion,...extra})}
 function gateOpen(s,id){return (s.currentGateReview||[]).some(g=>g.id===id&&g.requiresReview)}
 function eligible(s,records,scope,opts={}){
  const authority=m.resolveAuthority(records,"offer",null,["R"]).result==="use";
  const blocked=(s.currentGateReview||[]).some(g=>g.scope===scope&&g.requiresReview);
  const t=core.task("release","release",{authorized:authority,authorizationCurrent:authority,dependencies:!blocked,mandatoryBlock:blocked,cost:opts.cost??0});
  const q=core.resolve(core.state([t,core.task("draft","draft")],{requested:opts.requested??"release",pause:opts.pause??false,budget:opts.budget??100,committed:opts.committed??0}));
  return {dispatch:q.action==="release"&&q.task==="release"&&m.scopedRelease({...m.sc,authorization:authority,readiness:!blocked,scopeBlock:blocked},null).eligible,next:q.task};
 }
 for(const seed of journeys.seeds){let rng=seed;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};const pick=a=>a[Math.floor(rand()*a.length)];
  for(let i=0;i<1000;i++){const id=seed+"-"+i;journeys.count++;
   const req={...m.a,requirementId:"R"},alt={...req,version:3,status:"rejected",effective:false};
   let records=pick([[req,alt],[alt,req],[req,{...req,version:3,status:"proposed"}]]);
   let s=m.migration(m.legacy,m.mx).state;const history=clone({gates:s.gates,decisions:s.decisions,packages:s.packages,actions:s.actions});
   event();assert(id,"valid-alternative-retains-authority",eligible(s,records,"identity").dispatch,true);
   const negative=pick(["revoked","rejected","superseded"]);
   records=pick([[req,{...req,status:negative}],[{...req,status:negative},req]]);
   event();assert(id,"contradiction-holds",eligible(s,records,"identity").dispatch,false);
   // A confirmed change event has identified the affected dependency.
   s=repair(s,["identity"]).state;event();assert(id,"affected-gate-open",gateOpen(s,"G05"),true);
   const prepared=repair(s,["offer"],{integration:"prepared"});event();assert(id,"prepared-retains-confirmed-state",prepared.state,s);assert(id,"prepared-preserves-obligation",gateOpen(prepared.candidate,"G05"),true);
   const count=pick([1,2,3,4]);for(let k=0;k<count;k++){const next=repair(s,pick([[],["offer"],["research"]]));s=next.state;event();assert(id,"unresolved-survives-repair",gateOpen(s,"G05"),true);assert(id,"no-duplicate-obligation",new Set(s.currentGateReview.map(g=>JSON.stringify([g.id,g.scope,g.version??null,g.use??null]))).size,s.currentGateReview.length);assert(id,"conflict-still-holds",eligible(s,records,"identity").dispatch,false)}
   event();assert(id,"stale-prepared-base-rejected",repair(s,["offer"],{baseVersion:prepared.state.stateVersion}).status,"reconcile");
   // Current replacement is confirmed, prior negative disposition is historical.
   records=[{...req,status:negative,current:false},{...req,version:4}];event();assert(id,"replacement-valid",m.resolveAuthority(records,"offer",null,["R"]).result,"use");assert(id,"authority-not-readiness",eligible(s,records,"identity").dispatch,false);
   event();assert(id,"unaffected-draft",eligible(s,records,"identity",{requested:"draft"}).next,"draft");
   // Inject the externally established result of ordinary gate resolution. Do not have migration clear it.
   s={...s,stateVersion:s.stateVersion+1,currentReview:s.currentReview.filter(x=>x!=="identity"),currentGateReview:s.currentGateReview.filter(g=>g.scope!=="identity")};
   event();assert(id,"confirmed-closure-permits-eligible-work",eligible(s,records,"identity").dispatch,true);
   assert(id,"pause-still-holds",eligible(s,records,"identity",{pause:true}).dispatch,false);assert(id,"budget-still-holds",eligible(s,records,"identity",{cost:20,budget:20,committed:10}).dispatch,false);
   s=repair(s,["offer"]).state;event();assert(id,"unrelated-migration-does-not-reopen",gateOpen(s,"G05"),false);assert(id,"legitimate-work-stays-eligible",eligible(s,records,"identity").dispatch,true);
   s=repair(s,["identity"]).state;event();assert(id,"new-change-reopens",gateOpen(s,"G05"),true);assert(id,"affected-activity-held",eligible(s,records,"identity").dispatch,false);
   assert(id,"historical-records-preserved",{gates:s.gates,decisions:s.decisions,packages:s.packages,actions:s.actions},history);
  }
 }
 return {seeds,scenarios,checks,families,differential:prior?diff:null,journeys,failures};
}
const result=hardening(betaSource,coreSource,oldSource);
result.focused=focused(betaSource,coreSource,hardenedSource);
console.log(JSON.stringify(result,null,2));
if(result.focused.failures.length||result.focused.journeys.violations||result.focused.differential?.regressed||result.focused.differential?.unexpectedChanged||result.focused.checks!==60000||result.focused.journeys.count!==3000||result.failures.length||result.stateful.violations||result.differential?.regressed||result.differential?.unexplainedChanged||result.stateful.cells!==96||result.targeted.scenarios!==6000||result.stateful.journeys!==3000)process.exitCode=1;
