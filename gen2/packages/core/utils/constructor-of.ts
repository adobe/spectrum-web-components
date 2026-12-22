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
 * Returns the constructor of `instance`, typed as `base`, so instance code can
 * read static members, such as `VARIANTS`, that a subclass may override.
 *
 * TypeScript types `this.constructor` as `Function`, so a bare
 * `this.constructor as typeof SomeBase` cast compiles for any class. This
 * helper checks that `instance` is an instance of `base`; `base` is only used
 * for typing.
 *
 * @example
 * ```typescript
 * const { VARIANTS } = constructorOf(this, BadgeBase);
 * ```
 *
 * @param instance - The instance whose constructor to return.
 * @param _base - The class that `instance` is an instance of.
 */
export function constructorOf<
  C extends abstract new (...args: never[]) => object,
>(instance: InstanceType<C>, _base: C): C {
  return instance.constructor as C;
}
