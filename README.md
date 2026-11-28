# String Forge

A visual editor for **A Township Tale** spawn strings. Pick a handle, fill its slots with blades, guards, pommels and craft pieces, choose materials, see the weapon in 3D, and copy the string for your server's spawn command. Paste an existing string to load and edit it.

**Use it:** open the GitHub Pages link for this repository.

## Files
- `index.html` – the editor (three.js r128 from cdnjs for the 3D view)
- `attstring.js` – spawn-string encoder/decoder
- `catalog.json` – the 193 parts: prefab IDs, slots and attachment points, materials
- `models.b64.txt` – the part models (base64)

## Notes
- Fan-made, not affiliated with Alta. Part models and names come from the game files.
- The string format follows [att-string-transcoder](https://github.com/mdingena/att-string-transcoder) by Marc Dingena (MIT); this editor has its own implementation.
- Saved designs are kept in your browser (localStorage), so they stay on that browser only.
