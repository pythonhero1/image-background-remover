# Image background remover

Isolate the subject of a photo and download it as a transparent PNG.

Run `npm ci` and `npm run dev` to preview locally. Run `npm run build` to build.

For Cloudflare Pages, set the build command to `npm run build` and the output directory to `dist`. The tool runs at the homepage and processes files in the browser.

Background removal uses the [IMG.LY browser library](https://github.com/imgly/background-removal-js) under AGPL-3.0. The model and runtime files download on the first run. Review the licensing terms before publishing.
