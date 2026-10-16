# Work on the visual fork

**Middlework** is a cosy countryside presentation for [StarNet](https://github.com/tylerbuilds/starnet):
parchment panels, garden greens, brass details, timber rooms and original pastoral artwork.
Its internal theme/storage name remains Hearthstead for compatibility. The
[visual refinement](docs/MIDDLEWORK-REFINEMENT.md) and
[phone controls](docs/MIDDLEWORK-MOBILE-REFINEMENT.md) guides describe the current presentation.
Start the local preview with Node.js 18 or later; no package installation is needed:

```bash
npm run preview:visuals
```

Open <http://127.0.0.1:8087>. Edit `frontend/` and refresh the browser to see changes.
The preview displays **Sample world · Agent actions off**. Its overseer and five companions,
and its seven room types, are synthetic design fixtures. **Welcome**
opens the illustrated screen; **Explore the world** goes straight to the sample rooms,
without signing in, creating an agent or connecting a key. **Workspace** also opens
the sample world directly at <http://127.0.0.1:8087/?scene=workspace>.
**Villagers** opens the [character preview](http://127.0.0.1:8087/dev/hearthstead-villagers.html),
where you can change their direction and walking pace without connecting a key.
API writes are refused, and the preview never starts an engine, reads the running
Station's workspace or contacts a provider. Saved crew, live work and provider controls
need the real Station. Preview browser data uses a separate namespace.
Stop the preview with **Ctrl+C**. If the port is occupied, use:

```bash
STARNET_VISUAL_PORT=8088 npm run preview:visuals
```

## Put visual changes in the frontend

| Change | Start here |
| --- | --- |
| Colours, type, spacing, panels | [`frontend/css/custom.css`](frontend/css/custom.css), loaded after upstream styles |
| Page structure and menus | [`frontend/index.html`](frontend/index.html) |
| Station rendering and motion | [`frontend/app/`](frontend/app/) |
| Artwork, sprites and fonts | [`frontend/assets/`](frontend/assets/) |

Open **Your realm** in the bottom dock, or the small star above the world, to customise it:

- **The village** has timber rooms, halfling neighbours, garden edges and village maps.
- **Orthanc mode** has a painted industrial fortress, iron interiors, ember effects,
  Sauron and orc workers. Every room type has its own palette, furnishings and name.
- Choose **Gandalf**, **Elrond** or **Sauron** as the lead agent's visual overseer.
  Realm choices stay in this browser. Names, saved skins, personalities, voice,
  models and permissions keep their values, including when you switch to Orthanc.
  The optional personality profiles remain available separately in the normal agent picker.
- Select a map, adjust its scale, or **Use your own image**. PNG, JPEG and WebP files
  are resized locally and stored in this browser's IndexedDB. Village and Orthanc
  remember their chosen backgrounds separately. Importing replaces the shared custom
  image. Images are not uploaded, and this local image is not part of an engine backup.
- Toggle garden edges and lanterns, floating pollen and drifting embers. **Ambient sound** is
  off on each page load; the button starts original procedural birds/wind or distant
  furnaces/hammers. Its volume is adjustable, and audio pauses when the page is hidden.
- Click a room card to ease the camera towards that room. The editor and decorative
  motion respect the system's reduced-motion preference.

Use **Original view** to compare StarNet's interface and **Return to realm** to return.
In the village, default cadets wear original halfling artwork: curly hair,
linen shirts, waistcoats, rolled breeches and bare feet. Their joints move
continuously with distance travelled; collisions stop the gait, standing feet
stay planted, and reduced motion pauses the decorative animation. The crew rail,
conversation and dossier show the same villagers. Other deliberately selected
character skins keep their artwork. Original view restores the cadet sprites.
Overseers use articulated Canvas bodies: the stance foot stays planted as the body
travels, and Gandalf's staff follows that contact cycle. Their painted portraits
remain in the crew rail and realm editor. The world body never bobs or stretches
while standing, and the normal skin preview plays its actual walking poses.
The countryside skin also bypasses CRT scanlines and distortion through StarNet's
existing display flag, including its matching pointer-coordinate conversion.
The realm is drawn over the existing station. New-agent and station defaults,
saved layouts and display preferences keep their upstream values. **Original view**
restores the saved backdrop and existing character presentation.

The skin preserves the existing controls and their handlers. Execution,
permissions, schedules and provider integrations stay with StarNet. Preserve the
existing [licence](LICENSE) and [asset notices](NOTICE.md). The [Hearthstead asset notes](frontend/assets/hearthstead/ASSETS.md)
record the generated artwork, prompts and locally hosted font licence.
The villagers are original Canvas artwork in `frontend/app/hearthstead-people.js`.
Paid Drive art packs are not bundled in this public source checkout.

## Local Drive art

The loopback preview can read user-owned images from an external directory. Set
`STARNET_VISUAL_ART_DIR` to its path; the default is `../starnet-visual-local-art`
beside this checkout. A `catalog.json` lists only explicitly available images:

```json
{
  "backgrounds": [{"id":"village-map","label":"My village","file":"village.jpeg"}],
  "icons": [{"id":"cottage","label":"Stone cottage","file":"cottage.png"}]
}
```

Only listed PNG, JPEG and WebP files inside that directory are served. The browser
receives labels and local image paths, without Drive download links or filesystem
paths. The other cottage icon ids are `timber-frame-house`, `forge-house`,
`granary-house`, `guard-tower` and `market-stand-fruits`. These icons appear in the
realm editor. The world uses matching Canvas building art, with garden edges and
lanterns outside the rooms. Cosmetic buildings retain their saved ids and footprints.
The project works with original meadow/foundry backgrounds and drawn cottages when
this external pack is absent. The paid pack mount belongs to the static preview;
using your own imported background also works in the normal frontend.

Keep original pack files and private provenance outside Git when pushing the
public fork. They are optional local inputs, not public distribution assets.

## Keep the current Station as the working runtime

Use a separate checkout of the public fork when preparing visuals for a Station
with additional local integrations. Starting `npm start` here starts this fork's
sidecar; use the visual preview while another Station is the working runtime.

Prepare a separate integration branch based on the current Station and merge this
visual branch into it. Keep private integration code in that private branch; only the
portable visual branch belongs on the public fork. Review the small shared renderer
hooks after each upstream merge. Before deployment, verify the real crew, saved
layout, settings and agent controls. The static preview does not prove that live integration. Desktop packaging follows the upstream [source guide](README.md#run-from-source)
when a desktop build is needed.

## Save and push the branch

`origin` points to `tylerbuilds/starnet`; `upstream` points to `androoAGI/starnet`
for fetching updates, with upstream pushes disabled locally. Work on
`visual-customisation`. Review the diff and stage the files you changed explicitly:

```bash
git status --short
git diff --check
git diff
git add frontend/css/custom.css
git commit -m "style: customise the station interface"
git push --set-upstream origin visual-customisation
```

Add other changed frontend paths to `git add` when needed. The push publishes this
branch on Tyler's fork. It does not deploy the local Station or update the fork's
default branch. Run the upstream checks appropriate to the change before merging;
see [CONTRIBUTING.md](CONTRIBUTING.md).
