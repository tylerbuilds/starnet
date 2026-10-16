# Middlework: the burrow, tavern and garden walk

Middlework is a local visual layer for StarNet. Open **Your realm** to select
Village or Orthanc, change the background, or adjust the neighbours and ambient
motion. **Original view** restores the existing presentation. Selecting a realm
or overseer changes appearance independently of the real agent configuration.

## Keep one construction and character language

The village uses substantial plaster and oak walls, recessed circular windows,
open entrance arches, earth banks and garden thresholds. Orthanc uses stone,
iron supports and contained warm accents within the same functional layout.
The native geometry supplies real openings, floor masks and depth ordering.
The architecture paints existing rooms; it does not create another route or
change what a room, corridor or object authorises.

The reference unit is the native 12-pixel world tile. Character rigs keep their
existing 0.25 drawing scale and foot anchors. Draw structural depth using wall
faces, reveals, overlap and contact shadows. Texture should remain quieter than
actors and functional objects. Keep the working canvas sharp, including when a
native work window receives focus. Landscape imports remain user choices; an
illustration with another projection is suitable as a background or catalogue
thumbnail rather than a world building.

The first architectural reference is the study, tavern and their actual
connecting path. The reusable painters also distinguish the council hall,
apothecary, forge and pantry. Review all of them at ordinary working zoom,
including irregular rooms and small layouts, before expanding the kit.

## Follow the existing draw boundaries

| File | Owns |
| --- | --- |
| `frontend/app/middlework-architecture.js` | Geometry-derived structural base, floor materials, banks and entrance occlusion pieces. |
| `frontend/app/stationbake.js` | Calls the theme base at bake time; retains native geometry and lighting contracts. Original view follows the native path. |
| `frontend/app/hearthstead-scenery.js` | Thematic furniture and restrained atmosphere. The earlier translucent floor overlay stands down when the architectural base is active. |
| `frontend/js/assets.js` | Isolates themed actor paint state. Ordinary bodies are opaque; an explicit `appearance.opacity` carries intentional arrival or preview fading. |
| `frontend/app/world.js` | Passes actual arrival opacity and adds ambient residents to the existing depth list. Native actors remain authoritative. |
| `frontend/app/middlework-residents.js` | Bounded local ambient residents and routines; no tools, model calls, operational roster or collisions. |
| `frontend/css/middlework-polish.css` | Readable controls, sharp world presentation and the two realm palettes. |

Avoid fixing transparency by setting whole-scene opacity. The themed actor
dispatcher saves and restores the caller's drawing state, explicitly establishes
body alpha and blending, then returns the native transform and clipping state.
The world dispatcher remains responsible for intentional arrival fading.

The recurring blur reported by the owner needs evidence tied to its actual
trigger. The initial 61-second live probe did not reproduce periodic resize,
camera changes, canvas replacement or five-second geometry rebuilds. Themed CSS
removes colour filtering and native focus-scrim blur; this keeps that presentation
sharp, but does not establish the cause of an intermittent device-specific event.
Preserve native polling and genuine renderer recovery.

## Keep residents separate from working agents

**A couple of neighbours** offers an innkeeper and gardener. **A lively village**
adds a musician and market trader, where the existing rooms have safe space.
Orthanc has corresponding mess-hall and industrial residents. The bodies share
the villager/orc rig and carry small role-specific details. Available room space
can reduce the population below the selected maximum.

Neighbours have presentation IDs and safe stationary anchors derived from
geometry. They do not reserve workstations, enter the real crew, receive tasks,
block native hit targets, imply a handoff or spend tokens. Their rendering yields
when a real agent's silhouette occupies the same space; the native agent's
position and interaction targets stay authoritative. Small authored motions
stop under **Still**, reduced motion or a hidden document. Motion and
population settings do not pause real agents. Sound remains separate and starts
off after every reload.

Real-agent social travel remains a later native feature: it must use real
navigation, seating and interruption mechanisms. A cosmetic meeting cannot
stand in for an authorised handoff or completed work.

## Preserve saved preferences and optional artwork

The visible product name is Middlework. Internal names remain compatible:
`hearthstead.realm.v1`, `hearthstead.appearance`, IndexedDB `hearthstead-art`,
module names and saved `hs_*` prop IDs. New `residents` and `motion` preferences
normalise alongside the existing realm settings. Renaming a display label does
not require a data migration.

User background imports remain browser-local. The optional local artwork
catalogue stays allowlisted and outside public Git and generated website assets.
The website generator explicitly excludes the local pack; ignore rules alone
are insufficient. Keep the asset provenance and third-party notices. This local
visual milestone does not establish rights for a public release.

## Integrate updates in candidates

Keep the portable visual lane separate from the private working integration.
Merge upstream into an isolated portable candidate, inspect the shared hooks,
then integrate the reviewed visual revision with current private development.
Preserve dirty work and recovery refs. See
[the integration workflow](HEARTHSTEAD-INTEGRATION.md).

Run the relevant regressions, then regenerate the website copy from `frontend/`:

```bash
node scripts/run-fast-tests.mjs hearthstead middlework world-presentation-alpha worldrenderer stationbake
npm run sync:website
node test/website-app-sync.test.js
```

The Canvas tests use the project's existing `@napi-rs/canvas` development
dependency. Extend checks for other native paths touched by an upstream merge.
The focused command is not a substitute for all release gates.

Check the protected paths against the exact recorded native baseline:

```bash
node scripts/check-visual-integration.mjs --base="$VISUAL_NATIVE_BASE"
```

Complete browser checks in Village, Orthanc and Original view, including a fixed
camera soak, intentional recovery, mode/reload round trips, map imports,
nonessential motion controls, keyboard access and compact layouts. Intercept
runtime writes in visual fixtures. Compare the real crew and layout before any
local activation; retain source recovery without restoring older workspace data
over newer work. Original view is the immediate cosmetic fallback and retains
the current decorative prop catalogue.
