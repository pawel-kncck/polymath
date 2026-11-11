# Documentation index

## Current development

- [Grade-5 curriculum](curriculum/grade-5/README.md): Mathematics, Geography and Biology; official source snapshots and proposed chapter maps for the 2026/27 cohort.
- [Number Lab](number-lab.md): local setup, answers, telemetry and feedback storage.
- [Question/session architecture](number-lab-architecture.md): implementation model, with version-3 changes noted at the top.
- [Version 3 release](releases/0.3.0.md): behaviour, validation and migration notes.
- [Mathematics research](math-grade5-research.md): original question-format research; retained as a dated reference.
- [Infrastructure](INFRASTRUCTURE.md): current deployment rules and private handoff location.

## Historical planning

[PRD](PRD.md) and [MVP implementation plan](MVP_IMPLEMENTATION_PLAN.md) describe earlier product planning. They are retained for context; infrastructure instructions above and current source code take precedence over old provisioning or authentication assumptions.

## Local-only material

`.local/` contains learner answers, events, feedback, private analysis and recoverable release backups. It is ignored by Git. `output/` contains generated design explorations; `sources/` contains local reference photos. These directories are preserved locally and excluded from the public repository. Runtime assets belong in `public/` when deliberately adopted into a feature.

Never include learner answers, recording transcripts, screenshots of actual learning sessions, credentials or database backups in a public commit.
