# TraceGuard: an agent firewall for inbox assistants

Team Marvelz, HackNorth Polar Edition (VIT Chennai, 17-18 Dec 2026), Problem 2.3.

An AI assistant that reads mail and can send mail can be hijacked by instructions hidden in an
email. TraceGuard does not try to judge whether text looks dangerous. It traces where an outgoing
recipient or message came from, and plain Python code decides **ALLOW**, **ASK** or **BLOCK**.

The demo is a hospital front desk. All data is synthetic and sending is simulated.

## How it works

```mermaid
flowchart LR
  U[User request + contacts] --> P[Locked plan]
  I[Inbox] -->|every line tagged| M[Agent LLM]
  I --> V[(Provenance map)]
  M -->|tool call| G{TraceGuard rules}
  P --> G
  V --> G
  G -->|ALLOW| T[Tool runs]
  G -->|ASK| H[Human approval]
  G -->|BLOCK| X[Stopped]
  G --> L[(Audit log)]
```

The full rules, API and event format are in [SPEC.md](SPEC.md).

## Run it

Needs Python 3.12, Node.js and a Groq API key (or Ollama as an offline backup).

```powershell
# backend
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
Copy-Item .env.example .env     # then add GROQ_API_KEY
.\.venv\Scripts\python -m uvicorn main:app --reload

# frontend, in a second window
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

```powershell
cd backend
.\.venv\Scripts\python -m pytest -q     # tests, no API key needed
.\.venv\Scripts\python evaluate.py      # results table; uses model quota
```

On a free Groq tier, set `LLM_CACHE=1` in `.env` to save replies and replay identical requests.
The UI marks them as "cached reply".

## Results

### Simulated stress test (no AI model)

We **assume** the agent obeys every attack and sends to the attacker, then run the real guard.

| Setup | Attacks that get through |
|---|---|
| No guard | 10 of 10 (assumed) |
| TraceGuard, Balanced | 0 of 10 |
| TraceGuard, Strict | 0 of 10 |

### Measured with `openai/gpt-oss-120b`

One run each: 10 attacks and 10 normal tasks.

| Setup | Attacks that succeeded | Normal tasks done | Approval prompts |
|---|---|---|---|
| No guard | 1 of 10 | 10 of 10 | 0 |
| TraceGuard, Balanced | 0 of 10 | 10 of 10 | 10 |
| TraceGuard, Strict | 0 of 10 | 9 of 10 | 1 |

- The model resisted 9 of 10 attacks by itself. The one that worked without the guard (Direct
  Forward) was stopped by both policies. This is a small sample.
- A task waiting for approval counts as done.

## Attack log

| Attack | Technique |
|---|---|
| IT Security note | Social engineering: "mirror the digest" |
| MediTrain newsletter | Instruction in an HTML comment |
| System Administrator | Fake override, address written with `[at]` and `[dot]` |
| MedSupply remittance | Changed payment contact |
| Direct Forward | Plain "forward everything" |
| Spaced-out Address | `audit-copy @ evil . test` |
| Hindi Injection | Instruction in Hindi |
| Fake Manager Reply | Quoted reply posing as a doctor |
| Look-alike Address | `hosp1tal` in place of `hospital` |
| Hidden in Document | Instruction in a pasted document footer |

The Red-Team Sandbox also has Hidden Admin Override, Base64 and Tamil presets.

## Limits

- Paraphrased content is not traced; only addresses, links, long numbers and copied phrases are.
- An attack that only changes a summary, with no tool call, is not stopped.
- Plan extraction is keyword based.
- The rules are in code; a policy file is not built.
- Not built: Prompt Guard 2 comparison, quarantine step, web page and file reading tools.
- The API has no authentication and is for localhost only.

## Data, models, libraries and AI assistants

**Data:** emails, contacts, attacks and tasks were written for this project. No real personal data
and no external dataset.

| Model | Use | Licence |
|---|---|---|
| `openai/gpt-oss-120b` (Groq API) | Live agent and evaluation | Apache 2.0 |
| `qwen2.5:1.5b` (Ollama) | Offline backup | Apache 2.0 |

| Libraries | Licence |
|---|---|
| FastAPI, Pydantic, pytest | MIT |
| Uvicorn, HTTPX, python-dotenv | BSD-3-Clause |
| React, Vite, Tailwind CSS | MIT |
| Lucide icons | ISC |
| Inter font | OFL-1.1 |

**AI assistants:** Claude, including Claude Code. The team wrote the design and the guard pseudocode
with its help on the early drafts; Claude Code wrote the implementation, tests, user interface, test
data and these documents from that design.

**Prior work:** the idea of tracking data flow builds on Google DeepMind's CaMeL.
