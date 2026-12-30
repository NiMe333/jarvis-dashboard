# JARVIS vector core

Run `npm --prefix shader run dev` from the repository root and open http://127.0.0.1:5190/. The dashboard and editor use the 3D reactor in `../model` by default. Both share the geometry tables and theme with this SVG fallback. Select SVG in the editor to compare. Drag the 3D preview to rotate it and use **Front view** to reset the angle.

**Export GLB** saves the static front pose with one mesh per rotating assembly, vertex colors and signed rotation periods in mesh extras. The dashboard animates those meshes at runtime. Other glTF viewers may blend translucent colors differently.
 The old GLSL files are retained for reference.

Choose **All layers** to change the palette, or select a layer to override its colors. **Use global colors** clears the selected layer's overrides. The background starts transparent. Raise its opacity to see the blueprint. Set speed to zero to pause.

**Save theme** downloads a JSON file. Replace `shader/src/vector/theme.json` with that file to update both apps. **Export SVG** downloads a separate standalone graphic with the current colors and animation. Editors without CSS animation support display the static geometry.

For a direct edit, replace the core entry in the theme with the following to recolor just the reactor.

```json
"core": { "opacity": 1, "colors": { "amber": "#af42ee", "gold": "#ffaaff" } }
```

- `geometry.js` holds dimensions, angles, palette keys and rotation periods for plates, rails, nodes and streaks.
- `housing.js` draws the mechanical rings and panels.
- `reactor.js` draws the wireframe and inner rings.
- `scaffold.js` draws the background, grid, network and ambient light.
- `energy.js` draws streaks and particles.
- `index.js` controls stacking order and motion. `shapes.js` contains reusable SVG primitives.

Run `node --test shader/src/vector/index.test.js shader/src/model/reactor.test.js` from the repository root after changing the geometry.
