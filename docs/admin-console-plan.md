# Bricly Admin — internal admin console plan

> **Renamed 24 Nov 2026.** Bricly Control Station is now **Bricly Admin**, and the menu and pages use plain names (plan: [bricly-admin-requests-plan.md](bricly-admin-requests-plan.md) §1). Mission Control → **Overview**, Fulfilment queue → **Requests**, Alerts & playbooks → **Alerts**, Data Doctor → **Data checks**, Integrations health → **Integrations**, Support access → **View as customer**, Usage & adoption → **Usage**, Commercial → **Billing**, Platform → **System**, Compliance → **Privacy**, Staff & security → **Bricly team**. Inside pages: Workspace 360 → the workspace page, Playbook → Steps to fix, Kill switch → Pause, Concierge tab → Requests, Timeline → History, Team & adoption → People, Truth signals → Activity, L1 / L2 sessions → View only / Make changes, P1 / P2 / P3 → Urgent / Today / This week. The sections below keep the original names where they describe the reasoning.

**Status:** Discussion draft for Sam · 2026-11-17
**Audience:** Founders, ops/customer success, engineering
**Scope:** The internal Bricly-staff console for running every customer workspace. This is not the customer-facing Settings area.
**Prototype:** [prototypes/admin/Bricly_Control_Station.html](../prototypes/admin/Bricly_Control_Station.html). See §13.

---

## 1. What we're building and why

Bricly staff need one place to answer four questions about any customer, in under a minute:

1. **Is it working?** Are the account's integrations, imports, jobs and data healthy?
2. **Is it being used?** Are reps actually living in the CRM, which keeps the data true?
3. **What needs us right now?** Alerts, overdue concierge work, stuck onboarding, renewals at risk.
4. **How do we fix it?** Safe, audited tools to look inside an account and repair it. No raw database edits.

### Why Bricly's version is different from a generic SaaS admin

| Bricly reality | What it means for the console |
|---|---|
| Few, very high-value accounts (about 10 customers in Y1, roughly €100–166k ACV each, per PL v19 and the final pricing plan) | Every account gets a white-glove view. The console should be **account-first** (an Workspace 360 screen), not a mass-market cohort tool. One unnoticed broken integration is a renewal risk. |
| **Billing per development**, banded by unit count, with an active-unit cap and a credits allowance | Entitlements belong to the **development**, not just the account. Bricly sets activation-fee clearance; the owner can't self-certify it (`development-setup-and-activation-plan.md` §2). The console is where clearance gets set. |
| **Concierge era**: Studio, renders (~24h SLA), unit-import normalisation and onboarding are done by people | The console must include the **fulfilment queue** with SLAs. Load on that queue is the main capacity bottleneck (`02-mvp-scope.md` §6). |
| **Truth principle**: if reps don't use it, the data is false | Adoption is a first-class health signal, not a vanity metric. |
| WhatsApp is the reps' main interface (Twilio command parser) | WhatsApp health (number status, quality, webhooks, parse failures) is the most important integration to monitor. |
| Unit state propagates everywhere (Available → Hold → Reserved → Sold), gated by approvals | A double-sold unit or a unit marked available after it was sold is the worst data bug we can have. We need **invariant checks** that catch it before the customer does. |
| Malta/EU: GDPR + AML (KYC documents live on opportunities) | Support access is **standing** (written into the contract and DPA), but personal data is only shown inside a logged session with a reason. KYC files need a second approver. Customers can see every session in their audit log. All data stays in the EU. |

### Design principles

1. **Metadata first, PII in a logged session.** Staff see counts, statuses, IDs, error codes and timings by default. Names and phones appear only inside a support session opened with a reason. KYC files also need a second approver.
2. **Every fix is a named, audited, reversible operation**, run through the same domain services as the product (the state machine is server truth, per `07-dev-handoff.md` §5). There is no "edit row" button.
3. **Detect before the customer reports.** Our north-star metric for the console is the share of issues Bricly finds first.
4. **Explainable signals.** Every health score and alert says *why*, links to the evidence, and links to the playbook.
5. **Transparency to the customer.** Staff actions inside a workspace appear in that workspace's own audit log (Settings → Data and privacy). Salesforce and HubSpot both work this way.

---

## 2. What the biggest CRMs do (benchmark)

| Capability | Salesforce | HubSpot | Others (Zendesk, Intercom, Stripe, CS platforms) | Lesson for Bricly |
|---|---|---|---|---|
| **Support access to a customer account** | *Grant Account Login Access*: the customer grants support time-limited access (up to a year), revocable, with actions tracked in the audit trail | Super Admins control access. Partners use *Client Access Manager* with granular, revocable permissions | Best practice: impersonation is read-only by default, with a visible banner, time-boxed, and the real operator's ID logged on every request | **Decided: standing access** (contractual, no per-session customer grant), with a time-box, read-only default, visible banner, a reason per session, and every session shown to the customer. |
| **Configuration audit** | *Setup Audit Trail* (who changed which setting, and when) | Account audit log (Enterprise) | GitHub/Stripe-style append-only event logs | Keep **two logs**: the customer audit log (in-product) and the staff action log (internal, immutable). Show staff actions in both. |
| **Field/record history** | *Field History Tracking*: old value, new value, user, time | Property history on every record | — | Keep per-record history for unit status, opportunity stage, price and ownership. Prototype document chains already keep `hist[]`. |
| **Org health / best-practice check** | *Security Health Check* (scored against a baseline, one-click fixes); *Optimizer* (unused config, technical debt) | *Data Quality Command Center* (duplicates, formatting, property anomalies, weekly digest) | — | Build a **Data Doctor**: scored checks against Bricly invariants, each with a guided fix. |
| **Integration sync health** | Event Monitoring (API, logins, exports) | *Sync Health*: which records synced, were excluded or failed, and why | WhatsApp Cloud API: quality rating, messaging tier, template status, number status, webhook failures | Show a **per-integration health card per account**, with failing records and error reasons. |
| **Platform status / incidents** | *Trust* status site; proactive monitoring for large orgs | status.hubspot.com | Every SaaS: public status page + incident to affected-customer mapping | Map incidents to **affected accounts** so we can reach out proactively. |
| **Customer health score** | Done via Success Cloud / partner tools | Customer success workspace / health properties | Gainsight, ChurnZero and Vitally: a composite of usage, adoption breadth, data freshness, support load, onboarding milestones and billing; trended and explainable; with playbooks | Use **5 explainable pillars** with a manual CSM override that requires a reason. Don't buy Gainsight at 10 customers. |
| **Per-tenant feature control** | Feature licences, permission sets | Tier gating, beta opt-ins | LaunchDarkly-style flags with an audit trail | Use **entitlements + feature flags per account and per development**, all audited. |

Sources are listed in §12.

---

## 3. Console map (information architecture)

Menu groups in the prototype: **Daily work** (Overview, Requests, Workspaces) · **Problems** (Alerts, Data checks, Integrations, View as customer) · **Business** (Usage, Billing) · **Settings** (System, Privacy, Bricly team). Old routes (`#/mission`, `#/queue`, `#/doctor`, `#/commercial`, `#/platform`, `#/compliance`, `#/staff`, `#/accounts`) still open the renamed pages.

```
Control Station
├── 1  Mission Control        – fleet overview, alert inbox, today's SLA queue
├── 2  Workspaces             – directory → Workspace 360
│      └── Developments       – per-development entitlements, activation, readiness
├── 3  Alerts & Playbooks     – alert inbox, rules, runbooks, on-call routing
├── 4  Integrations Health    – WhatsApp, email, lead forms, calendar, ads, MCP
├── 5  Data Doctor            – invariant checks, imports & jobs, repair tools
├── 6  Fulfilment Queue       – Studio briefs, renders, imports, onboarding tasks
├── 7  Support Access         – support sessions, session log, sensitive-data approvals
├── 8  Usage & Adoption       – per account / per rep / per feature
├── 9  Commercial             – plans, bands, credits, invoices, renewals
├── 10 Platform               – system status, incidents, jobs, errors, releases & flags
├── 11 Compliance             – DSARs, retention, deletion, data exports
└── 12 Staff & Security       – staff roles, SSO/MFA, staff action log
```

### 3.1 Mission Control (home)

The first screen of the day.

> **Now Overview.** Top strip of four counts you can click (Requests waiting for us, Due today, Overdue, Urgent alerts). Left: one tile per workspace with stage, health and badges for open requests, new customer replies and alerts. Right: open requests, soonest due first, with **Take it** when nobody has one (it assigns the request to you and opens its work screen), then a one-line link to urgent alerts and a small Slack on-call box. Platform pulse and This week moved off the home screen (System and the workspace tiles cover them).

- **Fleet strip:** one tile per account, showing the health colour, trend arrow, lifecycle stage, renewal date and open-alert count. Sort by "needs attention".
- **Alert inbox:** open alerts by severity (P1–P4), each with account, development, age, owner and playbook link. Actions: Acknowledge, Assign, Snooze (reason required), Resolve.
- **SLA queue:** concierge work due today or overdue (renders, imports, Studio deliveries, onboarding steps).
- **Platform pulse:** API error rate, job backlog, webhook failure rate, open incident banner.
- **This week:** renewals in the next 90 days, onboarding accounts and their days-to-activation, health score movers.

### 3.2 Workspace 360

One page that answers "what's happening with this account?".

| Panel | Contents |
|---|---|
| **Header** | Account name, lifecycle stage (Contracted → Provisioning → Onboarding → Activated → Live → Renewal window → At risk / Churned), health score + top 3 drivers, CSM owner, renewal date, ARR, active support sessions (who, why, until when) |
| **Developments** | Each development: state (Draft / Active / Sold_Out / Archived), size band, activation clearance (paid / covered / outstanding), active units vs allowance, sell-through %, Present readiness (media, level plans, pricing complete) |
| **Team & adoption** | Seats by role, 7- and 28-day active users, per-rep activity (records touched, activities logged, WhatsApp commands, stale opportunities), last owner login |
| **Integrations** | Health card per integration (§3.4), with last success and last error |
| **Data health** | Data Doctor score, failing checks, recent imports (status, rows created/matched/failed, undo window) |
| **Pipeline pulse** (metadata only) | Opportunity counts by journey stage, leads in the last 7/30 days, lead-to-assigned time, approvals pending and approval turnaround, holds expiring |
| **Concierge** | Open Studio requests and renders with SLA status, delivered this month, credits used vs allowance |
| **Timeline** | Merged stream: customer config changes, staff actions, alerts, imports, incidents, support conversations, invoices and notes. Filterable. |
| **Notes & playbooks** | CSM notes, active playbook runs, next scheduled touchpoint |
| **Actions** | Request access · Open read-only view · Run a repair · Adjust entitlement · Pause outbound messaging · Export diagnostics bundle |

### 3.3 Developments (entitlements and activation)

This is the commercial control point the product already depends on.

- **Set activation-fee clearance** to Paid / Covered by terms / Outstanding, with a reference (invoice ID or contract clause). Until it's set, the customer's Activate button stays blocked.
- **Size band and active-unit allowance.** The console shows units counted (available, hold, reserved) against the cap, and warns at 90% and at the cap.
- **Activation readiness checklist:** the same checks the owner sees, plus internal ones (units reviewed, prices present, currency and area units set, media coverage).
- **Revision watch:** staged revisions waiting for the owner to apply, and how long they've been waiting.

### 3.4 Integrations Health

There is one card per integration per account. Each card shows status, last success, error rate (24h/7d), top error reasons, and links to the failing records.

| Integration | What we monitor | Typical alerts |
|---|---|---|
| **WhatsApp (Twilio / Meta)** | Number status (connected / flagged / disabled), quality rating, messaging-limit tier, template approval status, webhook delivery success, per-rep link status, **command parse success rate**, clarifying-question rate | Number flagged or quality dropped to Low · webhook failures above 5% for 15 min · template rejected · a rep's commands failing 3 times in a row · parser success below 80% (product signal) |
| **Email (ESP)** | Domain authentication (SPF/DKIM/DMARC), delivery / bounce / complaint rates, suppression list growth | Bounce rate above 5% · complaint rate above 0.1% · DKIM broken |
| **Hosted lead forms** | Submissions per form per day against baseline, validation failures, duplicate-phone blocks, time to assignment | **A live form gets zero submissions for N days** while ads are running · leads unassigned for more than 2h in business hours |
| **Google Calendar** | Token validity per user, last sync, sync errors | Token expired (rep silently loses calendar sync) |
| **Ads (Meta/Google, v1.2)** | Lead webhook latency and failures, campaign-to-development mapping | Leads delayed more than 15 min · unmapped campaign |
| **DocuSign / Stripe (v1.2)** | Envelope and webhook failures, payment failures | Envelope stuck · deposit webhook missed |
| **MCP / agents (v1.1)** | Token use, tool-call volume and errors per tool, guarded-action rejections | Unusual call volume · repeated rejected guarded actions |
| **AI / credits** | Credits consumed by driver (generation, customisation, assistant), forecast against allowance | Projected to exceed allowance before renewal |

### 3.5 Data Doctor (data integrity and repair)

Data Doctor applies HubSpot's Data Quality Command Center and Salesforce's Health Check to **Bricly's own invariants**. Checks run on a schedule and after every import or bulk change. Each check has a severity, a count, a sample of IDs, and a guided fix.

**Inventory and deals (P1/P2):**
- A unit is Sold or Reserved on more than one active opportunity (double sale).
- A unit is Sold but still appears on other opportunities' shortlists (the propagation rule failed).
- A unit's status disagrees with its opportunity (for example, the opportunity is in Reservation but the unit is Available).
- A hold has expired but the unit is still on Hold, or a hold exists without an approved ApprovalRequest.
- The account is over its active-unit allowance, or a development is Active without activation clearance.
- A unit is missing price, currency or area on an active development.

**Pipeline and ownership (P2/P3):**
- Opportunities are owned by a deactivated user.
- Leads are unassigned beyond the routing SLA.
- An opportunity in the Deal phase has required documents (KYC, POS) outstanding past the stage target.
- A payment milestone is overdue with no activity logged.
- Approvals have been pending longer than X days, which means the manager isn't triaging.

**Contacts and compliance (P1–P3):**
- Duplicate contacts by normalised phone or email (phone uniqueness should block these).
- **An outbound message was sent to an opted-out or Do Not Contact contact (P1 compliance).**
- A DSAR is open and close to its one-month deadline.

**Configuration drift (P2):**
- Settings stages, sources, tags or hold rules that don't match the values the CRM actually uses. This is the P0 from `settings-audit-2026-10.md` §4. In production it becomes a standing check.

**Present / proposal readiness (P3):**
- An active development has units without level-plan placement, or room types without media, or a proposal template with missing data sources.

**Imports and jobs monitor:**
- Every import batch (contacts, opportunities, deals, units, files) shows status, rows created / matched / skipped / failed, failure reasons, approver, and undo-window expiry. The prototype's Data activity (`IH.batches`, 7-day undo) is the customer-side version; the console sees all accounts.
- Background jobs (propagation, notifications, syncs, scheduled checks) show their queue depth, retries and dead letters, each with a Retry button.

**Repair tools (the "solve problems" half):**
- **Named operations only.** Examples: *Release expired hold*, *Re-run unit propagation for development*, *Reassign orphaned opportunities*, *Merge duplicate contacts*, *Undo import batch past window*, *Re-send failed webhook*, *Resync calendar*.
- Every operation follows the same steps: **dry-run preview → reason + ticket → (second approver for P1-class operations) → execute → automatic audit entry in both logs → undo where possible.**
- Bulk scripts that engineers write go through the same framework: registered operation, dry run, audit. Ad-hoc production SQL writes are not allowed.

### 3.6 Fulfilment Queue (concierge)

> **Now Requests** ([bricly-admin-requests-plan.md](bricly-admin-requests-plan.md) §3). One list for everything customers ask Bricly to do (New development, Import units, Floor plans, Renders and images). These are the only request types for now; the design work queue below is retired. Tabs: Needs us · Waiting for customer · With customer · Done; filters for type, workspace and Mine. Columns: Request · Workspace · Files · AI · Status · Due · Who. Each request is due 1 working day after it arrives; the clock stops while we wait for the customer. **Take it** and **New request** are for CS / Ops, Platform Admins and Founders (`requests.work`); other roles see the list read-only and contractors see no customer requests. Requests are shared with the customer app through `prototypes/shared/requests-store.js`. The New development review below is now request **RQ-1042**; old `#/queue/FQ-320` links open it.

`07-dev-handoff.md` §3 says Notion/ClickUp is acceptable for M1 but the queue must be in-product by M3. This module is that queue.

- **Work types:** Studio brief, custom render (~24h SLA), unit-schedule normalisation and import, onboarding provisioning, data migration, Present media prep.
- **Each item has:** account, development, requester, due time, SLA clock, assignee (staff or contractor), status (Requested → In production → Delivered → Revision requested), files, and hours spent. The hours become v1.1 automation training data and a prioritisation signal.
- **Capacity view:** load per producer per day, breaches, and average turnaround. This tells us when to stop onboarding new accounts each week.
- **Contractor access** is limited to assigned items and their briefs and assets. Contractors never get CRM data.
- **New development review** (decision S-06): when a developer submits the setup wizard, a review item lands here. The review screen shows the setup answers, a units table with flags (missing price, duplicate unit, no floor plan), the files (floor plans matched or not, renders tagged or not) and a checklist (Units checked, Prices checked, Floor plans matched, Renders tagged). **Mark ready and notify developer** is disabled until the checklist is done; it marks the item delivered, emails the account owner and logs it. **Ask the developer a question** sends a message. Prototype: `#/queue/FQ-320` (Vinci, Vella Developments).

### 3.7 Support Access (impersonation)

**Decided: standing access.** Customers agree to Bricly support access in the contract and DPA, so staff never wait for a per-session grant. Control comes from staff roles, a reason on every session, and full transparency to the customer instead.

| Level | What staff can see or do | Who can open it | Customer visibility |
|---|---|---|---|
| **L0 Metadata** (default) | Counts, statuses, IDs, error codes, config, logs with PII redacted | Any staff role except contractors | Covered by the contract / DPA |
| **L1 Read-only view-as** | See the workspace exactly as a chosen user sees it, read-only, with a "Bricly support is viewing" banner | CS / Ops, Engineer, Founder. A reason (ticket or alert link) is required. The session auto-expires after 1h. | Every session appears in the customer's audit log (who, when, why) |
| **L2 Act-as** | Make changes as that user | CS / Ops, Founder. A reason is required. The session auto-expires after 1h. | Every change is attributed as *"Bricly support (Anna) on behalf of Joseph"* in the audit log and the record history |
| **Sensitive data** | Download KYC/AML documents or export contact lists | Requires a second staff approver plus a reason | Logged and shown in the customer audit log |

Rules:
- Sessions are time-boxed and a fresh session token is issued (no shared credentials).
- The customer owner can see all support sessions in Settings → Data and privacy and can raise a concern. Standing access isn't revoked per session; any change goes through the contract.
- The real staff ID is attached to every request.
- KYC document downloads and bulk contact exports always need the second approver, even inside an L1 or L2 session.
- A monthly access review checks session reasons against tickets and alerts.
- Sending anything to a buyer is never possible while impersonating. This follows the "a human rep taps send" rule.

### 3.8 Usage & Adoption

- **Per account:** weekly active users / seats, active reps / total reps, owner and manager login recency, and feature breadth (pipeline, opportunity detail, WhatsApp, Present, proposals, calendar, approvals, reports).
- **Per rep (the truth signals):** opportunities touched per week, activities logged, percentage of opportunities with a next action, stale opportunities (no activity for 14+ days in an active stage), WhatsApp commands per week, Present sessions held, proposals sent.
- **Per feature (across all accounts):** adoption funnel and error rates. This feeds product prioritisation.
- **Value delivered:** leads captured, units moved Hold → Reserved → Sold, days-in-stage trends. This is what we show at renewal.

### 3.9 Commercial

- Contract: developments under management, size bands, recurring fee, activation type (Launch / Load + personalisation / Load CRM-only), onboarding fee, Performance retainer.
- Invoices and payment status, credits balance and forecast, overage events, renewal date and stage.
- The commercial view **feeds entitlements**. For example, a paid activation sets clearance automatically, and an overdue invoice raises an alert. It never silently restricts the product: restrictions are a deliberate, audited action.

### 3.10 Platform

- Service health: API latency and error rate, queues, scheduled jobs, third-party status (Twilio, ESP, Google), all **tagged by workspace** so we can answer "who is affected?".
- **Incidents:** open, link affected accounts, draft a customer notice, and publish to the status page.
- **Releases and feature flags:** per-account and per-development flags (beta rings: internal → founding cohort → all), with history and kill switches. An example kill switch is *pause all outbound WhatsApp for account X*.

### 3.11 Compliance

- DSAR register across all accounts (the prototype's "Log a request" already sets the one-month due date), with deadline alerts.
- Retention policy per account and the deletion jobs that enforce it. Tenant offboarding: export bundle → deletion → certificate.
- Data export requests, and the record of who downloaded what.

### 3.12 Staff & Security

> **Naming (decided 24 Nov):** a customer's Bricly space is a **Workspace**, not an "Account", so it isn't confused with user accounts or financial accounts. The Bricly staff member responsible for a workspace is its **Bricly owner**; the customer's own owner is the **workspace owner**. Old `#/accounts` links still open Workspaces.

**Workspace setup (Platform Admin, Founder):**
- **New workspace** (Workspaces page): name, legal name, country (sets currency and time zone), activation package, onboarding fee, Bricly owner, and the workspace owner's name and email. It starts in Onboarding with "Workspace provisioned" and "Team invited" done, and the owner gets an email invitation.
- **Edit workspace** (Workspace 360 header): the same details. Every change is logged with before → after.
- **Invite people** (header and Team tab): name, email and role (owner, sales manager, sales rep, marketing). One owner per workspace; duplicate emails are refused. Pending invitations show as *Invited* on the Team tab with Resend and Revoke.


- A separate admin app and auth domain, with SSO + MFA (hardware keys for founders), an IP/device policy and short sessions.
- **Staff roles:**

| Role | Access |
|---|---|
| Founder / Admin | Everything, including second approval for sensitive data and P1-class repairs |
| Platform Admin | Creates workspaces, edits their details (name, legal name, country, currency, time zone, packages, Bricly owner) and invites people into them. Also sees alerts, integrations, usage, platform and staff, read-only. |
| CS / Ops | Workspace 360, alerts, L1/L2 sessions, repairs (non-P1) |
| Engineer | Platform, jobs, Data Doctor, repairs with a second approver |
| Concierge / Contractor | Fulfilment queue only (decided). Assigned items, their briefs and assets. No CRM data and no support sessions. |
| Finance | Commercial, read-only elsewhere |

- The immutable staff action log, with a monthly access review.

---

## 4. Alert catalogue (starting set)

**Severity levels:**

| Level | Meaning | Response |
|---|---|---|
| **P1** | Revenue, data or compliance damage happening now | Slack alert with @mention of the on-call person, acknowledge within 15 min |
| **P2** | A customer workflow is broken | Console + Slack, same business day |
| **P3** | Degradation or risk | Console, weekly review |
| **P4** | Information | Digest only |

| Alert | Severity | Trigger | Playbook (first steps) |
|---|---|---|---|
| Double-sold / double-reserved unit | P1 | Data Doctor invariant | Freeze unit → identify the earlier valid transaction → contact the account owner → repair with *Resolve unit conflict* |
| Outbound message to an opted-out contact | P1 | Send log ∩ opt-out | Pause the sender's automation/command → notify the DPO → write the incident record |
| WhatsApp number flagged or disconnected | P1 | Meta/Twilio status webhook | Tell the account owner → check the template and quality history → reconnect flow |
| Platform incident affecting at least 1 account | P1 | Error-rate SLO breach | Open incident → list affected accounts → status page |
| Webhook failure rate above 5% (WhatsApp / forms) | P2 | 15-minute window | Check the provider's status → replay failed deliveries |
| Lead form silent | P2 | 0 submissions for 3 days vs baseline, or since an ads change | Test-submit the form → check embed/domain → tell the marketing user |
| Leads unassigned over SLA | P2 | Routing job | Check that the routing rules have active reps → reassign |
| Import failed / needs attention | P2 | Import batch status | Open the batch → failure reasons → fix the mapping → re-run or undo |
| Render / Studio SLA at risk | P2 | 75% of SLA elapsed, not started | Reassign producer → tell the rep a new ETA |
| Activation blocked over 5 days | P2 | Development ready but clearance outstanding | Finance check → set clearance or contact the owner |
| Active-unit allowance at 90% / 100% | P3 / P2 | Entitlement check | CSM conversation: band upgrade or off-market choice |
| Rep adoption drop | P3 | A rep's activity down 50% week on week, or no login for 7 days | CSM nudges the manager. Check WhatsApp link status. |
| Owner hasn't logged in for 21 days | P3 | Login recency | Exec touchpoint, send the value summary |
| Approvals pending over 3 days | P3 | ApprovalRequest age | Nudge the manager. Suggest delegation or auto-expiry settings. |
| Stale pipeline (more than 30% of active opportunities with no activity for 14 days) | P3 | Usage job | Rep-coaching playbook with the manager |
| Credits forecast over allowance | P3 | Forecast | Review drivers. Offer an output block or adjust usage. |
| Invoice overdue more than 14 days | P3 | Billing | Finance follow-up. No product restriction without a founder decision. |
| Renewal in 90 days and health below Amber | P2 | Renewal + health | Renewal-rescue playbook: value review, exec sponsor call |
| Configuration drift (Settings vs CRM) | P3 | Data Doctor | Walk the owner through it. Apply a fix with consent. |

Alerts **dedupe** per account, rule and entity, **auto-resolve** when the condition clears, and every snooze needs a reason. Each alert writes to the account timeline. A rule that fires but never leads to action gets tuned or removed in the monthly review.

---

## 5. Workspace health score

Keep it simple, explainable and calibrated against real outcomes. This matches the guidance from Gainsight, ChurnZero and Vitally: start with 4–6 signals and backtest before adding more.

| Pillar | Weight | Signals |
|---|---|---|
| **Adoption (truth)** | 30 | Active reps / seats, activities per rep per week, % of opportunities with a next action, WhatsApp command usage, owner/manager login recency |
| **Data health** | 20 | Data Doctor score, stale-pipeline %, import failure rate, configuration drift |
| **Integration health** | 15 | WhatsApp, email and form health, unresolved P1/P2 alerts |
| **Value delivered** | 20 | Leads captured and worked, stage progression velocity, units reserved/sold vs plan, Present sessions and proposals sent |
| **Relationship & commercial** | 15 | Open support issues and their age, concierge SLA breaches against the account, invoice status, CSM sentiment, NPS |

- Output: **Green (75+) / Amber (50–74) / Red (<50)**, with a trend over 4 weeks and the top 3 drivers in plain words. For example: "2 of 6 reps inactive; WhatsApp webhook failing".
- A CSM override is allowed with a reason and an expiry, and the override is shown next to the computed score.
- **Lifecycle-aware:** during onboarding, replace the score with an **activation tracker** (workspace provisioned → units imported and reviewed → team invited → WhatsApp connected → first real opportunities → success gate). The target is activation in 2 weeks (`05-flows/onboarding.md`).

---

## 6. Key troubleshooting journeys (how the console gets used)

1. **"My WhatsApp commands stopped working"** (rep message to support). Open Workspace 360 → Integrations → WhatsApp card shows the rep's link is fine, but the parse failure rate spiked after yesterday's release → Platform → Releases shows a flag change → flip the kill switch for that account's cohort → reply with the root cause. No impersonation needed.
2. **"A unit shows Available but we sold it last week."** Data Doctor already raised a P1 *status mismatch* → the record history shows the opportunity moved to Closed Won but the propagation job dead-lettered → *Re-run unit propagation* (dry run shows 1 unit and 3 shortlists affected) → execute → both audit logs updated → tell the owner with the timeline.
3. **"Our import made a mess."** Imports monitor → batch IMP-1052 → 40 rows matched to the wrong contacts because of phone normalisation → the 7-day undo window has passed → *Undo import batch past window* (P1-class operation, needs a second approver) → fix the mapping → re-run.
4. **Account going quiet.** Health drops to Amber, with drivers "owner hasn't logged in for 24 days" and "manager approvals pending 5 days" → playbook: CSM sends a value summary (leads captured, units moved), books a 20-minute call, and proposes approval delegation.
5. **Onboarding stuck.** The activation tracker shows "units imported" waiting for 6 days → the Fulfilment Queue shows the normalisation task has no assignee → assign it → the SLA clock restarts → the account sees progress.

---

## 7. What the product backend must emit (build this from M1)

The console is only as good as the signals the product produces. These are **requirements on the v1 product build**, not on the console:

1. **`workspace_id` (and `development_id` where relevant) on every row, log line, job, metric and error event.**
2. **An append-only domain event log:** unit status changes, stage transitions, approvals, imports, sends, config changes. Each event records actor (user / system / staff-on-behalf), before/after, and a correlation ID.
3. **A staff action log**, separate and immutable, also mirrored into the customer audit log.
4. **A job table** with status, retries, dead letters and payload references, for propagation, notifications, imports, syncs and scheduled checks.
5. **An integration call log:** provider, direction, status, latency and error code, with PII redacted and the payload stored separately and only viewable inside a support session (L1+).
6. **An entitlements table** per account and development: band, allowance, clearance, flags, credits. The product reads it and only the console writes it.
7. **An invariant-check framework:** checks registered as code, run on a schedule and on events, with results stored.
8. **A registry of operations** for repairs, with dry-run support.
9. Error tracking (Sentry-style) and metrics (OpenTelemetry) tagged with workspace and release.
10. Product analytics events **without PII**, hosted in the EU.

---

## 8. Build vs buy

| Need | Recommendation | Why |
|---|---|---|
| Console UI + admin API | **Build** as a separate small internal app on a dedicated admin API. Reuse the CRM design system tokens. | Impersonation, repairs and entitlements must go through domain services and audit. Generic admin builders invite raw DB writes. |
| Error tracking, logs, metrics | **Buy** (Sentry + Grafana/Datadog or Better Stack) | Commodity. Deep-link from Workspace 360. |
| Status page + on-call | **Buy** (Better Stack / Instatus / incident.io) | Commodity |
| Product analytics | **Buy** (PostHog EU or self-hosted) | Funnels and retention, without PII |
| Support inbox | **Buy** (Plain / Help Scout / Intercom). Pull conversations into the Workspace 360 timeline. | WhatsApp support line stays, but gets logged against the account. |
| CS platform (Gainsight / Vitally / Planhat) | **Not yet.** Revisit at about 30+ accounts. | Overkill at 10 accounts. Our health model is product-specific. |
| Feature flags | Simple in-house table at first; LaunchDarkly / Unleash later | Per-development flags are unusual and easy to own |
| Quick internal tooling before the console exists | Retool (EU / self-hosted) **read-only** on a replica, as a stopgap | Speed without write risk |

**Data residency (decided):** the product, logs, error tracking, analytics, support inbox and every vendor above must host data in the EU. This is a vendor selection requirement.

---

## 9. Phased roadmap (aligned with the release train)

| Phase | When | Deliver |
|---|---|---|
| **0 — Foundations** | With product M1 | Signal requirements from §7 in the product. Staff auth + roles. Workspaces directory. Basic Workspace 360 (developments, users, integrations status). **Entitlements + activation clearance** (the product needs these to function). Staff action log. Slack alerts for P1s. Retool read-only stopgap. |
| **1 — Founding cohort ops** | M2–M3, first members onboarding | Activation tracker. **In-product Fulfilment Queue** (replaces Notion/ClickUp by M3). Imports & jobs monitor. Integrations health (WhatsApp, email, forms). Data Doctor v1 (inventory + compliance invariants). Alert inbox with P1–P2 rules. Support Access L0–L2 sessions with reasons, shown in the customer audit log. |
| **2 — Proactive CS** | M3–M6 | Health score + trends. Usage & adoption views. Playbooks. Repair operations with dry run + undo. Commercial / credits view. DSAR register. Weekly account digest. Incident → affected-accounts mapping. |
| **3 — Scale** | v1.1 (~M6) onwards | Feature-flag rings + kill switches. MCP/agent and AI credit monitoring. Studio generation quality / turnaround monitoring. Automations engine run monitoring (v1.2). DocuSign/Stripe webhook health. Cohort views. Revisit buying a CS platform. |

---

## 10. How we'll know the console works

| Metric | Target |
|---|---|
| Issues detected by Bricly before the customer reports them | ≥ 70% by M6 |
| P1 time to detect / to acknowledge | < 15 min / < 15 min |
| Median time to resolve P2 | < 1 business day |
| Time to answer "what's happening with account X?" | < 1 min, from one screen |
| Concierge SLA hit rate (renders, imports) | ≥ 95% |
| Onboarding: contract to activation | ≤ 14 days |
| Repairs done via raw DB access | 0 |
| Support-access sessions with a logged reason | 100% |

---

## 11. Decisions

Decided by Sam on 2026-11-17:

| # | Topic | Decision |
|---|---|---|
| 1 | Support access | **Standing access**, written into the contract and DPA. No per-session customer grant. Every session needs a reason and is shown in the customer's audit log (§3.7). |
| 2 | Alert channel | **Slack only** for the internal team. |
| 3 | Contractor access | **Fulfilment queue only.** |
| 4 | Customer-visible health | **Not needed.** Health scores stay internal. |
| 5 | Restriction policy | **Never automatic.** Overdue invoices or allowance overage need a founder decision before any product restriction. |
| 6 | Data residency | **EU hosting** for the product, logs, analytics and all vendors. |

Still open:

7. **Account owners and on-call.** Two names are needed before the first founding member goes live:
   - **Account owner per customer:** the one Bricly person responsible for each developer account. They watch its health, get its alerts, run its playbooks and lead the renewal. With a small team this may be the same person for every account at first.
   - **On-call:** who gets @mentioned in Slack for P1 alerts (for example, a double-sold unit) and is expected to respond within 15 minutes, including evenings and weekends. Usually this rotates weekly between 2–3 people.

---

## 12. Sources

- Salesforce — Grant Login Access: https://help.salesforce.com/s/articleView?id=xcloud.granting_login_access.htm&type=5
- Salesforce — Grant Support Login Access: https://help.salesforce.com/s/articleView?id=000384334&type=1
- Salesforce — Health Check (Trailhead): https://trailhead.salesforce.com/content/learn/modules/security_basics/security_basics_healthcheck
- Salesforce — Field History Tracking vs Setup Audit Trail: https://www.salesforceben.com/field-history-tracking-vs-setup-audit-trail-monitoring-changes-in-salesforce/
- Salesforce Shield / Event Monitoring: https://www.salesforceben.com/salesforce-shield/
- HubSpot — Data quality tools: https://knowledge.hubspot.com/data-management/use-data-quality-tools
- HubSpot — Sync Health: https://community.hubspot.com/t/now-live-sync-health/54131
- HubSpot — User permissions guide: https://knowledge.hubspot.com/user-management/hubspot-user-permissions-guide
- Safe impersonation (Pigment engineering): https://engineering.pigment.com/2026/04/08/safe-user-impersonation/
- Impersonation tool design for SaaS support: https://yaro-labs.com/blog/user-impersonation-tool-saas
- Secure admin panels (Aikido): https://www.aikido.dev/blog/build-secure-admin-panel
- Customer health score design (HubSpot blog): https://blog.hubspot.com/service/customer-health-score
- Account health dashboards: https://www.customerscore.io/blog/account-health-dashboard
- WhatsApp quality signals (Meta): https://developers.facebook.com/docs/whatsapp/guides/how-to-monitor-quality-signals
- Internal Bricly docs: `canonical/02-mvp-scope.md`, `canonical/03-data-model.md`, `canonical/06-integrations-and-ai.md`, `canonical/07-dev-handoff.md`, `canonical/05-flows/onboarding.md`, `development-setup-and-activation-plan.md`, `settings-audit-2026-10.md`, `source/bricly-pricing-plan-final.md`

---

## 13. Clickable prototype

[`prototypes/admin/Bricly_Control_Station.html`](../prototypes/admin/Bricly_Control_Station.html) is a self-contained build of this plan. There's no backend: all data is seeded and in memory, and reloading the page resets it. Use the **Signed in as** menu to switch staff role and see the permissions change.

| File | Contents |
|---|---|
| `admin-data.js` | Seed data: 6 fictional developer accounts, each with deliberate problems (a double-sold unit, a flagged WhatsApp number, an opted-out send, a silent lead form, a stuck onboarding, an overdue invoice), plus staff, queue, flags, DSARs |
| `admin-core.js` | The engine (`window.CS`): role permissions (§3.12), Data Doctor checks (§3.5), alert rules with dedupe and auto-resolve (§4), the health score (§5), repair operations with preview, reason, second approver and undo, support sessions (§3.7), and the staff action log mirrored to the customer audit log |
| `../shared/requests-store.js` | Requests shared with the v3 customer app (`window.BR`), stored in localStorage so both apps see the same requests |
| `admin-screens.js` | Shell, grouped menu, router (with old-route aliases), Overview, Workspaces, the workspace page (9 tabs), Alerts |
| `admin-screens-ops.js` | Integrations, Data checks, View as customer, Usage, Billing, System, Privacy, Bricly team |
| `admin-requests.js` | Requests list, Take it (opens the work screen), New request / Add development. Routes `#/requests/<id>` to the work screen. Test: `tests/admin-requests.spec.cjs` |
| `admin-request-work.js` | The work screen for one request and the read-only development view |
| `admin-workspaces.js` | Platform Admin role, New workspace, Edit workspace, Invite people, Roles card on Bricly team. Test: `tests/admin-workspaces.spec.cjs` |

**Logic that actually runs** (not just mocked screens):
- Checks and alerts are computed from the account data. Fixing the data, for example with a repair or clearing activation, auto-resolves the alert. Resolving an alert while its condition is still true reopens it.
- P1-class repairs (*Resolve unit conflict*, *Undo import batch past window*) wait in Support access until a different Founder or Engineer approves them.
- Buyer names and phones are masked until a support session with a reason is opened. KYC files need a second approver even inside a session. *Message buyer* is always disabled for staff.
- Contractors see no customer requests. Finance sets activation clearance. Only Founders can restrict an account.
- New P1 alerts post to the simulated #bricly-alerts Slack feed, @mentioning this week's on-call person (set in Staff & security).

Test: `npx playwright test tests/admin-*.spec.cjs --reporter=line`
