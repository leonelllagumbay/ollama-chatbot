# Development Process

Small-scale personal app. Pragmatic, no over-engineering.

## Phases

### Phase 1: Exploration

**Goal:** Lock down requirements in a detailed, actionable PRD before any production code is written.

**How it works:**
- Discuss the feature/idea collaboratively
- Align on scope — cut anything non-essential
- Define concrete test scenarios (these become acceptance criteria for Phase 2)
- Optionally build a clickable prototype to explore UX ideas
- Write the PRD to `docs/<number>-<feature-name>.md`

**PRD structure:**

Each PRD starts with a status line at the top:

```
Status: exploration
```

Status meanings:
- `exploration` — requirements being defined, no production code yet
- `implementation` — PRD signed off, code being written
- `refactoring` — implementation complete, now cleaning up
- `done` — refactoring finished

Followed by:
1. **Overview** — what and why, in 2-3 sentences
2. **User stories** — short, concrete
3. **UI/UX** — screens, flows, key interactions
4. **Technical approach** — key decisions in one-liner format:
   - "Chose X over Y because Z"
   - "Assume A; if false, revisit"
   - "Risk: B; mitigation: C"
5. **Data model / state shape** — entities and key invariants
6. **Test scenarios** — critical paths with expected observable results
7. **Out of scope** — what we're explicitly not doing

**Gate checklist:**
- [ ] PRD has all seven sections
- [ ] Each test scenario names its expected observable result
- [ ] Out of scope is explicit
- [ ] Status set to `exploration`

**After gate:** Update PRD status to `implementation`.

---

### Phase 2: Implementation

**Goal:** Build exactly what the PRD specifies.

**Kickoff (mandatory):**
Before writing any code, AI must:
- Reference the PRD
- Restate scope and out-of-scope
- List assumptions explicitly
- If blocked, ask — don't invent

**How it works:**
- Implement features per the PRD
- No "quick improvements" — if something new is discovered, update the PRD first
- User performs manual testing: execute every PRD test scenario end-to-end

**When manual testing finds issues:**
- **Small fix** — discuss in chat, correct, re-test
- **Bigger problem** — write a focused follow-up PRD. Triggers:
  - Same fix needed twice
  - Fix requires touching multiple areas
  - New behavior needed that isn't in the PRD
- **Full fail** — restart with better instructions

**Gate checklist:**
- [ ] User has executed every PRD test scenario once end-to-end
- [ ] PRD status updated to `refactoring`
- [ ] `docs/index.md` updated

**After gate:** Update PRD status to `refactoring`.

---

### Phase 3: Refactoring

**Goal:** Consolidate and improve code quality. No new features.

**How it works:**
- Review for simplification and deduplication
- Must not change externally observable behavior (UI, interactions, persisted state)
- If a change would alter behavior, it needs a new PRD

**Gate checklist:**
- [ ] No change in externally observable behavior
- [ ] PRD status updated to `done`
- [ ] `docs/index.md` updated

---

## Repo Index

`docs/index.md` — lightweight map of the repo.

- How to run the app
- Links to current/active PRDs
- Updated at the end of Phase 2 and Phase 3
- AI consults this first when picking up an existing project

## Defaults

- **Secrets:** Never paste secrets/keys/tokens into prompts or code
- **Error handling:** Fail fast with clear messages. No silent swallows
- **Scope discipline:** If it's not in the PRD, it doesn't get built
