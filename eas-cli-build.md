---
name: EAS CLI build reliability
description: Avoids incomplete npx installs when submitting Android builds from this workspace.
---

For Android EAS builds in this workspace, an unpinned `npx eas-cli` invocation selected the latest CLI, and concurrent invocations failed while loading an incomplete npm cache. Pin a known-good CLI version and submit builds sequentially.

**Why:** Concurrent unpinned submissions failed with a missing internal module; explicitly pinning EAS CLI 22.4.0 succeeded.

**How to apply:** Use a pinned EAS CLI version for build and status commands. Recheck CLI compatibility before changing the pin.
