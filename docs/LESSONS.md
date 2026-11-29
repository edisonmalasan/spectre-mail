# Lessons

Max 12 active rules (shared with AGENTS.md project rules). Merge or retire before adding.

## 2026-11-30 A reader that matches nothing reports absence

User's words: "not recorded"
What was wrong: Checks that required a particular output shape reported zero findings when the shape changed, including green runs filed as harness errors and real defects filed as survivors.
Why it got through: A matcher that matches nothing is indistinguishable from a true negative unless a positive control is present.
Fix (required step): Give each reader a self-test whose first case is the shape that previously broke it, and assert at least one positive match before trusting a zero.

## 2026-11-30 A count nobody re-ran is a count nobody checked

User's words: "not recorded"
What was wrong: Standing figures in project documents went stale by a milestone because each change recorded its own deltas but nobody re-measured the headline.
Why it got through: A figure written once reads as current forever, and no gate re-runs the reporter that produced it.
Fix (required step): Re-measure from the tool's own output at each stage that could have moved the figure; never carry a number forward from an earlier session's summary.

## 2026-11-30 A fixture that cannot fail is not coverage

User's words: "not recorded"
What was wrong: Several cases stayed green through the defect they existed to catch because the fixture satisfied the old rule by accident, or because the assertion read the same constant the mutation edited.
Why it got through: Green is the expected result in both the correct and the broken tree, so a passing run carries no information.
Fix (required step): Before calling a case coverage, apply the violation deliberately and require the named assertion to fail; restore the file byte-identically afterwards.
