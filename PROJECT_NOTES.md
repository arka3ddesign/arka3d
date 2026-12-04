# Arka 3D Design — Project Notes

## Project

Website for Arka 3D Design, an interior design consulting and 3D visualization studio in Kerala, India.

**Tagline:** “Design it in 3D. Live it in real life.”

## Existing implementation

- React 19, TypeScript, Vite 6, Tailwind CSS 4, and lucide-react.
- Existing page sections: navigation, hero, about/stat counters, six services, 3D comparison slider, filterable portfolio/lightbox, five-step process, why choose us, testimonials, FAQ, contact form/map, footer, and WhatsApp link.
- Existing UX includes mobile navigation, image lazy loading, alt text, keyboard-accessible portfolio lightbox, reduced-motion-aware scroll reveals, and responsive Tailwind layouts.
- Original assets are in `media/`; a matching set is served from `public/media/`. The project contains 86 JPEGs and one MP4. The original files have not been renamed, moved, or deleted.
- The existing `public/favicon.svg` is the available studio monogram; there is no separate logo file in the page components.

## Initial scan: incomplete or placeholder content

- Hero/about images and the Office portfolio card used remote Unsplash images; the Office card was explicitly a placeholder rather than a studio project.
- The original project handoff did not include a preloader; the door version added during earlier work has since been removed and replaced below.
- Contact and newsletter forms are front-end demos; the contact form offers a `mailto:` fallback. The map is a placeholder.
- Canonical/social links, structured-data values, stats, and testimonials include placeholder/demo content.
- Canonical, Open Graph, JSON-LD, `robots.txt`, and sitemap entries currently use `arka3ddesign.example` and require verified production details before launch.
- Responsive layouts and basic reduced-motion/accessibility support exist, but still need breakpoint and performance review.
- A prior portfolio comment referenced `npm run scan-media`, but no such script exists in `package.json`.

## Validation before changes

- `npm run build` — passed.
- Vite development server — homepage and sample `/media/` image returned HTTP 200; the page rendered in the browser.

## Work progress

### (a) Media integration — complete

- Switched hero/about images to local interior assets in `public/media/`.
- Reused the existing SVG monogram in the navbar, mobile navigation, and footer.
- Removed the remote stock Office portfolio tile; the Office filter now offers a contact CTA when no project is available.
- Updated portfolio filters to include the planned 3D Renders filter, which includes projects marked as 3D renders.
- Kept original media files untouched.

The following sections record the content review and subsequent implementation stages.

### (b) Missing sections/content review — complete

- Confirmed every section in the requested site outline already exists; no additional section needs to be added.
- Remaining incomplete content/integrations are not safe to invent: the map needs a verified studio location, the contact/newsletter forms need a chosen submission endpoint, and the listed stats, testimonials, pricing, and contact/social details need owner-verified values.
- No existing section was duplicated or replaced.

**Next:** Step (c) is complete; see below.

### (c) Gallery preloader — current

- Removed the previous single-image curved intro, its component/styles, App mount, session key, and scroll-lock code. Confirmed the site still built and rendered in the browser before adding its replacement.
- Added a session-only `GalleryPreloader` component using Vite `import.meta.glob` to find local images in the existing `preloader/` folder (12 images found; up to 12 gallery tiles are supported).
- Added center-out staggered CSS 3D/fabric folding tiles, responsive gallery layouts, an organic final hero reveal, subtle Skip control, reduced-motion shortcut, scroll/focus management, and `onComplete` handoff to the unchanged native React site sections.
- Final hero image: `preloader/WhatsApp Image 2026-11-30 at 1.06.55 AM (1).jpeg`; SHA-256 verified byte-identical to the existing `public/media/` hero image.
- Configurable brand, asset selection, gallery layout, motion, and timing values are at the top of `src/components/GalleryPreloader.tsx`; animation styles are in `src/components/gallery-preloader.css`.
- Original images in `preloader/` and `media/` remain untouched. No WebGL dependency is needed because the reveal is CSS-based.
- Validation: final production build passes and emits all 12 discovered local images; production page and selected hero asset return HTTP 200. Browser checks loaded all 11 gallery tiles, verified the full intro exits in 4.45 seconds (including page startup), and confirmed no horizontal overflow at 1440, 768, 390, or 320 pixels. Skip, session-only playback, reduced motion, scroll restoration, and page-error checks pass.

**Next:** Step (d) is complete; see below.

### (d) Responsiveness, SEO, and performance — complete

- Checked viewport widths 320, 360, 375, 414, 768, 1024, 1280, and 1440 pixels; none produced horizontal overflow.
- Improved the mobile navigation with inert closed-state behavior, focus return, a focus trap, and restored body scrolling.
- Set the document language to `en-IN`; removed fake `.example` canonical/social/schema URLs, stock Unsplash metadata imagery, and the Unsplash preconnect. Structured data now contains only verified studio name, service description, and Kerala service area.
- Removed the invalid placeholder sitemap URL and its robots.txt reference. The sitemap is valid XML but empty until the production domain is known.
- Kept the hero image eager/high-priority and all portfolio images lazy; updated README guidance for the supplied media.
- Removing the former Three.js preloader also removed its large lazy chunk and associated Vite size warning.
- Validation: production build passes; sitemap XML parses; browser checks confirmed the page loads without console errors, remains overflow-free at 375px, and serves the local hero image.

**Still needs owner input before production launch:** live domain (for canonical/social image and sitemap URLs), verified social links, form submission provider, and confirmed stats/testimonials. No values were invented.
