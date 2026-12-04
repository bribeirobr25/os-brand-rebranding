# Digital experience and engineering

Use for digital touchpoints or technology-enabled operations when relevant to the business. Primary phases P08–P09, with early feasibility in P01–P07 and maintenance in P10. Follow the [lifecycle](LIFECYCLE.md), [operating model](OPERATING-MODEL.md), [delivery contract](DELIVERY.md) and [knowledge and continuity](KNOWLEDGE-AND-CONTINUITY.md). This guide supplements existing gates; no technology choice, vendor, account, code change, spending or deployment is authorized by the guide.

## Choose the lightest viable route

Start from the customer journey and operating needs, not a software stack. Existing listings, a booking provider, a marketplace or a manually operated channel may be sufficient. Compare no-build, existing-service, configured and custom-development options using actual constraints: user needs, ownership, access, cost, security/privacy, portability, availability, maintainability and operator capability. Verify real third-party terms and account entitlements if they affect the decision. Avoid speculative infrastructure, dependencies and subscriptions.

A small digital presence can use a short requirements/journey checklist and actual review. For nonvisual maintenance, backend or integration work, reuse the existing applicable experience rules and requirements; document why a new visual concept is unnecessary. Do not waive applicable experience, security or functional checks. A complex transactional system may need explicit architecture decisions, integrations, detailed test evidence and operational recovery. Requirements arise from applicable risk and scope, not from depth labels alone.

## From intent to operating experience

| Activity | Input, action and expected output |
| --- | --- |
| Requirements | Translate the approved strategy, offer specifications, customer tasks, business processes and obligations into measurable requirements with stable IDs, priority, acceptance criteria, source/version and owner. Preserve unapproved assumptions separately. Trace requirements to actual deliverables/tests. |
| Experience | Compare representative flows and visual alternatives on equivalent inputs; carry approved identity masters, content, design rules, accessibility and truthful states into the concept. Distinguish placeholders, static concepts and functioning actions. |
| Feasibility | Investigate material technical, legal, commercial and operational constraints early. Reversible, bounded technical experiments can inform concept design before approval. Label experiments and costs; do not convert them into a committed architecture or deployable system without authority. |
| Architecture and plan | Once sufficiently understood and the applicable experience concept is accepted, choose a maintainable technology/service arrangement. Record meaningful decisions, alternatives, trade-offs, assumptions, dependencies and revisit triggers. Plan small implementation increments with acceptance criteria, cost/owner and expected integration checks. |
| Implement | Create or configure only the authorized scope, with exact source assets and real data rules. Keep one governing source for shared business facts and calculations. Prefer cohesive components, explicit boundaries, minimal actual dependencies and error handling appropriate to the business. Preserve prior versions and verified work. |
| Verify | Run applicable increment checks and review actual integrated journeys. Record scope, version, environment, methods, actual results and limits. Use source inspection, tests, rendered comparisons, operational evidence and independent/qualified review as required. A mock, build or passing local test is not a production result. |
| Deploy and hand off | Before consequential action, verify exact target, authority, applicable readiness, cost and recovery; separate implementation/preview from actual public activation. Confirm the actual environment/version, access boundaries and critical journeys after execution. Record evidence, deviations and recovery options; no blind retries. |
| Operate | Establish owner, support, maintenance, metrics, actual usage/cost and incident/recovery process. Route defects and new needs into the relevant phases. Do not claim ongoing monitoring or operational outcomes without evidence and actual capability. |

The route is iterative, not a waterfall. Revisit affected requirements/experience when feasibility or tests reveal a limitation. Approve concept/implementation scope separately from spending, provisioning, deployment or release.

## Risk-based verification

Select relevant checks before implementing. Record the requirement, exact target/version and conditions, method, result/evidence, review disposition and limitations in existing project records. For changes, follow the shared quality and change review; reproduce issues where possible, inspect similar cases and dependent consumers, define positive/negative/boundary tests and retest actual results. An implemented guard is not proof it ran. An increment pass does not imply the complete customer journey passes.

| Risk surface (only as applicable) | Evidence to obtain |
| --- | --- |
| Brand and content | Actual rendering against approved masters/rules and real offer status; rights, truthful copy, localized language/metadata and relevant device/interaction states. |
| Usability and accessibility | Representative viewport/device, keyboard/focus, navigation, readable content, contrast, errors and assistive interaction; record actual coverage, not blanket certification. |
| Function and integration | Real happy path, invalid input, empty/error states, provider failure, recovery and cross-component behavior; distinguish fixture/mock and real integration evidence. |
| Data and privacy | Necessary data purpose, consent or applicable basis, access, retention, export/deletion and provider responsibilities; protect credentials and sensitive records; verify actual settings and behavior. |
| Access and security | Least privilege and actual server/provider-side controls where needed; direct unauthorized requests, role boundaries, revocation, alternate URLs/assets/cache/exports and other relevant negative paths. Private source storage or noindex is not proof of access restriction. |
| Commerce and capacity | Authoritative prices/currency/tax/shipping or booking terms where relevant, independent expected totals, actual payment/order/capacity state, duplicate/concurrent actions, failure/reconciliation and customer support. Do not fabricate availability or treat a mock payment as money received. |
| Performance and reliability | Representative devices/networks and critical paths; actual latency, availability and resource usage where warranted, bounded retries and failure handling. Avoid arbitrary performance promises or mandatory monitoring services. |
| Infrastructure and recovery | Environment ownership, exact deployment/configuration and provider boundaries; approved cost ceiling and actual entitlement/usage; backup/restore or rollback proportionate to the risk, with safe verification before relying on recovery. |

Where a relevant mandatory check is missing, failed or cannot be run, keep the affected claim blocked and deliver useful permitted partial work. A check that does not apply needs a concrete reason. Do not treat skipped tests, simulated results, successful CI or documentation approval as legal, security, physical or real-environment clearance.

## Release and operational evidence

Record separate facts: designed, implemented, tested (scope and conditions), deployed (specific environment and version), accessible (intended audience), operational (actual process evidence). These are independent claims; a later state does not establish all earlier evidence or approvals. For a live change, verify the intended audience can reach only the intended resources, actual approved content and critical behavior, and relevant recovery. A deployment record is not a customer-journey test; a configuration screen is not proof of live effects.

Use the existing release facts/action record for authorization, observed execution and deviations. Never initiate a blocked release. If an event has already occurred outside the required conditions, record it accurately, retain blockers and propose authorized containment/remediation. Return to G09 for valid release decisions and P10 for actual operating evidence. If the agreed scope ends at a concept or plan, deliver that package without pretending implementation or deployment is included.

## Outputs and handoff

For applicable work, record requirements and acceptance criteria, selected route and architecture rationale, implementation increments, actual artifacts/configuration references, review and test evidence, operating ownership/cost/recovery and unresolved dependencies. Consolidate these in existing worksheets and private state; do not require multiple files for a simple channel. At handoff verify actual integration, intended environment, current source versions, next eligible action and owner. Keep public and restricted material separate, and never publish private project information into the public methodology.
