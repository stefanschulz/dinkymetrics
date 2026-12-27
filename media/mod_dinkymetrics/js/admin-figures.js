/**
 * @package     TheLoom.Module
 * @subpackage  Site.DinkyMetrics
 *
 * @copyright   Copyright (C) 2026 The Loom / Stefan Schulz. All rights reserved.
 * @license     GNU General Public License version 3 or later; see LICENSE.txt
 * @link        https://www.the-loom.de
 *
 * Three small jobs for the Figures list's admin edit screen:
 *
 * 1. Keep a row's one-line summary in step with what was just edited in its modal.
 *    Presentation only: mirrors src/Field/FigureSummary.php's wording, but reads
 *    straight from the DOM rather than duplicating translated strings — the currently
 *    selected <option>'s text is already in the right language. Recomputed once, when
 *    the modal finishes closing, not on every keystroke.
 *
 * 2. Give a freshly added row's modal a real, unique id and open it straight away.
 *    joomla-field-subform.js only renames attributes on elements that carry a `name`
 *    (see fixUniqueAttributes in joomla-field-subform.js) — a hand-authored id like
 *    "dm-modal-figuresX" on our own <div class="modal"> is invisible to that logic and
 *    would stay literally "figuresX" in every row added after the first, breaking
 *    data-bs-target. Its own "subform-row-add" event fires after that renaming has
 *    already happened, so by the time it reaches us the row's real group name
 *    (row.dataset.group) is already correct — we only need to copy it onto the modal.
 *
 * 3. After a rejected save, show which rows hold the fields Joomla objects to and open
 *    the first of them: the fields sit in closed dialogs, where its own marking is
 *    invisible.
 */

((doc) => {
  const field = (row, suffix) => row.querySelector(`[name$="${suffix}"]`);
  const value = (row, suffix) => field(row, suffix)?.value.trim() ?? '';

  const optionText = (row, suffix) => {
    const select = field(row, suffix);

    return select?.selectedOptions?.[0]?.textContent.trim() ?? '';
  };

  // Category/parent options are indented with dashes and non-breaking spaces for depth.
  const cleanCategoryText = (text) => text.replace(/^[\s -]+/, '');

  const withPrefixSuffix = (row, text) => {
    const prefix = value(row, '[prefix]');
    const suffix = value(row, '[suffix]');

    return prefix || suffix ? `${prefix} ${text}${suffix}`.trim() : text;
  };

  // The wording for empty values, translated by the server (see the row layout).
  const texts = (row) => row.querySelector('.dinkymetrics-figure__info')?.dataset ?? {};

  /**
   * @param {HTMLElement} row  The .dinkymetrics-figure wrapper.
   * @returns {{caption: string, sourceText: string, detail: string}}
   */
  const summarise = (row) => {
    const source = value(row, '[source]') || 'literal';
    const sourceText = optionText(row, '[source]');
    let detail = '';

    switch (source) {
      case 'years_since': {
        const date = value(row, '[date]');
        const unit = optionText(row, '[unit]');
        detail = date ? `${date} (${unit})` : (texts(row).noDate ?? '%1$s').replace('%1$s', unit);
        break;
      }

      case 'content_count':
      case 'category_count': {
        const idField = source === 'content_count' ? '[category]' : '[parent]';
        // The parent category applies to article categories only; for another component
        // the hidden field still holds its old value, so name the component instead.
        detail = source === 'category_count' && value(row, '[extension]') !== 'com_content'
          ? optionText(row, '[extension]')
          : cleanCategoryText(optionText(row, idField));
        // Deliberately not reproducing every filter clause (featured, status, skip
        // empty, …) here — the category name is what most changes a summary's
        // meaning, and the full detail is exactly right again after the next save.
        break;
      }

      default: {
        const literal = value(row, '[value]');
        detail = literal ? withPrefixSuffix(row, literal) : texts(row).noValue ?? '';
      }
    }

    return { caption: value(row, '[label]') || (texts(row).noCaption ?? ''), sourceText, detail };
  };

  /**
   * @param {HTMLElement} row  The .dinkymetrics-figure wrapper whose modal just closed.
   * @returns {void}
   */
  const refreshSummary = (row) => {
    const { caption, sourceText, detail } = summarise(row);
    const captionEl = row.querySelector('.dinkymetrics-figure__caption');
    const sourceEl = row.querySelector('.dinkymetrics-figure__source');
    let detailEl = row.querySelector('.dinkymetrics-figure__detail');

    if (captionEl && caption) {
      captionEl.textContent = caption;

      const title = row.querySelector('.dinkymetrics-figure__modal .modal-title');

      if (title) {
        title.textContent = caption;
      }
    }

    if (sourceEl && sourceText) {
      sourceEl.textContent = sourceText;
    }

    if (!detail) {
      detailEl?.remove();
    } else if (detailEl) {
      detailEl.textContent = detail;
    } else if (sourceEl) {
      detailEl = doc.createElement('span');
      detailEl.className = 'dinkymetrics-figure__detail';
      detailEl.textContent = detail;
      sourceEl.after(detailEl);
    }
  };

  const invalidField = (row) => row.querySelector('input.invalid, select.invalid, textarea.invalid');

  const isFlagged = (row) => row.classList.contains('dinkymetrics-figure--invalid');

  /**
   * @param {HTMLElement} row  The .dinkymetrics-figure wrapper.
   * @returns {boolean}  Whether the row holds a field Joomla has marked as invalid.
   */
  const flagRow = (row) => {
    const invalid = invalidField(row) !== null;
    const flag = row.querySelector('.dinkymetrics-figure__invalid');

    row.classList.toggle('dinkymetrics-figure--invalid', invalid);

    if (flag) {
      flag.hidden = !invalid;
    }

    return invalid;
  };

  const showInvalidRows = () => {
    const [first] = [...doc.querySelectorAll('.dinkymetrics-figure')].filter(flagRow);

    if (!first) {
      return;
    }

    const modal = first.querySelector('.dinkymetrics-figure__modal');
    const invalid = invalidField(first);
    const focus = () => {
      invalid.focus();
      // Joomla clears its marking on focus; put it back so the reason stays visible.
      doc.formvalidator.validate(invalid);
    };

    // A dialog cannot show while the tab around it is hidden.
    const pane = first.closest('joomla-tab-element, .tab-pane');

    if (pane) {
      doc.querySelector(`[role="tab"][aria-controls="${pane.id}"]`)?.click();
    }

    if (modal.classList.contains('show')) {
      focus();
    } else {
      modal.addEventListener('shown.bs.modal', focus, { once: true });
      first.querySelector('.dinkymetrics-figure__edit').click();
    }
  };

  // Joomla's validator marks fields but fires no event, so wrap the call every save
  // goes through. It only exists once all scripts have run.
  const watchValidation = () => {
    const validator = doc.formvalidator;

    if (!validator || !doc.querySelector('.dinkymetrics-figures')) {
      return;
    }

    const isValid = validator.isValid.bind(validator);

    validator.isValid = (form) => {
      const valid = isValid(form);
      showInvalidRows();

      return valid;
    };
  };

  if (doc.readyState === 'complete') {
    watchValidation();
  } else {
    window.addEventListener('load', watchValidation);
  }

  // No click handler for .group-move-up/.group-move-down here: joomla-field-subform.js
  // already wires them up itself. Its selectors are built at runtime as
  // `${buttonMove}-up` / `${buttonMove}-down` (see setUpDragSort() near the end of that
  // file) rather than spelled out as literal strings, which is easy to miss on a quick
  // read — do not "fix" this a second time.

  // hidden.bs.modal bubbles (Bootstrap's EventHandler.trigger defaults to bubbles: true),
  // so one delegated listener on the document covers every row, present now or added
  // later.
  doc.addEventListener('hidden.bs.modal', (event) => {
    const row = event.target.closest?.('.dinkymetrics-figure');

    if (!row) {
      return;
    }

    refreshSummary(row);

    // Re-check a flagged row once its dialog is closed, so a corrected one is cleared.
    if (isFlagged(row)) {
      row.querySelectorAll('input, select, textarea').forEach((input) => doc.formvalidator.validate(input));
      flagRow(row);
    }
  });

  doc.addEventListener('subform-row-add', (event) => {
    const row = event.detail?.row;

    if (!(row instanceof HTMLElement) || !row.matches('.dinkymetrics-figure')) {
      return;
    }

    const modal = row.querySelector('.dinkymetrics-figure__modal');
    const trigger = row.querySelector('.dinkymetrics-figure__edit');

    if (!modal || !trigger) {
      return;
    }

    const modalId = `dm-modal-${row.dataset.group}`;
    modal.id = modalId;
    trigger.setAttribute('data-bs-target', `#${modalId}`);

    const title = modal.querySelector('.modal-title');

    if (title) {
      title.id = `${modalId}-title`;
      modal.setAttribute('aria-labelledby', title.id);
    }

    // The new row is empty; go straight to editing it rather than showing a blank
    // summary line that the editor would have to click into anyway.
    trigger.click();
  });
})(document);
