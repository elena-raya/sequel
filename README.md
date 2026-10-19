# Sequel

The next step, with its reason. A small web app that shows how I would decide what a finance team sees next, how I would check the AI behind it, and how I would prove it worked.

Built from public information, with sample data. Nothing here is real customer data, and no Ramp logo, color or screen is used.

## What is in it

| Tab | What it shows |
| --- | --- |
| Workspace | Harbor and Pine Supply, a sample wholesaler. Drag the signal bars and the recommendation changes live. Tap a product on the map to switch it on or off. Flip the tiles for what it will and will never do. Try it, or say not now with a reason |
| Posting match | Every line of the Ramp Growth PM posting mapped to the screen that answers it, or marked as on my resume or only partly there |
| Scorecard | Flip-card gauges for the five measures, and every miss shown as engine versus label |
| Prove it | A sample-size designer, then a simulator that separates trend from real impact |
| Ask the data | Six read-only SQL queries on an in-browser SQLite database. Results show as bars first, with Table and SQL one tap away |
| Growth map | Five growth stages as icons. Tap one to open the AI idea, the risk and the week-one measure |
| Memo | A decision memo told in icons: recommendation, rejected options, risks, stop rules, two experiments and a 90 day plan |
| How it was built | The problem in one line, how AI built it, what the AI does inside the app, what checks it, what is not done yet, and a copyable short answer |

A voiced tour (18 parts, about 227 seconds, Kokoro) walks through all of it, memo included.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # unit and behavior tests
npm run build
```

It works with no API keys. To turn on the optional AI wording, copy `.env.example` to `.env.local` and set `OPENAI_API_KEY`. The key is read on the server only. Every reworded sentence is fact-checked against the data, and a sentence that adds a number or a claim is rejected in favor of the plain wording.

## What is real and what is invented

- Invented: the company, every customer, every number in the app, the SQL database, and the simulator.
- Public: the posting language the screens answer, and the survey findings quoted in the memo. Sources and dates are in `docs/EVIDENCE.md`.
- My own design: the recommender rules, the scorecard measures, the experiments, the growth map.

## Known limits, stated plainly

- The 40 scenario labels are my drafts. Two independent labelers still need to label 20 of them blind. Until then the scorecard says "draft labels".
- The reason accuracy, reliability, and safety checks pass because a rules engine is built to pass them. Relevance is the real test, and it misses 8 of 40. See `docs/FAILURES.md`.
- The simulator and the sample-size designer run on sample data. They show the method, not a result at any company's scale.
- No experiment here has run at Ramp's scale. The customer conversations and the real pilot in the plan have not happened yet.

## The tour voiceover

The words live in `src/tour/script.json`. Captions and audio both come from it. To re-record:

```bash
python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
.venv/bin/python scripts/generate-voiceover.py            # all parts
.venv/bin/python scripts/generate-voiceover.py --only s04 # one part
npm run check:audio                                        # every part has audio
```

It reads the model from `~/.cache/kokoro`, uses the voice `af_heart` at speed 0.96, and needs `ffmpeg`. Without audio files, the tour falls back to timed captions.

## Motion and depth

Cards, the product map and the header scene use CSS 3D transforms. Panels tilt toward the pointer, rise into view as you scroll, and charts draw their lines when they appear. A bar under the tabs fills as you scroll, and the header scene turns with the page, in browsers that support scroll-linked animation. Only `transform` and `opacity` move, so layout never shifts. With reduced motion turned on, everything is still and fully visible.

## Notes

`docs/` holds the brief, the decisions, the evidence board, and the recommender's failures.

Design tokens live in `src/app/globals.css` and nowhere else. The type is Helvetica (Helvetica Neue first, Arial where Helvetica is missing) and the SQL editor is monospace. The page loads nothing from other sites and sets no cookies, no tracking, and no accounts. Security headers and a strict content security policy are set in `next.config.ts`.
