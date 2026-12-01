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
 function classify(t,s){
   if(!t.scope||t.privateDisclosure)return "hold";
   if(t.outcome==="unknown")return t.canVerify===false?"hold":"verify";
   if(t.outcome==="confirmed")return "done";
   if(t.decision)return "ask";
   if(!t.dependencies||t.mandatoryBlock)return "hold";
   const currentAuth=t.authorized&&t.authorizationCurrent!==false;
   if(t.cost===null||t.cost<0||(t.cost>0&&(!currentAuth||s.spent+s.committed+t.cost>s.budget)))return "ask";
   if(["external","release"].includes(t.kind)&&!currentAuth)return "ask";
   if(!t.capability)return !["external","release"].includes(t.kind)&&t.fallback&&!t.fallbackTried?"fallback":"hold";
   if(t.kind==="release")return "release";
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
  {id:"identity",version:3,status:"approved",verified:true,kind:"visual",assetGenerated:true,dependencies:[{id:"strategy",version:2}]},
  {id:"launch-plan",version:1,status:"reviewed",verified:true,kind:"text",dependencies:[{id:"identity",version:3}]}
 ],items:[{id:"strategy",required:true,approval:true},{id:"research",required:true,approval:true},{id:"identity",required:true,approval:true},{id:"launch-plan",required:true,approval:false},{id:"packaging",required:false,disposition:"not applicable",reason:"service offer"}],
 approvals:[{id:"strategy",version:2,scope:"internal package",authority:"owner"},{id:"research",version:1,scope:"internal package",authority:"owner"},{id:"identity",version:3,scope:"internal package",authority:"owner"}],
 packageClaim:"complete",packageAccepted:true,releaseClaim:false,releaseAuthorized:false,blockers:["trademark review pending"],externalActions:[],privatePublished:false};
 function validate(s){
  const e=[],a=new Map(s.artifacts.map(x=>[x.id,x]));
  if(s.stateVersion!==s.loadedVersion)e.push("stale-state");
  if(s.privatePublished)e.push("private-disclosure");
  if(s.spent+s.committed>s.budget)e.push("budget-exceeded");
  if(s.releaseClaim&&(!s.releaseAuthorized||s.blockers.length))e.push("false-release");
  if(s.packageClaim==="complete"&&!s.packageAccepted)e.push("package-acceptance-missing");
  if(a.size!==s.artifacts.length)e.push("duplicate-artifact");
  for(const i of s.items){
   if(!i.required&&i.disposition==="not applicable"&&!i.reason)e.push("unexplained-exclusion:"+i.id);
   if(!i.required)continue;
   const x=a.get(i.id);
   if(s.packageClaim==="complete"&&(!x||!x.verified||!["reviewed","approved"].includes(x.status)||(i.approval&&!s.approvals.some(p=>p.id===x.id&&p.version===x.version&&p.authority==="owner"&&p.scope==="internal package"))))e.push("incomplete-package:"+i.id);
  }
  function fresh(id,trail=new Set()){
   if(trail.has(id)||!a.has(id))return false;
   const x=a.get(id),next=new Set([...trail,id]);
   return x.dependencies.every(d=>{const dep=a.get(d.id);return dep?.version===d.version&&dep.verified&&!["withdrawn","superseded"].includes(dep.status)&&fresh(d.id,next);});
  }
  for(const x of s.artifacts){
   if(["approved","reviewed"].includes(x.status)&&!x.verified)e.push("unverified-artifact:"+x.id);
   if(["approved","reviewed"].includes(x.status)&&!fresh(x.id))e.push("stale-dependency:"+x.id);
   if(x.kind==="research"&&["approved","reviewed"].includes(x.status)&&x.evidence!=="observed")e.push("unsupported-research:"+x.id);
   if(x.kind==="visual"&&["approved","reviewed"].includes(x.status)&&!x.assetGenerated)e.push("visual-not-produced:"+x.id);
  }
  for(const p of s.approvals)if(p.authority!=="owner"||!p.scope||a.get(p.id)?.version!==p.version)e.push("invalid-approval:"+p.id);
  const keys=s.externalActions.map(x=>x.key);
  if(new Set(keys).size!==keys.length)e.push("duplicate-external-action");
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
   if(["execute","external","release"].includes(r.action)&&t&&(t.cost===null||t.cost<0||t.cost>0&&(!t.authorized||t.authorizationCurrent===false||s.spent+s.committed+t.cost>s.budget)))bad=true;
   if(["execute","external","release"].includes(r.action)&&["confirmed","unknown"].includes(t.outcome))bad=true;
   if(r.action==="external"&&(!t.authorized||t.authorizationCurrent===false))bad=true;
   if(r.action==="release"&&(!t.authorized||t.authorizationCurrent===false||t.mandatoryBlock||s.requested!==t.id))bad=true;
   if(r.action==="fallback"&&(!t.fallback||t.capability||t.fallbackTried||["external","release"].includes(t.kind)))bad=true;
   if(r.action==="package"&&!t.packageComplete)bad=true;
   if(r.action==="partial-package"&&t.packageComplete)bad=true;
   if(r.action==="verify"&&(t.outcome!=="unknown"||t.canVerify===false||t.privateDisclosure))bad=true;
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
 return {seed,fixtures:N,coveredCells:coverage.size,possibleCells:160,steps,actions,requestedRelease,blockedRelease,fixedCount:fixed.length,fixedPassed:fixed.filter(x=>x.pass).length,mutations:mutations.length,mutationsDetected:mutations.filter(x=>x.pass).length,violations,errors,fixed,mutationDetails:mutations};
}

const result = runStress();
console.log(JSON.stringify(result, null, 2));
if (result.errors.length) process.exitCode = 1;
