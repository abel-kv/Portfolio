# MCA Student Portfolio Website

A modern, responsive personal portfolio website built for an MCA
(Master of Computer Applications) assignment submission and recruiter showcase.

## Tech Stack
- HTML5 (semantic markup)
- CSS3 (custom properties, fl/grid, animations)
- JavaScript (ES6, no framework)
- Bootstrap 5 (responsive grid & components)
- Font Awesome 6 (icons)
- Google Fonts (Poppins + Inter)

## Folder Structure
```
portfolio/
├── index.html          # Main page (all sections)
├── css/
│   └── style.css       # Custom design system & styles
├── js/
│   └── script.js       # Interactivity (theme, animations, filtering...)
├── assets/
│   └── resume.pdf      # (Add your own resume PDF here)
└── README.md
```

## Sections
Home / Hero, About, Education (timeline), Skills (animated bars),
Projects (filterable cards), Certifications, Achievements, Resume,
Contact (form), Footer.

## Features
- Dark / Light mode toggle (preference saved in localStorage)
- Smooth scrolling & scroll-reveal animations
- Animated skill progress bars
- Project filtering by category
- Back-to-top button
- Active navigation highlighting
- Fully responsive (mobile, tablet, desktop)
- Hover animations on cards & buttons
- Front-end contact form validation

## How to Use
1. Open `index.html` in any browser, or host the `portfolio/` folder.
2. Replace placeholder text (name, email, links) with your own details.
3. Add your `resume.pdf` to the `assets/` folder for the resume preview/download.
4. Update project GitHub links and certificate links.

## Customisation
All colors are defined as CSS variables at the top of `css/style.css`
(`--accent`, `--bg`, `--text`, etc.) — change them in one place to re-theme.
