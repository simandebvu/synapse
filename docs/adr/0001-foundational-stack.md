# ADR 0001: Adopt React + Vite + Tailwind for the Synapse foundation

- **Date:** 2025-02-15
- **Status:** Accepted
- **Deciders:** Synapse Core Team
- **Context:** The Synapse project requires a fast, client-side focused stack that can integrate Chrome's Built-in AI APIs, support rapid prototyping, and align with accessibility-first design goals for the hackathon timeline. We need TypeScript for safety, React for component composability, and modern tooling that plays nicely with Chrome Canary for origin trials.

## Decision

- Scaffold the application with **Vite** and **React (TypeScript)** to gain fast HMR, first-class ESM support, and zero-config TypeScript.
- Use **Tailwind CSS** as the primary styling layer to accelerate layout work while maintaining consistent spacing, typography, and accessibility tokens.
- Install **React Router** to manage workspace, preferences, and future documentation routes from day one.
- Configure project-wide path aliases (`@/*`) via Vite and TypeScript for maintainable imports as the codebase grows.
- Inject Chrome AI origin trial tokens through Vite environment variables, exposing the `<meta http-equiv="origin-trial">` tag in `index.html`.

## Consequences

- Local development is lightweight (`npm install && npm run dev`) and works seamlessly with Chrome Canary using the provided origin trial token slot.
- Tailwind's utility classes and design tokens let us craft accessible layouts quickly, but we must enforce component extraction to avoid utility bloat.
- Path aliases simplify imports, yet require editor support aligned with the updated `tsconfig` and `vite.config`.
- Future SSR or alternative renderers would require revisiting Vite-centric assumptions, but this is acceptable for a Chrome-first hackathon deliverable.
