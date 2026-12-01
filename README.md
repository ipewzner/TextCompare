# Text Compare

A fast, lightweight, 100% client-side text comparison (diff) tool built with vanilla HTML, CSS, and JavaScript. Designed to run directly on GitHub Pages with zero backend dependencies.

## Features

- **100% Private & Client-Side:** All text processing happens directly in your browser. No data is ever sent to a server.
- **Line & Word-Level Diffing:** Highlights added and removed lines as well as exact word-level changes within modified lines.
- **Dual View Modes:** Switch seamlessly between **Split View** (side-by-side) and **Unified View**.
- **Comparison Options:** Toggle **Ignore Case** and **Trim Spaces** on the fly.
- **Bilingual / RTL Support:** Automatic text direction (`dir="auto"`) for seamless comparison of both LTR (English) and RTL (Hebrew/Arabic) content.
- **Ad-Ready Layout:** Includes pre-styled, hidden placeholder slots in the HTML/CSS for future ad integration (e.g., Google AdSense).

## Project Structure

```text
├── index.html    # Main page structure
├── style.css     # Styling, responsive layout, and diff highlights
├── script.js     # LCS diff algorithm and UI interactions
├── robots.txt    # Search engine crawler rules
├── .gitignore    # Git ignore rules
└── README.md     # Project documentation