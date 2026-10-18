# Recommender failures

Run 2026-10-17, first pass, engine not tuned to the labels. Labels are drafts until Kamakshi signs them and the two independent labelers finish. A miss may be an engine fault or a label fault, and review decides which.

Top-1 relevance: 32 of 40.

| Scenario | Engine said | Draft label | Likely cause |
| --- | --- | --- | --- |
| s08 Quill Media | accounting | billpay | Engine weights a 6-day late close above 22 hand-paid bills. Label could be wrong. |
| s12 Saltmarsh Seafood | travel | procurement | Bill pay was ruled out, so the engine took the next highest score. Label expects procurement on 6 requests, which is low. Label could be wrong. |
| s13 Kestrel Robotics | accounting | procurement | Close lateness scores 100, purchase requests score 92. Close call. |
| s14 Ember Coffee Roasters | billpay | cards | 45% on cards scores 25, hand-paid bills score 60. Engine ignores that card adoption comes first. |
| s15 Fernhill Landscaping | procurement | cards | Same pattern. Engine has no ordering across products. |
| s21 Sparrow Toys | accounting | cards | Same pattern. |
| s29 Basalt Concrete | accounting | procurement | Close call on a 5-day close versus 19 requests. |
| s32 Elm Street Gym | treasury | cards | Engine recommends treasury on 9% idle cash, which is below any real need. A weak-data case that should say none. |

Open questions for review:

- Should a company with low card share see cards before anything else? Four misses say yes.
- s32 suggests the minimum score is too low, or that a low score should return "none".
