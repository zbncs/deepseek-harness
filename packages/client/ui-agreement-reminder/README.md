---
description: "Open the DeepSeek terms of use from a reminder after signing in."
kind: "package-reference"
---

# @deepseek-ai/dsh-client-ui-agreement-reminder

English | [中文](README.zh.md)

## Summary

After signing in to DeepSeek, open the published terms of use from the reminder or dismiss it and continue. Each observed successful sign-in can open one reminder in the current app page.

## Table of Contents

- [Use this package](#use-this-package)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

<a id="use-this-package"></a>
## Use this package

The Web bundle includes `ui-agreement-reminder` alongside [account settings](../ui-settings-account/README.md). The reminder opens from `shell.overlay` when the account state moves from an observed sign-in attempt to success. Restoring a stored login on page load leaves the reminder closed.

The terms link opens the Chinese document in the Chinese interface and the English document in the other interface languages. Dismissal lasts for that login attempt in the current page.

<a id="model-experience"></a>
## Model Experience

None, as the reminder renders only in the app page.

#### KV Cache effect

No model request prefix changes.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- The page must observe a pending sign-in attempt before its successful completion. A page opened after completion treats the account as already signed in.

<a id="dev-note"></a>
### Dev Note

The reminder shares the account settings stream through `accountUi` and owns its overlay registration and dismissal state.
