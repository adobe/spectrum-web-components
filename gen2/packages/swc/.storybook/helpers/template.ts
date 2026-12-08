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

const DEFAULT_SLOT = 'default-slot';
const SUFFIXES = {
  slot: '-slot',
  event: '-event',
  part: '-part',
  state: '-state',
  method: '-method',
} as const;

type SuffixKind = keyof typeof SUFFIXES;

/** What an element looked like before an arg was first bound to it. */
type Original = {
  property: unknown;
  attribute: string | null;
  style: string;
};

type Binding = { value: unknown; original: Original } & (
  | { kind: 'cssProperty' }
  | { kind: 'event'; eventName: string; listener: EventListener }
  | { kind: 'property' }
  | { kind: 'attribute' }
);

// `data-*` and `aria-*` keys are always plain attributes, even when they end
// in a category suffix (for example the VRT helpers' `data-force-state`).
const suffixOf = (key: string): SuffixKind | undefined =>
  /^(data|aria)-/.test(key)
    ? undefined
    : (Object.keys(SUFFIXES) as SuffixKind[]).find((kind) =>
        key.endsWith(SUFFIXES[kind])
      );

const nameWithoutSuffix = (key: string, kind: SuffixKind): string =>
  key.slice(0, -SUFFIXES[kind].length);

const isPrimitive = (value: unknown): boolean =>
  value === null || (typeof value !== 'object' && typeof value !== 'function');

const isUnset = (value: unknown): boolean => value == null || value === '';

const observedAttributesOf = (tagName: string): Set<string> => {
  const observed = (
    customElements.get(tagName) as { observedAttributes?: string[] } | undefined
  )?.observedAttributes;
  return new Set(Array.isArray(observed) ? observed : []);
};

// A key the element declares (a property or an observed attribute) binds to
// the element even when it happens to end in a category suffix.
const isElementKey = (tagName: string, key: string): boolean => {
  const prototype = customElements.get(tagName)?.prototype;
  return (
    (prototype !== undefined && key in prototype) ||
    observedAttributesOf(tagName).has(key)
  );
};

/**
 * Binds story args to the element it sits on, following the arg key rules of
 * Storybook 11's web components render: `--*` keys set CSS custom
 * properties, `<name>-event` keys add listeners, and `-slot`, `-part`,
 * `-state`, and `-method` keys are left to `createTemplate()`.
 *
 * Primitive values for observed attributes, and for keys the element has no
 * property for (such as `role` or `aria-label`), are set as attributes, so
 * the docs code panel shows them. Everything else is set as a property. A
 * key whose value is unchanged since the last render is left alone, and an
 * arg that is removed restores what the element had before it was bound.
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

    const observed = observedAttributesOf(element.localName);
    for (const [key, value] of Object.entries(args)) {
      if (value == null || isRenderedByTemplate(element.localName, key)) {
        continue;
      }
      const previous = this.bound.get(key);
      if (previous && Object.is(previous.value, value)) {
        continue;
      }
      if (previous?.kind === 'event') {
        element.removeEventListener(previous.eventName, previous.listener);
      }
      const original = previous?.original ?? {
        property: element[key],
        attribute: element.getAttribute(key),
        style: element.style.getPropertyValue(key),
      };
      this.bound.set(key, this.bind(element, key, value, observed, original));
    }

    return nothing;
  }

  private bind(
    element: HTMLElement & Record<string, unknown>,
    key: string,
    value: unknown,
    observed: Set<string>,
    original: Original
  ): Binding {
    if (key.startsWith('--')) {
      element.style.setProperty(key, String(value));
      return { kind: 'cssProperty', value, original };
    }
    if (
      suffixOf(key) === 'event' &&
      typeof value === 'function' &&
      !(key in element)
    ) {
      const eventName = nameWithoutSuffix(key, 'event');
      const listener = value as EventListener;
      element.addEventListener(eventName, listener);
      return { kind: 'event', eventName, listener, value, original };
    }
    if (key in element && !(observed.has(key) && isPrimitive(value))) {
      element[key] = value;
      return { kind: 'property', value, original };
    }
    if (isPrimitive(value)) {
      if (value === false) {
        element.removeAttribute(key);
      } else {
        element.setAttribute(key, value === true ? '' : String(value));
      }
      return { kind: 'attribute', value, original };
    }
    element[key] = value;
    return { kind: 'property', value, original };
  }

  private unbind(
    element: HTMLElement & Record<string, unknown>,
    key: string,
    binding: Binding
  ): void {
    const { original } = binding;
    switch (binding.kind) {
      case 'cssProperty':
        if (original.style) {
          element.style.setProperty(key, original.style);
        } else {
          element.style.removeProperty(key);
        }
        break;
      case 'event':
        element.removeEventListener(binding.eventName, binding.listener);
        break;
      case 'attribute':
        if (original.attribute === null) {
          element.removeAttribute(key);
        } else {
          element.setAttribute(key, original.attribute);
        }
        break;
      case 'property':
        element[key] = original.property;
        break;
    }
    this.bound.delete(key);
  }
}

const bindArgs = directive(BindArgsDirective);

// Slot, part, state, and method keys are rendered by `createTemplate()` (or,
// for methods, ignored) unless the element declares the key itself.
const isRenderedByTemplate = (tagName: string, key: string): boolean => {
  const kind = suffixOf(key);
  return kind !== undefined && kind !== 'event' && !isElementKey(tagName, key);
};

// Gives each top-level node of `markup` the slot `name`; text nodes are
// wrapped in a span so they can carry the attribute.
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
      if (!text) {
        return '';
      }
      const span = document.createElement('span');
      span.slot = name;
      span.textContent = text;
      return span.outerHTML;
    })
    .join('');
};

const slotContent = (tagName: string, args: TemplateArgs): unknown[] =>
  Object.entries(args)
    .filter(
      ([key, value]) =>
        suffixOf(key) === 'slot' && value != null && !isElementKey(tagName, key)
    )
    .map(([key, value]) => {
      if (typeof value !== 'string') {
        return value;
      }
      return key === DEFAULT_SLOT
        ? unsafeHTML(value)
        : unsafeHTML(namedSlotMarkup(nameWithoutSuffix(key, 'slot'), value));
    });

// `<name>-part` and `<name>-state` args hold CSS declarations for
// `::part(<name>)` and `:state(<name>)`. Each style element gets its own
// number, and its rules select only the element right after it, so sibling
// instances keep their own styles. Storybook's render scopes the rules with
// `@scope { :scope > style + … }`, which works for its single element but
// matches every sibling instance here.
let styleCount = 0;

const scopedStyles = (tagName: string, args: TemplateArgs): unknown => {
  const rules = Object.entries(args).flatMap(([key, value]) => {
    const kind = suffixOf(key);
    if (isUnset(value) || isElementKey(tagName, key)) {
      return [];
    }
    if (kind === 'part') {
      return [
        `${tagName}::part(${nameWithoutSuffix(key, 'part')}) { ${String(value)} }`,
      ];
    }
    if (kind === 'state') {
      return [
        `${tagName}:state(${nameWithoutSuffix(key, 'state')}) { ${String(value)} }`,
      ];
    }
    return [];
  });
  if (rules.length === 0) {
    return nothing;
  }
  styleCount += 1;
  const style = `style[data-template-style="${styleCount}"]`;
  const scoped = rules.map((rule) => `${style} + ${rule}`).join(' ');
  return unsafeHTML(
    `<style data-template-style="${styleCount}">${scoped}</style>`
  );
};

/**
 * Returns a render function for `tagName` that turns story args into a Lit
 * template, for stories that render the element several times with different
 * args. `default-slot` and `<name>-slot` args render as children, followed by
 * `children`; `<name>-part` and `<name>-state` args render as a scoped style
 * element before the element.
 *
 * @param tagName - The custom element tag, for example `swc-badge`.
 * @returns A function taking story args, plus optional extra children, that
 *   returns the element's template.
 *
 * @example
 * const template = createTemplate('swc-badge');
 * template({ variant: 'positive', 'default-slot': 'Approved' });
 */
export const createTemplate = (tagName: string) => {
  const tag = unsafeStatic(tagName);
  return (args: TemplateArgs = {}, children?: unknown): TemplateResult =>
    staticHtml`${scopedStyles(tagName, args)}<${tag} ${bindArgs(args)}>${slotContent(tagName, args)}${children ?? nothing}</${tag}>`;
};
