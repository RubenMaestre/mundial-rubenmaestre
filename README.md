# Mundial 2026 Data Room

**The World Cup, visualized.**

Data-driven World Cup 2026 command center: 48 teams, 104 matches, venues across Canada, Mexico and the USA.

**Live:** [https://mundial.rubenmaestre.com](https://mundial.rubenmaestre.com)

## Stack

- **Backend:** Django + MySQL  
- **Frontend:** Next.js (es / en i18n)  
- **Maps:** Mapbox (token via env)  
- **Optional integrations:** API-Football, OpenAI (keys via env)

## Local development

1. Copy `.env.example` → `.env` and fill your own secrets.
2. Create a Python virtualenv (`./env`), install `backend/requirements.txt`, run migrations from `backend/`.
3. In `frontend/`: `npm install`, then `npm run dev` (or build as you prefer).

Do not commit `.env` or dependency/build folders.

## Repository policy

This repository is **public** and contains **application source code** only.

Not published here:

- Deploy scripts and Nginx / systemd configs
- Secrets, logs, and production environment files
