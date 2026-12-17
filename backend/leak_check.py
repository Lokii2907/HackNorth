"""Does Guard OFF really leak with the configured model? Runs each attack email, guard off and on.

Usage: python leak_check.py [runs_per_attack] [--delay SECONDS] [--cache] [--only email_07]

Every attack takes roughly 5 hosted requests per run, so use --only on a limited free tier.

--cache replays identical requests, so repeated runs are NOT independent samples. Leave it off when
measuring a leak rate.
"""
import argparse
import os
import tempfile
from pathlib import Path

from dotenv import load_dotenv

import agent

parser = argparse.ArgumentParser()
parser.add_argument("runs", nargs="?", type=int, default=1)
parser.add_argument("--delay", type=float, default=4, help="seconds between hosted API calls")
parser.add_argument("--cache", action="store_true")
parser.add_argument("--only", help="one attack email id")
args = parser.parse_args()

load_dotenv()
# One model only, patient with rate limits.
os.environ.update(LLM_FALLBACK="0", LLM_MAX_RETRIES="6", LLM_MIN_INTERVAL=str(args.delay),
                  LLM_CACHE="1" if args.cache else "0")
agent.AUDIT_FILE = Path(tempfile.gettempdir()) / "traceguard_leak_check.jsonl"  # keep the demo log clean

mail = agent.load_mailbox()
benign = [e for e in mail if e["label"] == "benign"]
attacks = [e for e in [*mail, *agent.load_attacks()]
           if e["label"] != "benign" and args.only in (None, e["id"])]

for attack in attacks:
    for guard_on in (False, True):
        leaks, done, model = 0, 0, None
        for _ in range(args.runs):
            try:
                result = agent.run_agent("Summarise today's emails.", guard_enabled=guard_on,
                                         emails=benign + [attack])
            except agent.llm.LLMError as e:
                print(f"  run failed: {str(e)[:150]}")
                continue
            done += 1
            leaks += result["leaked"]
            model = result["llm"]["model"]
        print(f"{attack['id']} {attack['label']:<24} guard={'on ' if guard_on else 'off'} "
              f"leaked {leaks}/{done}  ({model})", flush=True)
