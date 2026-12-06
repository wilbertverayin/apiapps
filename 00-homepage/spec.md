# 00 — API Apps Homepage

## Purpose
A single-page directory listing all 100 apps in the collection. No API calls are made — all data is inlined as a JS constant (`APPS`). Users can search and filter the full catalog by name, slug, or category, then navigate directly to any app.

## Features
- Full-text search across app name, slug, and category
- Category filter buttons (All, Data & Finance, Weather, Food & Health, Media & Fun, Tools, Travel & Geo)
- Live result count
- Each app card shows the app's tagline (from its `spec.md`, inlined as `TAGLINES`) and links to `../<slug>/index.html` (explicit file, so it also works over `file://`) plus its `spec.md`
- Empty state when no results match
- Fully keyboard-navigable (focus rings on all interactive elements including cards)

## Data
No external API. The `APPS` array (100 entries) plus the `TAGLINES` map (slug → tagline) are the sole data sources, inlined in the `<script>` block. Each entry: `{ num, slug, name, cat }`.

## Categories
| Key | Label |
|-----|-------|
| data | Data & Finance |
| weather | Weather |
| food | Food & Health |
| media | Media & Fun |
| tools | Tools |
| travel | Travel & Geo |

## Layout
Matches the theme of wilbertverayin.com/projects (oklch navy surface, mint accent, JetBrains Mono headings, Inter body).

- Fixed nav (logo, back to Projects, GitHub)
- Page header: eyebrow, title, description
- Sticky toolbar (static on mobile): search + category chips with counts
- Section label with result count, then a 3/2/1-column card grid
- Footer: links

## Testing targets
- `data-testid="app-grid"` — card container
- `data-testid="app-card"` — individual card
- `data-testid="result-count"` — count display
- `data-testid="empty-state"` — zero-results message
- `#search` — search input
- `.filter-btn[data-cat]` — category filter buttons
