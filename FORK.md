# Work on the visual fork

**Hearthstead** is Tyler's cosy countryside skin for [StarNet](https://github.com/tylerbuilds/starnet):
parchment panels, garden greens, brass details, timber rooms and original pastoral artwork.
Start the local preview with Node.js 18 or later; no package installation is needed:

```bash
npm run preview:visuals
```

Open <http://127.0.0.1:8087>. Edit `frontend/` and refresh the browser to see changes.
The preview displays **Sample world · Agent actions off**. Its three idle companions,
Rowan, Moss and Wren, and their timber rooms are synthetic design fixtures. **Welcome**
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

Use **Original view** in the bottom dock to compare the original interface, and
**Countryside view** to return. This stores one local appearance preference.
In Countryside view, default cadets wear original halfling artwork: curly hair,
linen shirts, waistcoats, rolled breeches and bare feet. Their joints move
continuously with distance travelled; collisions stop the gait, standing feet
stay planted, and reduced motion pauses the decorative animation. The crew rail,
conversation and dossier show the same villagers. Other deliberately selected
character skins keep their artwork. Original view restores the cadet sprites.
The countryside skin also bypasses CRT scanlines and distortion through StarNet's
existing display flag, including its matching pointer-coordinate conversion.
New stations start with a timber study and a meadow backdrop. Imported station
layouts and explicit saved appearance settings keep their own values.

The skin preserves the existing controls and their handlers. Runtime behaviour,
permissions, schedules and provider integrations stay with StarNet. Preserve the
existing [licence](LICENSE) and [asset notices](NOTICE.md). The [Hearthstead asset notes](frontend/assets/hearthstead/ASSETS.md)
record the generated artwork, prompts and locally hosted font licence.
The villagers are original Canvas artwork in `frontend/app/hearthstead-people.js`.
Paid Drive art packs are not bundled in this public source checkout.

## Keep the current Station as the working runtime

This is a separate checkout of the public fork. The existing Zeus Station has
additional local integrations and remains the working runtime. Starting `npm start`
here would start this fork's sidecar; the visual preview is the appropriate command
while that Station is running.

To use the finished design with the current Station, review and integrate the
frontend changes through its existing deployment workflow, then verify the real
crew, saved layout, settings and agent controls. The static preview does not prove
that integration. Desktop packaging follows the upstream [source guide](README.md#run-from-source)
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
