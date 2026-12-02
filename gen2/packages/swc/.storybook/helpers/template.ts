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

import { nothing, type TemplateResult } from 'lit';
import {
  Directive,
  directive,
  type ElementPart,
  type PartInfo,
  PartType,
} from 'lit/directive.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { html as staticHtml, unsafeStatic } from 'lit/static-html.js';

type TemplateArgs = Record<string, unknown>;

const SLOT_SUFFIX = '-slot';
const EVENT_SUFFIX = '-event';
const DEFAULT_SLOT = 'default-slot';

type Binding =
  | { kind: 'cssProperty' }
  | { kind: 'event'; listener: EventListener }
  | { kind: 'property' }
  | { kind: 'attribute' };

const isPrimitive = (value: unknown): boolean =>
  value === null || (typeof value !== 'object' && typeof value !== 'function');

const observedAttributesOf = (element: Element): Set<string> => {
  const observed = (
    customElements.get(element.localName) as
      | { observedAttributes?: string[] }
      | undefined
  )?.observedAttributes;
  return new Set(Array.isArray(observed) ? observed : []);
};

/**
 * Binds story args to the element it sits on, following the arg key rules of
 * Storybook 11's web components render: `--*` keys set CSS custom
 * properties, `<name>-event` keys add listeners, and `*-slot` keys are left
 * to `template()`, which renders them as children.
 *
 * Primitive values for observed attributes, and for keys the element has no
 * property for (such as `role` or `aria-label`), are set as attributes, so
 * the docs code panel shows them. That matches
 * `@wc-toolkit/storybook-helpers`. Everything else is set as a property.
 */
class BindArgsDirective extends Directive {
  private bound = new Map<string, Binding>();

  constructor(partInfo: PartInfo) {
    super(partInfo);
    if (partInfo.type !== PartType.ELEMENT) {
      throw new Error('bindArgs() must be used in an element position.');
    }
  }

  render(_args: TemplateArgs): typeof nothing {
    return nothing;
  }

  override update(part: ElementPart, [args]: [TemplateArgs]): typeof nothing {
    const element = part.element as HTMLElement & Record<string, unknown>;

    for (const [key, binding] of this.bound) {
      if (args[key] == null) {
        this.unbind(element, key, binding);
      }
    }

    const observed = observedAttributesOf(element);
    for (const [key, value] of Object.entries(args)) {
      if (value == null || key.endsWith(SLOT_SUFFIX)) {
        continue;
      }
      const previous = this.bound.get(key);
      if (previous) {
        this.unbind(element, key, previous);
      }
      this.bound.set(key, this.bind(element, key, value, observed));
    }

    return nothing;
  }

  private bind(
    element: HTMLElement & Record<string, unknown>,
    key: string,
    value: unknown,
    observed: Set<string>
  ): Binding {
    if (key.startsWith('--')) {
      element.style.setProperty(key, String(value));
      return { kind: 'cssProperty' };
    }
    if (key.endsWith(EVENT_SUFFIX) && typeof value === 'function') {
      const listener = value as EventListener;
      element.addEventListener(key.slice(0, -EVENT_SUFFIX.length), listener);
      return { kind: 'event', listener };
    }
    if (key in element && !(observed.has(key) && isPrimitive(value))) {
      element[key] = value;
      return { kind: 'property' };
    }
    if (isPrimitive(value)) {
      if (value === false) {
        element.removeAttribute(key);
      } else {
        element.setAttribute(key, value === true ? '' : String(value));
      }
      return { kind: 'attribute' };
    }
    element[key] = value;
    return { kind: 'property' };
  }

  private unbind(
    element: HTMLElement & Record<string, unknown>,
    key: string,
    binding: Binding
  ): void {
    switch (binding.kind) {
      case 'cssProperty':
        element.style.removeProperty(key);
        break;
      case 'event':
        element.removeEventListener(
          key.slice(0, -EVENT_SUFFIX.length),
          binding.listener
        );
        break;
      case 'attribute':
        element.removeAttribute(key);
        break;
      case 'property':
        element[key] = undefined;
        break;
    }
    this.bound.delete(key);
  }
}

const bindArgs = directive(BindArgsDirective);

const namedSlotMarkup = (name: string, markup: string): string => {
  const container = document.createElement('template');
  container.innerHTML = markup;
  return Array.from(container.content.childNodes)
    .map((node) => {
      if (node instanceof Element) {
        node.setAttribute('slot', name);
        return node.outerHTML;
      }
      const text = node.textContent?.trim();
      return text ? `<span slot="${name}">${text}</span>` : '';
    })
    .join('');
};

const slotContent = (args: TemplateArgs): unknown[] =>
  Object.entries(args)
    .filter(([key, value]) => key.endsWith(SLOT_SUFFIX) && value != null)
    .map(([key, value]) => {
      if (typeof value !== 'string') {
        return value;
      }
      return key === DEFAULT_SLOT
        ? unsafeHTML(value)
        : unsafeHTML(namedSlotMarkup(key.slice(0, -SLOT_SUFFIX.length), value));
    });

/**
 * Returns a render function for `tagName` that turns story args into a Lit
 * template, for stories that render the element several times with different
 * args. `default-slot` and `<name>-slot` args render as children; `slot`
 * renders after them.
 *
 * @param tagName - The custom element tag, for example `swc-badge`.
 *
 * @example
 * const template = createTemplate('swc-badge');
 * template({ variant: 'positive', 'default-slot': 'Approved' });
 */
export const createTemplate = (tagName: string) => {
  const tag = unsafeStatic(tagName);
  return (args: TemplateArgs = {}, slot?: unknown): TemplateResult =>
    staticHtml`<${tag} ${bindArgs(args)}>${slotContent(args)}${slot ?? nothing}</${tag}>`;
};
