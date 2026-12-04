# Knowledge and continuity

Applies across P01–P10 in Create and Rebrand. Use the [operating model](OPERATING-MODEL.md) for shared authority and quality rules, the [private state](../templates/PROJECT-STATE.md) for current progress and the [AI instructions](../AGENTS.md) for execution. This guide adds no permissions or gate. In a small project, keep the same private state document and its existing registers; use an index only when locating or coordinating records is becoming difficult.

## Locate authority and resume

1. Identify the current methodology version, brand/work scope, assigned authority and last confirmed state. Check access to actual relevant records. Search existing records before asking the user to repeat known facts.
2. Locate the authoritative requirement/decision for each material question, with ID, version, scope, decision authority and current status. Several complementary requirements may govern one deliverable; distinguish their identities from their shared scope, and reconcile substantive conflicts rather than assume different IDs establish compatibility. An index points to it; a summary or handover is a derived view, not a second authority. A newer date, integrated document or tool output does not establish approval.
3. Reconcile summary, current source and observed status at resumption, affected decisions and handoff. If the summary alone is stale, use the verified authoritative record and correct the view within permission. If the authority is missing, disputed or unreachable, record the gap and stop affected dependent work, seek the narrow missing input, and continue unaffected authorized work. Do not silently choose between competing approved requirements.
4. Identify existing reusable evidence, dependencies and next eligible work. Keep historical versions and prior decisions; mark replacements rather than erase them. Recheck only material dependencies and evidence for the intended use; preserve unaffected approvals. No source-specific policy transfers automatically between independent brands.

## Record, contribute and integrate

Use the existing state, decision, evidence, artifact and risk records. For each material contribution record its purpose, scope, author role, source/version/date, decision authority if applicable, actual output and evidence limits, dependencies, change rationale and next action/owner. Separate what was requested, proposed, approved, executed, verified and integrated. One record may cover these dimensions; a completed task does not mean its knowledge has entered the current shared state.

- Keep one authoritative record per material rule or decision. A workstream file may be authoritative for details; the current state links to it instead of copying a competing rule. Use stable IDs, check existing IDs before creating another, and record supersession.
- Use only authorized private storage. A simple document, a folder of records or version-controlled workspace can all work. Check read/write capability independently, share minimum necessary context, and never place credentials or real project records in the public method repository.
- Prepare the smallest coherent update from the confirmed base. Check changed paths/records, scope, evidence, authority, privacy, links and affected views. When an update is accepted, verify actual integration/readback at the new version. If the base changed, reconcile overlapping changes; preserve unrelated verified work. Do not overwrite another contributor or claim an unverified write succeeded. If an attempted integration has uncertain or partial effects, retain the last confirmed checkpoint as history, reconcile actual storage and affected records before any write, and do not assume either the old or the proposed state is current. The same rule governs methodology migration; see the [migration procedure](../GETTING-STARTED.md#resume-or-change-methodology-version). A verified owner-maintained manual checkpoint is sufficient when technical storage is not used.
- Record meaningful decisions, findings, failures and dependencies durably, not routine chat or raw logs. Preserve prior evidence and note corrections. A summary can be regenerated from authoritative sources; it never grants spending, publication or other permission.
- When storage or integration is unavailable, supply a recoverable private handoff labeled pending integration; do not treat it as the confirmed current state. Confirm material decisions with the authorized human as required by the operating model.

## Handoff and return to workflow

At each material handoff supply the methodology and base state version, authorized task and constraints, relevant source IDs/versions, actual deliverable locations or contents, review/evidence and limits, integration status, open risks/decisions, and next eligible action with owner/input. Verify the receiving party can access the required material, without expanding access automatically. The receiver reconciles against current authority before acting; prior approvals travel only with their exact scope and version. The next session resumes the affected phase using the existing lifecycle and delivery contract.

For a simple project, a short dated state update with the relevant records is enough. An index, workstream summaries or formal version-control process are optional coordination aids, not extra deliverables or proof of approval.

## Example (fictional)

A bicycle repair service has one private state document. A previous note says the workshop will offer pickup service. The current approved decision removes that option until capacity is verified. The assistant reads the actual decision, updates the summary, preserves old research and continues the approved workshop-service work. If the decision itself cannot be retrieved, the assistant does not promise pickup or assume the old note is valid. No new knowledge platform is needed.
