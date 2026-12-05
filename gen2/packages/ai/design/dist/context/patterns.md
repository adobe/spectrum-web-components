# Spectrum 2 patterns guide: AI Toolkit and Forms

Composable multi-element patterns shipped in `@adobe/spectrum-wc@2.0.0-beta.7`. Import only the registering `swc-<name>.js` entrypoints your view renders.

## AI Toolkit pattern (`@adobe/spectrum-wc/patterns/ai-toolkit/*`)

### Shipped AI Toolkit elements

| Element                      | Registering import                                                                                        | Slots                                                     | Key attributes                                                                       |
| ---------------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `<swc-ai-button>`            | `@adobe/spectrum-wc/patterns/ai-toolkit/ai-button/swc-ai-button.js`                                       | `default`, `icon`                                         | `size`, `icon`, `disabled`, `accessible-label`                                       |
| `<swc-conversation-thread>`  | `@adobe/spectrum-wc/patterns/ai-toolkit/conversation-thread/swc-conversation-thread.js`                   | `default`                                                 | None                                                                                 |
| `<swc-conversation-turn>`    | `@adobe/spectrum-wc/patterns/ai-toolkit/conversation-turn/swc-conversation-turn.js`                       | `default`                                                 | `type`, `accessible-label`                                                           |
| `<swc-message-feedback>`     | `@adobe/spectrum-wc/patterns/ai-toolkit/message-feedback/swc-message-feedback.js`                         | None                                                      | `status`, `group-label`, `positive-label`, `negative-label`                          |
| `<swc-message-sources>`      | `@adobe/spectrum-wc/patterns/ai-toolkit/message-sources/swc-message-sources.js`                           | `default`                                                 | `open`, `label`, `accessible-label`                                                  |
| `<swc-permission-request>`   | `@adobe/spectrum-wc/patterns/ai-toolkit/permission-request/swc-permission-request.js`                     | `default`, `details`, `actions`                           | `heading`, `resource`, `risk`, `decision`, `allow-label`, `deny-label`               |
| `<swc-pixel-loader>`         | `@adobe/spectrum-wc/patterns/ai-toolkit/pixel-loader/swc-pixel-loader.js`                                 | None                                                      | `icon`, `preset`, `paused`, `label`                                                  |
| `<swc-prompt-field>`         | `@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js`                                 | `attachment`, `legal`                                     | `disabled`, `generating`, `variant`, `size`, `loader`, `animate-loader`              |
| `<swc-response-status>`      | `@adobe/spectrum-wc/patterns/ai-toolkit/response-status/swc-response-status.js`                           | `label`, `default`                                        | `status`, `open`, `accessible-label`, `loader`                                       |
| `<swc-response-status-step>` | `@adobe/spectrum-wc/patterns/ai-toolkit/response-status/response-status-step/swc-response-status-step.js` | `label`, `description`                                    | `status`, `open`                                                                     |
| `<swc-suggestion-group>`     | `@adobe/spectrum-wc/patterns/ai-toolkit/suggestion/swc-suggestion-group.js`                               | `heading`, `default`                                      | `accessible-label`                                                                   |
| `<swc-suggestion-item>`      | `@adobe/spectrum-wc/patterns/ai-toolkit/suggestion-item/swc-suggestion-item.js`                           | `default`                                                 | None                                                                                 |
| `<swc-system-message>`       | `@adobe/spectrum-wc/patterns/ai-toolkit/system-message/swc-system-message.js`                             | `default`, `status`, `feedback`, `sources`, `suggestions` | None                                                                                 |
| `<swc-thread-alert>`         | `@adobe/spectrum-wc/patterns/ai-toolkit/thread-alert/swc-thread-alert.js`                                 | `default`, `actions`, `dismiss`                           | `variant`                                                                            |
| `<swc-tool-call>`            | `@adobe/spectrum-wc/patterns/ai-toolkit/tool-call/swc-tool-call.js`                                       | `parameters`, `result`, `error`, `actions`                | `tool-name`, `status`, `expanded`, `duration`, `summary`                             |
| `<swc-upload-attachment>`    | `@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment/swc-upload-attachment.js`                       | `thumbnail`, `badge`, `title`, `subtitle`, `actions`      | `type`, `size`, `dismissible`, `dismiss-label`, `progress-label`, `accessible-label` |
| `<swc-user-message>`         | `@adobe/spectrum-wc/patterns/ai-toolkit/user-message/swc-user-message.js`                                 | `default`, `thumbnail`                                    | `type`                                                                               |

### Conversational thread and prompt composer tree

Place `<swc-conversation-thread>` above `<swc-prompt-field>`. Inside the thread, group consecutive messages per participant inside `<swc-conversation-turn type="user">` or `<swc-conversation-turn type="system">`:

```ts
import '@adobe/spectrum-wc/swc.css';
import '@adobe/spectrum-wc/typography.css';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-thread/swc-conversation-thread.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/conversation-turn/swc-conversation-turn.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/user-message/swc-user-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/system-message/swc-system-message.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/swc-response-status.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/response-status/response-status-step/swc-response-status-step.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-feedback/swc-message-feedback.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/message-sources/swc-message-sources.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion/swc-suggestion-group.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/suggestion-item/swc-suggestion-item.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/prompt-field/swc-prompt-field.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/upload-attachment/swc-upload-attachment.js';
```

```html
<swc-conversation-thread>
  <swc-conversation-turn type="user">
    <swc-user-message type="copy">
      Summarize Q3 token contrast updates across dark surfaces.
    </swc-user-message>
  </swc-conversation-turn>

  <swc-conversation-turn type="system">
    <swc-system-message>
      <swc-response-status slot="status" status="complete">
        <span slot="label">Completed in 3 steps</span>
        <swc-response-status-step status="complete">
          <span slot="label">Loaded Spectrum 2 semantic color tokens</span>
        </swc-response-status-step>
      </swc-response-status>

      <div class="swc-Typography--prose">
        <p>
          Layer 2 and elevated surfaces use gray-75 in dark mode for separation.
        </p>
      </div>

      <swc-message-feedback slot="feedback"></swc-message-feedback>

      <swc-message-sources slot="sources" label="Sources (2)">
        <a href="https://spectrum-web-components.adobe.com">
          Spectrum 2 tokens reference
        </a>
        <a
          href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html"
        >
          WCAG 1.4.3
        </a>
      </swc-message-sources>

      <swc-suggestion-group slot="suggestions">
        <span slot="heading">Follow-up prompts</span>
        <swc-suggestion-item>Compare Layer 1 and Layer 2</swc-suggestion-item>
        <swc-suggestion-item>
          Generate a dark-theme card snippet
        </swc-suggestion-item>
      </swc-suggestion-group>
    </swc-system-message>
  </swc-conversation-turn>
</swc-conversation-thread>

<swc-prompt-field placeholder="Ask about Spectrum 2...">
  <swc-upload-attachment slot="attachment" type="card" dismissible>
    <span slot="title">tokens-audit.json</span>
    <span slot="subtitle">24 KB</span>
  </swc-upload-attachment>
  <p slot="legal" class="swc-Typography--links">
    AI responses can be inaccurate; verify outputs before shipping.
  </p>
</swc-prompt-field>
```

### Agentic tool calls, permission requests, and thread alerts

Use `<swc-tool-call>` for individual tool executions, `<swc-permission-request>` for scoped human-in-the-loop authorization, and `<swc-thread-alert>` for inline recoverable banners:

```ts
import '@adobe/spectrum-wc/patterns/ai-toolkit/tool-call/swc-tool-call.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/permission-request/swc-permission-request.js';
import '@adobe/spectrum-wc/patterns/ai-toolkit/thread-alert/swc-thread-alert.js';
```

```html
<swc-tool-call
  tool-name="api_validate"
  status="complete"
  duration="120ms"
  summary="0 lint errors"
  expanded
>
  <code slot="parameters">{"path": "src/app.html"}</code>
  <p slot="result">All Spectrum 2 elements and tokens validated cleanly.</p>
</swc-tool-call>

<swc-permission-request
  heading="Approve file write"
  resource="fs.write: DESIGN.md"
  risk="medium"
>
  <p>Regenerate DESIGN.md from live @adobe/swc-tokens.</p>
  <p slot="details">Writes repo-root DESIGN.md only.</p>
</swc-permission-request>

<swc-thread-alert variant="notice">
  Rate limit approaching; queued requests will resume automatically.
</swc-thread-alert>
```

### AI Toolkit composition rules

- **Attachment homogeneity**: do not mix `type="card"` and `type="media"` inside the same `<swc-prompt-field>` attachment strip or `<swc-user-message>` group.
- **Latest-turn suggestions**: render `slot="suggestions"` only on the latest system turn and remove it from earlier turns when conversation state advances.
- **Application-owned security**: `<swc-tool-call>` (`swc-tool-call-approve` / `swc-tool-call-deny`) and `<swc-permission-request>` (`swc-permission-allow` / `swc-permission-deny`) collect UI intent only. Validate request IDs in application state, never trust `tool-name` or `resource` as an auth token, and treat tool output as untrusted text.

## Forms pattern (native `<form>` + `ElementInternals`)

### Core form elements

| Element              | Registering import                                               | Slots                                           | Key attributes                                                                                              |
| -------------------- | ---------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `<swc-button>`       | `@adobe/spectrum-wc/components/button/swc-button.js`             | `default`, `icon`                               | `variant`, `fill-style`, `static-color`, `truncate`, `justified`, `pending`                                 |
| `<swc-button-group>` | `@adobe/spectrum-wc/components/button-group/swc-button-group.js` | `default`                                       | `size`, `orientation`, `disabled`, `align`                                                                  |
| `<swc-radio>`        | `@adobe/spectrum-wc/components/radio-group/swc-radio.js`         | `label`, `description`                          | `value`, `checked`, `disabled`                                                                              |
| `<swc-radio-group>`  | `@adobe/spectrum-wc/components/radio-group/swc-radio-group.js`   | `default`, `label`, `description`, `error-text` | `size`, `accessible-describedby`, `accessible-label`, `accessible-labelledby`, `emphasized`, `field-status` |
| `<swc-text-field>`   | `@adobe/spectrum-wc/components/text-field/swc-text-field.js`     | `label`, `prefix`, `description`, `error-text`  | `size`, `accessible-describedby`, `accessible-label`, `accessible-labelledby`, `value`, `name`              |

### Accessible inline-validated form composition tree

Combine native `<form novalidate>` and `FormData` with Spectrum 2 form-associated custom elements (`name`, `required`, `slot="label"`, `slot="description"`, `slot="error-text"`, and `fieldStatus = 'invalid'`):

```ts
import '@adobe/spectrum-wc/swc.css';
import '@adobe/spectrum-wc/components/text-field/swc-text-field.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio-group.js';
import '@adobe/spectrum-wc/components/radio-group/swc-radio.js';
import '@adobe/spectrum-wc/components/button-group/swc-button-group.js';
import '@adobe/spectrum-wc/components/button/swc-button.js';
```

```html
<form id="workspace-form" novalidate>
  <swc-text-field name="workspace" required minlength="3">
    <span slot="label">Workspace name</span>
    <span slot="description">Use at least 3 characters.</span>
    <span slot="error-text">
      Enter a workspace name with 3 or more characters.
    </span>
  </swc-text-field>

  <swc-radio-group name="visibility" selected="private" required>
    <span slot="label">Visibility</span>
    <swc-radio value="private">
      <span slot="label">Private</span>
    </swc-radio>
    <swc-radio value="team">
      <span slot="label">Team</span>
    </swc-radio>
  </swc-radio-group>

  <swc-button-group>
    <swc-button variant="secondary" fill-style="outline" type="reset">
      Reset
    </swc-button>
    <swc-button variant="accent" type="submit">Create workspace</swc-button>
  </swc-button-group>

  <output role="status"></output>
</form>
```

```js
const form = document.querySelector('#workspace-form');
const fields = [...form.querySelectorAll('swc-text-field, swc-radio-group')];
const statusOutput = form.querySelector('output');

async function validateField(field) {
  if (!field.willValidate) {
    return true;
  }
  if (field.fieldStatus === 'invalid') {
    field.fieldStatus = undefined;
    await field.updateComplete;
  }
  if (!field.checkValidity()) {
    field.fieldStatus = 'invalid';
    await field.updateComplete;
    return false;
  }
  return true;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  let firstInvalid = null;
  for (const field of fields) {
    const valid = await validateField(field);
    if (!valid && !firstInvalid) {
      firstInvalid = field;
    }
  }
  if (firstInvalid) {
    firstInvalid.focus();
    return;
  }
  const data = new FormData(form, event.submitter);
  statusOutput.textContent = `Created ${data.get('workspace')} (${data.get('visibility')})`;
});
```

### Forms rules

- Always supply `<span slot="label">` (never rely on `placeholder` alone).
- Validate on completed edits (`change`) and `submit`, not on every keystroke, unless immediate feedback such as password strength requires `input`.
- Keep the submit button enabled so keyboard and screen-reader users can trigger validation and move focus to the first invalid control.
