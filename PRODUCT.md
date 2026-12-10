# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Internal team members of NexusForge Agency (`teams.nexusforgeagency.in`) spanning five operational roles: Admin / CTO (`admin`), CEO (`ceo`), Sales Manager (`sales_manager`), Lead Manager (`lead_manager`), and Team Member (`member`), plus Admin-defined custom RBAC roles.

## Product Purpose

Central internal operations portal uniting deliverables tracking, website publishing, sales pipeline management, cold WhatsApp/Email lead outreach, team provisioning, and security administration under role-based access control.

## Positioning

Combines live client delivery tasks, Supabase editorial CMS, Firebase/Supabase CRM pipeline, and Gemini/Google Maps powered cold outreach in one RBAC-governed internal workspace without context switching between separate SaaS tools.

## Operating Context

Daily internal use in both daytime/studio light environments and late-evening dark environments across desktop workbenches and mobile devices. Requires instant scanning, keyboard navigation, tabular figures, and preserved state across reloads (`localStorage` theme & drafts, Supabase real-time sync, Firebase Auth sessions).

## Capabilities and Constraints

- **Authentication & RBAC:** Firebase Auth (Google Workspace OAuth + email/password) synced with Supabase `team_members` and `custom_roles`; strict route protection via `middleware.ts`, `AuthGuard`, and `RoleGuard`.
- **5 Workspace Hubs (+ Legacy Route Compatibility):**
  - **Overview** (`/dashboard`): Deliverables summary, pipeline distribution, outreach telemetry, and quick links.
  - **Tasks** (`/tasks`): Kanban + list deliverables management with multi-assignee picker, priority, due dates, and CRUD persistence.
  - **Growth** (`/growth`, aliasing `/crm` and `/outreach`): Sales CRM pipeline stages (`new`, `contacted`, `proposal_sent`, `negotiation`, `won`, `lost`) alongside Gemini AI + Google Maps Radius + Excel/CSV cold WhatsApp/Email outreach workbench.
  - **Content** (`/cms`, Admin/CTO only): Blog, portfolio, case study, and landing copy management backed by Supabase.
  - **Settings** (`/settings`, aliasing `/profile`, `/team`, `/security`): Personal profile/credentials & theme selection (`nexusforge_theme`), Team & Custom Roles RBAC governance (CEO/Admin), and Admin Security Vault (Admin/CTO).
- **Protected API & Server Actions:** `/api/admin/users`, `/api/admin/security`, `/api/outreach/generate`, `/api/outreach/maps-leads`.

## Brand Commitments

- Brand name: **NexusForge** / **NexusForge Agency** (`teams.nexusforgeagency.in`).
- Brand emblem: `public/logo.jpeg` rendered cleanly with preserved aspect ratio across app header, login card, and metadata icons.
- Loading experience: `public/loading.mp4` (`VideoLoader`).

## Evidence on Hand

- `public/logo.jpeg` — official NF brand emblem.
- `public/loading.mp4` — transition splash video.
- All telemetry figures, task counts, deal values, and outreach counts render live from Supabase/Firebase records (never fabricated).
