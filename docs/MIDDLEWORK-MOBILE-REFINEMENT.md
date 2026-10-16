# Middlework on phones

The phone layout makes the world the initial surface. Crew, Comms and Tools start
closed independently of desktop preferences. Open a panel from the compact
navigation and return with its Close button, backdrop or Escape. Native menus
and inline edits retain their own cancellation keys. Only one panel sheet is open
at a time, with keyboard focus contained inside it.

These sheets reuse the real roster, transcript, composer and dock controls.
Opening or closing them does not replace their nodes, send a message, change a
model or discard a draft. Desktop widths, collapse preferences and the native
Original presentation remain separate.

## Navigation

- Crew rows filter the native session list for that agent. Choose a session to
  reveal its existing Comms transcript. Native Enter/Space selection works too.
- Dossier buttons and session-action menus remain visible on touch screens.
  Names, levels and statuses retain space beside the dossier action. Long session
  titles can expand without moving the action button during a tap.
- Native task and notification conversation links open Comms. Restoring a saved
  conversation during startup leaves the world visible.
- Tools contains the existing dock and recovery action. It retains the original
  controls and restores their desktop positions when leaving phone layout.
- Drag with one finger to pan, pinch with two to zoom, and tap a room to inspect
  its name. Touch reuses native camera and selection handlers. A cancelled gesture
  or completed pinch cannot turn into an equipment tap.

The layout accounts for safe areas and the visual viewport. Short landscape or
keyboard-height views use compact chrome, a bounded scrollable draft and a
horizontal tool shelf while retaining readable text and touch targets. Native
dossiers and model popups stay within the available viewport. Physical-device
iPhone/Safari keyboard behaviour still requires device testing; browser emulation
alone cannot establish that result.

## Implementation boundary

`frontend/app/middlework-mobile.js` owns local sheet/focus behaviour and has no
storage or network writes. `frontend/css/middlework-mobile.css` scopes phone
layout through `html.mw-phone`. `middlework-touch.js` adapts touch to existing
mouse/wheel paths; `middlework-inspection.js` supplies room-label inspection.
`chatresize.js` retains the existing desktop/native preferences. The two native
conversation-view events are display announcements, not agent state changes.

Village retains its parchment styling, Orthanc its dark styling and Original its
native identity. Realm selection stays cosmetic. No new operational objects,
permissions, prompts, schedules or work-state rules are introduced.

## Preview and checks

```bash
npm run preview:visuals
```

Open <http://127.0.0.1:8087/?scene=workspace> and resize the browser, or use device
emulation. The preview contains synthetic agents and blocks runtime writes.

The focused suites include `middlework-mobile`, `middlework-touch`,
`middlework-interface`, `middlework-inspection`,
`middlework-conversation-handoff`, `middlework-backdrop-settings`,
`middlework-architecture`, `middlework-lighting` and `middlework-furnishings` in
`test/fast.list`. Run them through the existing test-list runner, then regenerate
and check the website mirror:

```bash
npm run sync:website
node test/website-app-sync.test.js
```

Before integrating into a real Station, repeat keyboard cycles, native menus and
rename cancellation, drafts/attachments, Crew filters, task handoffs, touch
gestures, landscape and keyboard-height checks. A static preview is separate from
real-agent and provider acceptance.
