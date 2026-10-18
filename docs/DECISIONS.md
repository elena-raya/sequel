# Decisions

Dated 2026-10-17.

- Name: Sequel. It says "SQL", the second-product idea and the next step in one word. Warrant, Second Yes and Because were considered and dropped.
- Tagline: The next step, with its reason.
- Tour voice: Kokoro af_heart at speed 0.96, the same as the other demos. Rendered 2026-10-18 from `~/.cache/kokoro` with `scripts/generate-voiceover.py` (venv in `.venv`, git-ignored). 11 parts, about 143 seconds. Re-render single parts with `--only s04`.
- The tour opens with "Hi, I'm Kamakshi, and I go by Elena", as the plan says. The Readiness Lab tour has a test that keeps the name out of the app, and this one does not. Change it if you want them to match.
- AI wording layer: OpenAI, optional. The key is read from a server-side environment variable only. With no key, the deterministic wording is used.
- Contact on the page: link only.
- Hosting: Vercel, and nothing is deployed without asking first.
- Time: all seven build days, about twelve with the additions.
- Design review: open. The live posting names Figma and Git, so a short Figma pass with two designers is now worth doing. Not claimed unless it happens.
- Labelers (independent, blind, 20 of 40 scenarios):
  - An accountant at a logistics company.
  - The owner of a small business in the SBA 8(a) program that subcontracts to prime contractors.
- Conversations and the pilot are run by Kamakshi. Claude drafts the messages and builds the tooling.
- Code and these notes live in this folder.
