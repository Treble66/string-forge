# String Forge

A visual editor for **A Township Tale** spawn strings. Pick a handle, fill its slots with blades, guards, pommels and craft pieces, choose materials, see the weapon in 3D, and copy the string for your server's spawn command. Paste an existing string to load and edit it.

The **Gallery** tab shows weapons people have shared. Press **Share to gallery** in the editor to post yours (needs a free GitHub account); it appears straight away.

## Files
- `index.html` – the editor and gallery (three.js r128 from cdnjs for the 3D view)
- `attstring.js` – spawn-string encoder/decoder
- `catalog.json` – all the parts: prefab IDs, slots and attachment points, materials
- `models.b64.txt` – the part models (base64): positions, normals, UVs and texture-sheet patches
- `matdefs.json` – each material's colours as stored in the game
- `glow.js` – the glow of enchanted weapons
- `modded.json` – from the TalesUntold mod: metals and alloys, part stats, what fits where, the enchantments' glow
- `textures/` – the game textures the parts use
- `.github/ISSUE_TEMPLATE/creation.yml` – the form gallery posts go through

## Modded items
Tick **Show modded items** to add what the TalesUntold mod brings. It only spawns on servers running the mod (and for players who have it). The setting is remembered in your browser.
- **97 weapon parts and 28 metal handles**, plus the Chain. They fit and sit as they do in the game with the mod.
- **Runes and boss cores.** Pick one under *Enchantments*, or drag it on like any part: three to a weapon, one boss core at most. The weapon glows in their colours as it does in the game.
- **Metals, alloys and their ingots**, with their stats. Gems are cut stones.

## Weapon stats
The left panel adds up the weapon you've built: damage of a full, clean hit with one hand and with both, stun, weight and durability, with the metals, guards, pommels and Sharpness counted in.

## How the gallery works
Every post is an issue in this repository whose title starts with `[Forge] `. The page reads open issues through GitHub's public API and draws each weapon from its string. To remove a post, close or delete its issue. 👍 reactions on an issue count as likes.

## Notes
- Fan-made, not affiliated with Alta. Part models and names come from the game files.
- The string format follows [att-string-transcoder](https://github.com/mdingena/att-string-transcoder) by Marc Dingena (MIT); this editor has its own implementation.
- Saved designs are kept in your browser (localStorage), so they stay on that browser only.
