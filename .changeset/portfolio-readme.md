---
'@djwirzz/pool-match': patch
---

Fix: `applyEvent` now rejects `rackVoided` (as `noSuchRack`) when no rack has been recorded, instead of accepting it as a silent no-op. The README is rewritten for people new to the project, with a tested worked example and a live demo.
