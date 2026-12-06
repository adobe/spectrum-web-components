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

import {
  Description,
  Subtitle,
  Title,
  useOf,
} from '@storybook/addon-docs/blocks';
import React from 'react';

import {
  CopyForLlm,
  resolveComponentMarkdownPath,
} from './CopyForLlm.js';
import { GettingStarted } from './GettingStarted.js';
import { OverviewStory } from './OverviewStory.js';
import { StatusBadge } from './StatusBadge.js';

/**
 * The standard top of a Storybook docs page: title, status badge, subtitle,
 * description, overview story, and getting-started instructions. Genre-aware
 * via meta tags (`migrated`, `controller`, `utility`); component, pattern,
 * and controller pages all use this single block.
 *
 * Authors compose a docs page as:
 *
 *   <Meta of={Stories} />
 *   <DocsHeader />
 *   ...component-specific sections...
 *   <DocsFooter />
 */
// TODO(SWC-2558): default showSince to true once release-stamping automation keeps @since accurate.
export const DocsHeader = ({ showSince = false }: { showSince?: boolean }) => {
  const resolvedOf = useOf('meta', ['meta']);
  const tags: string[] = resolvedOf?.preparedMeta?.tags ?? [];
  const componentTag = resolvedOf?.preparedMeta?.component as
    | string
    | undefined;
  const markdownPath = resolveComponentMarkdownPath(componentTag);

  return (
    <>
      <div className="swc-DocsHeaderTop">
        <Title />
        {markdownPath && (
          <CopyForLlm markdownPath={markdownPath} label={componentTag} />
        )}
      </div>
      <StatusBadge showSince={showSince} />
      <Subtitle />
      <Description />
      <OverviewStory />
      <GettingStarted tags={tags} />
    </>
  );
};
