# ORBIT

Personal knowledge and productivity platform. Next.js 15, TypeScript, Tailwind CSS.

## Run
```bash
npm install
npm run dev     # http://localhost:3000
```

## Status
- Step 1b: dashboard shell with sidebar (Overview, AI Assistant, Memories, Search, Vault, Tasks, Knowledge, Settings). Memories and tasks persist in browser local storage. Vault is a placeholder until step 2.
- Step 1 (this drop): design system, all 9 pages, dashboard with working Memory create/edit/delete, categories, tags, search and a memory-aware assistant. Data lives in browser state only.
- Step 2: Neon Postgres (Drizzle) + real authentication.
- Step 3: persisted memories, full-text search.
- Step 4: AI provider adapter (`AI_PROVIDER`, `AI_API_KEY`), streaming.
- Step 5: tasks/ideas, related memories, Vercel deploy guide.

Copy `.env.example` to `.env.local` when you reach step 2.
