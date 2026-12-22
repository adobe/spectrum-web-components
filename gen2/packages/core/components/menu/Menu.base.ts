/**
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';

import {
  FocusgroupNavigationController,
  PlacementController,
  type PlacementOptions,
  SlotAttributePropagationController,
  TriggerPressController,
} from '@adobe/spectrum-wc-core/controllers.js';
import { SpectrumElement } from '@adobe/spectrum-wc-core/element.js';
import { SizedMixin } from '@adobe/spectrum-wc-core/mixins.js';
import {
  deepContains,
  getActiveElement,
  isDebug,
  physicalSide,
  registerDismissible,
  resolveTrigger,
  runAfterTransition,
  unregisterDismissible,
  validateAllowedChildren,
  validateEnum,
  warnIf,
} from '@adobe/spectrum-wc-core/utils.js';

import { isMenuActivationKey } from '../menu-item/MenuItem.base.js';
import { MENU_SECTION_SLOTCHANGE_EVENT } from '../menu-section/MenuSection.base.js';
import {
  MENU_ALLOWED_CHILDREN,
  MENU_ITEM_TAGS,
  MENU_PLACEMENTS,
  MENU_SECTION_TAG,
  MENU_VALID_SIZES,
  type MenuActivationInput,
  type MenuPlacement,
  type MenuSelectionKind,
  type MenuSize,
} from './Menu.types.js';

// Element-reference IDL, Baseline but not yet in every TypeScript DOM lib.
interface ARIAControlsElements {
  ariaControlsElements?: readonly Element[] | null;
}

// `aria-labelledby` as an element reference, so the shadow-internal
// `role="menu"` surface can be named by a trigger in another tree root
// (an IDREF cannot cross that boundary).
interface ARIALabelledByElements {
  ariaLabelledByElements?: readonly Element[] | null;
}

const DOCS_URL =
  'https://spectrum-web-components.adobe.com/?path=/docs/components-menu--docs';

// Read off the attribute, not a `disabled` property: rows stay in the roving
// set via `aria-disabled`, and the menu never requires the row class to be
// loaded to read one.
const isRowDisabled = (row: HTMLElement): boolean =>
  row.getAttribute('aria-disabled') === 'true';

/**
 * Classifies a menu row by its selection role (`menuitem`, `menuitemcheckbox`,
 * or `menuitemradio`), with pre-upgrade tag fallbacks so plain command and
 * link rows share one kind and never trigger a mixed-selection warning.
 *
 * @internal Shared by `MenuBase` and `MenuSectionBase`.
 */
export const selectionKindForRow = (row: HTMLElement): MenuSelectionKind => {
  const role = row.getAttribute('role');
  if (role === 'menuitemcheckbox' || role === 'menuitemradio') {
    return role;
  }
  if (role === 'menuitem') {
    return 'menuitem';
  }
  if (row.localName === 'swc-menu-item-checkbox') {
    return 'menuitemcheckbox';
  }
  if (row.localName === 'swc-menu-item-radio') {
    return 'menuitemradio';
  }
  return 'menuitem';
};

/**
 * Warns in dev mode when a container mixes incompatible menu item selection
 * kinds (`menuitem`, `menuitemcheckbox`, `menuitemradio`). Shared by
 * `MenuBase` and `MenuSectionBase`.
 *
 * @internal Shared by `MenuBase` and `MenuSectionBase`.
 */
export const warnIfMixedSelection = (
  host: HTMLElement,
  rows: readonly HTMLElement[],
  docsUrl: string
): void => {
  if (!isDebug()) {
    return;
  }
  const selectionKinds = new Set(rows.map((el) => selectionKindForRow(el)));
  warnIf(
    host,
    selectionKinds.size > 1,
    `<${host.localName}> contains mixed menu item selection types (${[...selectionKinds].join(', ')}). Group different selection types in separate <swc-menu-section> elements.`,
    docsUrl,
    { level: 'low' }
  );
};

/**
 * Decides whether activating `row` via `input` should close the owning menu.
 * Enter always closes; Space keeps selectable rows open; pointer clicks keep
 * checkbox rows open and close command and radio rows.
 *
 * @internal Shared across menu row activation paths.
 */
export const shouldCloseOnActivate = (
  row: HTMLElement,
  input: MenuActivationInput
): boolean => {
  const kind = selectionKindForRow(row);
  if (kind === 'menuitemcheckbox') {
    return input === 'enter';
  }
  if (kind === 'menuitemradio') {
    return input !== 'space';
  }
  return true;
};

const MENU_SIZE_TARGET_SELECTOR = [...MENU_ITEM_TAGS, MENU_SECTION_TAG].join(
  ', '
);
const MENU_DIRECT_ITEM_SCOPE_SELECTOR = MENU_ITEM_TAGS.map(
  (tag) => `:scope > ${tag}`
).join(', ');
const MENU_ITEM_SCOPE_SELECTOR = MENU_ITEM_TAGS.flatMap((tag) => [
  `:scope > ${tag}`,
  `:scope > ${MENU_SECTION_TAG} > ${tag}`,
]).join(', ');

const isSectionHidden = (section: HTMLElement): boolean => {
  if (section.hidden || section.inert) {
    return true;
  }
  const style = getComputedStyle(section);
  return style.display === 'none' || style.visibility === 'hidden';
};

// Checks host-level visibility for delegating rows: a shadow-internal
// `focusElement` (such as `<a role="menuitem">`) keeps `display: block` even
// when its shadow host is hidden or inert, which would otherwise fool
// `FocusgroupNavigationController`'s eligibility check.
const isRowHostHidden = (row: HTMLElement): boolean => {
  if (row.hidden || row.inert || row.closest('[hidden], [inert]') !== null) {
    return true;
  }
  const style = getComputedStyle(row);
  return style.display === 'none' || style.visibility === 'hidden';
};

/**
 * How long typed characters keep accumulating into one typeahead search. Long
 * enough to type a word at speed, short enough that a pause starts over.
 */
const TYPEAHEAD_TIMEOUT_MS = 500;

/**
 * Whether a press is a printable character, which APG routes to typeahead
 * rather than to navigation. `event.key` holds the character itself for
 * printable keys and a name like `ArrowDown` for the rest, so a single code
 * unit is the test. A modified press belongs to the app, and Space activates
 * the row rather than searching.
 */
const isTypeaheadKey = (event: KeyboardEvent): boolean =>
  event.key.length === 1 &&
  event.key !== ' ' &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey;

/**
 * Base class for the menu host. Implements the
 * {@link https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/ | menu button}
 * pattern: an externally-referenced trigger (`for`/`triggerElement`) opens a
 * `PlacementController`-anchored surface containing a `role="menu"` list.
 * The shadow-internal surface is a native `popover="auto"` element, so
 * Escape and outside clicks close it via the platform's own light-dismiss.
 *
 * @slot - `swc-menu-item`, `swc-menu-section`, and `swc-menu-separator` elements.
 *
 * @fires swc-open - Dispatched when the menu begins opening.
 * @fires swc-after-open - Dispatched after the open transition completes.
 * @fires swc-close - Dispatched when the menu begins closing.
 * @fires swc-after-close - Dispatched after the close transition completes.
 */
export abstract class MenuBase extends SizedMixin(SpectrumElement, {
  validSizes: MENU_VALID_SIZES,
}) {
  /**
   * The size of the menu.
   *
   * @default m
   */
  declare public size: MenuSize;

  // ──────────────────
  //     SHARED API
  // ──────────────────

  /**
   * The `id` of the trigger element in the same document tree root.
   */
  @property({ attribute: 'for', type: String })
  public for: string | undefined;

  /**
   * Explicit trigger element reference; overrides `for` when set. Use when
   * `getElementById` cannot reach the trigger, such as across a shadow
   * boundary.
   *
   * @default null
   */
  @property({ attribute: false })
  public triggerElement: HTMLElement | null = null;

  /**
   * Where the anchored surface opens relative to the trigger, and its
   * cross-axis alignment against it.
   *
   * @default 'bottom-start'
   */
  @property({ type: String, reflect: true })
  public placement: MenuPlacement = 'bottom-start';

  /**
   * Whether the surface may reposition to the opposite side when the
   * requested direction does not fit within the viewport.
   *
   * @default true
   */
  @property({ type: Boolean, attribute: 'should-flip' })
  public shouldFlip: boolean = true;

  /**
   * Whether the menu is open.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public open: boolean = false;

  // ──────────────────────
  //     IMPLEMENTATION
  // ──────────────────────

  private readonly placementController = new PlacementController(this);

  // AT-facing element wired with aria-controls/aria-expanded/aria-haspopup;
  // tracked so a previously-wired trigger can be cleaned up on change.
  private _interactiveElement: (HTMLElement & ARIAControlsElements) | null =
    null;

  /** The trigger element currently carrying the click-to-toggle listeners. */
  private _trigger: HTMLElement | null = null;

  // Click-to-toggle on the resolved trigger, without the surface reopening on
  // the same click that light-dismissed it (see the controller's own doc for
  // why that needs dedicated gesture tracking, not just a naive toggle).
  private readonly _pressGuard = new TriggerPressController(this);

  // The element PlacementController positions. Null in the base class; the
  // SWC rendering layer overrides this once the shadow surface exists.
  protected get surfaceElement(): HTMLElement | null {
    return null;
  }

  // Maps each roving focus target (such as a delegating row's shadow-internal
  // `focusElement`) back to its slotted row host element. Rebuilt on
  // `getMenuItems()`.
  private readonly _itemHosts = new WeakMap<HTMLElement, HTMLElement>();

  // Roving-tabindex/arrow-key navigation. `wrap: true` overrides the
  // controller's toolbar-oriented default to match menu-button convention.
  private readonly focusNavigation = new FocusgroupNavigationController(this, {
    direction: 'vertical',
    wrap: true,
    getItems: () => this.getMenuItems(),
    getTypeaheadLabel: (row) => this.rowLabelText(row),
  });

  // Suppresses the open/close effect in updated() when `open` is being
  // synced from a native beforetoggle reaction rather than driving one.
  private _syncingOpen = false;

  // Set at the end of every updated() call; suppresses only the phantom
  // event dispatch and initial focus-steal on the very first render.
  private _hasCompletedFirstUpdate = false;

  // Cancels the pending `_afterTransition` run armed by the last open/close
  // cycle, matching `Popover.base.ts`'s own field of the same name.
  private _cancelAfterTransition?: () => void;

  // The menu owns its rows' size, the way `swc-accordion` owns its items'.
  // Authoring it per row would let one menu render mismatched rows, and
  // `menu.mdx` tells consumers to set it once on the menu. Writing the
  // attribute rather than the property means it lands whether or not the row
  // class has upgraded yet, the same reason `isRowDisabled` reads an
  // attribute. Propagating `resolvedSize` rather than `size` keeps an invalid
  // menu size from being copied onto every row, where it would warn again and
  // blame the rows for a mistake made on the menu.
  private readonly _sizePropagation = new SlotAttributePropagationController(
    this,
    {
      attribute: 'size',
      getValue: () => this.resolvedSize,
      selector: MENU_SIZE_TARGET_SELECTOR,
    }
  );

  private hostForItem(item: HTMLElement): HTMLElement {
    return this._itemHosts.get(item) ?? item;
  }

  // Typeahead matches the row's name, which lives in its `label` slot.
  // Duck-typed like `isRowDisabled`, so the menu never requires the row class.
  private rowLabelText(row: HTMLElement): string {
    const { labelText } = this.hostForItem(row) as { labelText?: unknown };
    return typeof labelText === 'string' ? labelText : '';
  }

  // Direct menu rows and rows inside visible direct `swc-menu-section`
  // children, returned in document order. Hidden sections are filtered once
  // per section per call before mapping to delegated `focusElement` targets.
  private getMenuItems(): HTMLElement[] {
    const hiddenSections = new Map<HTMLElement, boolean>();
    const items: HTMLElement[] = [];
    for (const row of this.querySelectorAll<HTMLElement>(
      MENU_ITEM_SCOPE_SELECTOR
    )) {
      const parent = row.parentElement;
      if (parent?.localName === MENU_SECTION_TAG) {
        let sectionHidden = hiddenSections.get(parent);
        if (sectionHidden === undefined) {
          sectionHidden = isSectionHidden(parent);
          hiddenSections.set(parent, sectionHidden);
        }
        if (sectionHidden) {
          if ('focusElement' in row) {
            const target = (row as { focusElement?: HTMLElement | null })
              .focusElement;
            if (target && target.tabIndex === 0) {
              target.setAttribute('tabindex', '-1');
            }
          }
          continue;
        }
      }
      if (row.localName.includes('-') && !row.matches(':defined')) {
        continue;
      }
      if ('focusElement' in row) {
        const target = (row as { focusElement?: HTMLElement | null })
          .focusElement;
        if (isRowHostHidden(row)) {
          // Demote excluded delegated targets (including native anchors whose
          // default tabIndex is 0) so revealing the host cannot leave two tab
          // stops.
          if (target && target.tabIndex === 0) {
            target.setAttribute('tabindex', '-1');
          }
          continue;
        }
        if (target) {
          this._itemHosts.set(target, row);
          items.push(target);
        }
      } else {
        this._itemHosts.set(row, row);
        items.push(row);
      }
    }
    return items;
  }

  // `deepContains` crosses shadow boundaries, so focus inside a slotted
  // item's own shadow tree still counts as "inside the menu".
  private isFocusWithin(): boolean {
    return deepContains(this, getActiveElement());
  }

  // The roving-tabindex row the event passed through, so keyboard and
  // pointer activation agree on what counts as a row.
  private menuItemFromEvent(event: Event): HTMLElement | null {
    const items = new Set(this.getMenuItems());
    const row = event
      .composedPath()
      .find((node) => items.has(node as HTMLElement));
    return (row as HTMLElement) ?? null;
  }

  // Closes the menu on Tab and claims Enter and Space without acting on them:
  // the row turns those into a click on keydown, and that click is what closes
  // the menu. Escape is native.
  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (!this.open) {
      return;
    }
    // Any key hands control back to the keyboard, so the row the pointer
    // focused may show its ring again. Before the checks below, because a key
    // that this menu does not handle still ends the pointer's turn.
    this.clearPointerFocus();
    const item = this.menuItemFromEvent(event);
    if (!item) {
      return;
    }
    if (event.key === 'Tab') {
      // APG: Tab moves focus out of the menu and closes it, rather than moving
      // between rows. Closed through `_hide()` rather than by assigning `open`,
      // because that update is asynchronous and the browser would move focus
      // out of the row before the menu got out of the way. `_hide()` reconciles
      // synchronously through `_onBeforeToggle`, which restores focus to the
      // trigger, so the default action this deliberately does not prevent
      // carries on from there.
      this._hide();
      return;
    }
    if (isMenuActivationKey(event)) {
      const disabled = isRowDisabled(item);
      // Claim the key only. Command and selectable rows activate on this same
      // keydown and close the menu through their own click, so keyboard and
      // pointer share one path: activate, then close. For enabled native links,
      // Enter uses native anchor activation and must not be prevented; Space
      // still prevents page scroll.
      if (item.localName !== 'a' || disabled || event.key === ' ') {
        event.preventDefault();
      }
      if (event.repeat || disabled) {
        return;
      }
      this._activationInput = event.key === 'Enter' ? 'enter' : 'space';
      // Macrotask, not microtask: on trusted input the browser drains
      // microtasks between event listeners, which would clear this before
      // `MenuItemBase.handleKeyDown` dispatches its synchronous click.
      clearTimeout(this._activationInputTimer);
      this._activationInputTimer = setTimeout(() => {
        this._activationInput = null;
      });
      // Always arm the held-key guard for enabled activation keys, even on
      // Space: if a consumer `change` handler closes the menu, focus returns
      // to the trigger and the trailing keyup must not reopen the menu.
      this._activationKeyHeld = true;
      this._activationKey = event.key;
      document.addEventListener('keyup', this.releaseActivationKey, {
        capture: true,
      });
      window.addEventListener('blur', this.releaseActivationKeyNow);
      return;
    }
    if (isTypeaheadKey(event)) {
      this.typeahead(event.key);
    }
  };

  // APG's optional printable-character support: typing moves focus to the row
  // whose label starts with what was typed. Buffered, so quick typing matches a
  // prefix rather than restarting at every letter, and the buffer expires so the
  // next search starts clean.
  private _typeaheadPrefix = '';

  private _typeaheadTimer?: ReturnType<typeof setTimeout>;

  private typeahead(character: string): void {
    this._typeaheadPrefix += character;
    clearTimeout(this._typeaheadTimer);
    this._typeaheadTimer = setTimeout(() => {
      this._typeaheadPrefix = '';
    }, TYPEAHEAD_TIMEOUT_MS);
    // Hiding or revealing a row or section fires no slotchange, so the cached
    // rows can be stale by now.
    this.focusNavigation.refresh();
    // Disabled rows are skipped during the search, not after it, so one never
    // blocks a later row answering to the same prefix. React Spectrum resolves
    // typeahead the same way. Arrow keys still reach disabled rows; they do not
    // come through here.
    const match = this.focusNavigation.findItemByTextPrefix(
      this._typeaheadPrefix,
      (row) => !isRowDisabled(row)
    );
    // Nothing reachable matched, so focus stays where it is, per APG.
    if (!match) {
      return;
    }
    this.focusNavigation.setActiveItem(match);
    this.focusRowInSurface(match);
  }

  private clearTypeahead(): void {
    clearTimeout(this._typeaheadTimer);
    this._typeaheadPrefix = '';
  }

  // True from the keydown that chose a row until that key comes back up. See
  // `handleKeyDown` for why the trigger has to ignore the rest of that press.
  private _activationKeyHeld = false;

  private _releaseTimer?: ReturnType<typeof setTimeout>;

  // The key that armed the guard, so releasing an unrelated one cannot disarm
  // it while the activating key is still down.
  private _activationKey: string | null = null;

  private stopWatchingActivationKey(): void {
    this._activationKey = null;
    document.removeEventListener('keyup', this.releaseActivationKey, {
      capture: true,
    });
    window.removeEventListener('blur', this.releaseActivationKeyNow);
  }

  private readonly releaseActivationKey = (event: KeyboardEvent): void => {
    if (event.key !== this._activationKey) {
      return;
    }
    this.stopWatchingActivationKey();
    // Not cleared on the keyup itself. A button activates Space on its keyup,
    // and this capture-phase listener runs before that: clearing here would
    // let the click the keyup produces reopen the menu, which is the very
    // thing being guarded against. The timer clears it once the key's own
    // default action has run. Enter needs no such wait, but shares the path.
    this._releaseTimer = setTimeout(() => {
      this._activationKeyHeld = false;
    });
  };

  // The matching keyup can never arrive once the window loses focus mid-press,
  // which a row action opening a dialog or another window does. Without this
  // the guard stays armed and the trigger ignores every later press and click.
  private readonly releaseActivationKeyNow = (): void => {
    this.stopWatchingActivationKey();
    clearTimeout(this._releaseTimer);
    this._activationKeyHeld = false;
  };

  // Focus follows the pointer, the way it does in 1st-gen and in the native
  // menus this pattern imitates. Opening moves focus to the first row, so
  // without this a keyboard-opened menu keeps its focus ring on row one while
  // the pointer hovers another, showing two rows as active at once; arrow keys
  // would then resume from the row the user stopped looking at.
  //
  // Driven by `pointermove`, not `pointerover`. `pointerover` also fires for a
  // row that arrives under a cursor which never moved, so a menu opened by
  // keyboard with the mouse resting over it would start focused under the
  // cursor and Enter would choose that row instead of the first. Movement is
  // the thing that means the pointer, rather than the keyboard, is in use, and
  // a still cursor produces none.
  //
  // Fires repeatedly across a row, hence the guards against repeating work.
  private readonly handleItemPointerMove = (event: PointerEvent): void => {
    if (!this.open) {
      return;
    }
    const item = this.menuItemFromEvent(event);
    if (!item) {
      return;
    }
    // Marked before the focus check, not after it. Opening focuses the first
    // row, so hovering that row has nothing to move and would otherwise leave
    // it unmarked and unhighlighted: the pointer is on it either way. Skipped
    // when it is already the marked row, because this runs on every movement
    // and the attribute reflects to a reactive property.
    const host = this.hostForItem(item);
    if (this._pointerFocusedItem !== host) {
      this.setPointerFocus(item);
    }
    if (item === getActiveElement()) {
      return;
    }
    this.focusNavigation.setActiveItem(item);
    // `preventScroll`: the surface must not scroll out from under the pointer.
    item.focus({ preventScroll: true });
  };

  // The row host whose focus ring is suppressed because the pointer, not the
  // keyboard, put focus there. Tracked so it can be cleared again; reading it
  // back off the DOM would miss a row that has since been removed.
  private _pointerFocusedItem: HTMLElement | null = null;

  // Marks the row host the pointer focused. The flag lives on the row host
  // because the ring is drawn inside its shadow tree, where this menu's own
  // state is not reachable from CSS.
  private setPointerFocus(item: HTMLElement): void {
    this.clearPointerFocus();
    const host = this.hostForItem(item);
    host.toggleAttribute('pointer-focus', true);
    this._pointerFocusedItem = host;
  }

  private clearPointerFocus(): void {
    this._pointerFocusedItem?.removeAttribute('pointer-focus');
    this._pointerFocusedItem = null;
  }

  // Tracks the keyboard key that triggered the synchronous synthetic click on
  // a row, so `handleItemActivate` can distinguish Enter, Space, and pointer
  // clicks through one `shouldCloseOnActivate` policy.
  private _activationInput: 'enter' | 'space' | null = null;

  private _activationInputTimer?: ReturnType<typeof setTimeout>;

  private clearActivationInput(): void {
    clearTimeout(this._activationInputTimer);
    this._activationInput = null;
  }

  private readonly handleItemActivate = (event: MouseEvent): void => {
    if (!this.open) {
      return;
    }
    const item = this.menuItemFromEvent(event);
    const input: MenuActivationInput = this._activationInput ?? 'pointer';
    this.clearActivationInput();
    if (!item || isRowDisabled(item)) {
      return;
    }
    if (!shouldCloseOnActivate(item, input)) {
      return;
    }
    this.open = false;
  };

  // The last row focused while the menu is open. Hiding, removing, or moving
  // the focused row drops focus to the body, sometimes before the observer or
  // slotchange handler runs, so `document.activeElement` alone can't say which
  // row lost it.
  private _focusedRow: HTMLElement | null = null;

  // Monotonic token invalidating any deferred focus repair awaiting newly
  // slotted rows that have not finished their first render yet.
  private _focusRepairGeneration = 0;

  private _rowVisibilityObserver?: MutationObserver;

  private readonly handleFocusIn = (event: FocusEvent): void => {
    if (!this.open) {
      return;
    }
    const item = this.menuItemFromEvent(event);
    if (item) {
      this._focusedRow = item;
      ++this._focusRepairGeneration;
    }
  };

  private readonly handleFocusOut = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && !deepContains(this, next)) {
      this._focusedRow = null;
      ++this._focusRepairGeneration;
    }
  };

  private isFocusLost(): boolean {
    const active = getActiveElement();
    return (
      active === null ||
      active === document.body ||
      active === document.documentElement
    );
  }

  // Makes the first matching row the roving tab stop. `setActiveItem()` rejects
  // hidden rows, so a hidden match never blocks a later visible one.
  private pickActiveRow(
    predicate: (row: HTMLElement) => boolean,
    rows: readonly HTMLElement[]
  ): HTMLElement | null {
    for (const row of rows) {
      if (predicate(row) && this.focusNavigation.setActiveItem(row)) {
        return row;
      }
    }
    return null;
  }

  // `preventScroll` keeps the outer page from jumping; only the menu surface
  // scrolls.
  private focusRowInSurface(row: HTMLElement): void {
    row.focus({ preventScroll: true });
    this.scrollRowIntoSurface(row);
  }

  // Visible candidate rows that are not yet in `getMenuItems()` because they
  // have not upgraded or their delegated `focusElement` has not rendered yet.
  private getPendingRows(): HTMLElement[] {
    const pending: HTMLElement[] = [];
    for (const row of this.querySelectorAll<HTMLElement>(
      MENU_ITEM_SCOPE_SELECTOR
    )) {
      const parent = row.parentElement;
      if (parent?.localName === MENU_SECTION_TAG && isSectionHidden(parent)) {
        continue;
      }
      if (isRowHostHidden(row)) {
        continue;
      }
      const undefinedCustomElement =
        row.localName.includes('-') && !row.matches(':defined');
      const unrenderedDelegatingRow =
        'focusElement' in row &&
        !(row as { focusElement?: HTMLElement | null }).focusElement;
      if (undefinedCustomElement || unrenderedDelegatingRow) {
        pending.push(row);
      }
    }
    return pending;
  }

  private repairFocusOrClose(
    rows: readonly HTMLElement[],
    options: {
      preferred?: HTMLElement | null;
      lostRow?: HTMLElement | null;
    } = {}
  ): void {
    const { preferred = null, lostRow = null } = options;
    const nextRow =
      (preferred && this.focusNavigation.setActiveItem(preferred)
        ? preferred
        : null) ??
      this.pickActiveRow((row) => !isRowDisabled(row), rows) ??
      this.pickActiveRow(() => true, rows) ??
      this.focusNavigation.getActiveItem();
    if (nextRow) {
      this.focusRowInSurface(nextRow);
      return;
    }
    const pending = this.getPendingRows();
    if (pending.length > 0) {
      const generation = ++this._focusRepairGeneration;
      const waits = pending.map((row) => {
        const updateComplete = (row as { updateComplete?: unknown })
          .updateComplete;
        if (
          updateComplete &&
          typeof (updateComplete as PromiseLike<unknown>).then === 'function'
        ) {
          return updateComplete as PromiseLike<unknown>;
        }
        return Promise.resolve();
      });
      void Promise.allSettled(waits).then(() => {
        if (
          generation !== this._focusRepairGeneration ||
          !this.open ||
          !this.isConnected ||
          (!this.isFocusLost() && getActiveElement() !== lostRow)
        ) {
          return;
        }
        this.focusNavigation.refresh();
        const currentRows = this.getMenuItems();
        const resolvedRow =
          this.pickActiveRow((row) => !isRowDisabled(row), currentRows) ??
          this.pickActiveRow(() => true, currentRows) ??
          this.focusNavigation.getActiveItem();
        if (resolvedRow) {
          this.focusRowInSurface(resolvedRow);
        } else {
          this._hide();
          this._interactiveElement?.focus({ preventScroll: true });
        }
      });
      return;
    }
    // No eligible rows remain; close and return focus to the trigger so focus
    // is not stranded on document.body.
    this._hide();
    this._interactiveElement?.focus({ preventScroll: true });
  }

  // Hiding a row or section fires no slotchange. Watching the subtree also
  // covers rows and sections added while the menu is open.
  private observeRowVisibility(): void {
    this._rowVisibilityObserver ??= new MutationObserver(
      this.handleRowVisibilityChange
    );
    this._rowVisibilityObserver.observe(this, {
      subtree: true,
      attributes: true,
      attributeFilter: ['hidden', 'inert', 'style', 'class'],
    });
  }

  private stopObservingRowVisibility(): void {
    this._rowVisibilityObserver?.disconnect();
    this._focusedRow = null;
    ++this._focusRepairGeneration;
  }

  // Moves focus off a row (or section) that was hidden while focused: to the
  // nearest enabled row after it, then before it, then to a disabled row. With
  // no row left, the menu closes and focus returns to the trigger.
  private readonly handleRowVisibilityChange = (): void => {
    const hiddenRow = this._focusedRow;
    if (
      !this.open ||
      !hiddenRow ||
      (getActiveElement() !== hiddenRow && !this.isFocusLost())
    ) {
      return;
    }
    this.focusNavigation.refresh();
    if (this.focusNavigation.setActiveItem(hiddenRow)) {
      return;
    }
    const before: HTMLElement[] = [];
    const after: HTMLElement[] = [];
    const hiddenHost = this.hostForItem(hiddenRow);
    for (const row of this.getMenuItems()) {
      const follows =
        hiddenHost.compareDocumentPosition(this.hostForItem(row)) &
        Node.DOCUMENT_POSITION_FOLLOWING;
      if (follows) {
        after.push(row);
      } else {
        before.unshift(row);
      }
    }
    this._focusedRow = null;
    this.repairFocusOrClose([...after, ...before], { lostRow: hiddenRow });
  };

  private refreshNavigationAndRepairFocus(): void {
    const trackedRow = this._focusedRow;
    const needsFocusRepair =
      this.open && trackedRow !== null && this.isFocusLost();
    this.focusNavigation.refresh();
    if (!needsFocusRepair) {
      return;
    }
    this._focusedRow = null;
    this.repairFocusOrClose(this.getMenuItems(), { preferred: trackedRow });
  }

  private readonly handleSectionSlotChange = (event: Event): void => {
    event.stopPropagation();
    this.refreshNavigationAndRepairFocus();
  };

  // Wired once for the connected lifetime; the handlers no-op when closed.
  public override connectedCallback(): void {
    super.connectedCallback();
    this.addEventListener('click', this.handleItemActivate);
    this.addEventListener('focusin', this.handleFocusIn);
    this.addEventListener('focusout', this.handleFocusOut);
    this.addEventListener('pointermove', this.handleItemPointerMove);
    this.addEventListener(
      MENU_SECTION_SLOTCHANGE_EVENT,
      this.handleSectionSlotChange
    );
  }

  // Clears aria-controls/expanded/haspopup from a previously-wired trigger.
  private clearTriggerAria(): void {
    if (!this._interactiveElement) {
      return;
    }
    const stale = this._interactiveElement;
    stale.ariaControlsElements = (stale.ariaControlsElements ?? []).filter(
      (el) => el !== this
    );
    stale.removeAttribute('aria-expanded');
    stale.removeAttribute('aria-haspopup');
    this._interactiveElement = null;
    this.labelSurfaceByTrigger(null);
  }

  // `swc-menu` has no `label`, so the menu-button pattern names the surface
  // after its button. Element reference, not an IDREF, to cross the shadow
  // boundary; the outer trigger, since `interactiveElement` sits in a
  // sibling shadow tree and gets dropped. Playwright cannot see IDL-only
  // references, so tests assert the wiring, not the name.
  private labelSurfaceByTrigger(trigger: HTMLElement | null): void {
    const surface = this.surfaceElement as
      | (HTMLElement & ARIALabelledByElements)
      | null;
    if (!surface) {
      return;
    }
    surface.ariaLabelledByElements = trigger ? [trigger] : null;
  }

  // Resolves for/triggerElement, wires ARIA, and keeps the click listener in
  // sync; called on every relevant property change, not just once.
  private wireTrigger(): void {
    const { trigger, interactiveElement } = resolveTrigger(this, {
      for: this.for,
      triggerElement: this.triggerElement,
    });

    warnIf(
      this,
      !trigger && Boolean(this.for),
      `<${this.localName}> for="${this.for}" did not resolve to an element in the current tree root. Check that the referenced id exists in the same document tree root.`,
      DOCS_URL,
      { level: 'high' }
    );

    const target = interactiveElement as
      | (HTMLElement & ARIAControlsElements)
      | null;
    if (this._interactiveElement && this._interactiveElement !== target) {
      this.clearTriggerAria();
    }
    this._interactiveElement = target;
    if (target) {
      target.ariaControlsElements = [this];
      target.setAttribute('aria-expanded', String(this.open));
      target.setAttribute('aria-haspopup', 'menu');
    }
    // The outer trigger, not `target`: `resolveTrigger` resolves `target` to
    // the AT-facing inner element, which for a shadow-rendered trigger like
    // `swc-button` is its internal `<button>`. That node holds only a slot,
    // so its text is empty; the name lives on the host's light DOM.
    this.labelSurfaceByTrigger(trigger);

    // `attach` is a no-op for an unchanged trigger.
    this._pressGuard.attach(trigger, {
      onToggle: () => {
        // The rest of the press that just chose a row belongs to that press,
        // not to the trigger it lands on once focus is restored.
        if (this._activationKeyHeld) {
          return;
        }
        this.open = !this.open;
      },
    });
    this._trigger = trigger;
  }

  // Row focused on open that still needs a scroll check once placement writes
  // `--swc-placement-available-height` and constrains the surface's block size.
  private _pendingInitialScrollRow: HTMLElement | null = null;

  private startPlacement(): void {
    const surface = this.surfaceElement;
    if (!this._trigger || !surface) {
      return;
    }
    const options: PlacementOptions = {
      placement: this.placement,
      shouldFlip: this.shouldFlip,
      // Fixed trigger-to-surface gap, not consumer-tunable (see the plan's
      // Q20). 8px matches spectrum-css's own
      // --spectrum-actionmenu-button-to-menu-gap (= --spectrum-spacing-100).
      offset: 8,
      onPlacementChange: (resolvedPlacement) => {
        this.setAttribute('actual-placement', physicalSide(resolvedPlacement));
        if (this._pendingInitialScrollRow) {
          const row = this._pendingInitialScrollRow;
          this._pendingInitialScrollRow = null;
          this.scrollRowIntoSurface(row);
        }
      },
    };
    this.placementController.start(this._trigger, surface, options);
  }

  // Each event is its own literal `new CustomEvent(...)` call, not a shared
  // helper, so the custom-elements-manifest analyzer can statically detect it.
  private _dispatchOpen(): void {
    this.dispatchEvent(
      new CustomEvent('swc-open', { bubbles: true, composed: true })
    );
    // No fallback timer on open: nothing is gated on `swc-after-open`, so a
    // delayed (janky) `transitionend` must not be pre-empted by the timer
    // (matches `Popover.base.ts`'s own `_dispatchOpen`).
    this._afterTransition(() => {
      this.dispatchEvent(
        new CustomEvent('swc-after-open', { bubbles: true, composed: true })
      );
    }, false);
  }

  private _dispatchClose(): void {
    this.dispatchEvent(
      new CustomEvent('swc-close', { bubbles: true, composed: true })
    );
    this._afterTransition(() => {
      this.dispatchEvent(
        new CustomEvent('swc-after-close', { bubbles: true, composed: true })
      );
      this._stopPositioningWhenClosed();
    });
  }

  // Each call supersedes the last, so a rapid close-then-reopen never fires
  // a stale `swc-after-close`. `fallback` arms the allow-discrete timer,
  // which the close path needs to guarantee teardown.
  private _afterTransition(callback: () => void, fallback = true): void {
    this._cancelAfterTransition?.();
    const element = this.surfaceElement;
    if (!element) {
      callback();
      return;
    }
    this._cancelAfterTransition = runAfterTransition(
      element,
      () => {
        this._cancelAfterTransition = undefined;
        callback();
      },
      { fallback }
    );
  }

  // Clearing the position or `actual-placement` mid-fade would snap the
  // surface, so this waits for the exit and bails if a reopen beat it.
  private _stopPositioningWhenClosed(): void {
    if (this.open) {
      return;
    }
    this.placementController.stop();
    this.placementController.clearStyles();
    this.removeAttribute('actual-placement');
  }

  /**
   * Validates that only allowed menu elements are slotted this phase, and warns
   * in dev mode when different item selection kinds are mixed as direct
   * siblings without `<swc-menu-section>`. Wire this to the default `<slot>`'s
   * `slotchange` event in the SWC render().
   */
  protected handleDefaultSlotChange(event: Event): void {
    validateAllowedChildren(
      this,
      event.target as HTMLSlotElement,
      MENU_ALLOWED_CHILDREN,
      'default',
      DOCS_URL
    );
    warnIfMixedSelection(
      this,
      Array.from(
        this.querySelectorAll<HTMLElement>(MENU_DIRECT_ITEM_SCOPE_SELECTOR)
      ),
      DOCS_URL
    );
    this.refreshNavigationAndRepairFocus();
    this._sizePropagation.propagate();
  }

  // Scrolls `row` into view within the menu's own scrollport without scrolling
  // the outer document (unlike `scrollIntoView()`). Needed when opening a long
  // menu focuses a checked item below the fold with `focus({ preventScroll })`.
  private scrollRowIntoSurface(row: HTMLElement): void {
    const surface = this.surfaceElement;
    if (!surface || surface.scrollHeight <= surface.clientHeight) {
      return;
    }
    const surfaceRect = surface.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    if (rowRect.top < surfaceRect.top) {
      surface.scrollTop -= surfaceRect.top - rowRect.top;
    } else if (rowRect.bottom > surfaceRect.bottom) {
      surface.scrollTop += rowRect.bottom - surfaceRect.bottom;
    }
  }

  // Enters the top layer; the rest of the open side effects only run once
  // that actually succeeds.
  private _show(): void {
    const surface = this.surfaceElement;
    if (!surface) {
      return;
    }
    let shown = surface.matches(':popover-open');
    if (!shown) {
      try {
        surface.showPopover();
        shown = true;
      } catch {
        shown = false;
      }
    }
    if (!shown) {
      return;
    }
    if (this._hasCompletedFirstUpdate) {
      this._dispatchOpen();
    }
    registerDismissible(this);
    document.addEventListener('keydown', this.handleKeyDown, {
      capture: true,
    });
    this.startPlacement();
    this.observeRowVisibility();
    // Without a trigger the surface never gets `actual-placement` and stays
    // invisible (menu.css gates opacity on it); don't focus into that.
    if (this._hasCompletedFirstUpdate && this._trigger) {
      // Prefer the first eligible enabled checked row when one exists (matching
      // React Spectrum's selectable menu behavior), otherwise fall back to the
      // first eligible enabled row, or the first eligible row when every row is
      // disabled. Checking `setActiveItem()` per candidate skips hidden rows so
      // a hidden checked row cannot defeat a later visible checked row.
      this.focusNavigation.refresh();
      const rows = this.getMenuItems();
      const active =
        this.pickActiveRow(
          (row) =>
            !isRowDisabled(row) && row.getAttribute('aria-checked') === 'true',
          rows
        ) ??
        this.pickActiveRow((row) => !isRowDisabled(row), rows) ??
        this.pickActiveRow(() => true, rows) ??
        this.focusNavigation.getActiveItem();
      if (active) {
        this._pendingInitialScrollRow = active;
        // Deferred past the click handler, which would otherwise refocus the
        // trigger. `preventScroll` keeps the outer page from jumping; scroll
        // only the menu surface itself so a checked item below the fold is
        // visible when focused, and re-run once placement settles.
        queueMicrotask(() => {
          this.focusRowInSurface(active);
        });
      }
    }
  }

  // Only asks the surface to leave the top layer; the close side effects
  // run from `_onBeforeToggle` so teardown lives in one place.
  private _hide(): void {
    const surface = this.surfaceElement;
    if (surface?.matches(':popover-open')) {
      try {
        surface.hidePopover();
      } catch {
        /* already hidden */
      }
    }
  }

  // Sets `open` without re-entering _show()/_hide() for the resulting
  // updated() call, matching Popover.base.ts's own _syncOpen().
  private _syncOpen(value: boolean): void {
    if (this.open === value) {
      return;
    }
    this._syncingOpen = true;
    this.open = value;
  }

  // Single reconciliation point for any close, native or programmatic;
  // bound in the SWC render template's beforetoggle binding.
  protected _onBeforeToggle = (event: ToggleEvent): void => {
    if (event.newState === 'open') {
      return;
    }
    // A trigger press light-dismisses before its own click lands; record
    // that so the trailing click reads as the close, not a reopen. `open` is
    // still true only for a native dismiss, which is what distinguishes it.
    if (this.open) {
      this._pressGuard.noteNativeDismiss();
    }
    const restoreFocusToTrigger = this.isFocusWithin();
    this._syncOpen(false);
    // Freeze where it is for the fade: `stop()` ends `autoUpdate` but leaves
    // `actual-placement` until `_stopPositioningWhenClosed`.
    this.placementController.stop();
    if (this._hasCompletedFirstUpdate) {
      this._dispatchClose();
    } else {
      this._stopPositioningWhenClosed();
    }
    unregisterDismissible(this);
    document.removeEventListener('keydown', this.handleKeyDown, {
      capture: true,
    });
    // Rows outlive the menu being closed, so a flag left on one would suppress
    // the ring on the next open.
    this.clearPointerFocus();
    this.stopObservingRowVisibility();
    this.clearTypeahead();
    this.clearActivationInput();
    this._pendingInitialScrollRow = null;
    if (restoreFocusToTrigger) {
      this._interactiveElement?.focus({ preventScroll: true });
    }
  };

  protected override updated(changedProperties: PropertyValues): void {
    super.updated(changedProperties);

    if (changedProperties.has('placement')) {
      validateEnum(this, {
        prop: 'placement',
        value: this.placement,
        valid: MENU_PLACEMENTS,
        url: DOCS_URL,
      });
    }

    if (
      changedProperties.has('for') ||
      changedProperties.has('triggerElement') ||
      changedProperties.has('open')
    ) {
      this.wireTrigger();
    }

    // Runs on every `open` change, including the first render for a menu
    // that starts open; `_show()`/`_hasCompletedFirstUpdate` gate the
    // phantom event and focus-steal, not this branch itself.
    if (changedProperties.has('open')) {
      if (this._syncingOpen) {
        // Reconciling a native light-dismiss; already in the right state.
        this._syncingOpen = false;
      } else if (this.open) {
        this._show();
      } else {
        this._hide();
      }
    } else if (
      this.open &&
      (changedProperties.has('placement') ||
        changedProperties.has('shouldFlip') ||
        changedProperties.has('for') ||
        changedProperties.has('triggerElement'))
    ) {
      // Re-anchor while open when a positioning input or the trigger changes.
      this.startPlacement();
    }

    this._hasCompletedFirstUpdate = true;
  }

  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.placementController.stop();
    // Else a menu removed mid-transition leaves a timer that outlives it and
    // fires `swc-after-close` from a detached node.
    this._cancelAfterTransition?.();
    this.clearTriggerAria();
    this._trigger = null;
    unregisterDismissible(this);
    document.removeEventListener('keydown', this.handleKeyDown, {
      capture: true,
    });
    this.removeEventListener('click', this.handleItemActivate);
    this.removeEventListener('focusin', this.handleFocusIn);
    this.removeEventListener('focusout', this.handleFocusOut);
    this.stopObservingRowVisibility();
    this.removeEventListener('pointermove', this.handleItemPointerMove);
    this.removeEventListener(
      MENU_SECTION_SLOTCHANGE_EVENT,
      this.handleSectionSlotChange
    );
    this.releaseActivationKeyNow();
    this.clearTypeahead();
    this.clearActivationInput();
    this._pendingInitialScrollRow = null;
  }
}
