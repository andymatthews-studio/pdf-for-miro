# PDF for Miro

Current version: see `VERSION` and `CHANGELOG.md`. User guide for the studio team: Outline, "PDF for Miro: user guide".

Finder Quick Action that converts PDFs into lightweight images that Miro handles well. It uses only what is built into macOS: no Homebrew, Python or Adobe software required.

## What it produces

- One image per page, rendered from the PDF vectors: at least 3000 px or 150 dpi, never more than 5000 px.
- Drawings and text pages are saved as PNG. Photo-heavy pages are saved as JPEG when that is smaller.
- Single-page PDF: `Drawing_Miro.png` next to the original.
- Multipage PDF: a folder `Drawing_Miro` next to the original, containing `Drawing_p01.png`, `Drawing_p02.jpg` and so on.
- The output is revealed in Finder when finished, ready to drag onto the board. Dropping several images at once lays them out in a grid in Miro.
- The original PDF is never changed.

## Format

| Format | Line quality | Miro performance | Use |
|---|---|---|---|
| PDF (as uploaded) | Vector | Poor: every zoom re-renders all vectors; extracted pages each carry the whole file | Avoid |
| SVG | Vector | Poor: same problem | Avoid |
| PNG | Lossless: hairlines, hatching and small text stay crisp; small files for line work | Good | Drawings, text |
| JPEG | Slight softening of fine lines | Good; far smaller for photos | Photo-heavy pages |

Each page is encoded as PNG first. If the PNG is over 0.5 MB per megapixel (line work is around 0.3; photos and renders around 2), a JPEG at quality 85 is made and kept if it is smaller.

## Size

Each page gets 3000 px on its longest edge or 150 dpi, whichever is larger, capped at 5000 px. Small pages are not enlarged beyond 300 dpi.

| Sheet | Output (landscape) | Effective resolution |
|---|---|---|
| A4 | 3000 x 2121 | 257 dpi |
| A3 | 3000 x 2121 | 181 dpi |
| A2 | 3507 x 2480 | 150 dpi |
| A1 | 4966 x 3507 | 150 dpi |
| A0 | 5000 x 3536 | 107 dpi |

Dense test drawings came out at 1.6 to 1.9 MB per page at A3 and 4.9 MB at A1.

PDF markups and annotations (Bluebeam, Acrobat comments) are included in the image.

## Install

1. Unzip `PDF for Miro.zip`.
2. Double-click `Convert PDF for Miro.workflow` and click **Install**.
3. If macOS says it cannot be opened because it was downloaded, run this in Terminal and try again:
   `xattr -dr com.apple.quarantine ~/Downloads/"Convert PDF for Miro.workflow"`

Manual alternative: copy the `.workflow` into `~/Library/Services/`.

To deploy studio-wide, push the `.workflow` to `~/Library/Services/` on each Mac (or `/Library/Services/` for all users).

## Use

1. In Finder, select one or more PDFs.
2. Right-click > **Quick Actions** > **Convert PDF for Miro** (also under **Services** in older macOS versions).
3. A notification appears for multipage files and again when done.

If the item does not appear: System Settings > Privacy & Security > Extensions > Finder (or Keyboard > Keyboard Shortcuts > Services) and tick **Convert PDF for Miro**.

## Board practice

- Delete PDFs already on boards and replace them with the PNGs. Each "extracted" PDF page in Miro still holds the entire original file.
- Keep the PDF on SharePoint and link to it from the board if people need the vector original.

## Settings

Edit the constants at the top of `src/render_page.js`, then rebuild and release (see below):

- `MIN_LONG_PX`: minimum longest edge in pixels (default 3000)
- `MIN_DPI`: minimum resolution for large sheets (default 150)
- `MAX_LONG_PX`: maximum longest edge in pixels (default 5000)
- `MAX_DPI`: upper limit for small pages (default 300)
- `PNG_MAX_BYTES_PER_MP`: PNG size per megapixel above which JPEG is tried (default 0.5 MB)
- `JPEG_QUALITY`: 0 to 1 (default 0.85)

## Repository layout

| Path | Contents |
|---|---|
| `VERSION` | Single source of the version number |
| `CHANGELOG.md` | Every release, with the reasoning behind changes |
| `src/render_page.js` | Page renderer: JavaScript for Automation using PDFKit. Settings at the top |
| `src/convert.sh.in` | Quick Action shell script; the renderer is embedded at build time |
| `tools/build.py` | Builds the `.workflow`, `dist/convert.sh` and the release zip |
| `workflow/` | Built Quick Action, committed for direct download |
| `dist/` | Build output (not committed) |

## Releasing a new version

1. Edit `src/render_page.js` and/or `src/convert.sh.in`. Never edit `workflow/` by hand: it is overwritten by the build.
2. Update `VERSION` (MINOR for settings and fixes, MAJOR for changes to output format or file naming).
3. Add an entry to `CHANGELOG.md`: what changed and why.
4. Build: `python3 tools/build.py`
5. Test on a Mac: install `workflow/Convert PDF for Miro.workflow`, convert a multipage drawing set (include a rotated sheet) and a photo-heavy report.
6. Commit, tag and push: `git commit -am "vX.Y: summary"`, `git tag vX.Y`, `git push --follow-tags`
7. Attach `dist/PDF for Miro vX.Y.zip` to a GitHub release for the tag, and update the version and settings table on the Outline user guide.

Testing from Terminal on a Mac without installing: `bash dist/convert.sh file1.pdf file2.pdf`

## Uninstall

Delete `~/Library/Services/Convert PDF for Miro.workflow`.

## Licence

MIT. See `LICENSE`.
