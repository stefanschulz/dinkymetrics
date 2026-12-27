# Changelog

All notable changes to `mod_dinkymetrics` are documented here.
This project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.1] - 2026-12-27

Counts can be lower than before: locked and other-language categories are left out, and so
are featured articles whose featuring has ended. Links, number formats and editing figures
work more reliably.

### Changed

- Unless restricted items are counted, "Number of articles" leaves out articles in categories the visitor may not see, and "Number of categories" leaves out those categories.
- On multilingual sites, "Number of categories" counts only categories in the current language or for all languages.

### Removed

- The "Respect reduced motion" switch, which had no effect. Visitors who ask for reduced motion still never see the animation.

### Fixed

- Each number carries `role="img"`, so that its spoken label with prefix and suffix is valid for screen readers; a template override should do the same.
- A module taller than the window counts up even when "Visible share" asks for more than can ever be on screen.
- The module's "Debug" option writes to `mod_dinkymetrics.php` in the log folder on its own; before, nothing arrived unless Joomla's debug logging was on too.
- Without PHP's `intl` extension, `de-AT`, `de-CH`, `pt-PT` and negative Swedish numbers are formatted as browsers do, and the module no longer assumes a match for tags it has not been checked with.
- A value that rounds to zero, such as -0.4 without decimals, is shown as "0" instead of "-0".
- After a rejected save, the figures with invalid fields are marked and the first one's dialog opens.
- Row summaries and dialog titles follow edits, including emptied fields, and new rows no longer share a dialog title ID.
- "Featured only" and "Featured excluded" honour the start and finish date of the featuring when the status is "Published".
- Category counts for contacts, news feeds and banners no longer drop to 0 when an article parent category was picked before the component was switched.
- Internal links with several parameters arrive intact: `&` is no longer escaped twice. A template override that prints `href` has to escape it itself, as the shipped layout does.
- Links such as `javascript:///…` or `vbscript:` no longer pass the address check, and `//host/path` counts as an external link.
- Web addresses containing umlauts or other non-ASCII characters are linked instead of silently dropped; a rejected link is now written to the debug log.
- A "Module Class" entered without a leading space no longer switches off layout and animation. It is now a class of its own: adapt custom CSS written for the joined name, such as `.mod-dinkymetricsmy-class`.

## [1.0.0] - 2026-11-06

First release. A site module that prints a row of key figures — a number plus a
caption each — with an optional count-up animation.

### Added

**Figures**
- Four sources per figure: a **fixed number**, the **time since a date** in whole
  years, months or days, the **number of articles**, and the **number of
  categories**.
- Article counting honours the category (optionally including its subcategories
  through the nested set), the publishing status *and* the start and finish
  publishing dates, featured state, language on a multilingual site, and the
  visitor's access levels.
- Category counting honours the parent (direct children or every level below),
  the component the categories belong to, their status, and can skip categories
  that hold no published article.
- Every figure takes an optional prefix, suffix and link. Internal links are
  routed by Joomla, external ones get `rel="noopener noreferrer"`, and anything
  that is not a usable URL yields no link rather than a broken one.
- Rows without a caption, and rows whose value cannot be worked out, are skipped.
  With no figures at all the module renders nothing — not even an empty wrapper.
- The Figures list shows a one-line summary per row (caption, source, short
  configuration) with a drag handle, up/down buttons, an edit (pencil) button and
  a delete (trash) button. Editing opens the full field set in a dialog; adding a
  figure has one button, in the toolbar. Reordering, adding, removing and the drag
  mechanics are Joomla's own subform behaviour.

**Output**
- The markup contract from the specification: BEM classes, `role="list"`, prefix
  and suffix in their own `aria-hidden` elements, and one `aria-label` per figure
  carrying the whole thing as a single string. The finished, formatted number is
  always in the HTML, so the module is correct without JavaScript, for search
  engines and for screen readers.
- Overridable per template under `html/mod_dinkymetrics/default.php`.
- A small opt-in stylesheet — a centred flex row, no colours, no font sizes —
  that a site can switch off with `$wa->disableStyle('mod_dinkymetrics.style')`
  from `onBeforeCompileHead`, guarded by `assetExists()` (see the README).

**Animation**
- Counts up when the module scrolls into view or right after the page loads, with
  a configurable duration, start value and one of three easings, exactly once per
  figure.
- Visitors whose system asks for reduced motion never see it, whatever the module
  is set to.
- The tween ends by restoring the server's own string, so the number cannot drift
  by a rounding step.
- Instances that do not animate carry no animation attributes on their outer
  element, so one page can mix animated and static instances with a single shared
  script.

**Numbers**
- Thousands grouping, decimal places and a number format that follows the site
  language or an explicit language tag.
- Decimal places are a ceiling, not a fixed width: a count or a time-since figure
  — always a whole number — shows as "30" whatever the instance's setting, while a
  literal figure that carries a fraction still shows it, up to the configured
  maximum. This is `Intl.NumberFormat`'s own default, on the server and in the
  count-up alike.
- Server and browser formatting are pinned to each other, including the
  half-away-from-zero rounding that `Intl.NumberFormat` uses and ICU does not.
  Without the `intl` extension a fallback covers the common European conventions
  and, with the module's Debug option on, logs a warning for anything else.

**Caching**
- Figures resolve through Joomla's module cache. The key covers the module, its
  parameters, the menu item, the language and — only while the access filter is on
  — the visitor's access levels, so two visitors with different permissions never
  receive each other's numbers.

**Packaging and development**
- Joomla 5.1+ / 6.x, PHP 8.1+, no runtime dependencies.
- `phing package` builds the installable ZIP and an `update.xml` with checksums.
- Unit tests for the pure logic, an integration check of the counting queries
  against a fixture matrix, and a parity fixture shared by the PHP and JavaScript
  number formatting. A disposable Joomla test stack lives in `.docker/`.

### Notes
- The **Since** field of a figure is a text field (`YYYY-MM-DD`), not a calendar.
  In a subform row added in the browser, Joomla renames the input but not the
  calendar button, so a picked date would be silently dropped.
- **Any status** really means any: trashed items are counted too.
- A figure's number is not the same as Joomla's "Article Count" badge on a
  category page, which ignores the publishing dates and access levels.
