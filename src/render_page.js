// PDF for Miro v@@VERSION@@ - page renderer (JavaScript for Automation, macOS built-ins only)
// Usage:
//   osascript -l JavaScript render_page.js info <file.pdf>
//       -> prints page count
//   osascript -l JavaScript render_page.js page <file.pdf> <pageIndex> <outBasePath>
//       -> renders one page, writes <outBasePath>.png (or .jpg if the PNG is too big), prints the path

ObjC.import('Foundation');
ObjC.import('AppKit');
ObjC.import('Quartz'); // PDFKit

// Studio settings: legible drawings, light boards.
// Each page gets at least MIN_DPI or MIN_LONG_PX (whichever is larger),
// but never more than MAX_LONG_PX or MAX_DPI.
var MIN_LONG_PX   = 3000;              // A4, A3: 3000 px long edge
var MIN_DPI       = 150;               // A2, A1: 150 dpi
var MAX_LONG_PX   = 5000;              // A0 and larger: capped at 5000 px
var MAX_DPI       = 300;               // stops small pages (A5 etc.) being upscaled
var PNG_MAX_BYTES_PER_MP = 0.5 * 1024 * 1024; // above this, try JPEG (photo-heavy pages)
var JPEG_QUALITY  = 0.85;

// Miro hard limits: 30 MB per file, 32 MP, 8192 x 4096 px.
var MIRO_SHORT_PX = 4096;
var MIRO_PIXELS   = 31500000;
var MIRO_BYTES    = 28 * 1024 * 1024;

var CROP_BOX = 1;                     // kPDFDisplayBoxCropBox
var PNG = 4, JPEG = 3;                // NSBitmapImageFileType
var INTERP_HIGH = 3;                  // NSImageInterpolationHigh

function openDoc(path) {
  var doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(path));
  if (doc.isNil()) throw new Error('Could not open PDF');
  if (doc.isLocked) throw new Error('PDF is password protected');
  return doc;
}

function newBitmap(w, h) {
  // RGB, no alpha channel (32 bpp with padding byte): smaller PNGs.
  var rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
    null, w, h, 8, 3, false, false, 'NSDeviceRGBColorSpace', 0, 32);
  var ctx = rep.isNil() ? null : $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep);
  if (ctx && !ctx.isNil()) return { rep: rep, ctx: ctx };
  // Fallback: RGBA, which every macOS version supports for drawing.
  rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
    null, w, h, 8, 4, true, false, 'NSDeviceRGBColorSpace', 0, 0);
  ctx = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep);
  if (ctx.isNil()) throw new Error('Could not create bitmap ' + w + 'x' + h);
  return { rep: rep, ctx: ctx };
}

function renderPage(doc, index, outBase) {
  var page = doc.pageAtIndex(index);
  if (page.isNil()) throw new Error('Page ' + (index + 1) + ' not found');

  // Page size in points as displayed (crop box, rotation applied).
  var box = page.boundsForBox(CROP_BOX);
  var w = box.size.width, h = box.size.height;
  var rot = ((page.rotation % 360) + 360) % 360;
  if (rot === 90 || rot === 270) { var t = w; w = h; h = t; }

  var longPt = Math.max(w, h);
  var s = Math.max(MIN_LONG_PX / longPt, MIN_DPI / 72);
  s = Math.min(
    s,
    MAX_DPI / 72,
    MAX_LONG_PX / longPt,
    MIRO_SHORT_PX / Math.min(w, h),
    Math.sqrt(MIRO_PIXELS / (w * h))
  );
  var pw = Math.max(1, Math.floor(w * s));
  var ph = Math.max(1, Math.floor(h * s));

  var bmp = newBitmap(pw, ph);
  var ctx = bmp.ctx;

  $.NSGraphicsContext.saveGraphicsState;
  $.NSGraphicsContext.setCurrentContext(ctx);
  ctx.setShouldAntialias(true);
  ctx.setImageInterpolation(INTERP_HIGH);

  // White paper (PDF pages are transparent by default).
  $.NSColor.whiteColor.setFill;
  $.NSBezierPath.fillRect($.NSMakeRect(0, 0, pw, ph));

  // Scale, then let PDFKit draw the page as vectors (handles rotation, crop and annotations).
  var xf = $.NSAffineTransform.transform;
  xf.scaleBy(s);
  xf.concat;
  page.drawWithBoxToContext(CROP_BOX, ctx.CGContext);

  ctx.flushGraphics;
  $.NSGraphicsContext.restoreGraphicsState;

  // PNG for drawings and text (lossless, small for line work).
  // Photo-heavy pages make large PNGs (judged per megapixel): use JPEG for those when it is smaller.
  var ext = 'png';
  var data = bmp.rep.representationUsingTypeProperties(PNG, $.NSDictionary.dictionary);
  if (data.isNil() || data.length > PNG_MAX_BYTES_PER_MP * (pw * ph / 1e6)) {
    var props = $.NSDictionary.dictionaryWithObjectForKey($(JPEG_QUALITY), $('NSImageCompressionFactor'));
    var jpg = bmp.rep.representationUsingTypeProperties(JPEG, props);
    if (!jpg.isNil() && (data.isNil() || jpg.length < data.length)) { data = jpg; ext = 'jpg'; }
  }
  if (data.isNil()) throw new Error('Could not encode page ' + (index + 1));
  if (data.length > MIRO_BYTES) throw new Error('Page ' + (index + 1) + ' is over Miro\'s 30 MB limit');

  var out = outBase + '.' + ext;
  if (!data.writeToFileAtomically(out, true)) throw new Error('Could not write ' + out);
  return out;
}

function run(argv) {
  var mode = argv[0];
  if (mode === 'info' && argv.length === 2) {
    return String(openDoc(argv[1]).pageCount);
  }
  if (mode === 'page' && argv.length === 4) {
    return renderPage(openDoc(argv[1]), parseInt(argv[2], 10), argv[3]);
  }
  throw new Error('Usage: info <pdf> | page <pdf> <index> <outBase>');
}
