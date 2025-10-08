# Synapse · Chrome AI Accessibility Workspace

Synapse is a Vite + React + TypeScript application that turns complex content into accessible experiences using Chrome's built-in AI APIs. This repository houses the hackathon foundation: project scaffolding, Tailwind design system, routing layout, error handling, and persistence utilities.

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure Chrome AI origin trial**
   - Request a token from [Chrome Origin Trials](https://developer.chrome.com/origintrials/#/trials/active).
   - Create a `.env` file based on `.env.example` and paste the token in `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN`.
3. **Run the dev server**
   ```bash
   npm run dev
   ```
4. **Open in Chrome Canary** at the URL printed in the terminal (default `http://localhost:5173`). Ensure the matching origin trial flag is enabled.

## Tooling & Architecture

- **Vite + React (TypeScript):** Fast HMR, first-class ESM support.
- **Tailwind CSS:** Utility-first styling with theme tokens for typography, color, and elevation.
- **React Router v7:** Root layout with workspace and preferences routes plus 404 handling.
- **Error handling:** `AppErrorBoundary`, route error boundary, and global `window` listeners pipe through a shared `reportError` utility.
- **Local storage:** Namespaced helpers (`createLocalStorageNamespace`) and a seeded `preferencesStorage` wrapper for upcoming personalization work.
- **Chrome AI readiness:** `<meta http-equiv="origin-trial">` tag reads from `VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN`, and UI surfaces capability detection from `window.ai`.

## Project Structure

```
src/
  components/
    common/        # Shared UI primitives (e.g., Logo)
    errors/        # React error boundary implementation
    layout/        # Header, footer, and layout shell
  config/          # Navigation and global settings
  hooks/           # React hooks (Chrome AI capability detection)
  lib/
    chrome-ai/     # Capability detection helpers
    errors/        # Reporting + global handlers
    storage/       # Local storage namespace utilities
  pages/           # Route-level surfaces (home, preferences, 404)
  routes/          # Router + error boundary composition
```

## Additional Documentation

- Architectural decisions are tracked in [`docs/adr`](docs/adr).
- Product requirements, design references, and task tracking live in [`spec/`](spec).

## Scripts

- `npm run dev` – Start Vite dev server.
- `npm run build` – Type-check and build for production.
- `npm run preview` – Preview the production build locally.
- `npm run lint` – Run ESLint on the project.

## Next Steps

- Wire up input pipelines (text, URL, file) and connect them to the Chrome AI services.
- Expand the preferences surface to persist reading profiles and accessibility settings.
- Integrate automated tests (Vitest + React Testing Library) alongside state management (Zustand).
