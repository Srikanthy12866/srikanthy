### Description

A simple portfolio template for developer/designers built with React. 

### Install Packages

npm install --legacy-peer-deps

### Update LinkedIn skills (optional)

This project can write your LinkedIn skills into `src/data/linkedin_skills.json` using Playwright.

1) Save a login session (recommended; avoids storing passwords):

`npm run linkedin:save-state`

This opens a browser window; log into LinkedIn, then it saves a storage state file at `secrets/linkedin.storageState.json`.

2) Scrape and write skills JSON:

`LINKEDIN_STORAGE_STATE=secrets/linkedin.storageState.json LINKEDIN_PROFILE_URL=https://www.linkedin.com/in/<your-handle>/ npm run update:linkedin-skills`

Notes:
- Set `HEADFUL=1` if LinkedIn blocks headless mode.
- Set `SKIP_LINKEDIN_SCRAPE=1` to skip scraping (useful for CI).

---

### Roadmap & Phased Implementation Plan

#### Phase 1 — Portfolio Discovery & User Experience
- Searchable portfolio and product catalog
- Product categories and filters
- Project case-study pages
- User bookmarks and favorites
- Profile activity timeline
- Resume customization and downloads

#### Phase 2 — Ticketing, Grievances & Real-Time Chat
- Ticket attachments
- Ticket comments and history
- Ticket assignment and priority controls
- Grievance status tracking
- Real-time chat typing indicators
- Chat read receipts
- Chat file sharing

#### Phase 3 — Notifications, Admin Operations & Analytics
- Notification center
- Email notification preferences
- Admin bulk actions
- Content moderation queue
- Analytics dashboard

#### Phase 4 — Offline Resilience & Localization
- PWA and offline support
- Multilingual content management
