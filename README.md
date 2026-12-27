# Weekora – Weekend Planner

**Weekora** is a modern, interactive, **frontend-only** collaborative weekend trip planning web application built with React, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion, and jsPDF.

It opens **immediately with zero sign-in or backend setup required**—persisting all trips, budgets, members, polls, shortlisted places/hotels, AI-generated itineraries, expenses, and notifications locally in `localStorage` (`weekora_local_db_v3`), pre-seeded with realistic Northeast & Himalayan weekend trips.

---

## Table of Contents

1. [Project Overview & 10-Module Architecture](#1-project-overview--10-module-architecture)
2. [Highlights: Interactivity, Animations & PDF Reporting](#2-highlights-interactivity-animations--pdf-reporting)
3. [Technology Stack](#3-technology-stack)
4. [Project Folder Structure](#4-project-folder-structure)
5. [Setup & Running Locally](#5-setup--running-locally)
6. [Pre-Seeded Weekend Trips & Local Data Persistence](#6-pre-seeded-weekend-trips--local-data-persistence)
7. [Optional Environment Configuration](#7-optional-environment-configuration)
8. [Automated & Manual QA Checklist](#8-automated--manual-qa-checklist)

---

## 1. Project Overview & 10-Module Architecture

Weekora unifies the entire weekend getaway planning lifecycle into **10 core modules** plus post-trip analytics and PDF reporting:

| # | Module | Key Capabilities | Primary Files |
| :--- | :--- | :--- | :--- |
| **1** | **Dashboard** | KPI overview cards, trip status filters (`planning`, `confirmed`, `completed`), live search, budget progress bars, **New Trip** modal, and **Join Trip by Invite Code** modal. | `client/src/pages/DashboardPage.tsx` |
| **2** | **Budget Management** | Inline total budget editing, 5-category allocation (`transport`, `accommodation`, `food`, `activities`, `other`), over-budget warnings, Planned vs. Actual Recharts `BarChart`, and Equal/Custom member contribution tracking. | `client/src/components/trip/BudgetTab.tsx`, `client/src/lib/calculations.ts` |
| **3** | **Member Management** | Shareable trip invite codes (1-click copy), member list with role (`organizer` / `member`) and invite status badges, invite-by-email modal, and collaborative group polls with live vote bars & close/reopen controls. | `client/src/components/trip/CollaborationTab.tsx` |
| **4** | **Purpose Selection** | Trip purpose selector & visual purpose badges (e.g., Friends, Family, Solo, Couple, Corporate, College, Birthday, Adventure, Nature) integrated across trip creation, editing, overview, and AI planning. | `client/src/pages/DashboardPage.tsx`, `client/src/pages/TripDetailPage.tsx`, `client/src/types/index.ts` |
| **5** | **Place Discovery** | Search destination attractions with route distance & travel duration estimates, optional interactive Google Maps embed or external deep links, and 1-click shortlisting to the trip. | `client/src/components/trip/PlacesTab.tsx`, `client/src/services/mockDiscoveryData.ts` |
| **6** | **Hotel Discovery** | Browse hotels by destination with price-per-night, star rating, availability, and amenity badges; filter by max price and minimum rating; shortlist or remove favorites. | `client/src/components/trip/HotelsTab.tsx`, `client/src/services/mockDiscoveryData.ts` |
| **7** | **AI Trip Planner** | Interactive multi-step AI itinerary generator tailored to destination, dates, budget, travel pace, and selected interests, producing a structured day-by-day schedule with cost estimates and travel tips. | `client/src/components/trip/AiPlannerTab.tsx`, `client/src/services/mockDiscoveryData.ts` |
| **8** | **Trip Itinerary** | Full day-by-day schedule editor supporting adding custom activities, inline editing, reordering, deleting, cost rollups, and confirming/reopening the trip itinerary. | `client/src/components/trip/ItineraryTab.tsx` |
| **9** | **Expense Splitting** | Log shared expenses with payer, category, date, and payment method; **Equal** splits (exact cent distribution) or **Custom** splits with strict sum validation; real-time **Member Balances** and minimized **Recommended Settlements** ("who owes whom"). | `client/src/components/trip/ExpensesTab.tsx`, `client/src/lib/calculations.ts` |
| **10** | **Weather Information** | Trip-date weather forecast cards showing daily conditions, high/low temperatures, rain probability, humidity, and packing tips tailored to the destination. | `client/src/components/trip/WeatherTab.tsx`, `client/src/services/mockDiscoveryData.ts` |
| **+** | **Trip Report & PDF Export** | Post-trip financial summary with Recharts `BarChart` & `PieChart`, poll decisions, itinerary overview, Mark Completed toggle, and 1-click branded PDF download (`Weekora_<TripTitle>_Report.pdf`). | `client/src/components/trip/ReportTab.tsx`, `client/src/lib/pdfGenerator.ts` |

---

## 2. Highlights: Interactivity, Animations & PDF Reporting

- **Framer Motion UI Primitives (`client/src/components/ui/motion.tsx`)**:
  - `PageTransition`, `TabPanelMotion`, `StaggerContainer` / `StaggerItem`, `ScrollReveal`, `AnimatedCounter`, and `SkeletonCard` shimmer loaders—all respecting `prefers-reduced-motion` via `useReducedMotion()`.
  - Tactile spring-animated modals, progress bars, interactive hover-lift cards, and smooth tab transitions.
- **Branded Multi-Section PDF Export (`client/src/lib/pdfGenerator.ts`)**:
  - Client-side `jsPDF` + `jspdf-autotable` generator producing a clean, paginated report containing executive KPIs, category budget vs. actual breakdown, member balances & recommended settlements, expense ledger, day-by-day itinerary, shortlisted hotels/places, and poll decisions.
- **In-App Notification Center (`client/src/components/layout/AppLayout.tsx`)**:
  - Automatic notifications for member invites, votes, expenses, budget changes, and itinerary updates, accessible via the header Notification Bell popover with unread badge and Mark Read / Mark All Read actions.

---

## 3. Technology Stack

- **Core**: React 19, TypeScript 5.7, Vite 6, React Router DOM 7
- **Styling & Icons**: Tailwind CSS 4 (`@tailwindcss/vite`), `lucide-react`
- **Motion & Interactivity**: `framer-motion`
- **Charts & Analytics**: `recharts`
- **PDF Generation**: `jspdf`, `jspdf-autotable`
- **Testing**: `vitest` (11 automated unit tests covering financial calculations)
- **Persistence**: Client-side `localStorage` (`client/src/services/dataService.ts`) + browser-side destination/discovery/AI generators (`client/src/services/mockDiscoveryData.ts`, `client/src/services/apiClient.ts`)

---

## 4. Project Folder Structure

```text
Weekora/
├── README.md                                  # Project documentation (this file)
└── client/                                    # Standalone React + Vite frontend
    ├── .env.example                           # Optional Google Maps embed key template
    ├── index.html                             # Vite HTML entry point
    ├── package.json                           # Frontend scripts & dependencies
    ├── tsconfig.json                          # TypeScript project references
    ├── tsconfig.app.json                      # App TypeScript configuration
    ├── tsconfig.node.json                     # Vite config TypeScript configuration
    ├── vite.config.ts                         # Vite server & plugin configuration
    └── src/
        ├── main.tsx                           # React root mount
        ├── App.tsx                            # Open routes (/, /dashboard, /trips/:tripId, /account)
        ├── index.css                          # Tailwind CSS entry, theme tokens & keyframes
        ├── vite-env.d.ts                      # Vite client env types
        ├── types/
        │   └── index.ts                       # Shared domain TypeScript interfaces & presets
        ├── lib/
        │   ├── calculations.ts                # Pure cent-exact budget, split, balance & settlement math
        │   ├── calculations.test.ts           # Vitest unit tests (11 passing tests)
        │   └── pdfGenerator.ts                # Branded multi-section PDF trip report generator
        ├── services/
        │   ├── apiClient.ts                   # Client-side async discovery & AI itinerary interface
        │   ├── dataService.ts                 # localStorage persistence & pre-seeded trips
        │   └── mockDiscoveryData.ts           # Destination places, hotels, weather & AI generators
        ├── context/
        │   ├── AuthContext.tsx                # Always-active local traveler profile context
        │   └── ToastContext.tsx               # Global toast notification provider
        ├── components/
        │   ├── ui/
        │   │   ├── index.tsx                  # Button, Card, Input, Select, Modal, Badge, ProgressBar
        │   │   └── motion.tsx                 # Framer Motion primitives (PageTransition, AnimatedCounter, etc.)
        │   ├── layout/
        │   │   └── AppLayout.tsx              # Responsive sidebar/drawer, Quick Trips & Notification Bell
        │   └── trip/
        │       ├── BudgetTab.tsx              # Module 2: Budget allocations, charts & contributions
        │       ├── CollaborationTab.tsx       # Module 3: Invite code, members & group polls
        │       ├── PlacesTab.tsx              # Module 5: Attraction search, route & shortlist
        │       ├── HotelsTab.tsx              # Module 6: Hotel search, filters & shortlist
        │       ├── AiPlannerTab.tsx           # Module 7: AI itinerary generator
        │       ├── ItineraryTab.tsx           # Module 8: Day-by-day itinerary editor & confirmation
        │       ├── ExpensesTab.tsx            # Module 9: Expense ledger, splits, balances & settlements
        │       ├── WeatherTab.tsx             # Module 10: Trip-date weather forecast & packing tips
        │       └── ReportTab.tsx              # Post-trip analytics charts & PDF export
        └── pages/
            ├── LandingPage.tsx                # Editorial landing page & interactive trip estimator
            ├── DashboardPage.tsx              # Module 1: KPIs, filters, New Trip & Join Trip modals
            ├── TripDetailPage.tsx             # Full trip workspace (Overview, Purpose & all module tabs)
            └── AccountPage.tsx                # Profile & Preferences editor + Reset Sample Trip Data
```

---

## 5. Setup & Running Locally

### Prerequisites
- **Node.js**: v18.18+ or v20+ (LTS recommended)
- **npm**: v9+ (bundled with Node.js)

### Installation & Start
```bash
cd client
npm install
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser. Weekora launches directly into the interactive landing page and dashboard—**no sign-in, registration, or backend server required**.

### Additional Scripts (run inside `client/`)
```bash
npm test         # Run Vitest unit tests (src/lib/calculations.test.ts)
npm run build    # Type-check (tsc -b) and build production bundle (vite build)
npm run preview  # Preview the production Vite build locally
```

---

## 6. Pre-Seeded Weekend Trips & Local Data Persistence

Weekora persists all edits automatically in browser `localStorage` (`weekora_local_db_v3`) and comes pre-loaded with three ready-to-explore weekend trips:

| Trip Title | Invite Code | Status | Highlights |
| :--- | :--- | :--- | :--- |
| **Darjeeling Weekend Trip – 2 Days** | `DARJ26A` | Confirmed | Complete sample trip with group members, budgets, contributions, shortlisted places & hotels, day-by-day itinerary, polls, shared expenses, and notifications. |
| **Gangtok & Changu Lake Escape** | `GANG26B` | Planning | Himalayan getaway ready for discovery, AI itinerary generation, and collaborative polling. |
| **Shillong Waterfall Weekend** | `SHIL26C` | Planning | Meghalaya nature & waterfall weekend getaway. |

### Resetting Sample Data & Editing Your Traveler Profile
Navigate to **Profile & Preferences (`/account`)** via the sidebar or top-right avatar to:
- Edit your local traveler profile (**Full Name**, **Email**, **Phone**).
- Click **Reset Sample Trip Data** at any time to restore the original pre-seeded trips and clean state.

---

## 7. Optional Environment Configuration

No environment variables are required to run Weekora. If you want live interactive Google Maps embeds inside the **Places** tab, copy `client/.env.example` to `client/.env` and add your public embed key:

```env
VITE_GOOGLE_MAPS_EMBED_KEY=your-google-maps-embed-key
```

If omitted, Weekora renders clean destination summary cards alongside external Google Maps deep links.

---

## 8. Automated & Manual QA Checklist

### Automated Checks (inside `client/`)
- [ ] `npm test` — All 11 Vitest unit tests in `src/lib/calculations.test.ts` pass (exact cent equal splits, custom split sum validation, multi-member net balances, minimized settlements, budget summary, and contribution summary).
- [ ] `npm run build` — TypeScript (`tsc -b`) and Vite production build (`vite build`) complete with zero errors.

### Manual Interactive Verification
- [ ] **Direct Access**: Open `http://localhost:5173`, explore the Landing Page interactive estimator, and click **Open Dashboard** (no login screen).
- [ ] **Dashboard & Purpose Selection**: Create a new trip with a chosen purpose, edit it, test search/status filters, and test **Join Trip** with an invite code (`DARJ26A`, `GANG26B`, `SHIL26C`).
- [ ] **Places, Hotels & Weather**: Search places/hotels for Darjeeling or Gangtok, apply hotel price/rating filters, shortlist/remove items, and inspect trip-date weather forecasts.
- [ ] **AI Planner & Itinerary**: Generate an AI itinerary with custom pace/interests, add/edit/reorder/delete activities, and confirm the itinerary.
- [ ] **Budget, Members & Polls**: Edit total budget and category allocations, toggle Equal/Custom contributions, invite a member, create a poll, cast votes, and close/reopen polls.
- [ ] **Expenses, Settlements & PDF Report**: Record both equal-split and custom-split expenses, verify member balances and recommended settlements, view Report charts, and download `Weekora_<TripTitle>_Report.pdf`.
- [ ] **Profile & Reset**: Update traveler profile on `/account`, test the Notification Bell (Mark Read / Mark All Read), and verify **Reset Sample Trip Data** cleanly restores the initial dataset.
