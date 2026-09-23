# PDF Figure Extraction with Poppler

Read this reference only when a Paper Review visual has passed the reuse-rights gate and must be
extracted from a public PDF.

## Prerequisite

Use the Poppler utilities installed in WSL:

```bash
sudo apt update
sudo apt install -y poppler-utils
```

Confirm the commands before extraction:

```bash
pdfinfo -v
pdftotext -v
pdftoppm -v
```

If `pdftoppm` is unavailable, stop the extraction step with the installation command above. Do not
silently switch to a lower-quality screenshot tool.

## Workflow

1. Download the verified public PDF to `tmp/pdfs/`.
2. Use `pdfinfo` to confirm the document and page count.
3. Use `pdftotext -layout` and search for the exact `Fig. N` or `Figure N` caption to locate the page.
4. Render the target page to `tmp/` first and inspect it before choosing crop coordinates.
5. Run the repository helper with the final page, DPI, and crop rectangle:

```bash
npm run extract-paper-figure -- \
  --pdf tmp/pdfs/paper.pdf \
  --page 7 \
  --dpi 300 \
  --x 180 \
  --y 150 \
  --width 2100 \
  --height 750 \
  --output public/images/posts/paper/figure-9.png
```

Omit the four crop arguments to render a complete page. Use `--dry-run` to review the exact
`pdftoppm` command without creating a file.

6. Inspect the final PNG at original resolution. Require the full Figure and its original caption,
   with no adjacent paper text, clipping, or unreadable labels.
7. Add the image with `ImageCaption`, a per-figure `maxWidth` chosen to keep main labels near body-text size, and `expandable` for full-resolution viewing. Follow the Paper figure display size guidance in SKILL.md; export DPI does not determine display width.
8. Place the paper title, authors, source URL, reuse license, license evidence, and any crop or other
   modification directly below the image.
9. Remove the downloaded PDF and intermediate page renders after validation. Keep only the final
   licensed asset under `public/images/posts/`.

## Tool Choice

- Prefer `pdfimages` only when the Figure is a single embedded raster image and the extracted file
  contains the complete Figure.
- Use `pdftoppm` through the repository helper for Figures composed of vector shapes, text, or
  multiple embedded objects. This preserves the page's composed appearance.
