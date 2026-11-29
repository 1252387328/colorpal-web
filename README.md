# Colorpal

A zero-dependency palette generator built with HTML, CSS, and vanilla JavaScript.

Open `index.html` directly, or serve this directory:

```sh
python3 -m http.server 8000
```

Visit http://localhost:8000. Choose a base color and one of six harmony modes. Click a swatch to copy its HEX value, lock favorites, and use **Random palette** or **Space** to regenerate unlocked colors. Space preserves normal behavior inside interactive controls. Copy the live CSS variables into your stylesheet. The light/dark preference is saved when browser storage is available.

Badges show WCAG 2.1 contrast against white and black for normal text: AA at 4.5:1 and AAA at 7:1. Badge decisions use unrounded ratios. Palette colors are stored as 8-bit RGB; conversion calculations retain precision until HEX serialization or display. Complementary, triadic, split-complementary, and tetradic palettes include tonal variations to fill five swatches.

Clipboard access works best on localhost or HTTPS; a legacy copy fallback supports local files where permitted. No fonts, libraries, or network services are required.

Run checks (Python standard library; Node.js syntax check runs when available):

```sh
python3 -m unittest discover -s tests -v
```

Licensed under MIT.
