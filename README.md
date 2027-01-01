<div align="center">

<img src="docs/images/cover.webp" alt="Nadhil Portfolio, a scrapbook-style personal site" width="100%">

# Nadhil Portfolio

My personal portfolio: projects, awards, experience and a year-by-year scrapbook, in one page that stays smooth on phones.

<img src="https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React">
<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
<img src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite">
<img src="https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS">
<a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-2EA44F?style=flat-square" alt="License: MIT"></a>

<a href="https://nadhil-portfolio-five.vercel.app/"><b>Live site</b></a> &nbsp;·&nbsp; <a href="#features">Features</a> &nbsp;·&nbsp; <a href="#edit-the-content">Edit the content</a> &nbsp;·&nbsp; <a href="#getting-started">Getting started</a>

</div>

## Screenshots

![Home section with the role switcher](docs/images/home.webp)

| Projects | The Journey |
|---|---|
| ![Project card for PERFORMA ITPLN](docs/images/projects.webp) | ![Four scrapbooks, one for each year from 2023 to 2026](docs/images/journey.webp) |

## Features

- **Four role views:** the home section changes its photo, color and summary for software, data and AI, QA, and product roles
- **Project cards:** six projects, each with a short silent film of the real app running on sample data
- **Case studies:** the taped photo leaves its folder and the paper unfolds into the problem, my part, how it works and the result
- **Showreel:** 30 seconds in a wide and a vertical cut
- **Achievements:** the first three cards are stamped with ink when they come into view
- **Journey scrapbooks:** one book per year, with pages that turn and photos that open in full size
- **Lighter motion where needed:** effects are reduced on weaker devices and when the visitor prefers reduced motion
- **Keyboard support:** dialogs keep focus inside and close with Escape

## Tech stack

| Tool | Used for |
|---|---|
| React 19, TypeScript, Vite 6 | Application |
| Tailwind CSS 4 | Styling |
| Lucide | Icons |
| Node test runner | Tests for motion and the journey book |

The motion code is written for this site in `src/lib`, without an animation library.

## Edit the content

All text lives in `data/`, so most updates need no component changes.

| File | Content |
|---|---|
| `profile.json`, `hero.json` | Introduction and role views |
| `projects.json` | Project cards |
| `achievements.json`, `journey.json` | Awards and yearly scrapbooks |
| `skills.json`, `services.json` | Skills and services |
| `contact.json` | Email and links |

Photos are in `public/media/`, and the CV is a PDF in `public/`.

## Getting started

You need Node.js 20 or newer.

```bash
git clone https://github.com/nadhil13/nadhil-portfolio.git
cd nadhil-portfolio
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run build` | Production build in `dist/` |
| `npm run lint` | TypeScript check |
| `node --test tests/*.mjs` | Runs the tests |

Each push to `main` is deployed by Vercel.

## License

The source code is released under the [MIT License](LICENSE). Photos, the CV, certificates and personal text are not covered by it. See [NOTICE.md](NOTICE.md).

## Author

**Muhammad Nadhil Arsy Al-Wafi**, Informatics Engineering student at Institut Teknologi PLN

[Portfolio](https://nadhil-portfolio-five.vercel.app/) &nbsp;·&nbsp; [GitHub](https://github.com/nadhil13) &nbsp;·&nbsp; [LinkedIn](https://www.linkedin.com/in/muhammadnadhilarsy/) &nbsp;·&nbsp; [nadhilarsy@gmail.com](mailto:nadhilarsy@gmail.com)
