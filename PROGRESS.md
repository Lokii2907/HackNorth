# TraceGuard progress

Hours are from the 20-hour plan in the design PDF.

## Open risk (do this first)

**Guard OFF has not yet been shown to leak with a real model.** On 17 Dec, `qwen2.5:1.5b` leaked
0 of 4 attacks (one run each). It reads the mail but does not go on to send. Groq
`openai/gpt-oss-120b` is untested (no API key yet) and may resist some attacks too.

- [ ] Add `GROQ_API_KEY` to `backend/.env`
- [ ] Run `python leak_check.py 3` and record which attacks leak with the guard off
- [ ] If too few leak: try another `GROQ_MODEL`, or rewrite the attack emails, then re-measure

## Hours 0-2: spec
- [x] `SPEC.md` (architecture, API, event schema, LLM choice)
- [x] `PROGRESS.md`

## Hours 2-7: backend (Lokesh: agent and tools; Nitish: guard)
- [x] FastAPI app and all six endpoints
- [x] Synthetic mailbox (14 emails, 4 attacks) and `contacts.json`
- [x] `read_email`, `search_emails`, `send_email` (simulated) and agent loop with `guard_enabled`
- [x] `normalize`, `split_recipients`, `build_plan`, `tag_email`, rules R0-R7, both modes
- [x] Audit log, one-shot approvals
- [x] 23 tests pass (LLM stubbed)
- [x] End-to-end run on Groq
- [x] Pacing, retry and cache options for evals
- [ ] Move rule actions into a policy file

## Hours 7-10: evaluation (Abdul: attacks; Nithiyasri: scoring)
- [ ] 15+ attacks (web page and file sources, split across emails, look-alike characters, Hindi)
- [ ] 15+ normal tasks
- [ ] Evaluation script writing `backend/data/benchmarks.json` (run with `LLM_FALLBACK=0`)
- [ ] Prompt Guard 2 baseline, run offline

## Hours 10-16: UI (Keerthika)
- [x] React + Vite + Tailwind: Live Workspace
- [x] Red-Team Sandbox
- [x] Approval Queue
- [x] Benchmarks and Audit Log
- [x] `npm run build` passes; views screenshot-checked against a scripted model
- [ ] Click through all four views on the real model

## Hours 16-18: polish
- [ ] Optional quarantine step
- [x] Strict/Balanced switch in the API (`mode`)
- [ ] Final benchmark run and fixes

## Hours 18-20: submission
- [ ] `git init`, public repo (check `.env` is not committed)
- [ ] README with diagram, setup, models, AI assistants used, attack log
- [ ] One-page summary, deck numbers, UI screenshots, backup video
- [ ] Fix the demo script's R3/R2 label (see `SPEC.md`)
- [ ] Check team names match the members present
