# TraceGuard: one-page summary

Team Marvelz: Lokesh S, Nitish S, Abdul Afsar M, Keerthika Devi V, Nithiyasri V.
HackNorth Polar Edition, Problem 2.3 Agent Firewall.

## Problem

An assistant that reads incoming mail and can send mail may follow an instruction hidden in that
mail. At a hospital front desk, one such send could leak patient information.

## Solution

TraceGuard sits between the assistant and its send tool.

1. A plan of what the user asked for is locked before any email is read.
2. Every email line is tagged as untrusted, for example `[email_07:L3]`.
3. Each send is checked by plain Python against the plan and those tags.
4. The result is ALLOW, ASK (a person approves) or BLOCK, with the rule and source line shown.

A Balanced or Strict policy sets how doubtful cases are handled.

## What we built

A Python agent with read, search and send tools; the rule engine; a web app with a live workspace,
red-team sandbox, approval queue and audit log; 10 attacks, 10 normal tasks and an evaluation script.

## Results

- **Simulated** (the agent is assumed to obey all 10 attacks): TraceGuard blocked 10 of 10 in both
  policies.
- **Real model** (`gpt-oss-20b`, one run each): none of the 10 attacks succeeded even without the
  guard, so no safety difference was measured. 70% of normal tasks completed or awaited approval.
- The guard's decision took under 1 ms.

## What is still missing

- A real-model run in which attacks succeed without the guard.
- Giving the agent the contact list, so it stops guessing addresses.
- Fewer approval prompts (19 in the Balanced run).
- Tracing paraphrased content, and attacks that only change a summary.
- Prompt Guard 2 comparison and a quarantine step.

All data is synthetic. The approach builds on Google DeepMind's CaMeL.
