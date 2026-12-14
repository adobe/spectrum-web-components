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

// Kept apart from blocks/UsageGuidance.tsx because stories files are type-checked
// without JSX support and can't import from a .tsx module.

/**
 * One titled guideline. Spectrum writes do and don't guidance into the title
 * itself ("Don't override color"), so there is no separate do/don't flag.
 */
export interface UsageGuidanceItem {
  title: string;
  /** Markdown. Link other docs pages with `/docs/<docs-id>`. */
  body: string;
}

export interface UsageGuidanceRelated {
  /** Custom element tag, for example `swc-button-group`. */
  tag: `swc-${string}`;
  /** Why a reader would reach for the related component instead. */
  reason: string;
}

/**
 * Shape of `parameters.docs.guidance` on a stories meta. Mirrors the sections
 * of a component page on spectrum.adobe.com.
 */
export interface UsageGuidanceParameter {
  /** URL of the spectrum.adobe.com page the content comes from. */
  source?: string;
  usage?: UsageGuidanceItem[];
  contentStandards?: UsageGuidanceItem[];
  related?: UsageGuidanceRelated[];
}
