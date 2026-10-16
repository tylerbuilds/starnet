# Middlework visual refinement

Middlework keeps StarNet's existing rooms, camera, agents and work controls while
refining the village presentation. The Village, Orthanc and Original views remain
cosmetic choices; their storage keys and imported-art database are unchanged.

## Rooms and characters

Village floors distinguish warm timber, council limestone, apothecary stone and
working forge stone. Room lighting uses the existing interior masks, independently
of the background, while retaining native light levels and equipment states.
Deterministic earth, grass and contact shadows ground exterior foundations without
covering entrances, shared walls or connecting routes.

Worked oak, cream plaster, round-window reveals and restrained domestic detailing
sit inside the existing building envelopes. Furniture uses timber chairs, writing
desks, cupboards and workbenches. Room-specific books, crockery, herbs and tools
decorate existing objects; IDs, capabilities, ownership, hit targets, seating and
navigation anchors retain their native meaning. Characters have clearer clothing
and skin contrast at their existing scale.

Static furniture dressing caches up to 48 variants within 1,048,576 pixels
(4 MiB RGBA). Further variants draw directly rather than repeatedly allocating
and evicting canvases. No artwork, purchased assets, rendering engines, production
dependencies, residents, particles or ambient loops are added by this refinement.

## Reading and inspection

Comms uses sans-serif prose, monospace code and the existing parchment identity.
Drag its divider, or focus it and use Left/Right, Shift, Home, End and Enter to
resize. Wide desktops start at 380 CSS pixels, with available-space bounds that
retain a usable world view. Hide/COMMS collapses and restores the same panel,
including its unsent draft and transcript. These local preferences use
`hearthstead.comms.v1`; Original retains `starnet.chatw`.

Crew names use readable text while portrait borders and small session accents
retain identity colours. Session titles reveal their full text on hover/focus.
The top-left wordmark remains; the duplicate floating plaque is removed.

Physical room signs remain small. Hover or select a room to reveal its name.
With the world focused, Left/Right inspect rooms, Enter frames the chosen room,
and Escape hides the label. Native canvas recovery reconnects these controls.

## Sources and compatibility

Edit `frontend/`; generate `website/app` with `npm run sync:website`.
The principal theme modules are `middlework-architecture.js`,
`hearthstead-scenery.js`, `hearthstead-people.js`, `hearthstead-overseers.js`,
`middlework-inspection.js` and the Middlework stylesheets. Shared drawing hooks in
`worldrenderer.js`, `propsprites.js`, `world.js` and `build.js` retain native
geometry, depth order and functional overlays.

The small `app.js`/`stationui.js` hooks expose escaped identity-colour tokens,
retain the selected realm background during display refreshes and announce native
conversation navigation to the phone layout. They do not call configuration
setters. [The integration guide](HEARTHSTEAD-INTEGRATION.md) describes the source
boundary and the checks to repeat after upstream merges.

## Local review

```bash
npm run preview:visuals
```

Open <http://127.0.0.1:8087/?scene=workspace>. This separate synthetic preview
blocks agent actions and runtime writes. It can review the rendered theme without
keys or a running agent service. It does not prove real provider execution,
native live polling or the cause of a recurring blur in an operational instance.

Use [the mobile guide](MIDDLEWORK-MOBILE-REFINEMENT.md) for phone controls.
Keep local licensed artwork outside the distributable tree as described in
[FORK.md](../FORK.md). Original view is a cosmetic fallback; rolling back to an
older renderer must also consider saved decorative prop IDs and must not restore
older workspace state over current work.
