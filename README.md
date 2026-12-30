# Elementor DX — Developer Experience Enhancements for Elementor

A lightweight WordPress plugin that improves developer productivity inside the **Elementor** visual editor by adding a custom right-click context menu, global styling/variable importers, and a radial quick-tools menu.

---

## Overview (For Non-Technical Reviewers)

When building complex client websites in Elementor, developers repeat the same UI clicks dozens of times per hour (copying design tokens, managing global colors/typography, navigating nested widgets). Elementor DX streamlines those workflows with fast, developer-focused shortcuts directly inside the editor.

---

## Technical Highlights

- **Clean Singleton Bootstrap:** `Elementor_DX_Core` hooks safely into `plugins_loaded` and verifies `did_action('elementor/loaded')` before initializing.
- **Editor & Frontend Asset Separation:** Enqueues editor-only tooling via `elementor/editor/after_enqueue_scripts` and lightweight frontend helpers via `wp_enqueue_scripts`.
- **Dedicated API Layer:** Backend endpoints and global kit/variable utilities encapsulated under `includes/class-elementor-dx-api.php`.

---

## Installation

1. Copy the plugin folder into `wp-content/plugins/elementor-dx/`.
2. Ensure **Elementor** is installed and active.
3. Activate **Elementor DX** in **WordPress Admin → Plugins**.
