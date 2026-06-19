---
name: Print without header (prescription)
description: Correct way to print a DOM variant (e.g. header hidden) without a render race
---

# One-click "Without Header Print"

To print a transient variant of the DOM (e.g. hide the prescription letterhead just for one print), do NOT use `setState(); setTimeout(() => window.print(), N)` — the fixed delay races React render + browser print and can capture the old DOM on slow clients.

Correct pattern: set the toggle state, then in an effect keyed on that state wait two `requestAnimationFrame` ticks (header actually unmounted) before `window.print()`, and restore the state on the `window` `afterprint` event (with a small safety-net timeout since some browsers don't fire it).

**How to apply:** reuse this for any "print a temporarily modified view" feature.
