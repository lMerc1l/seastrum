# Seastrum

Learn ukulele by the sea. A 3D ukulele with songs, chords, fingerstyle, karaoke lyrics, keyboard play and, in the desktop app, a microphone tuner.

## Layout

- `site/` is the page itself, the same files as the Claude website version. Edit here.
- `vendor/` holds the 3D library (three.js r128) and the fonts (Pacifico, Quicksand) so the desktop app works offline.
- `scripts/build-web.js` copies `site/` to `web/` and points it at `vendor/` instead of the internet.
- `main.js` and `preload.js` are the Electron app. The preload sets `window.seastrum`, which the page reads to switch to desktop mode (hides the ask-Claude features, shows the Tuner tab).
- `scripts/after-pack.js` sets the icon and version on `Seastrum.exe`.

## Commands

- `npm start` runs the app.
- `npm run dist` builds the Windows installer in `dist/`.

## Releasing an update

1. Change the version in `package.json` (for example `1.0.1`).
2. Commit, then push a tag with the same version: `git tag v1.0.1 && git push --tags`.
3. GitHub Actions builds the installer and publishes the release. Installed apps download it and show "Restart to update".

The repository must be public for installed apps to see releases without a password.

## Credits

Beach photo by Tournasol7, CC BY 4.0. Pacifico and Quicksand fonts, SIL Open Font License. three.js, MIT License.
