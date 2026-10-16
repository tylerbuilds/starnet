# Prepare visual updates in a separate branch

Merge the visual branch into a separate checkout of your working Station, then run:

```bash
node scripts/check-visual-integration.mjs --base=<station-commit-before-merge>
npm run sync:website
node test/website-app-sync.test.js
```

Replace the placeholder with the exact Station commit recorded before the merge.
The check is read-only. It reports changes to runtime, shared contracts, desktop,
release files, station documents or saved display defaults, and missing existing
frontend includes. Expect `"ok": true`. It complements the tests and browser review;
it does not prove the running Station or real provider paths.

## Keep the portable theme separate from private integrations

Maintain a public visual branch based on upstream and a private integration branch
based on the current working Station. Merge the public visual branch into the
private branch. Push only the public branch to the public fork. This preserves
merge ancestry and keeps private integrations out of the public repository.

The theme uses its own `hearthstead.*` browser settings and local IndexedDB art.
Switching realm or visual overseer never calls agent configuration setters. Agent
names, saved skins, personalities, voice, models, permissions and prompts retain
their values. The three optional personality profiles are ordinary explicit choices
in the agent configuration. Room colours and scenery follow existing geometry;
they do not grant capabilities or change saved room types, routes or ownership.

**Your realm → Orthanc mode → Back to the world** selects the dark presentation.
**Original view** restores the existing renderer, regalia, backdrop and interface;
**Return to realm** restores the chosen realm, including after a reload. The visual
lead follows the stable orchestrator id, independently of the focused conversation.

## Bring upstream changes through the same checks

Discover the default upstream branch with `git remote show upstream`; do not assume
it is `main`. Fetch upstream and merge that branch into a fresh candidate of the
public visual branch. Resolve and test there, then merge that reviewed visual
revision into a fresh candidate of the private working Station. Never copy the
entire `frontend/` over the private Station.

Most changes are in `hearthstead-*`, CSS and artwork. Shared hooks are in
`index.html`, `app.js`, `agentportraits.js`, `js/assets.js`, `world.js`, `spacebg.js`,
`propsprites.js`, `stationbake.js`, `skinstage.js`, `data-shim.js` and `personas.js`.
Review these hooks when upstream changes their renderer or boot order. Regenerate
`website/app` with `npm run sync:website`; it is generated, not the merge source.

Run the relevant fast suites, including `hearthstead`, `world-setskin`,
`room-lighting-settings`, `personas-fun-five` and `station-templates`. Review the
merged browser with a synthetic crew whose names, skins, voice and personality
differ from the theme. Verify village/Orthanc/Original view round trips, reload,
imported maps, reduced motion and access to the Station's existing controls.
Use the static preview for that review; it has no agent runtime.

## Keep activation separate from preparation

Preparation creates source, a candidate branch and verification receipts. Changing
the operational checkout, restarting its service, using its real state, building
an installed desktop update or publishing a branch are separate actions.

For a later approved activation, record the running source revision and use the
Station's existing state backup and deployment process. First verify the real crew,
layout, approvals and private controls without sending a task. Then exercise only
explicitly approved work. Keep the previous source revision for rollback; avoid
restoring older state over newer work. **Original view** is an immediate cosmetic
fallback. Custom `hs_*` decorative props require this theme's catalogue: older
unmodified builds may prune unknown prop ids if they save that layout. Browser
background imports are local to their origin and are not part of engine backups.

Official desktop updates replace bundled frontend files. Keep your source branch
and rebuild a reviewed candidate; a stock updater does not maintain this custom
theme automatically. This preparation changes no updater configuration.
