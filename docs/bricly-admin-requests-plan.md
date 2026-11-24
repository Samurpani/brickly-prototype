# Bricly Admin: plain names, Requests, and the development setup flows

Prototype: `prototypes/admin/` (internal team) and `prototypes/v3/` (customer side). **Approved 24 Nov** with these decisions:
- the names as listed in §1
- the customer always confirms and goes live
- only a flagged section comes back to Bricly
- "Send to Bricly" is offered for units, floor plans and renders
- **1 working day** per request
- requests are worked by CS / Ops, Platform Admin and Founder

Shared data: `prototypes/shared/requests-store.js` (`window.BR`).

---

## 1. Plain names

**Product name:** Bricly Control Station → **Bricly Admin**

**Menu.** Grouped and renamed. Requests is new, and it comes straight after Overview because it's the main daily work.

| Group | Today | New name |
|---|---|---|
| Daily work | Mission Control | **Overview** |
| | Fulfilment queue | **Requests** |
| | Workspaces | **Workspaces** |
| Problems | Alerts & playbooks | **Alerts** |
| | Data Doctor | **Data checks** |
| | Integrations health | **Integrations** |
| | Support access | **View as customer** |
| Business | Usage & adoption | **Usage** |
| | Commercial | **Billing** |
| Settings | Platform | **System** |
| | Compliance | **Privacy** |
| | Staff & security | **Bricly team** |

**Inside the pages:**

| Today | New |
|---|---|
| Fleet | Workspaces |
| Workspace 360 | the workspace page (just its name) |
| Playbook | Steps to fix |
| Kill switch | Pause |
| Concierge | Requests |
| Timeline | History |
| Team & adoption | People |
| Truth signals | Activity |
| L1 / L2 sessions | View only / Make changes |

**The rest of the copy** gets one plain-English pass: short sentences, no jargon, no internal codes on screen.

---

## 2. Overview (replaces Mission Control)

- **Top strip:** four numbers you can click:
  - Requests waiting for us
  - Due today
  - Overdue
  - Urgent alerts
- **Left, Workspaces:** one tile per workspace. Each tile shows:
  - name, stage (Onboarding / Live / Renewal) and health
  - **badges:** open requests (e.g. "2 requests"), unread customer messages, alerts
  - a click opens the workspace
- **Right, Requests:** this replaces the alerts box. Open requests, oldest due first. Each row shows:
  - type icon, what it is ("New development · Vinci")
  - workspace, status, due time, who's on it
  - **Take it** if nobody is. Taking it assigns it to you and opens its work screen at the first step that needs a look
- **Alerts:** a small "3 urgent alerts ›" line under Requests, plus the alert badge on each tile. They stay on the Alerts page in full.

---

## 3. Requests: one system for "Bricly, do this for us"

### Request types
For now these are the only requests: adding a new development, or a bulk upload for one (units, floor plans, renders). Nothing else comes in.


| Type | Comes from | What we do |
|---|---|---|
| **New development** | The customer's setup wizard (submit and leave), or created by us | Read every file, set up details, units, floor plans and renders, then hand it over |
| **Import units** | Customer uploads an availability or price list and picks "Send to Bricly" | Map columns, review new, changed and removed units, then hand over the changes |
| **Floor plans** | Customer uploads plan files for an existing development | Match plans to units, place units on level plans, then hand over |
| **Renders and images** | Customer uploads images | Tag room, unit type or unit, pick the cover and order the gallery, then hand over |

### Statuses
Every type moves through the same six steps:

1. **New:** files just arrived.
2. **Bricly AI is reading:** AI sorts the files and suggests mappings. This shows as a progress bar.
3. **Needs us:** ready for a person.
4. **Waiting for customer:** we asked them a question. The clock pauses.
5. **With customer:** we sent it back. They check it and confirm.
6. **Done:** the customer confirmed, and it's live.

### Requests page
- **Tabs:** Needs us · Waiting for customer · With customer · Done
- **Filters:** type, workspace, Mine
- **Columns:** Request · Workspace · Files · AI · Status · Due · Who
- **Due rule:** 1 working day from New (shown as "Due Wed 25 Nov, 10:00"), red when overdue.
- **New request** button, for when we start one ourselves (see §6).

---

## 4. Working a request: one screen, steps down the left

This is the same layout for every type, built from the screens customers already use in v3 so it looks and behaves the same.

**New development steps:**

| Step | What the support person does | Reused from v3 |
|---|---|---|
| **1. Files** | See every file the customer sent, sorted by AI (availability list, price list, floor plans, renders, brochure, spec). Preview, download, fix the type, upload anything extra. **Ask the customer for missing files.** | Setup wizard uploads |
| **2. Details** | The customer's setup answers: name, location, blocks, completion, payment plan. All editable. | Setup wizard questions |
| **3. Units** | AI's column mapping with confidence, then the unit table with problems flagged (no price, duplicate, odd status). Edit inline, **Add unit**. | Import map and review |
| **4. Floor plans** | AI matches each plan to units (by file name and list). Unmatched files sit in a tray; pick a unit for each. Side-by-side preview. **Place units on the level plan.** | Level plans and unit plan |
| **5. Renders** | Each image needs a room (required), unit type (default) and specific unit (optional). Pick the cover, order the gallery. | Render tags (update 14) |
| **6. Check and send** | Automatic checklist (every unit has price, status and plan; every render tagged). **Preview as the customer sees it**: development page, units, one unit with plan and renders, Present. Add a note. **Send to customer.** | Dev page, unit page, Present |

- Each step shows **AI done**, **Needs a look** or **Checked**.
- AI-filled values have a small AI mark. **Accept everything AI is sure about** is one click; low-confidence items need a click each.
- **Ask the customer** is available on every step. It sets the status to *Waiting for customer*, and the question shows up on their side.

**Shorter versions for the other types:**
- **Import units:** Files › Columns › Changes (new / changed / removed; sold or reserved units are protected and flagged) › Check and send
- **Floor plans:** Files › Match to units › Place on level plans › Check and send
- **Renders and images:** Files › Tag › Check and send

---

## 5. Back to the customer (v3 side)

- **When we send it:**
  - The workspace owner and whoever manages the development get a bell notification, a card on Today and an email: *"Vinci is ready to check."*
  - The development page shows a **Ready to check** banner.
- **Checking a new development:** one simple screen with four sections: **Details · Units · Floor plans · Renders**. Each has **Looks right** or **Something's wrong** (with a comment).
  - When all four say Looks right → **Go live**. That's the existing activation, so the billing clearance still applies.
  - Something's wrong → the request comes back to us as *Needs us*, with their comment on that section.
- **Checking an import, floor plans or renders:** they see what changes, then **Apply changes**, or report a problem.
- **In Bricly Admin:** the request moves to Done, and the workspace shows the development as live.
- **Prototype only:** the two apps share these requests through browser storage, so you can demo it end to end in two tabs, as update 05 did.

---

## 6. Customer choice, and doing it ourselves

- **On the customer side,** wherever they can do it themselves, they keep that option and get a second one:
  - **Import units:** *Do it myself* (today's import flow) or *Send to Bricly* (upload the file, add a note).
  - **Floor plans** and **renders:** the same two choices.
  - A **Requests** card on the development page shows what's with Bricly: "Floor plans · Bricly is on it · due Thu".
- **On our side,** support can **add a new development** for any workspace:
  - From Workspaces › Developments › **Add development**, or Requests › **New request**.
  - It opens the same work screen with no files. The support person uploads the files and answers the setup questions themselves.
  - It ends the same way: sent to the customer to check and go live.

---

## 7. Viewing a development in Bricly Admin

Workspace › Developments › click a development opens a **read-only view** with tabs:

- Overview
- Units
- Floor plans (including level plans)
- Renders
- Requests (history of everything we did on it)

**View as customer** opens their real development page in view-only mode, using the existing support session and its logging.

---

## 8. Demo data

| Workspace | Request | State |
|---|---|---|
| Vella | Vinci (new development) | AI done, Needs us |
| Onyx | Onyx Rise (new development) | Waiting for customer (missing price list) |
| Mercury | Price and availability update (import units) | Needs us |
| Gozo | Floor plans (12 files) | AI reading |
| Sliema | Renders | With customer |
| — | One request | Done, for history |

---

## 9. What this replaces
- The update 05 review screen becomes the **New development** request.
- The fulfilment queue (design work) is gone for now. Onyx's stuck onboarding step now points at its request, RQ-1039.

---

## 10. How it's checked
- A before/after page per part:
  - 25 Plain names
  - 26 Overview
  - 27 Requests list
  - 28 New development work screen
  - 29 Import, floor plans and renders requests
  - 30 Customer check and go live
  - 31 Admin-created development and the development view
- Focused tests for each part.
- Publishing live is a separate step, once you approve the pages.
