# PDF for Miro: changelog

Versioning: MAJOR.MINOR. Minor for setting changes and fixes, major for changes to output format or naming that affect existing boards.

## v1.0 (6 December 2026)

First studio release.

- Finder Quick Action (Right-click > Quick Actions > Convert PDF for Miro). macOS built-ins only: Automator, bash, JavaScript for Automation with PDFKit.
- One image per page. Single page: `Name_Miro.png` beside the PDF. Multipage: folder `Name_Miro` with `Name_p01.png` etc.
- Sizing: 3000 px long edge or 150 dpi, whichever is larger; maximum 5000 px long edge; maximum 300 dpi; always inside Miro limits (30 MB, 32 MP, 8192 x 4096 px).
- Format: PNG for drawings and text. JPEG (quality 85) when the PNG exceeds 0.5 MB per megapixel and the JPEG is smaller (photo and render pages).
- Rotation, crop box and PDF annotations (Bluebeam, Acrobat) honoured.
- Each page rendered in its own process to keep memory flat on large sets.
- Notification on start (multipage) and finish; output revealed in Finder; failures listed in one dialog.
- Released under the MIT licence.

### Decisions behind v1.0

- PDF and SVG rejected: Miro re-renders vectors on every zoom, which is the cause of the slow boards. Miro's help also recommends converting heavy PDFs to PNG or JPG.
- PNG chosen over JPEG for line work: lossless, so hairlines and small text stay crisp, and line drawings compress well.
- First build used the largest size Miro allows (up to about 5800 px, capped at 300 dpi). Testing on a 50+ page report gave 17 MB PNGs on photo pages, too heavy for boards.
- Tested legibility on a drawing and text heavy A3 page: 3000 px long edge is sufficient.
- A1 and A0 at 3000 px (91 and 64 dpi) judged illegible, so a 150 dpi floor was added, capped at 5000 px (A0 lands at 107 dpi).
- JPEG switch judged per megapixel, not by fixed file size, so large drawings are not pushed to JPEG.
