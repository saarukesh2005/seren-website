# SEREN website

The website and phone menu of SEREN, a dessert café in Alwarpet, Chennai.

- `site/` is the finished website. GitHub Pages serves this folder.
- `src/` is its source, `tools/` builds and tests it: `python3 -I tools/build.py`, then `python3 -m http.server 4321 --directory site` and `node tools/fulltest.cjs /tmp`.
- `src/daily.js` holds the daily menu, days and prices; `src/i18n-ta.js` the Tamil text.

© SEREN. All rights reserved.
