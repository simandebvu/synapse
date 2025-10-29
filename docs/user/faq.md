# Synapse FAQ

## Which Chrome versions are supported?
Use Chrome Canary 137+ or the Dev channel with the built-in AI flags enabled.
Stable builds do not expose the required APIs yet. Refer to
[Chrome AI Setup](./chrome-ai-setup.md) for the exact flag list.

## Why do I see “Chrome AI APIs Not Available” in Writing Tools?
Chrome either has not finished downloading the on-device model or one of the AI
flags is disabled. Keep the tab open for a few minutes after enabling the flags;
the badge on the home page will flip to **Ready** once the model is available.

## Where do I paste the origin trial token?
Create a `.env` file based on `.env.example` and set
`VITE_CHROME_AI_ORIGIN_TRIAL_TOKEN="YOUR_TOKEN"`. Restart `npm run dev` after
updating the file so Vite injects the token into `index.html`.

## Does Synapse send my content to a server?
No. All rewriting and translation happens locally inside Chrome using the
built-in AI APIs. Files are processed in the browser, and processing history is
stored in your local storage.

## What file formats and limits apply?
TXT, PDF, and DOCX are supported up to 10 MB per file. Binary signatures are
validated before extraction; corrupted or unsupported files are rejected with a
clear message.

## Can I reset all preferences?
Yes. Go to **Preferences**, scroll to the bottom, and select **Reset everything**.
This clears theme, reading level, format selections, and language settings from
local storage.

## How do Workspace and Demos differ?
The workspace is optimized for production tasks with history, presets, and
comparison modes. The demos are isolated playgrounds for each API so you can
experiment with parameters without touching workspace state.

## How do I share feedback or request a new tutorial?
Open a GitHub issue or use the workspace feedback channel. Include screenshots
or reproduction steps if something is unclear so the team can iterate quickly.
