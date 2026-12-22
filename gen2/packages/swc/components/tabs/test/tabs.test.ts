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
import { html, render } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';
import {
  fixture,
  getComponent,
  getComponents,
  withWarningSpy,
} from '@swc-test-helpers/dom';
import { expect, waitFor } from 'storybook/test';

import { Tab, TabPanel, Tabs } from '@adobe/spectrum-wc/components/tabs.js';
import { TABS_DIRECTIONS } from '@adobe/spectrum-wc-core/components/tabs/Tabs.types.js';

import '@adobe/spectrum-wc/components/tabs/swc-tabs.js';
import '@adobe/spectrum-wc/components/tabs/swc-tab.js';
import '@adobe/spectrum-wc/components/tabs/swc-tab-panel.js';

import {
  Anatomy,
  DensityVariants,
  Directions,
  meta,
  Overview,
  States,
} from '../stories/tabs.stories.js';

export default {
  ...meta,
  title: 'Tabs/Tests',
  parameters: {
    ...meta.parameters,
    docs: { disable: true, page: null },
  },
  tags: ['!autodocs', 'dev'],
} as Meta;

// ──────────────────────────────────────────────────────────────
// TEST: Defaults
// ──────────────────────────────────────────────────────────────

export const OverviewTest: Story = {
  ...Overview,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('renders with expected default property values', async () => {
      expect(tabs.direction, 'default direction is horizontal').toBe(
        'horizontal'
      );
      expect(tabs.keyboardActivation, 'default keyboard activation').toBe(
        'automatic'
      );
      expect(tabs.density, 'default density is regular').toBe('regular');
      expect(tabs.disabled, 'default disabled is false').toBe(false);
    });

    await step('has selected tab', async () => {
      expect(tabs.selected, 'selected value is set').toBeTruthy();
    });

    await step('exposes role="tablist" on internal element', async () => {
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(tablist, 'tablist element exists in shadow DOM').toBeTruthy();
    });

    await step('shadow root delegates focus to slotted tabs', async () => {
      expect(
        tabs.shadowRoot?.delegatesFocus,
        'delegatesFocus matches migration plan'
      ).toBe(true);
    });

    await step(
      'focusing swc-tabs host moves focus to the selected tab',
      async () => {
        const selectedTab = canvasElement.querySelector(
          `swc-tab[tab-id="${tabs.selected}"]`
        ) as Tab;
        expect(selectedTab, 'selected tab exists').toBeTruthy();

        tabs.focus();
        await tabs.updateComplete;

        const doc = tabs.ownerDocument;
        expect(
          doc.activeElement,
          'host focus delegates to roving tab stop'
        ).toBe(selectedTab);
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Properties / Attributes
// ──────────────────────────────────────────────────────────────

export const DirectionPropertyTest: Story = {
  parameters: { expectedWarnings: ['SWC-ENUM-INVALID'] },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Direction test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('direction reflects to attribute after mutation', async () => {
      tabs.direction = 'vertical';
      await tabs.updateComplete;
      expect(
        tabs.getAttribute('direction'),
        'attribute reflects vertical'
      ).toBe('vertical');

      tabs.direction = 'horizontal';
      await tabs.updateComplete;
      expect(
        tabs.getAttribute('direction'),
        'attribute reflects horizontal'
      ).toBe('horizontal');
    });

    await step(
      'keeps an invalid direction and renders horizontally',
      async () => {
        tabs.direction = 'invalid' as Tabs['direction'];
        await tabs.updateComplete;
        expect(tabs.direction, 'property keeps the value set').toBe('invalid');
        expect(
          tabs.getAttribute('direction'),
          'attribute keeps the value set'
        ).toBe('invalid');

        const tablist = tabs.shadowRoot!.querySelector('[role="tablist"]')!;
        expect(
          tablist.hasAttribute('aria-orientation'),
          'no vertical aria-orientation'
        ).toBe(false);

        const indicator = tabs.shadowRoot!.querySelector(
          '.swc-Tabs-selectionIndicator'
        ) as HTMLElement;
        // The indicator is placed asynchronously after fonts and child tabs
        // settle, so wait for it to have a size. The empty state
        // (`translateX(0px) scaleX(0)`) also contains `translateX`, so the
        // transform alone can't show that placement finished.
        await waitFor(() =>
          expect(
            indicator.getBoundingClientRect().width,
            'selection indicator still renders'
          ).toBeGreaterThan(0)
        );
        expect(
          indicator.getAttribute('style') ?? '',
          'indicator is placed horizontally'
        ).toMatch(/translateX\([^)]*\) scaleX\((?!0\))/);
      }
    );

    await step(
      'resets to horizontal when the attribute is removed',
      async () => {
        tabs.removeAttribute('direction');
        await tabs.updateComplete;
        expect(tabs.direction, 'direction after removal').toBe('horizontal');
      }
    );
  },
};

export const SelectedPropertyTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Selection test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('selected reflects to attribute', async () => {
      expect(tabs.getAttribute('selected'), 'initially "1"').toBe('1');
    });

    await step('changing selected updates tab states', async () => {
      tabs.selected = '2';
      await tabs.updateComplete;

      const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
      const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;

      expect(tab1.selected, 'tab 1 is deselected').toBe(false);
      expect(tab2.selected, 'tab 2 is selected').toBe(true);
      expect(
        tab2.getAttribute('aria-selected'),
        'tab 2 aria-selected is true'
      ).toBe('true');
    });

    await step('selecting nonexistent value clears selection', async () => {
      tabs.selected = 'nonexistent';
      await tabs.updateComplete;
      expect(tabs.selected, 'selected resets to empty').toBe('');
    });
  },
};

export const DensityAndKeyboardActivationTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Density / activation test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('density compact reflects to attribute', async () => {
      tabs.density = 'compact';
      await tabs.updateComplete;
      expect(tabs.getAttribute('density'), 'density attribute').toBe('compact');
    });

    await step(
      'keyboard activation automatic reflects to attribute',
      async () => {
        tabs.keyboardActivation = 'automatic';
        await tabs.updateComplete;
        expect(
          tabs.getAttribute('keyboard-activation'),
          'keyboard-activation attribute'
        ).toBe('automatic');
      }
    );
  },
};

/**
 * Vertical `.swc-Tabs-tablist` gap must follow `density` (same tokens as horizontal),
 * not override it with a fixed zero gap.
 */
export const VerticalDensityTablistGapTest: Story = {
  render: () => html`
    <div>
      <swc-tabs
        selected="1"
        direction="vertical"
        density="regular"
        accessible-label="Vertical regular"
      >
        <swc-tab tab-id="1">A</swc-tab>
        <swc-tab tab-id="2">B</swc-tab>
        <swc-tab-panel tab-id="1"><p>P1</p></swc-tab-panel>
        <swc-tab-panel tab-id="2"><p>P2</p></swc-tab-panel>
      </swc-tabs>
      <swc-tabs
        selected="1"
        direction="vertical"
        density="compact"
        accessible-label="Vertical compact"
      >
        <swc-tab tab-id="1">A</swc-tab>
        <swc-tab tab-id="2">B</swc-tab>
        <swc-tab-panel tab-id="1"><p>P1</p></swc-tab-panel>
        <swc-tab-panel tab-id="2"><p>P2</p></swc-tab-panel>
      </swc-tabs>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const groups = await getComponents<Tabs>(canvasElement, 'swc-tabs');
    expect(groups.length, 'two tab groups').toBe(2);

    await step(
      'vertical compact tablist gap is less than regular',
      async () => {
        const tablistGap = (t: Tabs) => {
          const list = t.shadowRoot?.querySelector(
            '.swc-Tabs-tablist'
          ) as HTMLElement;
          expect(list, 'tablist element').toBeTruthy();
          const raw = getComputedStyle(list).gap;
          const n = parseFloat(raw);
          expect(Number.isFinite(n), `gap parses as number: "${raw}"`).toBe(
            true
          );
          return n;
        };

        const regularGap = tablistGap(groups[0]);
        const compactGap = tablistGap(groups[1]);
        expect(compactGap, 'compact gap').toBeLessThan(regularGap);
      }
    );
  },
};

/**
 * Covers toggling `keyboard-activation` and `disabled` after mount.
 */
export const HostAutoDisabledReactiveTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Reactive keyboard/disabled test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;

    await step(
      'automatic mode (default): arrow selects focused tab',
      async () => {
        expect(tabs.keyboardActivation, 'starts in automatic mode').toBe(
          'automatic'
        );
        tab1.focus();
        tab1.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'ArrowRight',
            code: 'ArrowRight',
            bubbles: true,
          })
        );
        await tabs.updateComplete;
        expect(tabs.ownerDocument.activeElement, 'focus on tab 2').toBe(tab2);
        expect(tabs.selected, 'selection follows focus in automatic mode').toBe(
          '2'
        );
      }
    );

    await step('manual mode: arrow moves focus without selecting', async () => {
      tabs.keyboardActivation = 'manual';
      tabs.selected = '1';
      await tabs.updateComplete;
      expect(tabs.keyboardActivation, 'keyboard activation is manual').toBe(
        'manual'
      );

      tab1.focus();
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(
        tabs.ownerDocument.activeElement,
        'focus on tab 2 after arrow'
      ).toBe(tab2);
      expect(tabs.selected, 'selection unchanged in manual mode').toBe('1');
    });

    await step(
      'disabling host: tablist aria-disabled and flat tabindex',
      async () => {
        tabs.disabled = true;
        await tabs.updateComplete;

        const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
        expect(
          tablist?.getAttribute('aria-disabled'),
          'tablist aria-disabled when host disabled'
        ).toBe('true');
        expect(
          tab1.tabIndex,
          'tab 1 not in tab order when container disabled'
        ).toBe(-1);
        expect(
          tab2.tabIndex,
          'tab 2 not in tab order when container disabled'
        ).toBe(-1);
      }
    );

    await step(
      're-enabling host: restores roving tabindex on selected tab',
      async () => {
        tabs.disabled = false;
        await tabs.updateComplete;

        const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
        expect(
          tablist?.hasAttribute('aria-disabled'),
          'aria-disabled removed from tablist'
        ).toBe(false);

        const selected =
          tabs.selected === '1' ? tab1 : tabs.selected === '2' ? tab2 : null;
        expect(selected, 'expected a selected tab').toBeTruthy();
        expect(
          selected!.tabIndex,
          'selected tab is in tab order after re-enable'
        ).toBe(0);
      }
    );
  },
};

/**
 * `keyboard-activation` from markup must drive arrow-key selection (Storybook
 * uses the hyphenated attribute; this guards against args/render drift).
 */
export const KeyboardActivationFromAttributeTest: Story = {
  render: () => html`
    <div>
      <swc-tabs
        id="tabs-keyboard-manual"
        selected="1"
        keyboard-activation="manual"
        accessible-label="Manual from attribute"
      >
        <swc-tab tab-id="1">One</swc-tab>
        <swc-tab tab-id="2">Two</swc-tab>
        <swc-tab-panel tab-id="1"><p>Panel one</p></swc-tab-panel>
        <swc-tab-panel tab-id="2"><p>Panel two</p></swc-tab-panel>
      </swc-tabs>
      <swc-tabs
        id="tabs-keyboard-automatic"
        selected="1"
        keyboard-activation="automatic"
        accessible-label="Automatic from attribute"
      >
        <swc-tab tab-id="1">One</swc-tab>
        <swc-tab tab-id="2">Two</swc-tab>
        <swc-tab-panel tab-id="1"><p>Panel one</p></swc-tab-panel>
        <swc-tab-panel tab-id="2"><p>Panel two</p></swc-tab-panel>
      </swc-tabs>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const manualHost = canvasElement.querySelector(
      '#tabs-keyboard-manual'
    ) as Tabs;
    const autoHost = canvasElement.querySelector(
      '#tabs-keyboard-automatic'
    ) as Tabs;

    expect(manualHost, 'manual fixture').toBeTruthy();
    expect(autoHost, 'automatic fixture').toBeTruthy();
    await Promise.all([manualHost.updateComplete, autoHost.updateComplete]);

    const doc = manualHost.ownerDocument;

    await step('manual: ArrowRight moves focus only', async () => {
      expect(manualHost.keyboardActivation, 'mode is manual').toBe('manual');

      const t1 = canvasElement.querySelector(
        '#tabs-keyboard-manual swc-tab[tab-id="1"]'
      ) as Tab;
      const t2 = canvasElement.querySelector(
        '#tabs-keyboard-manual swc-tab[tab-id="2"]'
      ) as Tab;

      t1.focus();
      t1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
          cancelable: true,
        })
      );
      await manualHost.updateComplete;

      expect(doc.activeElement, 'focus moves to tab 2').toBe(t2);
      expect(manualHost.selected, 'host selection unchanged').toBe('1');
      expect(t1.selected, 'tab 1 stays selected').toBe(true);
      expect(t2.selected, 'tab 2 stays unselected').toBe(false);
    });

    await step('automatic: ArrowRight moves focus and selection', async () => {
      expect(autoHost.keyboardActivation, 'mode is automatic').toBe(
        'automatic'
      );

      const t1 = canvasElement.querySelector(
        '#tabs-keyboard-automatic swc-tab[tab-id="1"]'
      ) as Tab;
      const t2 = canvasElement.querySelector(
        '#tabs-keyboard-automatic swc-tab[tab-id="2"]'
      ) as Tab;

      t1.focus();
      t1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
          cancelable: true,
        })
      );
      await autoHost.updateComplete;

      expect(doc.activeElement, 'focus on tab 2').toBe(t2);
      expect(autoHost.selected, 'host selection follows focus').toBe('2');
      expect(t1.selected, 'tab 1 unselected').toBe(false);
      expect(t2.selected, 'tab 2 selected').toBe(true);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: ARIA roles, states, and properties
// ──────────────────────────────────────────────────────────────

export const AriaRolesTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="ARIA test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('tablist has correct ARIA attributes', async () => {
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(tablist, 'tablist exists').toBeTruthy();
      expect(
        tablist?.getAttribute('aria-label'),
        'tablist has aria-label'
      ).toBe('ARIA test');
    });

    await step('tabs have correct ARIA roles and states', async () => {
      const tabElements = await getComponents<Tab>(canvasElement, 'swc-tab');

      for (const tab of tabElements) {
        expect(tab.getAttribute('role'), 'tab has role="tab"').toBe('tab');
        expect(tab.hasAttribute('aria-selected'), 'tab has aria-selected').toBe(
          true
        );
      }

      const selectedTab = tabElements.find((t) => t.tabId === '1')!;
      expect(
        selectedTab.getAttribute('aria-selected'),
        'selected tab has aria-selected=true'
      ).toBe('true');

      const unselectedTab = tabElements.find((t) => t.tabId === '2')!;
      expect(
        unselectedTab.getAttribute('aria-selected'),
        'unselected tab has aria-selected=false'
      ).toBe('false');
    });

    await step('panels have correct ARIA roles', async () => {
      const panels = await getComponents<TabPanel>(
        canvasElement,
        'swc-tab-panel'
      );

      for (const panel of panels) {
        expect(panel.getAttribute('role'), 'panel has role="tabpanel"').toBe(
          'tabpanel'
        );
      }
    });

    await step(
      'aria-controls and aria-labelledby wire up correctly',
      async () => {
        const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
        const panel1 = canvasElement.querySelector(
          'swc-tab-panel[tab-id="1"]'
        ) as TabPanel;

        expect(
          tab1.getAttribute('aria-controls'),
          'tab has aria-controls pointing to panel'
        ).toBe(panel1.id);
        expect(
          panel1.getAttribute('aria-labelledby'),
          'panel has aria-labelledby pointing to tab'
        ).toBe(tab1.id);
      }
    );
  },
};

export const AriaOrientationTest: Story = {
  render: () => html`
    <swc-tabs
      selected="1"
      direction="vertical"
      accessible-label="Orientation test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step(
      'vertical direction sets aria-orientation on tablist',
      async () => {
        const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
        expect(
          tablist?.getAttribute('aria-orientation'),
          'aria-orientation is vertical'
        ).toBe('vertical');
      }
    );

    await step('horizontal direction omits aria-orientation', async () => {
      tabs.direction = 'horizontal';
      await tabs.updateComplete;

      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(
        tablist?.hasAttribute('aria-orientation'),
        'aria-orientation is not present'
      ).toBe(false);
    });
  },
};

export const AriaDisabledTest: Story = {
  render: () => html`
    <swc-tabs selected="1" disabled accessible-label="Disabled test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('disabled sets aria-disabled on tablist', async () => {
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(
        tablist?.getAttribute('aria-disabled'),
        'aria-disabled is true'
      ).toBe('true');
    });

    await step('disabled removes all tab stops from child tabs', async () => {
      const tab = canvasElement.querySelector('swc-tab') as Tab;
      expect(tab.tabIndex, 'tab has tabindex -1 when container disabled').toBe(
        -1
      );
    });
  },
};

export const DisabledTabAriaTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Disabled tab test">
      <swc-tab tab-id="1">Enabled</swc-tab>
      <swc-tab tab-id="2" disabled>Disabled</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const disabledTab = canvasElement.querySelector(
      'swc-tab[tab-id="2"]'
    ) as Tab;
    await disabledTab.updateComplete;

    await step('disabled tab has aria-disabled="true"', async () => {
      expect(
        disabledTab.getAttribute('aria-disabled'),
        'aria-disabled set'
      ).toBe('true');
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Roving tabindex
// ──────────────────────────────────────────────────────────────

export const RovingTabindexTest: Story = {
  render: () => html`
    <swc-tabs selected="2" accessible-label="Roving tabindex test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tabElements = await getComponents<Tab>(canvasElement, 'swc-tab');

    await step(
      'selected tab has tabindex=0, others have tabindex=-1',
      async () => {
        const tab1 = tabElements.find((t) => t.tabId === '1')!;
        const tab2 = tabElements.find((t) => t.tabId === '2')!;
        const tab3 = tabElements.find((t) => t.tabId === '3')!;

        expect(tab1.tabIndex, 'tab 1 tabindex is -1').toBe(-1);
        expect(tab2.tabIndex, 'tab 2 (selected) tabindex is 0').toBe(0);
        expect(tab3.tabIndex, 'tab 3 tabindex is -1').toBe(-1);
      }
    );
  },
};

export const TabindexFallbackTest: Story = {
  render: () => html`
    <swc-tabs accessible-label="Fallback tabindex test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('first tab gets tabindex=0 when none selected', async () => {
      const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
      expect(
        tab1.tabIndex,
        'first tab is the tab stop when none selected'
      ).toBe(0);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Panel visibility
// ──────────────────────────────────────────────────────────────

export const PanelVisibilityTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Panel visibility test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('active panel is visible, inactive is hidden', async () => {
      const panel1 = canvasElement.querySelector(
        'swc-tab-panel[tab-id="1"]'
      ) as TabPanel;
      const panel2 = canvasElement.querySelector(
        'swc-tab-panel[tab-id="2"]'
      ) as TabPanel;

      expect(panel1.selected, 'panel 1 is selected').toBe(true);
      expect(panel1.hasAttribute('aria-hidden'), 'panel 1 not hidden').toBe(
        false
      );
      expect(panel1.tabIndex, 'panel 1 tabindex is 0').toBe(0);

      expect(panel2.selected, 'panel 2 is not selected').toBe(false);
      expect(panel2.getAttribute('aria-hidden'), 'panel 2 is hidden').toBe(
        'true'
      );
      expect(panel2.tabIndex, 'panel 2 tabindex is -1').toBe(-1);
    });

    await step('switching selection updates panel visibility', async () => {
      tabs.selected = '2';
      await tabs.updateComplete;

      const panel1 = canvasElement.querySelector(
        'swc-tab-panel[tab-id="1"]'
      ) as TabPanel;
      const panel2 = canvasElement.querySelector(
        'swc-tab-panel[tab-id="2"]'
      ) as TabPanel;

      expect(panel1.selected, 'panel 1 is now deselected').toBe(false);
      expect(panel2.selected, 'panel 2 is now selected').toBe(true);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Keyboard interaction
// ──────────────────────────────────────────────────────────────

export const ArrowKeyNavigationTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Arrow key test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;
    const tab3 = canvasElement.querySelector('swc-tab[tab-id="3"]') as Tab;

    tab1.focus();

    await step('ArrowRight moves focus to next tab', async () => {
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus moved to tab 2').toBe(tab2);
    });

    await step('ArrowRight wraps from last to first', async () => {
      tab3.focus();
      tab3.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus wrapped to tab 1').toBe(tab1);
    });

    await step('ArrowLeft moves focus to previous tab', async () => {
      tab2.focus();
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowLeft',
          code: 'ArrowLeft',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus moved to tab 1').toBe(tab1);
    });

    await step('ArrowLeft wraps from first to last', async () => {
      tab1.focus();
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowLeft',
          code: 'ArrowLeft',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus wrapped to tab 3').toBe(tab3);
    });
  },
};

export const VerticalArrowKeyTest: Story = {
  render: () => html`
    <swc-tabs
      selected="1"
      direction="vertical"
      accessible-label="Vertical arrow test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;

    tab1.focus();

    await step('ArrowDown moves focus in vertical mode', async () => {
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          code: 'ArrowDown',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus moved to tab 2').toBe(tab2);
    });

    await step('ArrowRight has no effect in vertical mode', async () => {
      tab1.focus();
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus stays on tab 1').toBe(tab1);
    });

    await step('ArrowUp moves focus backward in vertical mode', async () => {
      tab2.focus();
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowUp',
          code: 'ArrowUp',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus moved to tab 1').toBe(tab1);
    });
  },
};

export const HomeEndKeyTest: Story = {
  render: () => html`
    <swc-tabs selected="2" accessible-label="Home/End test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;
    const tab3 = canvasElement.querySelector('swc-tab[tab-id="3"]') as Tab;

    tab2.focus();

    await step('Home moves focus to first tab', async () => {
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Home',
          code: 'Home',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus on first tab').toBe(tab1);
    });

    await step('End moves focus to last tab', async () => {
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', code: 'End', bubbles: true })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus on last tab').toBe(tab3);
    });
  },
};

export const EnterSpaceActivationTest: Story = {
  render: () => html`
    <swc-tabs
      selected="1"
      keyboard-activation="manual"
      accessible-label="Activation test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;

    await step('Enter activates focused tab in manual mode', async () => {
      tab2.focus();
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'Enter', bubbles: true })
      );
      await tabs.updateComplete;
      expect(tabs.selected, 'selected changed to 2').toBe('2');
    });

    await step('Space activates focused tab in manual mode', async () => {
      tabs.selected = '1';
      await tabs.updateComplete;

      tab2.focus();
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'Space', bubbles: true })
      );
      await tabs.updateComplete;
      expect(tabs.selected, 'selected changed to 2').toBe('2');
    });
  },
};

export const AutoActivationTest: Story = {
  render: () => html`
    <swc-tabs
      selected="1"
      keyboard-activation="automatic"
      accessible-label="Automatic activation test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;

    tab1.focus();

    await step(
      'arrow key immediately selects tab in automatic mode',
      async () => {
        tab1.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'ArrowRight',
            code: 'ArrowRight',
            bubbles: true,
          })
        );
        await tabs.updateComplete;
        expect(tabs.selected, 'selection follows focus to tab 2').toBe('2');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Automatic activation — mount keeps the pre-selected tab
// ──────────────────────────────────────────────────────────────

export const AutomaticActivationMountTest: Story = {
  render: () => html`
    <swc-tabs
      selected="2"
      keyboard-activation="automatic"
      accessible-label="Automatic activation mount test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('mount preserves the pre-selected tab', async () => {
      // FocusgroupNavigationController.refresh() (called from handleTabSlotChange)
      // parks the roving tab stop on tab 1 before updateCheckedState() moves
      // it to the pre-selected tab. That refresh-driven active-change fires
      // focusgroupNavigationActiveChange with source: 'refresh', which
      // _handleNavigationActiveChange must ignore — otherwise the pre-selected
      // tab would be silently overridden by tab 1 on mount.
      expect(tabs.selected).toBe('2');
      const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;
      expect(tab2.selected).toBe(true);
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Automatic activation — disable toggle keeps the selection
// ──────────────────────────────────────────────────────────────

export const AutomaticActivationDisableToggleTest: Story = {
  render: () => html`
    <swc-tabs
      selected="2"
      keyboard-activation="automatic"
      accessible-label="Automatic activation disable test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('disabling then re-enabling keeps the selection', async () => {
      tabs.selected = '2';
      await tabs.updateComplete;

      let changeCount = 0;
      const onChange = (): void => {
        changeCount += 1;
      };
      tabs.addEventListener('change', onChange);

      tabs.disabled = true;
      await tabs.updateComplete;
      tabs.disabled = false;
      await tabs.updateComplete;

      tabs.removeEventListener('change', onChange);

      // _navigation.refresh() re-parks the roving tab stop (source: 'refresh')
      // on both the disable and re-enable transitions.
      // _handleNavigationActiveChange must ignore 'refresh' sources so that
      // toggling disabled is not treated as a user selection.
      expect(tabs.selected).toBe('2');
      expect(changeCount, 'no change events from disable/enable').toBe(0);
    });
  },
};

export const DisabledTabKeyboardTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Disabled tab keyboard test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2" disabled>Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = canvasElement.querySelector('swc-tab[tab-id="1"]') as Tab;
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;

    tab1.focus();

    await step('disabled tab receives focus via arrow keys', async () => {
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus moves to disabled tab').toBe(tab2);
    });

    await step('Enter does not activate disabled tab', async () => {
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', { code: 'Enter', bubbles: true })
      );
      await tabs.updateComplete;
      expect(tabs.selected, 'selection remains on tab 1').toBe('1');
    });

    await step('click does not activate disabled tab', async () => {
      tab2.click();
      await tabs.updateComplete;
      expect(tabs.selected, 'selection still on tab 1').toBe('1');
    });
  },
};

export const DisabledContainerKeyboardTest: Story = {
  render: () => html`
    <swc-tabs selected="1" disabled accessible-label="Disabled container test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('click does nothing when container is disabled', async () => {
      const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;
      tab2.click();
      await tabs.updateComplete;
      expect(tabs.selected, 'selection unchanged').toBe('1');
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Change event
// ──────────────────────────────────────────────────────────────

export const ChangeEventTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Change event test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('change event fires on tab click', async () => {
      let eventFired = false;
      tabs.addEventListener('change', () => {
        eventFired = true;
      });

      const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;
      tab2.click();
      await tabs.updateComplete;

      expect(eventFired, 'change event was dispatched').toBe(true);
    });

    await step('change event is cancelable', async () => {
      tabs.selected = '1';
      await tabs.updateComplete;

      tabs.addEventListener(
        'change',
        (event) => {
          event.preventDefault();
        },
        { once: true }
      );

      const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;
      tab2.click();
      await tabs.updateComplete;

      expect(tabs.selected, 'selection reverted after preventDefault').toBe(
        '1'
      );
    });
  },
};

export const ChangeHandlerSelectedStateTest: Story = {
  render: () => html`
    <swc-tabs
      selected="1"
      accessible-label="Change handler selected state test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab2 = canvasElement.querySelector('swc-tab[tab-id="2"]') as Tab;

    await step(
      'clicked tab reflects its selected state inside the change handler',
      async () => {
        let containerSelected: string | undefined;
        let tabSelected: boolean | undefined;
        tabs.addEventListener(
          'change',
          () => {
            containerSelected = tabs.selected;
            tabSelected = tab2.selected;
          },
          { once: true }
        );
        tab2.click();
        await tabs.updateComplete;
        expect(containerSelected, 'tabs.selected updated in handler').toBe('2');
        expect(tabSelected, 'tab2.selected updated in handler').toBe(true);
      }
    );
  },
};

export const AutoActivationDisabledTabTest: Story = {
  render: () => html`
    <swc-tabs
      selected="3"
      keyboard-activation="automatic"
      accessible-label="Auto activation disabled tab test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2" disabled>Tab 2</swc-tab>
      <swc-tab tab-id="3">Tab 3</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      <swc-tab-panel tab-id="3"><p>Panel 3</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab3 = canvasElement.querySelector('swc-tab[tab-id="3"]') as Tab;

    tab3.focus();

    await step(
      'arrow-keying onto a disabled tab does not change selection in automatic mode',
      async () => {
        tab3.dispatchEvent(
          new KeyboardEvent('keydown', {
            key: 'ArrowLeft',
            code: 'ArrowLeft',
            bubbles: true,
          })
        );
        await tabs.updateComplete;
        expect(tabs.selected, 'selection stays on tab 3').toBe('3');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Slots
// ──────────────────────────────────────────────────────────────

export const AnatomyTest: Story = {
  ...Anatomy,
  play: async ({ canvasElement, step }) => {
    await step('renders tab and panel slot content', async () => {
      const tabElements = await getComponents<Tab>(canvasElement, 'swc-tab');
      expect(tabElements.length, 'multiple tabs are rendered').toBeGreaterThan(
        0
      );

      const panels = await getComponents<TabPanel>(
        canvasElement,
        'swc-tab-panel'
      );
      expect(panels.length, 'multiple panels are rendered').toBeGreaterThan(0);
    });

    await step('tab-panel elements get slot="tab-panel"', async () => {
      const panel = canvasElement.querySelector('swc-tab-panel') as TabPanel;
      expect(panel.getAttribute('slot'), 'panel has slot="tab-panel"').toBe(
        'tab-panel'
      );
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Selection indicator
// ──────────────────────────────────────────────────────────────

export const SelectionIndicatorTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Indicator test">
      <swc-tab tab-id="1">Overview</swc-tab>
      <swc-tab tab-id="2">Technical specifications</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const indicator = tabs.shadowRoot?.querySelector<HTMLElement>(
      '.swc-Tabs-selectionIndicator'
    );
    const firstTab = tabs.querySelector<Tab>('swc-tab[tab-id="1"]');
    const secondTab = tabs.querySelector<Tab>('swc-tab[tab-id="2"]');
    if (!indicator || !firstTab || !secondTab) {
      throw new Error('Expected the selection indicator and tabs 1 and 2');
    }

    const expectIndicatorAlignedWith = async (tab: Tab): Promise<void> => {
      await waitFor(() => {
        const actual = indicator.getBoundingClientRect();
        const expected = tab.getBoundingClientRect();
        expect(actual.width, 'indicator has nonzero width').toBeGreaterThan(0);
        expect(
          Math.abs(actual.left - expected.left),
          `tab ${tab.tabId} indicator left: expected ${expected.left}px, actual ${actual.left}px`
        ).toBeLessThanOrEqual(1);
        expect(
          Math.abs(actual.width - expected.width),
          `tab ${tab.tabId} indicator width: expected ${expected.width}px, actual ${actual.width}px`
        ).toBeLessThanOrEqual(1);
      });
    };

    await step('indicator aligns with the initially selected tab', async () => {
      await expectIndicatorAlignedWith(firstTab);
    });

    await step(
      'indicator updates position when selection changes',
      async () => {
        tabs.selected = '2';
        await expectIndicatorAlignedWith(secondTab);
      }
    );

    await step('indicator eventually enables transitions', async () => {
      await waitFor(() => {
        expect(
          indicator.classList.contains(
            'swc-Tabs-selectionIndicator--firstPosition'
          ),
          'swc-Tabs-selectionIndicator--firstPosition class removed after initial render'
        ).toBe(false);
      });
    });
  },
};

export const SelectionIndicatorDirectionChangeTest: Story = {
  render: () => html`
    <div id="direction-wrapper" dir="ltr">
      <swc-tabs selected="2" accessible-label="Direction change indicator test">
        <swc-tab tab-id="1">Tab 1</swc-tab>
        <swc-tab tab-id="2">Tab 2</swc-tab>
        <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
        <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
      </swc-tabs>
    </div>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const wrapper = canvasElement.querySelector(
      '#direction-wrapper'
    ) as HTMLElement;

    await step(
      'indicator recalculates when an ancestor dir attribute flips at runtime',
      async () => {
        await tabs.updateComplete;
        await new Promise((r) => requestAnimationFrame(r));
        await tabs.updateComplete;

        const indicator = tabs.shadowRoot?.querySelector(
          '.swc-Tabs-selectionIndicator'
        ) as HTMLElement;
        const styleBefore = indicator.getAttribute('style') || '';

        wrapper.setAttribute('dir', 'rtl');

        await tabs.updateComplete;
        await new Promise((r) => requestAnimationFrame(r));
        await tabs.updateComplete;

        const styleAfter = indicator.getAttribute('style') || '';
        expect(
          styleBefore !== styleAfter,
          'indicator style changed after an ancestor dir attribute flips to rtl'
        ).toBe(true);

        wrapper.removeAttribute('dir');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Variants / States
// ──────────────────────────────────────────────────────────────

export const DensityVariantsTest: Story = {
  ...DensityVariants,
  play: async ({ canvasElement, step }) => {
    await step('renders regular and compact density examples', async () => {
      const tabGroups = await getComponents<Tabs>(canvasElement, 'swc-tabs');
      const densities = tabGroups.map((t) => t.density);
      expect(densities, 'includes regular').toContain('regular');
      expect(densities, 'includes compact').toContain('compact');
    });
  },
};

export const DirectionsTest: Story = {
  ...Directions,
  play: async ({ canvasElement, step }) => {
    await step('renders both direction values', async () => {
      const tabGroups = await getComponents<Tabs>(canvasElement, 'swc-tabs');
      const renderedDirs = tabGroups.map((t) => t.direction);

      for (const dir of TABS_DIRECTIONS) {
        expect(renderedDirs, `direction "${dir}" is rendered`).toContain(dir);
      }
    });
  },
};

export const StatesTest: Story = {
  ...States,
  play: async ({ canvasElement, step }) => {
    const tabGroups = await getComponents<Tabs>(canvasElement, 'swc-tabs');

    await step('renders enabled and disabled tab states', async () => {
      const allTabs = await getComponents<Tab>(canvasElement, 'swc-tab');
      const disabledTabs = allTabs.filter((t) => t.disabled);
      expect(
        disabledTabs.length,
        'at least one disabled tab exists'
      ).toBeGreaterThan(0);
    });

    await step('renders disabled container state', async () => {
      const disabledContainer = tabGroups.find((t) => t.disabled);
      expect(disabledContainer, 'disabled container exists').toBeTruthy();
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Dev mode warnings
// ──────────────────────────────────────────────────────────────

export const MissingLabelWarningTest: Story = {
  render: () => html`
    <div id="warning-host"></div>
  `,
  play: async ({ step }) => {
    await step('warns when accessible-label attribute is missing', () =>
      withWarningSpy(async (warnCalls) => {
        const tabs = await fixture<Tabs>(html`
          <swc-tabs selected="1">
            <swc-tab tab-id="1">Tab 1</swc-tab>
            <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
          </swc-tabs>
        `);

        expect(warnCalls.length, 'warning was issued').toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] || ''),
          'warning mentions label'
        ).toContain('label');

        tabs.parentElement?.remove();
      })
    );
  },
};

export const InvalidDirectionWarningTest: Story = {
  // The invalid value stays set after the spy, so a later update warns again.
  parameters: { expectedWarnings: ['SWC-ENUM-INVALID'] },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Warning test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('warns when an invalid direction is set in DEBUG mode', () =>
      withWarningSpy(async (warnCalls) => {
        tabs.direction = 'diagonal' as Tabs['direction'];
        await tabs.updateComplete;

        expect(warnCalls.length, 'warning was issued').toBeGreaterThan(0);
        expect(
          String(warnCalls[0]?.[1] || ''),
          'warning mentions direction'
        ).toContain('direction');
      })
    );
  },
};

export const InvalidDensityAndActivationTest: Story = {
  // The invalid values stay set after the spy, so a later update warns again.
  parameters: { expectedWarnings: ['SWC-ENUM-INVALID'] },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Fallback test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tabElements = Array.from(
      canvasElement.querySelectorAll('swc-tab')
    ) as HTMLElement[];

    await step(
      'warns on an invalid density, keeps the value, and renders regular spacing',
      () =>
        withWarningSpy(async (warnCalls) => {
          const tablist = tabs.shadowRoot!.querySelector('.swc-Tabs-tablist')!;
          const firstTab = tabElements[0];
          const spacing = () => ({
            gap: getComputedStyle(tablist).gap,
            height: firstTab.getBoundingClientRect().height,
          });
          tabs.density = 'compact';
          await tabs.updateComplete;
          const compactSpacing = spacing();
          tabs.density = 'regular';
          await tabs.updateComplete;
          const regularSpacing = spacing();
          expect(
            regularSpacing,
            'compact and regular spacing differ'
          ).not.toEqual(compactSpacing);

          tabs.density = 'cozy' as Tabs['density'];
          await tabs.updateComplete;

          expect(
            String(warnCalls[0]?.[1] || ''),
            'warning names the property and received value'
          ).toMatch(/"density".*"cozy"/);
          expect(tabs.density, 'property keeps the value set').toBe('cozy');
          expect(
            tabs.getAttribute('density'),
            'attribute keeps the value set'
          ).toBe('cozy');
          expect(spacing(), 'renders regular spacing').toEqual(regularSpacing);
        })
    );

    await step(
      'warns on an invalid keyboard-activation, keeps the value, and stays automatic',
      () =>
        withWarningSpy(async (warnCalls) => {
          tabs.keyboardActivation = 'sometimes' as Tabs['keyboardActivation'];
          await tabs.updateComplete;

          // `density` is still invalid from the previous step and re-warns on
          // every update, so look for this warning among all calls.
          expect(
            warnCalls.map((call) => String(call[1])).join('\n'),
            'warning names the property and received value'
          ).toMatch(/"keyboard-activation".*"sometimes"/);
          expect(
            tabs.getAttribute('keyboard-activation'),
            'attribute keeps the value set'
          ).toBe('sometimes');

          tabElements[0].focus();
          tabElements[0].dispatchEvent(
            new KeyboardEvent('keydown', {
              key: 'ArrowRight',
              code: 'ArrowRight',
              bubbles: true,
            })
          );
          await tabs.updateComplete;
          expect(tabs.selected, 'selection follows focus').toBe('2');
        })
    );
  },
};

export const ValidLabelNoWarningTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Has a label">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('does not warn when label is provided', () =>
      withWarningSpy(async (warnCalls) => {
        tabs.requestUpdate();
        await tabs.updateComplete;
        expect(warnCalls.length, 'no warnings issued').toBe(0);
      })
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Regression — tabId and accessible-label renames
// ──────────────────────────────────────────────────────────────

export const TabIdPropertyReflectionTest: Story = {
  render: () => html`
    <swc-tabs selected="alpha" accessible-label="Reflection test">
      <swc-tab tab-id="alpha">Alpha</swc-tab>
      <swc-tab tab-id="beta">Beta</swc-tab>
      <swc-tab-panel tab-id="alpha"><p>Alpha panel</p></swc-tab-panel>
      <swc-tab-panel tab-id="beta"><p>Beta panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tabElements = await getComponents<Tab>(canvasElement, 'swc-tab');
    const panels = await getComponents<TabPanel>(
      canvasElement,
      'swc-tab-panel'
    );

    await step('tab-id attribute reflects to tabId property', () => {
      expect(tabElements[0].tabId, 'first tab tabId').toBe('alpha');
      expect(tabElements[1].tabId, 'second tab tabId').toBe('beta');
      expect(panels[0].tabId, 'first panel tabId').toBe('alpha');
      expect(panels[1].tabId, 'second panel tabId').toBe('beta');
    });

    await step('tabId property reflects back to tab-id attribute', async () => {
      tabElements[0].tabId = 'gamma';
      await tabElements[0].updateComplete;
      expect(tabElements[0].getAttribute('tab-id'), 'attribute updated').toBe(
        'gamma'
      );
    });

    await step('selection still works after property mutation', async () => {
      tabs.selected = 'gamma';
      await tabs.updateComplete;
      expect(tabElements[0].selected, 'first tab re-selected').toBe(true);
    });
  },
};

export const AccessibleLabelReflectionTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Settings panel">
      <swc-tab tab-id="1">General</swc-tab>
      <swc-tab-panel tab-id="1"><p>General settings</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step(
      'accessible-label attribute reflects to accessibleLabel property',
      () => {
        expect(tabs.accessibleLabel, 'property value').toBe('Settings panel');
      }
    );

    await step('accessible-label renders as aria-label on tablist', () => {
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(tablist?.getAttribute('aria-label'), 'aria-label').toBe(
        'Settings panel'
      );
    });

    await step('updating property updates aria-label', async () => {
      tabs.accessibleLabel = 'Account preferences';
      await tabs.updateComplete;
      const tablist = tabs.shadowRoot?.querySelector('[role="tablist"]');
      expect(tablist?.getAttribute('aria-label'), 'updated aria-label').toBe(
        'Account preferences'
      );
    });
  },
};

export const IconOnlyTabAriaLabelTest: Story = {
  render: () => html`
    <swc-tabs selected="home" accessible-label="Navigation">
      <swc-tab tab-id="home" aria-label="Home">
        <span slot="icon" aria-hidden="true">🏠</span>
      </swc-tab>
      <swc-tab tab-id="search" aria-label="Search">
        <span slot="icon" aria-hidden="true">🔍</span>
      </swc-tab>
      <swc-tab-panel tab-id="home"><p>Home content</p></swc-tab-panel>
      <swc-tab-panel tab-id="search"><p>Search content</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabElements = await getComponents<Tab>(canvasElement, 'swc-tab');

    await step('icon-only tabs have aria-label from attribute', () => {
      expect(
        tabElements[0].getAttribute('aria-label'),
        'first tab aria-label'
      ).toBe('Home');
      expect(
        tabElements[1].getAttribute('aria-label'),
        'second tab aria-label'
      ).toBe('Search');
    });

    await step(
      'old label attribute does not auto-sync to aria-label',
      async () => {
        tabElements[0].setAttribute('label', 'Legacy');
        await tabElements[0].updateComplete;
        expect(
          tabElements[0].getAttribute('aria-label'),
          'aria-label unchanged by label attr'
        ).toBe('Home');
      }
    );
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Regression — slotted tabs added after the initial render
// ──────────────────────────────────────────────────────────────

const createTab = (tabId: string): Tab => {
  const tab = document.createElement('swc-tab');
  tab.tabId = tabId;
  tab.textContent = `Tab ${tabId}`;
  return tab;
};

const createPanel = (tabId: string): TabPanel => {
  const panel = document.createElement('swc-tab-panel');
  panel.tabId = tabId;
  panel.textContent = `Panel ${tabId}`;
  return panel;
};

const settle = async (tabs: Tabs, elements: HTMLElement[]): Promise<void> => {
  await tabs.updateComplete;
  await Promise.all(
    elements.map(
      (el) =>
        (el as HTMLElement & { updateComplete?: Promise<boolean> })
          .updateComplete ?? Promise.resolve(true)
    )
  );
  await new Promise((r) => requestAnimationFrame(r));
};

export const ReplacedTabsSelectionTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Replaced tabs test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = createTab('1');
    const tab2 = createTab('2');

    await step('replacement tabs keep the current selection', async () => {
      tabs.replaceChildren(tab1, tab2);
      await settle(tabs, [tab1, tab2]);

      expect(tabs.selected, 'selection is kept').toBe('1');
      expect(tab1.selected, 'replacement tab 1 is selected').toBe(true);
      expect(tab1.getAttribute('role'), 'tab 1 role').toBe('tab');
      expect(tab2.getAttribute('role'), 'tab 2 role').toBe('tab');
      expect(tab1.getAttribute('aria-selected'), 'tab 1 aria-selected').toBe(
        'true'
      );
      expect(tab2.getAttribute('aria-selected'), 'tab 2 aria-selected').toBe(
        'false'
      );
      expect(tab1.tabIndex, 'tab 1 is the tab stop').toBe(0);
      expect(tab2.tabIndex, 'tab 2 is not the tab stop').toBe(-1);
    });

    await step('replacement tabs can be selected by click', async () => {
      tab2.click();
      await settle(tabs, [tab1, tab2]);

      expect(tabs.selected, 'selection moved to tab 2').toBe('2');
      expect(tab2.selected, 'tab 2 is selected').toBe(true);
      expect(tab2.getAttribute('aria-selected'), 'tab 2 aria-selected').toBe(
        'true'
      );
      expect(tab1.selected, 'tab 1 is deselected').toBe(false);
    });

    await step('selection indicator follows the replacement tab', async () => {
      const tablist = tabs.shadowRoot?.querySelector(
        '.swc-Tabs-tablist'
      ) as HTMLElement;
      const tabRect = tab2.getBoundingClientRect();
      const listRect = tablist.getBoundingClientRect();

      expect(
        tabs['selectionIndicatorStyle'],
        'indicator matches tab 2 position and width'
      ).toBe(
        `transform: translateX(${tabRect.left - listRect.left}px) scaleX(${tabRect.width / 100})`
      );
    });
  },
};

export const ReplacedTabsTemplateSwitchTest: Story = {
  render: () => html`
    <swc-tabs selected="a" accessible-label="Template switch test"></swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const renderTabs = (ids: string[]): void => {
      render(
        html`
          ${ids.map(
            (id) => html`
              <swc-tab tab-id=${id}>Tab ${id}</swc-tab>
            `
          )}
        `,
        tabs
      );
    };

    await step('switching templates keeps tabs registered', async () => {
      renderTabs(['a', 'b']);
      await settle(tabs, [...tabs.querySelectorAll<Tab>('swc-tab')]);
      expect(tabs.selected, 'initial selection').toBe('a');

      renderTabs(['a', 'c', 'd']);
      const tabElements = [...tabs.querySelectorAll<Tab>('swc-tab')];
      await settle(tabs, tabElements);

      expect(tabs.selected, 'selection is kept').toBe('a');
      expect(
        tabElements.map((tab) => tab.getAttribute('role')),
        'every tab has the tab role'
      ).toEqual(['tab', 'tab', 'tab']);

      const last = tabs.querySelector<Tab>('swc-tab[tab-id="d"]')!;
      last.click();
      await settle(tabs, tabElements);

      expect(tabs.selected, 'new tab can be selected').toBe('d');
      expect(last.selected, 'new tab is selected').toBe(true);
    });
  },
};

export const ReplacedTabsPanelLinkTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Replaced tabs panel test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const panels = await getComponents<TabPanel>(
      canvasElement,
      'swc-tab-panel'
    );

    await step('replacement tabs are linked to existing panels', async () => {
      tabs.querySelectorAll('swc-tab').forEach((tab) => tab.remove());
      const tab1 = createTab('1');
      const tab2 = createTab('2');
      tabs.prepend(tab1, tab2);
      await settle(tabs, [tab1, tab2]);

      expect(tab1.id, 'tab 1 has an id').not.toBe('');
      expect(tab2.id, 'tab 2 has an id').not.toBe('');
      expect(tab1.getAttribute('aria-controls'), 'tab 1 aria-controls').toBe(
        panels[0].id
      );
      expect(tab2.getAttribute('aria-controls'), 'tab 2 aria-controls').toBe(
        panels[1].id
      );
      expect(
        panels[0].getAttribute('aria-labelledby'),
        'panel 1 aria-labelledby'
      ).toBe(tab1.id);
      expect(
        panels[1].getAttribute('aria-labelledby'),
        'panel 2 aria-labelledby'
      ).toBe(tab2.id);
      expect(panels[0].selected, 'panel 1 is visible').toBe(true);

      tab2.click();
      await settle(tabs, [tab1, tab2, ...panels]);

      expect(panels[0].selected, 'panel 1 is hidden').toBe(false);
      expect(panels[1].selected, 'panel 2 is visible').toBe(true);
    });
  },
};

export const RemovedTabsPanelLabelTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Removed tab panel test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');
    const originalTab = await getComponent<Tab>(canvasElement, 'swc-tab');

    await step('removing the tab clears the panel label', async () => {
      expect(panel.getAttribute('aria-labelledby')).toBe(originalTab.id);
      originalTab.remove();
      await settle(tabs, [panel]);
      expect(panel.hasAttribute('aria-labelledby')).toBe(false);
    });

    await step('an unrelated tab leaves the panel unlabelled', async () => {
      const unrelatedTab = createTab('2');
      tabs.prepend(unrelatedTab);
      await settle(tabs, [unrelatedTab]);
      expect(panel.hasAttribute('aria-labelledby')).toBe(false);
    });

    await step('a matching tab restores the panel label', async () => {
      const replacement = createTab('1');
      tabs.prepend(replacement);
      await settle(tabs, [replacement]);
      expect(panel.getAttribute('aria-labelledby')).toBe(replacement.id);
      expect(replacement.getAttribute('aria-controls')).toBe(panel.id);
    });
  },
};

export const UnmatchedPanelLabelTest: Story = {
  render: () => html`
    <swc-tabs accessible-label="Unmatched panel test">
      <swc-tab-panel tab-id="missing" aria-labelledby="external-heading">
        <h2 id="external-heading">Panel heading</h2>
      </swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');

    await step('keeps a consumer-provided panel label', () => {
      expect(panel.getAttribute('aria-labelledby')).toBe('external-heading');
    });
  },
};

export const ReplacedPanelsLinkTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Replaced panels test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const [tab1, tab2] = await getComponents<Tab>(canvasElement, 'swc-tab');

    await step('replacement panels are linked to existing tabs', async () => {
      tabs.querySelector('swc-tab-panel')?.remove();
      const panel1 = createPanel('1');
      const panel2 = createPanel('2');
      tabs.append(panel1, panel2);
      await settle(tabs, [panel1, panel2]);

      expect(tab1.getAttribute('aria-controls'), 'tab 1 aria-controls').toBe(
        panel1.id
      );
      expect(tab2.getAttribute('aria-controls'), 'tab 2 aria-controls').toBe(
        panel2.id
      );
      expect(
        panel1.getAttribute('aria-labelledby'),
        'panel 1 aria-labelledby'
      ).toBe(tab1.id);
      expect(
        panel2.getAttribute('aria-labelledby'),
        'panel 2 aria-labelledby'
      ).toBe(tab2.id);
      expect(panel1.selected, 'panel 1 is visible').toBe(true);
      expect(panel2.selected, 'panel 2 is hidden').toBe(false);
    });
  },
};

export const ReplacedTabsNoSelectionTest: Story = {
  render: () => html`
    <swc-tabs accessible-label="Replaced tabs without selection test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');

    await step('first replacement tab is the only tab stop', async () => {
      const tab1 = createTab('1');
      const tab2 = createTab('2');
      tabs.replaceChildren(tab1, tab2);
      await settle(tabs, [tab1, tab2]);

      expect(tabs.selected, 'nothing is selected').toBe('');
      expect(tab1.tabIndex, 'tab 1 is the tab stop').toBe(0);
      expect(tab2.tabIndex, 'tab 2 is not the tab stop').toBe(-1);
    });
  },
};

export const ReplacedTabsKeyboardTest: Story = {
  render: () => html`
    <swc-tabs
      selected="1"
      keyboard-activation="manual"
      accessible-label="Replaced tabs keyboard test"
    >
      <swc-tab tab-id="1">Tab 1</swc-tab>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab1 = createTab('1');
    const tab2 = createTab('2');
    tabs.replaceChildren(tab1, tab2);
    await settle(tabs, [tab1, tab2]);

    await step('arrow keys move focus across replacement tabs', async () => {
      tab1.focus();
      tab1.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowRight',
          code: 'ArrowRight',
          bubbles: true,
        })
      );
      await tabs.updateComplete;
      expect(document.activeElement, 'focus moved to tab 2').toBe(tab2);
    });

    await step('Enter selects the focused replacement tab', async () => {
      tab2.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Enter',
          code: 'Enter',
          bubbles: true,
        })
      );
      await settle(tabs, [tab1, tab2]);
      expect(tabs.selected, 'tab 2 is selected').toBe('2');
      expect(tab2.selected, 'tab 2 selected state').toBe(true);
    });
  },
};

const CUSTOM_TAB_TAG = 'test-custom-tab';

export const ReplacedCustomTagTabsTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Custom tag tabs test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    if (!customElements.get(CUSTOM_TAB_TAG)) {
      customElements.define(CUSTOM_TAB_TAG, class extends Tab {});
    }
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const createCustomTab = (tabId: string): Tab => {
      const tab = document.createElement(CUSTOM_TAB_TAG) as Tab;
      tab.tabId = tabId;
      tab.textContent = `Tab ${tabId}`;
      return tab;
    };
    const tab1 = createCustomTab('1');
    const tab2 = createCustomTab('2');

    await step(
      'a tab subclass with another tag name is registered',
      async () => {
        tabs.replaceChildren(tab1, tab2);
        await settle(tabs, [tab1, tab2]);

        expect(tab1.getAttribute('role'), 'tab 1 role').toBe('tab');
        expect(tabs.selected, 'selection is kept').toBe('1');
        expect(tab1.selected, 'tab 1 is selected').toBe(true);
        expect(tab1.tabIndex, 'tab 1 is the tab stop').toBe(0);

        tab2.click();
        await settle(tabs, [tab1, tab2]);

        expect(tabs.selected, 'selection moved to tab 2').toBe('2');
        expect(tab2.selected, 'tab 2 is selected').toBe(true);
      }
    );
  },
};

export const PlainRoleTabPanelLinkTest: Story = {
  render: () => html`
    <swc-tabs accessible-label="Plain role tab test">
      <!-- @ts-ignore: A plain role="tab" element tests linking a panel by tab-id. -->
      <div role="tab" id="plain-tab" tab-id="plain">Plain tab</div>
      <swc-tab-panel tab-id="plain"><p>Plain panel</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');
    const tab = canvasElement.querySelector('#plain-tab') as HTMLElement;
    await settle(tabs, [panel]);

    await step('links by the tab-id attribute', () => {
      expect(tab.getAttribute('aria-controls'), 'tab aria-controls').toBe(
        panel.id
      );
      expect(
        panel.getAttribute('aria-labelledby'),
        'panel aria-labelledby'
      ).toBe('plain-tab');
    });
  },
};

export const RemovedPanelTabControlsTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Removed panel test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
      <swc-tab-panel tab-id="2"><p>Panel 2</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const [tab1, tab2] = await getComponents<Tab>(canvasElement, 'swc-tab');
    const [panel1, panel2] = await getComponents<TabPanel>(
      canvasElement,
      'swc-tab-panel'
    );

    await step('removing a panel clears its tab aria-controls', async () => {
      expect(tab2.getAttribute('aria-controls')).toBe(panel2.id);
      panel2.remove();
      await settle(tabs, [tab1, tab2]);

      expect(tab2.hasAttribute('aria-controls'), 'tab 2 is unlinked').toBe(
        false
      );
      expect(tab1.getAttribute('aria-controls'), 'tab 1 is still linked').toBe(
        panel1.id
      );
    });

    await step('a matching panel restores the tab aria-controls', async () => {
      const replacement = createPanel('2');
      tabs.append(replacement);
      await settle(tabs, [replacement]);

      expect(tab2.getAttribute('aria-controls')).toBe(replacement.id);
    });
  },
};

export const UnmatchedTabControlsTest: Story = {
  parameters: {
    invariants: {
      disable: {
        'INV-IDREF':
          'Tests that app ARIA ID references are kept as is, even when nothing matches them.',
      },
    },
  },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Unmatched tab test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab tab-id="2" aria-controls="external-region">Tab 2</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const [, tab2] = await getComponents<Tab>(canvasElement, 'swc-tab');
    await settle(tabs, [tab2]);

    await step('keeps a consumer-provided tab aria-controls', () => {
      expect(tab2.getAttribute('aria-controls')).toBe('external-region');
    });
  },
};

export const ConsumerMatchingAriaTest: Story = {
  parameters: {
    // reason: renders swc-tab without its swc-tabs tablist (the play moves it out) to test it alone, so axe's `aria-required-parent` fails by design.
    a11y: { test: 'todo' },
  },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Consumer ARIA test">
      <swc-tab id="consumer-tab" tab-id="1" aria-controls="consumer-panel">
        Tab 1
      </swc-tab>
      <swc-tab-panel
        id="consumer-panel"
        tab-id="1"
        aria-labelledby="consumer-tab"
      >
        <p>Panel 1</p>
      </swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab = await getComponent<Tab>(canvasElement, 'swc-tab');
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');
    await settle(tabs, [tab, panel]);

    await step('moving the panel out keeps the tab aria-controls', async () => {
      canvasElement.append(panel);
      await settle(tabs, [tab, panel]);
      expect(tab.getAttribute('aria-controls')).toBe('consumer-panel');
    });

    await step('moving the tab out keeps the panel label', async () => {
      tabs.append(panel);
      await settle(tabs, [tab, panel]);
      canvasElement.append(tab);
      await settle(tabs, [tab, panel]);
      expect(panel.getAttribute('aria-labelledby')).toBe('consumer-tab');
    });
  },
};

export const ClearedTabIdRelinkTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Cleared tab-id test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab = await getComponent<Tab>(canvasElement, 'swc-tab');
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');

    await step(
      'a cleared tabId does not match through the stale attribute',
      async () => {
        expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
        panel.remove();
        tabs.append(panel);
        tab.tabId = '';
        await settle(tabs, [tab, panel]);

        expect(tab.getAttribute('tab-id'), 'tab-id is cleared').toBe('');
        expect(panel.hasAttribute('aria-labelledby'), 'panel unlinked').toBe(
          false
        );
      }
    );
  },
};

export const ConsumerReplacedAriaTest: Story = {
  render: () => html`
    <swc-tabs selected="1" accessible-label="Consumer replaced ARIA test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab = await getComponent<Tab>(canvasElement, 'swc-tab');
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');
    await settle(tabs, [tab, panel]);

    await step(
      'a consumer value set after a managed link is kept on unlink',
      async () => {
        expect(tab.getAttribute('aria-controls')).toBe(panel.id);
        panel.id = 'consumer-panel';
        tab.setAttribute('aria-controls', 'consumer-panel');
        tabs.append(document.createElement('span'));
        await settle(tabs, [tab, panel]);

        canvasElement.append(panel);
        await settle(tabs, [tab, panel]);
        expect(tab.getAttribute('aria-controls')).toBe('consumer-panel');
      }
    );
  },
};

export const ReplacedTabsAndPanelsConsumerAriaTest: Story = {
  parameters: {
    // reason: removes the panel the tab's consumer aria-controls points at, so axe's `aria-valid-attr-value` fails by design.
    a11y: { test: 'todo' },
    invariants: {
      disable: {
        'INV-IDREF':
          'Tests that app ARIA ID references are kept as is, even when nothing matches them.',
      },
    },
  },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Replaced tabs and panels test">
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const oldPanel = await getComponent<TabPanel>(
      canvasElement,
      'swc-tab-panel'
    );
    await settle(tabs, [oldPanel]);

    await step(
      'replacing tabs and panels together keeps the app aria-controls',
      async () => {
        const tab = createTab('1');
        tab.setAttribute('aria-controls', 'app-panel');
        const panel = createPanel('1');
        panel.id = 'app-panel';
        tabs.replaceChildren(tab, panel);
        await settle(tabs, [tab, panel]);

        expect(
          tab.getAttribute('aria-controls'),
          'tab is never linked to the removed panel'
        ).toBe('app-panel');

        panel.remove();
        await settle(tabs, [tab]);
        expect(
          tab.getAttribute('aria-controls'),
          'app aria-controls is kept after the panel is removed'
        ).toBe('app-panel');
      }
    );
  },
};

export const ConsumerChangedAriaTest: Story = {
  parameters: {
    invariants: {
      disable: {
        'INV-IDREF':
          'Tests that app ARIA ID references are kept as is, even when nothing matches them.',
      },
    },
  },
  render: () => html`
    <swc-tabs selected="1" accessible-label="Consumer changed ARIA test">
      <h2 id="external-heading">External heading</h2>
      <swc-tab tab-id="1">Tab 1</swc-tab>
      <swc-tab-panel tab-id="1"><p>Panel 1</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const tabs = await getComponent<Tabs>(canvasElement, 'swc-tabs');
    const tab = await getComponent<Tab>(canvasElement, 'swc-tab');
    const panel = await getComponent<TabPanel>(canvasElement, 'swc-tab-panel');
    await settle(tabs, [tab, panel]);

    await step('relinking keeps values the app changed', async () => {
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
      panel.setAttribute('aria-labelledby', 'external-heading');
      tab.setAttribute('aria-controls', 'external-region');
      tabs.append(document.createElement('span'));
      await settle(tabs, [tab, panel]);

      expect(
        panel.getAttribute('aria-labelledby'),
        'panel keeps the app label'
      ).toBe('external-heading');
      expect(
        tab.getAttribute('aria-controls'),
        'tab keeps the app aria-controls'
      ).toBe('external-region');
    });

    await step('unlinking keeps values the app changed', async () => {
      const otherPanel = createPanel('1');
      const otherTab = createTab('1');
      tabs.replaceChildren(otherTab, otherPanel);
      await settle(tabs, [otherTab, otherPanel]);
      expect(otherTab.getAttribute('aria-controls')).toBe(otherPanel.id);

      otherPanel.setAttribute('aria-labelledby', 'external-heading');
      otherTab.setAttribute('aria-controls', 'external-region');
      otherPanel.remove();
      await settle(tabs, [otherTab]);
      expect(
        otherTab.getAttribute('aria-controls'),
        'tab keeps the app value when its panel is removed'
      ).toBe('external-region');

      tabs.append(otherPanel);
      await settle(tabs, [otherPanel]);
      otherTab.remove();
      await settle(tabs, [otherPanel]);
      expect(
        otherPanel.getAttribute('aria-labelledby'),
        'panel keeps the app value when its tab is removed'
      ).toBe('external-heading');
    });
  },
};

export const MovedBetweenTabsAriaTest: Story = {
  render: () => html`
    <swc-tabs id="group-a" selected="1" accessible-label="Group A">
      <swc-tab id="tab-a" tab-id="1">Tab A</swc-tab>
      <swc-tab-panel id="panel-a" tab-id="1"><p>Panel A</p></swc-tab-panel>
    </swc-tabs>
    <swc-tabs id="group-b" selected="1" accessible-label="Group B">
      <swc-tab id="tab-b" tab-id="1">Tab B</swc-tab>
      <swc-tab-panel id="panel-b" tab-id="1"><p>Panel B</p></swc-tab-panel>
    </swc-tabs>
  `,
  play: async ({ canvasElement, step }) => {
    const [groupA, groupB] = await getComponents<Tabs>(
      canvasElement,
      'swc-tabs'
    );
    const tabA = canvasElement.querySelector('#tab-a') as Tab;
    const tabB = canvasElement.querySelector('#tab-b') as Tab;
    const panelA = canvasElement.querySelector('#panel-a') as TabPanel;
    const panelB = canvasElement.querySelector('#panel-b') as TabPanel;
    await settle(groupA, [tabA, panelA]);
    await settle(groupB, [tabB, panelB]);

    await step('a panel moved to another group is relinked', async () => {
      panelB.remove();
      groupB.append(panelA);
      await settle(groupB, [tabB, panelA]);
      await settle(groupA, [tabA]);

      expect(panelA.getAttribute('aria-labelledby')).toBe('tab-b');
      expect(tabB.getAttribute('aria-controls')).toBe('panel-a');
    });

    await step('a tab moved to another group is relinked', async () => {
      groupA.append(panelB);
      await settle(groupA, [panelB]);
      tabA.remove();
      tabB.remove();
      groupA.prepend(tabB);
      await settle(groupA, [tabB, panelB]);

      expect(tabB.getAttribute('aria-controls')).toBe('panel-b');
      expect(panelB.getAttribute('aria-labelledby')).toBe('tab-b');
    });
  },
};

// ──────────────────────────────────────────────────────────────
// TEST: Registration
// ──────────────────────────────────────────────────────────────

export const DependenciesTest: Story = {
  play: async ({ step }) => {
    await step('Tabs.define() also defines tabs and tab panels', () => {
      expect(Tabs.dependencies).toEqual(
        expect.arrayContaining([Tab, TabPanel])
      );
    });
  },
};
