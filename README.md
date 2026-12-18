# Mobica Drawer Studio — Phase 2

## What's included
- Parametric cabinet carcass and drawer generation.
- Independent drawer boxes or shared horizontal partitions.
- Individual drawer open/close animation, plus open-all and close-all.
- Per-part selection and hide/show, plus hide-all/show-all.
- Advanced construction controls: runner clearance per side, drawer side thickness, and drawer bottom thickness.
- Per-drawer front height, box height, and box depth customization.
- Live 3D preview and GLB export.

## Run locally
Requires Node.js 20 or newer.

```bash
npm install
npm run desktop
```

Web build (Cloudflare Pages):
```bash
npm install
npm run build
```
Publish the `dist` folder. For Cloudflare Pages Git integration, use `npm run build` as the build command and `dist` as the output directory.

## Engineering note
This is an interactive parametric design prototype. The runner allowance and construction dimensions are editable assumptions, not manufacturer-certified hardware specifications. Validate final clearances, joinery, load ratings, edge banding, and production tolerances against Mobica's manufacturing standards before using cutting output for production.

## Export
Use the Export button to download the current 3D model as GLB.
