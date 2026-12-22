# ORBIT Desktop (Windows)

ORBIT Desktop is a Windows desktop wrapper that runs the Next.js application on a loopback-only local server and opens it in an isolated Electron window. It does not load the public website as its app UI.

## Requirements
- Windows 10/11 64-bit
- Node.js 20 or newer
- npm

## Development
```bash
npm install
npm run desktop:dev
```

## Build the Windows installer
```bash
npm install
npm run desktop:dist
```
The installer is generated in `release/`.

## Local data
Assistant chat history is stored in the local browser profile using IndexedDB. It is not synced to a cloud conversation database. Clearing the ORBIT desktop app data/profile can remove local conversations, so export/backup support should be added before treating it as the only copy.

## Current limitations
- The desktop shell is the first packaging milestone, not a finished native device-control companion.
- AI responses and live voice still require the relevant provider credentials and network access.
- Existing authentication and Neon-backed features still use the configured online services.
- No installer is published until a Windows build is produced and tested.
