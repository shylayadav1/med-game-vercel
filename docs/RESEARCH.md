# ClueClinic — Game Style Research & Design Rationale

**Project**: ClueClinic (Daily Symptom Mystery)  
**Target Audience**: General non-specialist public and youth (~10+) aspiring to learn about medicine and human health  
**Design Goal**: Maximize user attention, genuine medical understanding, and replayable fun without requiring clinical training.

---

## 1. Executive Summary: Chosen Game Style

ClueClinic uses a **Daily Progressive-Clue Mystery with Attribute-Guided Differential Feedback**—a hybrid of *Framed* / *Doctordle* (progressive clue reveal over 6 attempts) and *Wordle* / *Metazooa* (structured, constraint-narrowing feedback on every wrong guess).

In each daily case, the player starts with a plain-English **patient context** and **1 symptom clue**, then has **6 guesses** to identify the condition. Every incorrect guess unlocks the next clue (up to 5 clues total) *and* returns a side-by-side comparison showing whether the guessed condition matches the mystery condition's **Body System**, **Cause Type**, **Contagious?** status, and **Shared Symptoms**. After solving (or after 6 tries), a plain-English **Doctor's Note** explains why the symptoms fit, shares a memorable health-science takeaway, and gives a calm guidance note on when to tell an adult or doctor.

---

## 2. Comparative Analysis of Daily Puzzle Precedents

To choose a format that sustains attention while genuinely teaching health concepts to non-specialists, we examined four proven daily puzzle models:

| Reference Game | Core Mechanic | Strengths for Attention & Learning | Why It Falls Short (or How ClueClinic Adapts It) |
| :--- | :--- | :--- | :--- |
| ***Wordle*** | 1 shared puzzle/day, 6 attempts, color-coded letter constraint feedback, spoiler-free share grid | Daily scarcity builds habit; immediate visual feedback turns guesses into deduction; shareable 3–5 minute loop respects attention | Wordle tests spelling/vocabulary rather than conceptual knowledge. ClueClinic preserves the 1-case/day cadence, 6-guess cap, and spoiler-free emoji grid (`🟩`/`⬜`) while shifting feedback to medical attributes. |
| ***Framed*** | 6 guesses with 1 progressive clue revealed per attempt (visual frames from vague to unmistakable) | Creates rising "aha!" tension; rewards early pattern recognition without punishing late solvers | Purely passive clues give no diagnostic signal when a guess is wrong. ClueClinic pairs progressive clues with active attribute comparison on every guess. |
| ***Doctordle*** | Daily clinical vignette + 6 guesses + progressive exam/lab/imaging clues | Demonstrates that daily symptom-to-diagnosis puzzles drive engagement and clinical pattern recognition | Designed for clinicians and med students: relies on raw lab values, vital-sign shorthand, imaging terminology, and unguided wrong guesses that stall novices. ClueClinic replaces clinical jargon with plain-English symptom observations and adds structured differential feedback. |
| ***Metazooa*** | Guess an animal; each wrong guess reveals the closest shared taxonomic branch (*Kingdom* to *Species*) | Transforms every "wrong" guess into productive *germane cognitive load*—narrowing the search space through real scientific relationships | Requires knowing animal names and taxonomic hierarchy. ClueClinic adapts this "warmth/proximity" narrowing into everyday medical categories (`Body System`, `Cause Type`, `Contagious?`, `Shared Symptoms`) plus a `Browse by Body System` helper. |

**Key takeaway**: *Doctordle* proves the appeal of daily medical deduction, *Framed* proves progressive-clue pacing, and *Wordle*/*Metazooa* prove that structured, informative wrong-guess feedback keeps non-experts engaged even when they do not know the answer on Clue 1.

---

## 3. Cognitive & Educational Principles Behind ClueClinic

ClueClinic's mechanics are grounded in five evidence-backed learning and game-design principles:

### 3.1 Cognitive Load Management & Progressive Scaffolding (Sweller)
Working memory is easily overwhelmed when novices face a wall of unfamiliar medical facts (*intrinsic* + *extraneous* cognitive load).
- **In ClueClinic**: Players begin with only a relatable **Patient Context** and **Clue 1** (everyday symptom experience), unlocking Clues 2–5 one step at a time from broad symptoms to specific timing/exam observations to a final mechanism differentiator (e.g., viral vs. bacterial, or immune vs. environmental).
- **UI Alignment**: The single-column "editorial field notebook" layout (`index.html`, `styles/main.css`) eliminates dashboard clutter, decorative gradients, and competing widgets so working memory stays focused on symptom clues and reasoning.

### 3.2 Retrieval Practice & Active Hypothesis Testing (Roediger & Karpicke)
Actively generating an answer from partial clues produces stronger memory encoding than passively reading a fact sheet (the *testing effect*), and spaced daily play reinforces recall over time.
- **In ClueClinic**: Players must commit to a hypothesis (or intentionally trade a guess via `Reveal Next Clue`) *before* seeing later clues. Even an incorrect early guess primes curiosity and anchors the corrective feedback that follows.

### 3.3 Formative Differential Feedback & Schema Building (Shute)
In serious games for health literacy, feedback that merely says "Incorrect" causes frustration and guesswork. **Formative feedback** guides learners *during* play by showing *how close* their mental model is and *why*.
- **In ClueClinic**: `compareConditionAttributes()` (`src/engine/game.js`) evaluates every guess across four transparent dimensions:
  1. **Body System** (`✓` / `✗` across 7 everyday systems such as *Respiratory*, *Digestive*, *Skin & Eyes*, *Brain & Nerves*)
  2. **Cause Type** (`✓` / `✗` across 6 plain-language causes: *Viral*, *Bacterial*, *Allergy / Immune*, *Nutrition / Lifestyle*, *Physical / Environmental*, *Internal / Body Process*)
  3. **Contagious?** (`✓` / `✗` teaching public-health distinction—e.g., *Common Cold* vs. *Asthma* or *Lactose Intolerance*)
  4. **Shared Symptoms** (overlapping tags from `SYMPTOM_TAGS` such as `Fever`, `Runny Nose`, `Tummy Pain`, `Wheezing`)
- **Why this works**: Young and casual players organically learn **differential diagnosis**—the core skill of real medicine: *"My guess shares `Fever` and `Sore Throat` and affects the `Respiratory` system, but the real condition isn't `Bacterial`—so maybe it's `Common Cold` or `Flu` instead of `Strep Throat`!"*

### 3.4 Desirable Difficulty Without Recall Barriers (Bjork)
Challenge keeps a puzzle fun (*desirable difficulty*), whereas artificial friction—like not knowing how to spell *"Conjunctivitis"* or forgetting the exact name of an ear condition—causes players to quit.
- **In ClueClinic**:
  - **Accessible Naming & Aliases**: Conditions use everyday primary names (*Pink Eye (Conjunctivitis)*, *Acid Reflux (Heartburn)*, *Common Cold*) paired with search aliases (`searchConditions()` matches `name` and `aliases` only, never `clues` or `symptomTags` so typing a symptom never spoils the answer).
  - **`Browse by Body System` Picker**: Younger learners or casual players who recognize the affected body part can browse conditions grouped by the 7 body systems rather than relying purely on free-text recall.
  - **Safe Clue Skip (`Reveal Next Clue`)**: Players who are genuinely stuck can spend 1 guess slot to unlock the next clue instead of entering a throwaway guess.
  - **Duplicate Guess Guard**: Re-guessing an already tried condition shows an inline reminder without penalizing guesses.

### 3.5 Post-Case Consolidation & Youth-Safe Framing
Immediate post-outcome reflection cements the connection between surface symptoms and underlying biology, while calm framing ensures kids ~10+ feel curious rather than anxious.
- **In ClueClinic**: Every case concludes with a **Doctor's Note** (`explanation`, `takeawayFact`, `careNote`) explaining *why* the body produces those symptoms, a memorable science/health fact, and an empowering note on self-care or when to tell an adult/doctor. All 36+ curated conditions avoid graphic trauma, adult-only disorders, and unexplained clinical jargon (terms like *tonsils*, *gluten*, *insulin*, or *sinuses* are explained inline in plain English).

---

## 4. Direct Mapping from Research to Implemented Architecture

| Design Principle | Implemented Rule / UI Feature | Owning Module(s) |
| :--- | :--- | :--- |
| Daily habit & shared social puzzle | Deterministic local-date daily selection (`EPOCH_DATE = '2026-01-01'`), 1 official daily case/day, spoiler-free share grid (`System · Cause · Contagious`), daily stats & streak persistence | `src/engine/daily.js`, `src/engine/game.js`, `src/ui/storage.js` |
| Cognitive load scaffolding | 1 `patientContext` + 5 ordered `clues` (`cluesRevealed` starts at `1`, advances to `5`), clean single-column notebook UI | `src/data/conditions.js`, `src/engine/game.js`, `index.html`, `styles/main.css` |
| Non-specialist & youth accessibility (~10+) | Plain-English `BODY_SYSTEMS` (7) & `CAUSE_TYPES` (6), controlled `SYMPTOM_TAGS`, non-spoiling clue validation (`validateDataset`), `Browse by Body System` accordion, alias-aware combobox | `src/data/conditions.js`, `src/engine/game.js`, `src/ui/app.js` |
| Formative differential feedback | 4-part attribute comparison (`bodySystemMatch`, `causeTypeMatch`, `contagiousMatch`, `sharedSymptoms`) rendered cleanly per guess | `src/engine/game.js`, `src/ui/app.js` |
| Safe curiosity & extended learning | Non-streak **Practice Mode** (`Practice` / `?case=<id>`) isolated from daily stats & storage; **Doctor's Note** post-case breakdown | `src/engine/game.js`, `src/ui/storage.js`, `src/ui/app.js` |

---

## 5. References & Grounding

1. **Sweller, J. (1988; 2011)** — *Cognitive Load Theory*: Managing intrinsic load via step-by-step scaffolding and reducing extraneous load via uncluttered interface design.
2. **Roediger, H. L., & Karpicke, J. D. (2006)** — *The Power of Testing Memory (Retrieval Practice)*: Active hypothesis generation prior to feedback improves long-term retention over passive reading.
3. **Shute, V. J. (2008)** — *Focus on Formative Feedback*: Immediate, diagnostic, non-punitive feedback supports schema correction during problem solving.
4. **Bjork, R. A. (1994)** — *Desirable Difficulties*: Calibrated challenge (partial clues, 6-guess limit) strengthens learning when paired with accessible scaffolding (`Browse by Body System`, `Reveal Next Clue`).
5. **Daily Puzzle Benchmarks** — *Wordle* (daily constraint feedback & shareability), *Framed* (6-step progressive clue tension), *Doctordle* (medical vignette guessing), and *Metazooa* (taxonomic proximity feedback for scientific learning).
