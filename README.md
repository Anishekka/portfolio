<<<<<<< HEAD
# Anish Raj Ekka — Product Thinking Portfolio

An interactive, single-page portfolio built as a product case-study experience. Visitors follow ten product-management stages — Problem Discovery → Analytics — with persistent scroll progress, a lightweight animated 3D ecosystem, and clearly separated claims about what is understood, practised, proposed, and implemented.

## What is included

- **Dark futuristic theme** using midnight navy / near-black backgrounds, electric blue and cyan accents, violet gradients, glass surfaces, soft glowing borders, and restrained depth.
- **Abstract 3D visual identity** drawn on a dependency-free Canvas 2D scene: a floating digital core connected to Users, Research, Strategy, Design, Development, and Analytics, with animated data packets, drifting particles, orbit rings, and mouse-responsive parallax.
- **Persistent journey line** across all ten stages, with continuous progress, current-stage highlighting, completed stages, progressively revealed artifacts, and a mobile sticky progress bar.
- **Honest content structure**:
  - skills used today, concepts understood, and skills being learned are separate;
  - MMR product-analysis contribution is separate from the repository's implementation;
  - proposed improvements are labelled as proposals, not shipped features;
  - no fabricated employment, certifications, clients, KPIs, or LinkedIn profile.
- **Mobile-first performance**: simplified particle count and frame rate, no complex WebGL, reduced motion support, passive scroll listeners, requestAnimationFrame throttling, and canvas pausing when offscreen or when the tab is hidden.

## Content sources

All personal and project facts come from `resume_pm.pdf` and the public GitHub repository linked from the resume:

- Name: **Anish Raj Ekka**
- Role: **Aspiring Product Manager / Product Management Intern**
- Contact details, education, skills, and MMR case-study contribution: `resume_pm.pdf`
- GitHub profile: <https://github.com/Anishekka>
- MMR repository: <https://github.com/Priyanshusinha-A/MMR-Job-Assistance->

The MMR repository is a JavaFX desktop app documented by its project team. The portfolio explicitly states that the listed implemented features are **not claimed as personal commits**. My documented contribution is product analysis and documentation: workflow analysis, module organisation, requirement definition, and usability considerations.

## Files

```text
index.html                 Semantic page content and all ten journey stages
assets/css/styles.css      Design system, glassmorphism, responsive layouts, animations
assets/js/app.js           Reveal observer, journey progress, canvas ecosystem
favicon.svg                Abstract brand mark (no photograph)
resume_pm.pdf              Source resume, linked for download
server.js                  Dependency-free local preview server
tests/site.spec.js         Playwright content + interaction tests
playwright.config.js       Local server and browser test configuration
```

No build step is required. The site is plain HTML, CSS, and JavaScript.

## Local preview

```bash
npm run serve
```

Or directly:

```bash
node server.js
```

Open <http://127.0.0.1:4173>.

## Tests

Install dependencies and the Chromium browser once:

```bash
npm install
npx playwright install chromium
```

Run the test suite:

```bash
npm test
```

The tests check identity accuracy, absence of LinkedIn/placeholder links, correct GitHub URLs, all ten stages in order, honest contribution wording, journey highlighting, canvas rendering, mobile overflow, and reduced-motion behaviour.

## Deployment

This is a static site and can be deployed to GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any static host.

For GitHub Pages:

1. Publish the repository branch/root containing `index.html`.
2. Keep `.nojekyll` at the root so all asset folders are served unchanged.
3. Set the site source to the deployed branch.

No environment variables or API keys are required.

## Design notes

- Fonts are loaded from Google Fonts with system fallbacks; the site remains readable if fonts are unavailable.
- The hero uses Canvas 2D rather than WebGL to keep the experience light and recruiter-friendly.
- Motion is disabled or reduced automatically when `prefers-reduced-motion: reduce` is set.
=======
# portfolio
let me tell you who am I
>>>>>>> 512d059c30b2dc52bccc6d8ba4abe09f9bc2f3f1
