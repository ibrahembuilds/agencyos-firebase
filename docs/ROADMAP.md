# Roadmap

What AgencyOS should become, and how far it is. For what works today, see the [README](../README.md).

AgencyOS is not a multi-tenant SaaS. Each installation belongs to one agency.

## Phases

### Phase 0: Stabilize the MVP

- [x] React, TypeScript, and Supabase application foundation
- [x] Core CRM, project, task, form, invoice, and portfolio screens
- [x] Clean installation and production build
- [x] Single-owner installation claim
- [x] PostgreSQL migration, RLS policies, and storage buckets
- [x] Responsive navigation and premium light interface
- [x] JSON agency data export
- [x] Resolve blocking lint and React hook errors
- [x] Add unit, integration, and end-to-end test foundations
- [x] Add continuous integration for type-checking, linting, and builds
- [x] Align setup and architecture documentation

### Phase 1: Security hardening

- [x] Add a single-owner agency installation model
- [x] Version Supabase schema, RLS policies, indexes, and storage rules
- [x] Add automated database policy tests
- [x] Add server-side validation to public forms
- [ ] Add an immutable audit log
- [ ] Add rate limiting, CAPTCHA, and spam controls to public forms
- [x] Fix portfolio and template data isolation

### Phase 2: Delivery and client portal

- [x] Team accounts with roles, invitations, and live updates
- [x] Task assignees, comments, and notifications
- [ ] Dependencies and attachments
- [ ] Time tracking and resource workload
- [ ] Deliverables, approvals, and change requests
- [ ] Branded client portal
- [ ] Project templates, health, and profitability

### Phase 3: Lead-to-cash

- [ ] Sales pipelines and follow-up automation
- [x] Persisted proposal records and email-client handoff
- [ ] Secure proposal client URLs and view tracking
- [ ] Contracts, electronic signatures, and acceptance records
- [ ] Complete invoicing, payments, expenses, and financial reports
- [ ] Transactional email and payment webhooks

### Phase 4: Integrations and automation

- [ ] Email and calendar synchronization
- [ ] Slack, Teams, and WhatsApp integrations
- [ ] Public API and outgoing webhooks
- [ ] Visual workflow automation
- [ ] Import/export and accounting integrations

### Phase 5: One-command self-hosting

- [x] Package the web application with Docker Compose
- [ ] Package the API, PostgreSQL, object storage, and worker with Docker Compose
- [x] Add first-owner database setup
- [ ] Add a guided installation wizard
- [ ] Add automated migrations, backups, restore, upgrades, and health checks
- [ ] Publish deployment guides for a VPS, Coolify, Railway, and local servers
- [x] Document connection to Supabase Cloud
- [ ] Package self-hosted Supabase

## Target feature set

### Sales CRM

- Custom lead pipelines and deal stages
- Lead source, value, probability, and expected close date
- Multiple contacts for each client company
- Lead assignment and follow-up reminders
- Email and WhatsApp activity timeline
- Duplicate detection and lost-deal reasons
- Sales forecasting and conversion reports

### Proposals and contracts

- Saved, versioned proposals
- Reusable proposal and contract templates
- Secure client links and view tracking
- Accept, reject, comment, and revision workflow
- Electronic signatures
- Scope, deliverables, exclusions, and payment schedules
- PDF generation and email delivery
- Automatic project creation after acceptance

### Project delivery

- Project templates, milestones, tasks, and subtasks
- Assignees, priorities, dependencies, and recurring work
- Internal and client-visible comments
- Files, deliverables, and version history
- Time estimates and time tracking
- Client approvals and change requests
- Project health, risk, budget, and profitability
- Team workload and resource allocation

### Client portal

- Branded client login
- Project progress and milestones
- Deliverable review and approval
- Files, comments, and change requests
- Proposals, contracts, invoices, and payments
- Support requests and notifications

### Finance

- Invoice line items, taxes, discounts, and multiple currencies
- Deposits, partial payments, and recurring invoices
- Automatic reminders and overdue status
- Stripe payment processing and verified webhooks
- Expenses and contractor costs
- Project and client profitability
- Cash-flow and revenue reports
- Accounting export and future Xero/QuickBooks integrations

### Communication and automation

- Transactional email delivery and templates
- Gmail and Outlook integration
- Google and Outlook Calendar synchronization
- Slack and Microsoft Teams notifications
- WhatsApp integration
- Webhooks for n8n, Make, and Zapier
- Workflow rules triggered by lead, project, approval, or payment events

### Operations and administration

- Global search and command menu
- Activity and audit logs
- Data import and export
- Automated backups and restore process
- Configurable currencies, taxes, date formats, and time zones
- Email, storage, payment, and integration settings
- Health checks, error monitoring, and structured logs
