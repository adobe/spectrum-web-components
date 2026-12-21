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

/**
 * Compositions of several components, for the cross-component integration
 * suite (`*.a11y.spec.ts` in this folder) and the axe scan. They load in the
 * dev and ci-a11y Storybooks only, not in the published docs.
 */

import { html } from 'lit';
import type { Meta, StoryObj as Story } from '@storybook/web-components';

import '@adobe/spectrum-wc/components/action-button/swc-action-button.js';
import '@adobe/spectrum-wc/components/action-group/swc-action-group.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
import '@adobe/spectrum-wc/components/menu/swc-menu.js';
import '@adobe/spectrum-wc/components/menu-item/swc-menu-item.js';
import '@adobe/spectrum-wc/components/popover/swc-popover.js';
import '@adobe/spectrum-wc/components/tooltip/swc-tooltip.js';
import '@adobe/spectrum-wc-icons/swc-icon-copy.js';
import '@adobe/spectrum-wc-icons/swc-icon-cut.js';
import '@adobe/spectrum-wc-icons/swc-icon-delete.js';

export default {
  title: 'Compositions',
  parameters: { docs: { disable: true, page: null } },
  tags: ['!autodocs', 'dev'],
} satisfies Meta;

// ──────────────────────────
//    OVERLAY STORIES
// ──────────────────────────

// A tooltip and a popover with separate triggers, and a popover whose content
// has a button with its own tooltip, so a tooltip can open above or below a
// popover.
export const TooltipAndPopover: Story = {
  render: () => html`
    <swc-button id="tooltip-trigger">Save</swc-button>
    <swc-tooltip id="tooltip" for="tooltip-trigger">
      Save your changes
    </swc-tooltip>
    <swc-button id="popover-trigger">Open settings</swc-button>
    <swc-popover id="popover" for="popover-trigger" accessible-label="Settings">
      <swc-button id="inner-trigger">Reset</swc-button>
      <swc-tooltip id="inner-tooltip" for="inner-trigger">
        Restore the default settings
      </swc-tooltip>
    </swc-popover>
  `,
};

// A menu whose trigger is inside a popover.
export const MenuInPopover: Story = {
  render: () => html`
    <swc-button id="settings-trigger">Settings</swc-button>
    <swc-popover
      id="settings"
      for="settings-trigger"
      accessible-label="Settings"
    >
      <p id="settings-text">Document settings</p>
      <swc-button id="menu-trigger">Actions</swc-button>
      <swc-menu id="menu" for="menu-trigger">
        <swc-menu-item id="cut"><span slot="label">Cut</span></swc-menu-item>
        <swc-menu-item id="copy"><span slot="label">Copy</span></swc-menu-item>
        <swc-menu-item id="paste">
          <span slot="label">Paste</span>
        </swc-menu-item>
      </swc-menu>
    </swc-popover>
    <swc-button id="outside">Outside</swc-button>
  `,
};

// A popover, a menu, and a tooltip, each with its own trigger.
export const OverlayClosePaths: Story = {
  render: () => html`
    <swc-button id="popover-trigger">Popover</swc-button>
    <swc-popover id="popover" for="popover-trigger" accessible-label="Details">
      Popover content
    </swc-popover>
    <swc-button id="menu-trigger">Menu</swc-button>
    <swc-menu id="menu" for="menu-trigger">
      <swc-menu-item id="cut"><span slot="label">Cut</span></swc-menu-item>
      <swc-menu-item id="copy"><span slot="label">Copy</span></swc-menu-item>
    </swc-menu>
    <swc-button id="tooltip-trigger">Tooltip</swc-button>
    <swc-tooltip id="tooltip" for="tooltip-trigger">
      Tooltip content
    </swc-tooltip>
    <swc-button id="outside">Outside</swc-button>
  `,
};

// ──────────────────────────
//    TOOLBAR STORIES
// ──────────────────────────

// Icon-only action buttons in an action group, each named by its accessible
// label and described by a tooltip. The tooltips follow the group, so they
// aren't items of its roving tab stop. The button after the toolbar gives Tab
// a target: past the last tab stop, Firefox wraps focus back to the first one.
export const ToolbarWithTooltips: Story = {
  render: () => html`
    <div role="toolbar" aria-label="Clipboard">
      <swc-action-group id="group" accessible-label="Clipboard actions">
        <swc-action-button id="cut" accessible-label="Cut">
          <swc-icon-cut slot="icon"></swc-icon-cut>
        </swc-action-button>
        <swc-action-button id="copy" accessible-label="Copy">
          <swc-icon-copy slot="icon"></swc-icon-copy>
        </swc-action-button>
        <swc-action-button id="delete" accessible-label="Delete">
          <swc-icon-delete slot="icon"></swc-icon-delete>
        </swc-action-button>
      </swc-action-group>
      <swc-tooltip id="cut-tooltip" for="cut">Cut</swc-tooltip>
      <swc-tooltip id="copy-tooltip" for="copy">Copy</swc-tooltip>
      <swc-tooltip id="delete-tooltip" for="delete">Delete</swc-tooltip>
    </div>
    <swc-button id="outside">Outside</swc-button>
  `,
};
