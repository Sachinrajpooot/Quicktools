# QuickTools24 — PDF24 Feature-Parity Audit

Date: 29 November 2026  
Scope: The 41 tools currently registered in `tool.html` (22 PDF, 13 image and 6 text tools; the image group includes the background-removal tool). This is a source-code review against the matching PDF24 tool pages and All Tools catalogue, not a claim that the 41 tools have all passed real-device tests.

## PDF tools

| QuickTools24 tool | Current implementation found in source | PDF24 comparison / remaining gap |
|---|---|---|
| Merge PDF | Multiple PDFs and JPG/PNG images, file ordering, page-level include/exclude, page-level up/down ordering and page previews | Partial: PDF24 additionally accepts image/Office inputs and offers bookmarks, cover pages, table of contents and filename labels. |
| Split PDF | Pages-per-file, even/odd, halves, target KB per part, custom ranges, selected page-boundary splits | Core split modes now cover page-count, even/odd and click-selected boundaries. Exact output-size targets can vary by page. |
| Extract PDF Pages | Select page thumbnails or enter page numbers | Core selection/export covered; real multi-file behavior still needs runtime tests. |
| Delete PDF Pages | Select page thumbnails or enter page numbers | Core delete flow covered; real multi-file behavior still needs runtime tests. |
| Rotate PDF Pages | Per-page 90-degree controls, manual 0/90/180/270, full-document fallback | Core per-page rotation covered; visual preview and exported file must be tested on real PDFs. |
| Reorder PDF Pages | Drag page thumbnails and set page order | Partial: touch/drag behavior on Android needs device testing. |
| Insert Blank Pages | Insert before/after/start/end, select page and quantity | Core insertion options present. |
| Crop PDF Pages | Full-page visual crop box with move/resize handles; independent top/right/bottom/left point values | Core visual and edge-based crop options present; verify crop output on mixed page sizes. |
| Add PDF Watermark | Text or image, placement, opacity, angle, page range | Core options present; image watermark supports PNG/JPG. |
| Add Page Numbers | Position, font size, colour, starting/ending page, custom pattern | Core options present; confirm numbering on real documents. |
| Add Text to PDF | Page preview placement, text, font family, alignment, size, colour, page selection | Partial: not a full rich-text PDF editor and does not directly rewrite original text. |
| Add Signature | Draw or type signature, upload/camera image, page placement and width | Partial: certificate-based digital signing and TSA timestamps are not implemented. |
| Edit PDF Metadata | Title, author, subject | Basic metadata only; not every PDF document property is exposed. |
| PDF Information | Page count, title, author, subject and source file size | Partial: PDF24 exposes more technical details such as fonts, page sizes and embedded images. |
| Extract PDF Text | Extract selectable text by page range to TXT | No OCR for scanned/image-only PDFs. |
| Images to PDF | Multiple JPG/PNG, order, contain fit, custom target KB | Partial: no full page-size/orientation/margin controls; other image formats are not accepted here. |
| PDF to Images | PNG output by default; JPG when a target KB is set; page range and ZIP | Partial: rendering resolution is fixed; PDF24 exposes DPI/quality controls. The requested target KB is best-effort per page. |
| Grayscale PDF | Render selected pages and create grayscale PDF | Core conversion present; raster output changes selectable text/vector content. |
| Compress PDF | Raster-based compression with custom target KB | Important difference: this is raster compression and can reduce sharpness and text selection; it is not equivalent to PDF24's adjustable image/object compression. |
| Flatten PDF Forms | Flatten interactive form fields | Core form-flattening operation present; needs testing with AcroForm samples. |
| Add Header & Footer | Text, position, font size and colour | Basic text header/footer only; no automatic page-number tokens. |
| Create PDF from Text | Text input, font size and page margin | Basic text-to-PDF only; not an Office/document converter. |

## Image tools

| QuickTools24 tool | Current implementation found in source | Remaining gap / note |
|---|---|---|
| Photo Size Resizer (KB) | Custom target KB, adaptive JPEG quality and downscaling | Best-effort target; final size can exceed target for difficult images. |
| Resize by Dimensions | Width/height in pixels, contain/cover/stretch and live preview | Needs real image fixture testing. |
| Photo Cropper | Full-screen visual crop box, move and resize handles, pixel values | Needs Android touch and export testing. |
| Image Format Converter | PNG/JPG/WebP output selection | Animated formats and colour-profile preservation are not supported. |
| Black & White Filter | Grayscale conversion | Basic grayscale, not selective colour/threshold editing. |
| Image Rotator | 90/180/270 degrees | Basic rotation. |
| Image Watermarker | Text, position and opacity | No image-logo watermark option. |
| Photo Compressor | Custom target KB, adaptive JPEG quality and downscaling | Best-effort target; final size can exceed target. |
| Flip Image | Horizontal or vertical flip | Basic flip. |
| Passport Photo Maker | 3.5 × 4.5 cm canvas and background choice | Not a complete print-sheet/official photo-compliance checker. |
| PNG to JPG | PNG to JPEG export | Transparency is flattened onto white. |
| JPG to PNG | JPEG to PNG export | Conversion does not restore lost JPEG detail. |
| AI Background Remover | Fast/HD processing, transparent or solid-colour background | Depends on downloading an external AI model at runtime; large images can be slow on phones. |

## Text tools

| QuickTools24 tool | Current implementation found in source | Scope |
|---|---|---|
| Word & Character Counter | Words, characters, no-space characters, lines and paragraphs | Text utility. |
| Case Converter | Uppercase, lowercase, title case | Text utility. |
| Clean Text | Collapse spaces, trim lines, remove/keep blank lines | Text utility. |
| Sort Lines | A–Z and Z–A, case-insensitive/numeric-aware sorting | Text utility. |
| Remove Duplicate Lines | Exact or case-insensitive duplicate removal | Text utility. |
| Reverse Text | Reverse characters, words or lines | Text utility. |

## Shared workflow checks

- File selection is being updated to support drag-and-drop as well as the native file picker.
- The tool workspace uses a light, restrained presentation; the homepage does not load a new third-party tool bundle for these changes.
- Output files are created in the browser and shown with filename editing and download controls.
- File/page/image limits are intentional safeguards for mobile memory and canvas limits.
- Static JavaScript and local-link checks run in GitHub Actions.

## Important limits

1. This audit compares corresponding features; it does not copy PDF24 branding, source code, illustrations or proprietary assets.
2. QuickTools24 does not yet have all tools in PDF24's full catalogue. Tools that are absent should not be advertised as available.
3. PDF password encryption/decryption, full OCR, full Office conversion, certificate-based signatures, complete page assembly/bookmark tools and PDF24-level lossless compression are not confirmed in the current implementation.
4. Passing static checks does not prove that a tool works with every PDF/image. Real test files and Android/desktop browser checks are still required before claiming full parity or reapplying to AdSense.
