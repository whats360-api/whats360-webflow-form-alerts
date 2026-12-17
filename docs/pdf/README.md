# Arabic user guide (PDF): source and build

This folder holds the Arabic user guide for Whats360 Order Alerts on Webflow, the source it is built from, and a zip of that source.

| File | What it is |
| --- | --- |
| `Whats360-Order-Alerts-Webflow-AR.pdf` | The guide, 18 A4 pages, Arabic, with real screenshots of every screen. |
| `Whats360-Order-Alerts-Webflow-guide-source.zip` | `guide.html` plus `fig/` (the screenshots and the icon). Unzip to rebuild. |
| `README.md` | This file. |

## How the PDF is built

```bash
unzip Whats360-Order-Alerts-Webflow-guide-source.zip -d /tmp/guide
google-chrome --headless --disable-gpu --no-sandbox --no-pdf-header-footer \
  --print-to-pdf=/tmp/guide/Whats360-Order-Alerts-Webflow-AR.pdf \
  --virtual-time-budget=10000 file:///tmp/guide/guide.html
```

No other toolchain is involved. The page CSS sets A4 with zero margin, so the page count comes out at 18 as long as the content is not changed.

## How the document is tied to the app

- The cover carries the live app address, the repository address, the app version and the commit the PDF was built from. A PDF that does not name the commit it came from is not this document.
- The text describes the screens the running app serves at `/guide` and `/guide?lang=ar`, and the same screens the English pages in `docs/screens/` describe. The in-app guide text itself lives in `docs/in-app-guide.en.md` and `docs/in-app-guide.ar.md`; this PDF is the long form of the same setup, with screenshots.
- The screenshots come from the running app, not from a mock. `fig/fig-settings.png` and `fig/fig-guide.png` are also the two images used for the marketplace listing, so the listing, the guide and the app show the same screens.

## Before committing a new build

1. Page count is still 18 and the cover reads the current app URL and commit.
2. Open the cover and one content page and look at them. Arabic must render, not fall back to boxes.
3. No personal phone number, no review code, no token, no installation or site identifier in the text or the screenshots.
4. Rezip `guide.html` and `fig/` so the source in this folder matches the PDF exactly.
