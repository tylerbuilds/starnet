# Hearthstead assets

These files were added for Tyler's visual fork on 16 October 2026.

| File | Source |
| --- | --- |
| `countryside.png` | Original illustration generated with the built-in Codex ImageGen tool; no reference images |
| `meadow.png` | Original ground texture generated with the built-in Codex ImageGen tool; no reference images |
| `round-door.svg` | Original geometric round-door and leaf emblem authored in this fork |
| `gandalf.png`, `elrond.png`, `sauron.png` | Original fictional-character portraits generated with Codex ImageGen; no supplied references. Used in the crew rail and realm editor. Exact prompts in `OVERSEER-PROMPTS.json` |
| `orthanc.png` | Original painted industrial fortress map generated with Codex ImageGen; no supplied references. Exact prompt in `ORTHANC-PROMPT.json` |
| `../../app/hearthstead-people.js` | Original Canvas character artwork, with continuous distance-driven joint animation and six clothing/hair/skin palettes |
| `../../app/hearthstead-overseers.js` | Original articulated Canvas overseers, with distance-driven foot and staff contacts; no external frames |
| `../../app/hearthstead-scenery.js` | Original Canvas desks, shelves, barrels, hearth, anvil, herb rack, room surfaces, buildings, garden edges and lamps |
| `../../app/hearthstead-ambience.js` | Original Web Audio ambience; no imported samples or recordings |
| `Caladea-Regular.ttf`, `Caladea-Bold.ttf`, `Caladea-Italic.ttf` | Fedora's `google-crosextra-caladea-fonts` package; Apache License 2.0, retained in `FONT-LICENSE.txt` |

The visual directions are pastoral fantasy and a dark industrial fortress.
No film stills, actor likeness references, franchise logos or existing maps were
used to generate the new artwork. The three overseers are named fictional-character
interpretations. Their world bodies, villagers and orcs are drawn in code with
joint animation. Their generated portraits are separate from the walking bodies.
User-owned Drive maps and editor building icons are mounted separately for local use,
without traced or extracted pack artwork in the public source. Existing StarNet sprites
and props retain the upstream notices. Village and Orthanc views replace the default
cadet family visually; other selected characters keep their upstream art.
Original view restores the cadet renderer. Keep the upstream `LICENSE` and
`NOTICE.md` with the project. Paid asset source files and their review copies
remain outside the public checkout.

## Countryside prompt

```text
Use case: stylized-concept. Asset type: original landscape background for a cosy fantasy agent-workspace web app called Hearthstead. Create a beautifully painted pastoral fantasy countryside, evocative of a tranquil English shire, with rolling velvety moss-green hills, rambling hedgerows, a narrow winding ochre footpath, wildflowers, aged oak trees, and little earth-sheltered cottages with round forest-green wooden doors and warm amber-lit circular windows nestled into the hills. Charming hand-painted storybook illustration, sophisticated gouache and watercolour textures, detailed but calm, atmospheric golden late-afternoon light with soft blue-green haze on distant hills. Wide landscape composition approximately 16:9. Main cottage in the right-hand third; centre-left is lower-detail pale warm grassy meadow and winding path so interface overlays remain readable. Rich natural greens, honey parchment light, burnt umber, muted terracotta, antique brass. Make it original: do not reproduce an existing movie set, specific book map, fictional character, insignia or branded location. No people, no typography, no letters, no logo, no frame, no watermark. This is a finished environment illustration, not a UI mockup.
```

## Meadow prompt

```text
Use case: stylized-concept. Asset type: a seamless square TOP-DOWN meadow ground texture for an original cosy fantasy game, Hearthstead. Orthographic directly overhead view, no horizon, no sky, no perspective. Painterly storybook gouache game texture of soft sunlit moss-green meadow grass with tiny clover leaves, sparse minute white daisies and little buttercups. Natural warm olive, sage, muted yellow-green and fern greens. Quiet low-contrast background texture for cutaway timber cottages that will be rendered over it: keep all grass marks very small and evenly distributed, not large clumps or individual hero flowers. Soft warm daytime lighting, diffuse and gentle, no strong direction or heavy shadows. The grass surface fills every edge and can repeat on all four edges without a visible seam. Square 1024 by 1024 composition, suitable for a ground-tile texture. No buildings, no people, no animals, no trees, no paths, no rocks, no text, no border, no watermark. Original illustration, not copied from a movie or game.
```
