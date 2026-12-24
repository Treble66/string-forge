# String Forge

A visual editor for **A Township Tale** spawn strings. Pick a handle, fill its slots with blades, guards, pommels and craft pieces, choose materials, see the weapon in 3D, and copy the string for your server's spawn command. Paste an existing string to load and edit it.

The **Gallery** tab shows weapons people have shared. Press **Share to gallery** in the editor to post yours (needs a free GitHub account); it appears straight away.

## Files
- `index.html` – the editor and gallery (three.js r128 from cdnjs for the 3D view)
- `attstring.js` – spawn-string encoder/decoder
- `catalog.json` – the 193 parts: prefab IDs, slots and attachment points, materials
- `models.b64.txt` – the part models (base64): positions, normals, UVs and texture-sheet patches
- `matdefs.json` – each material's colours as stored in the game
- `modded.json` – metals and alloys from mods (TalesUntold): ids, colours and stats
- `textures/` – the game textures the parts use
- `.github/ISSUE_TEMPLATE/creation.yml` – the form gallery posts go through

## Modded items
Tick **Show modded items** to add parts and metals from the TalesUntold mod: 49 weapon parts (blades, axe and hammer heads, guards, pommels and spikes; TalesUntold 0.61 or newer), the Chain, the new ore ingots, an ingot for every alloy, the Starmetal Ingot, 19 new metals and Starmetal, and the Crucible's 296 alloys (with their stats). They only spawn on servers running the mod. The setting is remembered in your browser.

## How the gallery works
Every post is an issue in this repository whose title starts with `[Forge] `. The page reads open issues through GitHub's public API and draws each weapon from its string. To remove a post, close or delete its issue. 👍 reactions on an issue count as likes.

## Notes
- Fan-made, not affiliated with Alta. Part models and names come from the game files.
- The string format follows [att-string-transcoder](https://github.com/mdingena/att-string-transcoder) by Marc Dingena (MIT); this editor has its own implementation.
- Saved designs are kept in your browser (localStorage), so they stay on that browser only.
