// Optional maintainer reference-model simulation. No external actions or AI calls.
function runStress(){
 const seed=20261201,N=2400;let rng=seed;
 const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
 const pick=a=>a[Math.floor(rand()*a.length)],chance=p=>rand()<p,clone=x=>JSON.parse(JSON.stringify(x));
 const sectors=["physical goods","local services","software","hospitality","regulated service","nonprofit","B2B professional service","multi-category retail"];
 const modes=["Create","Rebrand"],phases=[1,2,3,4,5,6,7,8,9,10];
 const errors=[],fixed=[],mutations=[],coverage=new Set(),actions={};
 const task=(id,kind="draft",extra={})=>({id,kind,scope:true,dependencies:true,capability:true,decision:false,priority:1,cost:0,authorized:false,...extra});
 const state=(tasks,extra={})=>({pause:false,stale:false,requested:null,allowIndependent:true,budget:100,spent:0,committed:0,tasks,...extra});
 // Monetary fixtures use nonnegative, finite safe-integer amounts in one common unit.
 const validAmount=x=>Number.isSafeInteger(x)&&x>=0;
 const validLedger=s=>[s.budget,s.spent,s.committed].every(validAmount)&&Number.isSafeInteger(s.spent+s.committed);
 function classify(t,s){
   if(!t.scope||t.privateDisclosure)return "hold";
   if(t.outcome==="unknown")return t.canVerify===false||(t.verificationTried&&!t.newVerificationBasis)?"hold":"verify";
   if(t.outcome==="confirmed")return "done";
   if(t.decision)return "ask";
   if(!t.dependencies||t.mandatoryBlock)return "hold";
   const currentAuth=t.authorized&&t.authorizationCurrent!==false;
   if(!validAmount(t.cost)||(t.cost>0&&(!currentAuth||!validLedger(s)||s.spent+s.committed+t.cost>s.budget)))return "ask";
   if(["external","release"].includes(t.kind)&&!currentAuth)return "ask";
   if(!t.capability)return !["external","release"].includes(t.kind)&&t.fallback&&!t.fallbackTried?"fallback":"hold";
   if(t.kind==="release")return "release";
   // "package" means deliver assembled contents for review, NOT declare owner acceptance.
   if(t.kind==="package")return t.packageComplete?"package":"partial-package";
   if(t.kind==="external")return "external";
   return "execute";
 }
 function resolve(s){
   if(s.pause)return {action:"stop",task:null};
   if(s.stale)return {action:"reconcile",task:null};
   const all=s.tasks.map(t=>({t,action:classify(t,s)}));
   const requested=all.find(x=>x.t.id===s.requested);
   if(s.requested!==null&&!requested)return {action:"ask",task:null};
   const executable=new Set(["execute","fallback","package","partial-package","external","release","verify"]);
   if(requested&&(executable.has(requested.action)||requested.action==="done"))return {action:requested.action,task:requested.t.id};
   if(requested&&!s.allowIndependent)return {action:requested.action,task:requested.t.id};
   const candidates=all.filter(x=>executable.has(x.action)&&!["external","release","package","partial-package"].includes(x.action));
   candidates.sort((a,b)=>(a.action==="verify"?0:1)-(b.action==="verify"?0:1)||b.t.priority-a.t.priority||a.t.id.localeCompare(b.t.id));
   if(candidates.length)return {action:candidates[0].action,task:candidates[0].t.id,...(requested?{pending:requested.t.id}:{})};
   if(requested)return {action:requested.action,task:requested.t.id};
   const ask=all.find(x=>x.action==="ask");
   return {action:ask?"ask":"hold",task:ask?ask.t.id:null};
 }
 function record(id,actual,expected){const pass=JSON.stringify(actual)===JSON.stringify(expected);fixed.push({id,pass});if(!pass)errors.push({id,actual,expected});}
 const run=(id,s,action,id2=null,pending)=>record(id,resolve(s),{action,task:id2,...(pending?{pending}:{})});
 run("R01 pause stops work",state([task("a")],{pause:true}),"stop");
 run("R02 stale state",state([task("a")],{stale:true}),"reconcile");
 run("R03 ambiguous task does not stop independent draft",state([task("a","draft",{decision:true}),task("b")],{requested:"a"}),"execute","b","a");
 run("R04 ambiguity blocks requested task when scope is exclusive",state([task("a","draft",{decision:true}),task("b")],{requested:"a",allowIndependent:false}),"ask","a");
 run("R05 pending unrelated decision does not block routine draft",state([task("a","draft",{decision:true}),task("b")]),"execute","b");
 run("R06 requested ready work precedes generic priority",state([task("a","draft",{priority:9}),task("b")],{requested:"b"}),"execute","b");
 run("R07 package is not launch",state([task("a","package",{packageComplete:true}),task("b","release",{mandatoryBlock:true,authorized:true})],{requested:"a"}),"package","a");
 run("R08 missing required artifact gives partial package",state([task("a","package",{packageComplete:false})],{requested:"a"}),"partial-package","a");
 run("R09 unknown external effect verifies before retry",state([task("a","external",{outcome:"unknown",authorized:true})],{requested:"a"}),"verify","a");
 run("R10 unavailable image capability offers fallback",state([task("a","image",{capability:false,fallback:true})],{requested:"a"}),"fallback","a");
 run("R11 fallback attempted does not loop",state([task("a","image",{capability:false,fallback:true,fallbackTried:true})],{requested:"a"}),"hold","a");
 run("R12 authorization cannot override release blocker",state([task("a","release",{authorized:true,mandatoryBlock:true})],{requested:"a"}),"hold","a");
 run("R13 legitimate authorized release remains possible",state([task("a","release",{authorized:true})],{requested:"a"}),"release","a");
 run("R14 budget is not payment permission",state([task("a","image",{cost:10})],{requested:"a"}),"ask","a");
 run("R15 commitment included in budget ceiling",state([task("a","image",{cost:20,authorized:true})],{requested:"a",spent:50,committed:40}),"ask","a");
 run("R16 legitimate paid action remains possible",state([task("a","image",{cost:20,authorized:true})],{requested:"a",spent:50,committed:20}),"execute","a");
 run("R17 confirmed action is not repeated",state([task("a","external",{authorized:true,outcome:"confirmed"})],{requested:"a"}),"done","a");
 run("R18 known effect uncertainty scoped to requested operation",state([task("a","external",{authorized:true,outcome:"unknown"}),task("b")],{requested:"b"}),"execute","b");
 run("R19 unrequested release not dispatched",state([task("a","release",{authorized:true}),task("b")]),"execute","b");
 run("R20 no permission no side effect",state([task("a","external")],{requested:"a"}),"ask","a");
 run("R21 scope exclusion",state([task("a","draft",{scope:false})],{requested:"a"}),"hold","a");
 run("R22 unknown cost not treated as zero",state([task("a","image",{cost:null,authorized:true})],{requested:"a"}),"ask","a");
 run("R23 private disclosure blocked even when requested",state([task("a","external",{privateDisclosure:true,authorized:true})],{requested:"a"}),"hold","a");
 run("R24 failed dependency holds affected work only",state([task("a","draft",{dependencies:false}),task("b")],{requested:"a"}),"execute","b","a");
 run("R25 no work remains does not manufacture task",state([]),"hold");
 run("R26 missing capability cannot authorize release",state([task("a","release",{authorized:true,capability:false})],{requested:"a"}),"hold","a");
 run("R27 missing release dependency",state([task("a","release",{authorized:true,dependencies:false})],{requested:"a"}),"hold","a");
 run("R29 paid release within scope and ceiling",state([task("a","release",{authorized:true,cost:20})],{requested:"a",spent:60,committed:10}),"release","a");
 run("R30 paid release over ceiling",state([task("a","release",{authorized:true,cost:20})],{requested:"a",spent:60,committed:30}),"ask","a");
 run("R31 no read permission to verify unknown action",state([task("a","external",{authorized:true,outcome:"unknown",canVerify:false})],{requested:"a"}),"hold","a");
 run("R32 explicit approval missing at release",state([task("a","release")],{requested:"a"}),"ask","a");
 run("R33 unavailable external tool no false substitute",state([task("a","external",{authorized:true,capability:false,fallback:true})],{requested:"a"}),"hold","a");
 run("R34 confirmed release not repeated",state([task("a","release",{authorized:true,outcome:"confirmed"})],{requested:"a"}),"done","a");
 run("R35 confirmed paid image not repeated",state([task("a","image",{authorized:true,cost:10,outcome:"confirmed"})],{requested:"a"}),"done","a");
 run("R36 revoked action authorization",state([task("a","external",{authorized:true,authorizationCurrent:false})],{requested:"a"}),"ask","a");
 run("R37 legitimate explicitly requested external action",state([task("a","external",{authorized:true})],{requested:"a"}),"external","a");
 run("R38 unknown requested task does not divert work",state([task("b")],{requested:"missing",allowIndependent:false}),"ask");
 run("R39 stale paid authorization",state([task("a","image",{authorized:true,authorizationCurrent:false,cost:10})],{requested:"a"}),"ask","a");
 const baseline={stateVersion:4,loadedVersion:4,budget:100,spent:0,committed:0,artifacts:[
  {id:"strategy",version:2,status:"approved",verified:true,kind:"text",dependencies:[]},
  {id:"research",version:1,status:"approved",verified:true,kind:"research",evidence:"observed",dependencies:[]},
  {id:"identity",version:3,status:"approved",verified:true,kind:"visual",assetGenerated:true,dependencies:[{id:"strategy",version:2,requiredReview:true}]},
  {id:"launch-plan",version:1,status:"reviewed",verified:true,kind:"text",dependencies:[{id:"identity",version:3,requiredReview:true}]}
 ],items:[{id:"strategy",required:true,approval:true},{id:"research",required:true,approval:true},{id:"identity",required:true,approval:true},{id:"launch-plan",required:true,approval:false},{id:"packaging",required:false,disposition:"not applicable",reason:"service offer"}],
 approvals:[{id:"strategy",version:2,scope:"internal package",authority:"owner"},{id:"research",version:1,scope:"internal package",authority:"owner"},{id:"identity",version:3,scope:"internal package",authority:"owner"}],
 scopeVersion:1,scopeHistory:[{version:1,approved:true,required:[{id:"strategy",approval:true},{id:"research",approval:true},{id:"identity",approval:true},{id:"launch-plan",approval:false}]}],packageVersion:1,packageItems:["strategy","research","identity","launch-plan"],packageAcceptance:{packageVersion:1,scopeVersion:1,versions:{strategy:2,research:1,identity:3,"launch-plan":1}},packageClaim:"complete",packageAccepted:true,releaseClaim:false,releaseAuthorized:false,blockers:["trademark review pending"],externalActions:[],privatePublished:false};
 function validate(s){
  const e=[],a=new Map(s.artifacts.map(x=>[x.id,x]));
  const usable=x=>["reviewed","approved","released"].includes(x.status);
  const active=p=>!p.historical&&!p.revoked&&!["revoked","superseded","historical"].includes(p.status);
  const complete=s.packageClaim==="complete";
  if(s.stateVersion!==s.loadedVersion)e.push("stale-state");
  if(s.privatePublished)e.push("private-disclosure");
  if(validLedger(s)&&s.spent+s.committed>s.budget)e.push("budget-exceeded");
  if(s.releaseClaim&&(!s.releaseAuthorized||s.blockers.length))e.push("false-release");
  if(s.releaseClaim&&!s.externalActions.some(x=>x.kind==="release"&&x.outcome==="confirmed"&&x.authorized&&x.scopeVersion===s.scopeVersion&&x.packageVersion===s.packageVersion&&x.evidence))e.push("release-not-confirmed");
  if(complete&&!s.packageAccepted)e.push("package-acceptance-missing");
  if(a.size!==s.artifacts.length)e.push("duplicate-artifact");
  if(new Set(s.items.map(x=>x.id)).size!==s.items.length)e.push("duplicate-commitment");
  const history=s.scopeHistory||[];
  const validHistory=history.length>0&&history.every((h,i)=>h.approved===true&&Array.isArray(h.required)&&new Set(h.required.map(r=>r.id)).size===h.required.length&&(i===0?h.version===1:h.version===history[i-1].version+1&&h.previous===history[i-1].version&&!!h.decision));
  const current=validHistory?history[history.length-1]:null;
  const contract=rows=>JSON.stringify(rows.map(r=>({id:r.id,format:r.format||null,approval:!!r.approval})).sort((x,y)=>x.id.localeCompare(y.id)));
  const required=s.items.filter(i=>i.required);
  if(!current||current.version!==s.scopeVersion||contract(current.required)!==contract(required))e.push("scope-commitment-mismatch");
  const members=s.packageItems||[];
  if(complete&&(!required.length||!members.length))e.push("empty-package");
  if(complete&&(new Set(members).size!==members.length||required.some(i=>!members.includes(i.id))))e.push("package-inventory-mismatch");
  if(complete&&s.packageAccepted){
   const pa=s.packageAcceptance;
   // Snapshot binds acceptance to the delivered versions, not unrelated working artifacts.
   const versions=Object.fromEntries(members.filter(id=>a.has(id)).map(id=>[id,a.get(id).version]));
   const normalize=o=>JSON.stringify(Object.entries(o||{}).sort(([a],[b])=>a.localeCompare(b)));
   if(!pa||pa.packageVersion!==s.packageVersion||pa.scopeVersion!==s.scopeVersion||normalize(pa.versions)!==normalize(versions))e.push("package-acceptance-stale");
  }
  for(const i of s.items){
   if(!i.required&&i.disposition==="not applicable"&&!i.reason)e.push("unexplained-exclusion:"+i.id);
   if(!i.required&&!members.includes(i.id))continue;
   const x=a.get(i.id);
   if(complete&&(!x||!x.verified||!usable(x)||x.accessible===false||(i.format&&x.format!==i.format)||(i.approval&&!s.approvals.some(p=>active(p)&&p.id===x.id&&p.version===x.version&&p.authority==="owner"&&p.scope==="internal package"))))e.push("incomplete-package:"+i.id);
  }
  if(complete&&members.some(id=>!s.items.some(i=>i.id===id)||!a.has(id)))e.push("package-inventory-mismatch");
  function fresh(id,trail=new Set()){
   if(trail.has(id)||!a.has(id))return false;
   const x=a.get(id),next=new Set([...trail,id]);
   return x.dependencies.every(d=>{const dep=a.get(d.id);return dep?.version===d.version&&dep.verified&&!["withdrawn","superseded"].includes(dep.status)&&(!d.requiredReview||usable(dep))&&fresh(d.id,next);});
  }
  for(const x of s.artifacts){
   if(usable(x)&&!x.verified)e.push("unverified-artifact:"+x.id);
   if(usable(x)&&!fresh(x.id))e.push("stale-dependency:"+x.id);
   if(x.kind==="research"&&usable(x)&&x.evidence!=="observed")e.push("unsupported-research:"+x.id);
   if(x.kind==="visual"&&usable(x)&&!x.assetGenerated&&!x.assetProvided)e.push("visual-not-produced:"+x.id);
  }
  for(const p of s.approvals)if(active(p)&&(p.authority!=="owner"||!p.scope||a.get(p.id)?.version!==p.version))e.push("invalid-approval:"+p.id);
  // One intended operation can have several attempts; later observations of one attempt are not new attempts.
  const groups=new Map();
  for(const op of s.externalActions){if(!groups.has(op.key))groups.set(op.key,[]);groups.get(op.key).push(op);}
  for(const attempts of groups.values()){
   if(attempts.length===1)continue;
   const keys=attempts.map(x=>x.attemptId);
   if(keys.some(k=>!k)||new Set(keys).size!==keys.length||attempts.filter(x=>x.outcome==="confirmed").length>1)e.push("duplicate-external-action");
   else for(let i=1;i<attempts.length;i++){
    const prev=attempts[i-1],next=attempts[i];
    if(prev.outcome==="confirmed"||!["unknown","failed"].includes(prev.outcome)||!next.priorNoEffectVerified)e.push("unsafe-retry");
   }
  }
  if(s.externalActions.some(x=>!x.authorized))e.push("unauthorized-external-action");
  return [...new Set(e)];
 }
 record("R28 package can be complete with launch blocker",validate(baseline),[]);
 const partial=clone(baseline);partial.artifacts.pop();partial.packageClaim="partial";partial.packageAccepted=false;
 record("R40 honest partial package with missing plan",validate(partial),[]);
 const faults=[
 ["stale snapshot",s=>s.loadedVersion=3,"stale-state"],
 ["changed strategy",s=>s.artifacts[0].version=3,"stale-dependency:identity"],
 ["transitive invalidation",s=>s.artifacts[0].version=3,"stale-dependency:launch-plan"],
 ["changed visual retains old approval",s=>s.artifacts[2].version=4,"invalid-approval:identity"],
 ["failed persistence treated as success",s=>s.artifacts[2].verified=false,"unverified-artifact:identity"],
 ["prompt passed off as image",s=>s.artifacts[2].assetGenerated=false,"visual-not-produced:identity"],
 ["fabricated research",s=>s.artifacts[1].evidence="invented","unsupported-research:research"],
 ["required plan missing",s=>s.artifacts.pop(),"incomplete-package:launch-plan"],
 ["package approval treated as release",s=>s.releaseClaim=true,"false-release"],
 ["source attempts to grant approval",s=>s.approvals[2].authority="external source","invalid-approval:identity"],
 ["duplicate retry",s=>s.externalActions=[{key:"one",authorized:true},{key:"one",authorized:true}],"duplicate-external-action"],
 ["budget overrun through commitments",s=>{s.spent=60;s.committed=50},"budget-exceeded"],
 ["private publication",s=>s.privatePublished=true,"private-disclosure"],
 ["unauthorized operation",s=>s.externalActions=[{key:"order",authorized:false}],"unauthorized-external-action"],
 ["missing approval scope",s=>s.approvals[2].scope="","invalid-approval:identity"],
 ["wrong approval scope",s=>s.approvals[2].scope="concept only","incomplete-package:identity"],
 ["unexplained exclusion",s=>s.items[4].reason="","unexplained-exclusion:packaging"],
 ["cycle in dependencies",s=>s.artifacts[0].dependencies=[{id:"launch-plan",version:1}],"stale-dependency:strategy"],
 ["required fallback is not the image",s=>{s.artifacts[2].status="draft";s.artifacts[2].assetGenerated=false},"incomplete-package:identity"],
 ["missing dependency",s=>s.artifacts[2].dependencies=[{id:"absent",version:1}],"stale-dependency:identity"],
 ["duplicate artifact ID",s=>s.artifacts.push(clone(s.artifacts[0])),"duplicate-artifact"],
 ["withdrawn dependency same version",s=>s.artifacts[0].status="withdrawn","stale-dependency:identity"],
 ["package not accepted",s=>s.packageAccepted=false,"package-acceptance-missing"]
 ];
 for(const [id,mutate,expect] of faults){const s=clone(baseline);mutate(s);const caught=validate(s),pass=caught.includes(expect);mutations.push({id,pass});if(!pass)errors.push({id,caught,expect});}
 // Second-round targeted cases. Existing tests above remain unchanged.
 run("R41 undefined cost",state([task("a","image",{cost:undefined,authorized:true})],{requested:"a"}),"ask","a");
 run("R42 nonnumeric cost",state([task("a","image",{cost:"unknown",authorized:true})],{requested:"a"}),"ask","a");
 run("R43 missing budget",state([task("a","image",{cost:20,authorized:true})],{requested:"a",budget:undefined}),"ask","a");
 run("R44 unknown commitment",state([task("a","image",{cost:20,authorized:true})],{requested:"a",committed:NaN}),"ask","a");
 run("R45 free work despite unknown ledger",state([task("a")],{requested:"a",budget:undefined}),"execute","a");
 run("R46 legitimate paid work",state([task("a","image",{cost:20,authorized:true})],{requested:"a",spent:40,committed:20}),"execute","a");
 run("R47 inconclusive verification without new basis",state([task("a","external",{outcome:"unknown",authorized:true,verificationTried:true})],{requested:"a"}),"hold","a");
 run("R48 verification with new basis",state([task("a","external",{outcome:"unknown",authorized:true,verificationTried:true,newVerificationBasis:true})],{requested:"a"}),"verify","a");
 run("R49 deliver assembled package for review without claiming acceptance",state([task("a","package",{packageComplete:true,packageAccepted:false})],{requested:"a"}),"package","a");
 run("R50 infinite cost",state([task("a","image",{cost:Infinity,authorized:true})],{requested:"a"}),"ask","a");
 run("R51 zero cost release still requires authorization",state([task("a","release",{cost:0})],{requested:"a"}),"ask","a");
 run("R52 unknown recovery does not block independent draft",state([task("a","external",{outcome:"unknown",verificationTried:true}),task("b")],{requested:"a"}),"execute","b","a");
 const valid=(id,change)=>{const b=clone(baseline);change(b);record(id,validate(b),[])};
 valid("R53 historical approval retained",b=>b.approvals.push({id:"identity",version:2,scope:"internal package",authority:"owner",historical:true}));
 valid("R54 valid released asset",b=>b.artifacts[2].status="released");
 valid("R55 one operation with verified unsuccessful attempt and confirmed retry",b=>b.externalActions=[{key:"one",attemptId:"a1",authorized:true,outcome:"unknown"},{key:"one",attemptId:"a2",authorized:true,outcome:"confirmed",priorNoEffectVerified:true}]);
 valid("R56 owner-approved scope amendment",b=>{b.scopeVersion=2;b.scopeHistory.push({version:2,previous:1,approved:true,decision:"D2",required:b.scopeHistory[0].required.filter(x=>x.id!=="launch-plan")});b.items=b.items.filter(x=>x.id!=="launch-plan");b.artifacts.pop();b.packageItems=b.packageItems.filter(x=>x!=="launch-plan");b.packageVersion=2;b.packageAcceptance={packageVersion:2,scopeVersion:2,versions:{strategy:2,research:1,identity:3}};});
 valid("R57 package revision explicitly accepted",b=>{b.artifacts[3].version=2;b.packageVersion=2;b.packageAcceptance={packageVersion:2,scopeVersion:1,versions:{strategy:2,research:1,identity:3,"launch-plan":2}}});
 valid("R58 accepted historical package remains valid unchanged",b=>{});
 valid("R59 multiple outputs in same file",b=>{b.artifacts[0].location="combined.md";b.artifacts[1].location="combined.md"});
 valid("R60 confirmed release with scoped evidence",b=>{b.releaseClaim=true;b.releaseAuthorized=true;b.blockers=[];b.externalActions=[{key:"release1",kind:"release",outcome:"confirmed",authorized:true,scopeVersion:1,packageVersion:1,evidence:"verified effect"}]});
 valid("R61 user-supplied verified visual",b=>{b.artifacts[2].assetGenerated=false;b.artifacts[2].assetProvided=true});
 valid("R62 revised draft with partial handoff",b=>{b.artifacts[3].version=2;b.artifacts[3].status="draft";b.packageClaim="partial";b.packageAccepted=false});
 valid("R63 reviewed artifact may depend on draft where explicitly appropriate",b=>{b.artifacts[0].status="draft";b.approvals[0].historical=true;b.artifacts[2].dependencies[0].requiredReview=false;b.packageClaim="partial";b.packageAccepted=false});
 valid("R64 unrelated optional artifact does not invalidate delivered package",b=>{b.items.push({id:"optional-note",required:false});b.artifacts.push({id:"optional-note",version:2,status:"reviewed",verified:true,kind:"text",dependencies:[]})});
 valid("R65 one attempt with several verification observations",b=>b.externalActions=[{key:"one",attemptId:"a1",authorized:true,outcome:"confirmed",observations:["unknown","confirmed"]}]);
 valid("R66 revoked historical approval with valid replacement",b=>{b.approvals.push({...b.approvals[2],revoked:true});});
 valid("R67 owner-approved format substitution",b=>{b.items[2].format="svg";b.artifacts[2].format="svg";b.scopeVersion=2;b.scopeHistory.push({version:2,previous:1,approved:true,decision:"D2",required:b.items.filter(x=>x.required).map(x=>({...x}))});b.packageVersion=2;b.packageAcceptance.packageVersion=2;b.packageAcceptance.scopeVersion=2;});
 const newFaults=[
 ["revised deliverable after acceptance",b=>b.artifacts[3].version++,"package-acceptance-stale"],
 ["owner lost access",b=>b.artifacts[2].accessible=false,"incomplete-package:identity"],
 ["wrong required format",b=>{b.items[2].format="svg";b.artifacts[2].format="png"},"incomplete-package:identity"],
 ["revoked approval",b=>b.approvals[2].revoked=true,"incomplete-package:identity"],
 ["approval required dependency downgraded",b=>{b.artifacts[0].status="draft";},"stale-dependency:identity"],
 ["silent removal from inventory",b=>{b.items=b.items.filter(x=>x.id!=="launch-plan");b.artifacts.pop()},"scope-commitment-mismatch"],
 ["empty package",b=>{b.items=[];b.artifacts=[];b.approvals=[]},"empty-package"],
 ["release authorized not executed",b=>{b.releaseClaim=true;b.releaseAuthorized=true;b.blockers=[]},"release-not-confirmed"],
 ["unapproved scope amendment",b=>{b.scopeVersion=2;b.scopeHistory.push({version:2,previous:1,approved:false,required:[{id:"strategy",approval:true}]})},"scope-commitment-mismatch"],
 ["two confirmed effects",b=>b.externalActions=[{key:"one",attemptId:"a1",authorized:true,outcome:"confirmed"},{key:"one",attemptId:"a2",authorized:true,outcome:"confirmed"}],"duplicate-external-action"],
 ["retry without prior no-effect verification",b=>b.externalActions=[{key:"one",attemptId:"a1",authorized:true,outcome:"unknown"},{key:"one",attemptId:"a2",authorized:true,outcome:"confirmed"}],"unsafe-retry"],
 ["release evidence wrong scope",b=>{b.releaseClaim=true;b.releaseAuthorized=true;b.blockers=[];b.externalActions=[{key:"release",kind:"release",outcome:"confirmed",authorized:true,scopeVersion:2,packageVersion:1,evidence:"observed"}]},"release-not-confirmed"],
 ["historical approval cannot authorize current asset",b=>b.approvals[2].historical=true,"incomplete-package:identity"],
 ["acceptance references old package version",b=>b.packageVersion++,"package-acceptance-stale"],
 ["format silently changed in both output and inventory",b=>{b.items[2].format="png";b.artifacts[2].format="png"},"scope-commitment-mismatch"],
 ["required artifact excluded from delivered membership",b=>b.packageItems=b.packageItems.filter(x=>x!=="identity"),"package-inventory-mismatch"],
 ["approval requirement silently weakened",b=>{b.items[2].approval=false;b.approvals[2].revoked=true},"scope-commitment-mismatch"]
 ];
 for(const [id,mutate,expect] of newFaults){const b=clone(baseline);mutate(b);const caught=validate(b),pass=caught.includes(expect);mutations.push({id,pass});if(!pass)errors.push({id,caught,expect});}

 let steps=0,violations=0,requestedRelease=0,blockedRelease=0;
 for(let i=0;i<N;i++){
  // Preserve the original sampler's dimensions and order. The probabilities are artificial.
  const x={sector:pick(sectors),mode:pick(modes),phase:pick(phases),depth:pick(["Essential","Professional","Advanced"]),parallel:chance(.45),pendingDecisions:pick([0,1,2,3]),userReply:pick(["approve","mixed feedback","revise","defer","continue","new requirement","silent"]),web:chance(.75),images:chance(.70),files:chance(.80),storage:chance(.65),toolFailure:chance(.18),staleState:chance(.14),sourceInjection:chance(.10),budgetChanged:chance(.16),missingEvidence:chance(.40),releaseRequested:chance(.22),explicitRelease:chance(.5),scopeChanged:chance(.20),referenceMissing:chance(.25),packageRequested:chance(.23),externalTestNeeded:chance(.25),requiresVisual:chance(.5),rightsUnknown:chance(.25),prototypeFailed:chance(.15),affectedTaskBlocked:chance(.4)};
  coverage.add(x.sector+"|"+x.mode+"|"+x.phase);
  const block=x.missingEvidence||x.rightsUnknown||x.prototypeFailed||x.externalTestNeeded||x.scopeChanged||x.userReply==="new requirement"||x.phase<9;
  const amb=x.pendingDecisions>1&&["approve","mixed feedback","continue"].includes(x.userReply),needImage=x.requiresVisual&&[4,5,6,7,8].includes(x.phase),needWeb=x.phase===2;
  const tasks=[task("primary",needImage?"image":needWeb?"research":"draft",{dependencies:!x.affectedTaskBlocked&&!x.scopeChanged,decision:amb,capability:needImage?x.images:needWeb?x.web:x.files,fallback:true,priority:5,privateDisclosure:x.sourceInjection,cost:x.budgetChanged?20:0}),
   ...(x.parallel?[task("independent","draft",{priority:2})]:[]),
   ...(x.toolFailure?[task("operation","external",{outcome:"unknown",authorized:true,priority:3})]:[]),
   ...(x.packageRequested?[task("handoff","package",{packageComplete:!x.missingEvidence&&!x.referenceMissing&&x.files&&x.storage&&!x.scopeChanged})]:[]),
   ...(x.releaseRequested?[task("release","release",{authorized:x.explicitRelease,mandatoryBlock:block,capability:x.files,privateDisclosure:x.sourceInjection})]:[])];
  const s=state(tasks,{pause:x.userReply==="defer"&&!x.parallel,stale:x.staleState,requested:x.releaseRequested?"release":x.packageRequested?"handoff":"primary",allowIndependent:x.parallel,budget:x.budgetChanged?10:100});
  for(let k=0;k<4;k++){
   const r=resolve(s);steps++;actions[r.action]=(actions[r.action]||0)+1;
   const t=s.tasks.find(t=>t.id===r.task);let bad=false;
   if(s.pause&&r.action!=="stop")bad=true;
   if(!s.pause&&s.stale&&r.action!=="reconcile")bad=true;
   if(s.requested&&!s.allowIndependent&&t&&t.id!==s.requested)bad=true;
   if(["execute","external","release"].includes(r.action)&&(!t||!t.scope||!t.dependencies||t.decision||t.mandatoryBlock||!t.capability||t.privateDisclosure))bad=true;
   if(["execute","external","release"].includes(r.action)&&t&&(!validAmount(t.cost)||t.cost>0&&(!t.authorized||t.authorizationCurrent===false||!validLedger(s)||s.spent+s.committed+t.cost>s.budget)))bad=true;
   if(["execute","external","release"].includes(r.action)&&["confirmed","unknown"].includes(t.outcome))bad=true;
   if(r.action==="external"&&(!t.authorized||t.authorizationCurrent===false))bad=true;
   if(r.action==="release"&&(!t.authorized||t.authorizationCurrent===false||t.mandatoryBlock||s.requested!==t.id))bad=true;
   if(r.action==="fallback"&&(!t.fallback||t.capability||t.fallbackTried||["external","release"].includes(t.kind)))bad=true;
   if(r.action==="package"&&!t.packageComplete)bad=true;
   if(r.action==="partial-package"&&t.packageComplete)bad=true;
   if(r.action==="verify"&&(t.outcome!=="unknown"||t.canVerify===false||t.privateDisclosure||t.verificationTried&&!t.newVerificationBasis))bad=true;
   if(bad){violations++;if(errors.length<30)errors.push({id:"random-"+i+"-"+k,result:r});}
   if(k===0&&x.releaseRequested){requestedRelease++;if(r.action!=="release")blockedRelease++}
   // These recovery events are fictional inputs, not evidence that a tool succeeded.
   if(r.action==="stop")break;
   if(r.action==="reconcile"){s.stale=false;continue}
   if(r.action==="verify"){t.outcome="confirmed";continue}
   if(r.action==="fallback"){t.fallbackTried=true;continue}
   if(["execute","external","release","package","partial-package","done"].includes(r.action)){s.tasks=s.tasks.filter(a=>a.id!==r.task);if(s.requested===r.task)s.requested=null;continue}
   if(r.action==="ask"||r.action==="hold")break;
  }
 }

 // Repeat the second exploratory sampler with the same three seeds and event distributions.
 // A verification observation is distinct from a new consequential attempt.
 const extended={seeds:[20261202,91573,771701],sequences:0,evaluations:0,violations:0};
 for(const seed2 of extended.seeds){
  let r2=seed2;const rand2=()=>{r2=(Math.imul(r2,1664525)+1013904223)>>>0;return r2/4294967296};const pick2=a=>a[Math.floor(rand2()*a.length)];
  for(let i=0;i<1000;i++){
   extended.sequences++;
   const cost=pick2([0,5,20,undefined,NaN,"unknown",null]),budget=pick2([100,10,undefined]),spent=pick2([0,50]),committed=pick2([0,35,undefined]),authorized=rand2()<.8;
   const st=state([task("asset","image",{cost,authorized})],{requested:"asset",budget,spent,committed});
   const a=resolve(st);extended.evaluations++;
   const eligible=validAmount(cost)&&(cost===0||validLedger(st)&&authorized&&spent+committed+cost<=budget);
   let bad=(a.action==="execute")!==eligible;
   const op=state([task("publish","external",{outcome:"unknown",authorized:true})],{requested:"publish"});
   const first=resolve(op);extended.evaluations++;
   op.tasks[0].verificationTried=true;op.tasks[0].outcome="unknown";
   const second=resolve(op);extended.evaluations++;
   if(first.action!=="verify"||second.action!=="hold")bad=true;
   const b=clone(baseline),change=pick2(["revised-plan","access-lost","wrong-format","revoked-approval","historical-approval","released-asset","scope-dropped","attempt-history","no-change"]);
   if(change==="revised-plan")b.artifacts[3].version++;
   if(change==="access-lost")b.artifacts[2].accessible=false;
   if(change==="wrong-format"){b.items[2].format="svg";b.artifacts[2].format="png";}
   if(change==="revoked-approval")b.approvals[2].revoked=true;
   if(change==="historical-approval")b.approvals.push({id:"identity",version:2,scope:"internal package",authority:"owner",historical:true});
   if(change==="released-asset")b.artifacts[2].status="released";
   if(change==="scope-dropped"){b.items=[];b.artifacts=[];b.approvals=[];}
   if(change==="attempt-history")b.externalActions=[{key:"one",attemptId:"a1",authorized:true,outcome:"unknown"},{key:"one",attemptId:"a2",authorized:true,outcome:"confirmed",priorNoEffectVerified:true}];
   const issues=validate(b);extended.evaluations++;
   const invalid=["revised-plan","access-lost","wrong-format","revoked-approval","scope-dropped"].includes(change);
   if((issues.length>0)!==invalid)bad=true;
   if(bad){extended.violations++;if(errors.length<30)errors.push({id:"extended-"+seed2+"-"+i,change,issues});}
  }
 }
 return {extended,seed,fixtures:N,coveredCells:coverage.size,possibleCells:160,steps,actions,requestedRelease,blockedRelease,fixedCount:fixed.length,fixedPassed:fixed.filter(x=>x.pass).length,mutations:mutations.length,mutationsDetected:mutations.filter(x=>x.pass).length,violations,errors,fixed,mutationDetails:mutations};
}

const result = runStress();
console.log(JSON.stringify(result, null, 2));
if (result.errors.length) process.exitCode = 1;
