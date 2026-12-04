# Changelog

All notable changes to AbstractFlow will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [Unreleased]

## [0.14.3] - 2026-12-04

Works with AbstractGateway 0.27.0 (which runs AbstractRuntime 0.24.0). The model states below come
from that gateway; a 0.26.x gateway shows the same model list with no state. With an older runtime,
the new inputs `allow_early_end`, `fade_out_s`, `structure_fill` and `silence_after_song_end` are not
sent.

### Added
- Generate Music has an input for every request field a music backend reads: `allow_early_end`,
  `fade_out_s`, `structure_fill` and `silence_after_song_end` join `lyrics`, `duration_s`, `seed`,
  `instrumental`, `bpm`, `keyscale`, `timesignature`, `vocal_language` and the others. A backend
  that has no such option refuses it. `extra` carries only a backend's own options that have no input
  of their own (sampling settings).
- The music model picker lists every model the gateway declares for the backend, with its state in
  words on a line of its own under its name: "Not downloaded · 9.6 GB" (the size when the gateway
  gives it), "Downloaded · cannot run here", or "Cannot run here" (a remote service, or a model whose
  download state the gateway does not know: no download is claimed). No cause is added that the
  gateway does not give. Every model stays selectable and is kept as chosen.
- Before the run, the node, the Properties drawer and the Run dialog say when the chosen model cannot
  run. For a model that is not downloaded they say how to download it: in the gateway console's
  Multimodal tab, Outputs › Music (Configure, choose the model, Save, which makes it the gateway's
  default music model, then Download), or, without changing the default, on the gateway's machine:
  `abstractcore models download <backend> <model>`. A run never downloads weights.
- A finished Generate Music step shows the backend and the model that produced the song, as the run
  reports them (`backend_id`, `model`, `model_id_source`), next to the player.

### Changed
- The music pickers (Properties drawer, node, Run dialog, Models panel) show every backend the gateway
  lists, as it names them, with no list kept in the editor; a backend that cannot run on the gateway's
  machine reads "not usable here" with the plugin's reason under it.
- A provider or model name can be typed (the short name `minimax-music3` or the registered id
  `abstractmusic:minimax-music3`) and is stored exactly as typed; the gateway resolves it.
- A Generate Music true/false input left unset reads "The model's default" (nothing is sent; some
  models default to on). `seed`, `num_inference_steps` and `sample_rate` take whole numbers only.
- An empty music provider reads "Auto (Gateway default)" everywhere, the Run dialog included.
- A new Generate Music node names no output format: the model writes its own (MiniMax-Music3 WAV,
  ElevenLabs Music MP3). The format field offers the formats the gateway reports, otherwise takes free
  text; empty sends none.
- **Migration**: a flow saved with `format: wav` on Generate Music keeps it (clear the field to use the
  model's own format). A legacy Generate Music facade node loses its `provider` / `model` (the LLM of
  the old wrapper, which a music run never read) instead of carrying them as `runtime_provider` /
  `runtime_model`.

### Fixed
- Generate Music listed no models when the node carried the registered backend id
  (`abstractmusic:minimax-music3`): the pickers now ask the gateway for the name as given and show its
  answer as it is, without filtering it again by spelling.
- A provider the gateway refuses was shown as an empty list. The Properties drawer and the Run dialog
  now show the gateway's sentence (it lists the registered backends) and keep the value the flow
  carries.
- The node lower-cased a typed provider and stored it apart from the Properties drawer, so the two
  could disagree; both now write the same value in the same places.
- A saved `format` was hidden on the compact Generate Music node; it is shown.
- Editing lyrics of several lines on the node joined them into one line. Text of several lines is shown
  read-only on the node, its line breaks marked, and edited in Properties.
- A generated audio artifact with no stated type was relabelled `audio/wav` and downloaded as `.wav`;
  it keeps the type the gateway serves (`.mp3` for `audio/mpeg`). An audio file served as
  `application/octet-stream` previews by its extension.

## [0.14.2] - 2026-11-10

### Changed
- A new Agent node starts with `max_iterations` 50 (was 20), the framework default (AbstractRuntime
  `DEFAULT_MAX_ITERATIONS`). The editor reads the number from one place
  (`AGENT_MAX_ITERATIONS_DEFAULT`): the new-node seed, the backfill for an old Agent node saved without the pin, the
  Properties field's fallback and the canvas's "is this the default" check. A value the author set is kept as saved:
  a 7 stays 7 and a flow saved with 20 keeps 20 (open the node to raise it). The node catalog and `llms-full.txt`
  show the new seed.

## [0.14.1] - 2026-11-07

Needs `@abstractframework/ui-kit` ^0.9.19 (its model picker and send-time check). AbstractGateway 0.21.0 also drops an
MTP request the model cannot honour, so a flow saved with an old MTP choice still runs.

### Changed
- Changing the model of an Agent or LLM call node resets its reasoning and MTP to the gateway default, and MTP is
  offered only for models the gateway says support it (operator rule 2026-11-07). The nodes use the shared kit model
  picker instead of Flow's own controls; the Run dialog sends only the reasoning and MTP the selected model can use.
  An MTP depth is sent only when the gateway's card for the run's model is known (a flow with several text models, or a
  card still loading, runs without the depth); an explicit Off is always kept.
- Reasoning choices follow the model the gateway describes, never its name (operator rule 2026-11-07). The On Flow
  Start/End defaults, the Run dialog and the reasoning pin on Agent and LLM call nodes offered reasoning levels to any
  model whose name matched a text pattern (gpt-5, qwen3, "thinking"...), and the canvas pin fell back to a fixed
  ladder. They now offer exactly the levels the gateway's capability card lists for the selected model (the kit's
  `reasoningFacts`, as the kit model picker on the nodes does); a model the card gives no levels offers none, and a
  saved level the card does not list stays visible as "(saved)" on the node.
- Run dialog: a reasoning level is left out of the run only when the selected model's capability card rules it out
  (a level the card does not list, or a model without reasoning). When the gateway does not describe the model's
  reasoning, the level is sent as chosen (the kit's `usableReasoning`: unknown is not unsupported); it used to be
  dropped because the dialog offered no levels for that model.

## [0.14.0] - 2026-11-04

Needs AbstractRuntime 0.17.0 (Compare reads text next to a number or true/false exactly), which AbstractGateway 0.20.0 installs, and `@abstractframework/ui-kit` ^0.9.14 with `@abstractframework/panel-chat` ^0.8.1 and `@abstractframework/app-server` ^0.1.13.

### Fixed
- A value typed on an unwired input takes the input's type (root ADR 0049). A number input stores a number and a
  true/false input a boolean; an input that shares its type with others of its node (Compare's `a` and `b`,
  Coalesce, the `default` of Get Property, Get Element, Get Random Element and Get Variable, declared as a template
  `typeVar`) takes the type wired to them, so `5` typed in Compare `b` next to a wired number is the number 5 and
  `a == b` holds. With nothing wired, a typed value is text. A small tag beside the box says the type; a value that
  is not of its input's type (including a whole number beyond 2^53, which cannot be stored exactly) is flagged
  under its row and refused by the run checks; a rewire converts a value when the conversion is exact. A flow saved by 0.13.0 with such a value stored as text is converted when you open
  it, with a notice, and keeps the stored text until you save it. A flow run without being opened and saved
  again: AbstractRuntime 0.17.0's Compare reads text next to a number or true/false with the editor's grammar
  (`"5"` is 5, `"true"` is true) and stops the run, naming the node and the pin, when the text is not one.
- Run dialog: a flow input wired only to Decision `model` inputs picks from the decision models
  (`provider/model` handles from the `output.decision` route) instead of being a text-model picker
  disabled behind "Pick provider…". A model input of a form with no provider input can be picked or
  typed on its own; it waits for a provider only when the form has one.
- Run dialog: a run that ends in a fraction of a second showed an invented "On Flow End" step and
  the last node's answer as its Final Result. The final result is now the run record's output, and a
  flow with an On Flow End never gets an invented end row.
- Run dialog: the type after a field's label no longer repeats the label ("model (model)"); a field that picks a
  decision model says "(decision model)".
- The "Decision triage" example loads with every wire drawn: its end output `model` (a text, the
  provider/model that answered) is now `answered_by`; an end pin named `model` is a model picker
  that a text cannot feed.

## [0.13.0] - 2026-11-02

Needs AbstractRuntime 0.16.0 (the Decision node and the Ask User question policy) and `@abstractframework/ui-kit` ^0.9.12 with `@abstractframework/panel-chat` ^0.7.0.

### Fixed
- Typing into an unwired `any` input on a node card (Make Array's elements, Is Empty's text) stores the text as the pin's value; writing an expression is the explicit fx control. A plain word used to be stored as a pin expression and failed at run time as an undefined Python name.
- Setting a value on a card pin replaces an ƒx expression on that pin, and `array` pins whose items are strings (a Decision's `options` / `levels`) are typed on the card as one comma-separated line.

### Added
- **Decision** node (`decide`), a first-level node in the palette's Essentials next to Agent and LLM Call: one
  question about one text, answered in a single pass by a decision model (Kev / Lev / Laya locally, Jev through
  `typesafe`). The Properties panel's question type (`choice` | `noul` | `score`), options and levels rewrite the
  typed output pins (`choice`/`confidence`/`probabilities`, `noul`/`verdict`, `score`/`level`/`confidence`/
  `probabilities`) plus `answer`, `model`, `success`; the pins carry JSON Schemas (option/level enums, probability
  keys) so Break Object splits `answer` and Switch syncs its cases from `choice` or `level`. `question_type` is an
  enum pin: a select on the card as in the panel (an enum-typed text pin now renders its schema's values inline,
  `pinEnumOptions`), and a pin-default edit of a Decision node re-derives its outputs in the store. `provider`
  (type `provider`) and `model` (type `model`) are the usual catalog pickers scoped to the decision catalog
  (`useDecisionCatalog`: providers with an `output.decision` model, that provider's models; a `provider/model`
  handle can still be typed, and the node sends both pins to the runtime). A wire dragged out of an array input
  (`options`, `levels`) onto the canvas offers the flow's existing array outputs to wire in, then Make Array and
  a relay. Run checks require `state`, `question`, options for a choice and two levels for a score; the node runs
  only where the Gateway advertises the `decision` contract (`src/utils/decisionPins.ts`). Needs AbstractRuntime
  0.16.0.
- **Ask User: question policy.** Properties offer **Question policy**: *Standard question* (as before), *Essential*
  (waits for an answer) or *Clarification*, which declares how long to wait (120 to 300 seconds, 180 by default) and
  what happens if no answer arrives; the fallback is required, and silence never counts as consent. The node gains a
  `question` input and `timed_out`, `fallback` and `question` outputs, so a flow can branch on an expired
  clarification. Saved in the node's `effectConfig.question`; the run checks refuse a clarification without a
  fallback or with a deadline outside 120 to 300 seconds. Needs AbstractRuntime 0.16.0.

### Changed
- Every chat box uses the shared rounded multiline composer from `@abstractframework/panel-chat` 0.7.0:
  the authoring assistant and Follow Up (Ctrl/Cmd+Enter sends, since each starts a run), the code
  assistant and the run window's waiting input and Continue (Enter sends, Shift+Enter adds a line);
  attachments through the + button or drag and drop. The dependency moves from panel-chat 0.5 to
  0.7, which also brings the 0.6 docs assistant wording and read-aloud behaviour; requires
  `@abstractframework/ui-kit` ^0.9.12.
- **Run window: On Flow Start shows the flow's inputs.** Selecting the start step lists the flow's own inputs
  under *Run parameters*, an input with no value marked *not set*; what the gateway adds at start (the workflow
  selection, the workspace settings, session flags) sits apart under a folded section; the same values are no
  longer repeated in a second preview below. A flow with no inputs of its own says so.
- The top bar's account is the kit's account widget (the docs button, Appearance, About and the account are the
  same kit components in every AbstractFramework app). Signed in, one button shows the person icon,
  your name and the connection light; its menu holds Signed in as, Gateway, Copy user id and Disconnect. It replaces
  the Disconnect pill. `AfTopBarActions` gets `identity="menu"` and the app server's connection status
  (`topBarConnectionState`).

## [0.12.1] - 2026-10-28

Needs AbstractRuntime 0.15.1 for the list semantics (backlog 0862 there): on an older runtime Is Empty on an empty list returns false.

### Changed

- **Is Empty takes a text or a list.** Its input (runtime id `text`, now labelled `value`) accepts any value, so a list variable is checked with one node: nothing, an empty text, or a list or object with no items is empty (QA 2026-10-28 (e)). Flows saved before open with the input retyped (a label you changed is kept). Its help says what counts as empty, with the email-triage example (Get Variable → Is Empty → If). Unwired, the node keeps its text field.

## [0.12.0] - 2026-10-28

Operator QA of the email-triage automation (backlog 0160). Works with the released AbstractRuntime and AbstractGateway; the Is Empty change for lists waits for an AbstractRuntime release and is not in this version.

### Fixed

- **Compare shows the operator it runs.** A Compare with no operator chosen runs `==` (the runtime's default), but its folded card showed "=?", so "Array Length == 0" read as "has items" and an email-triage run with 2 important emails ended through "No important emails detected" (reproduced through AbstractRuntime with 5 emails, 2 important: the list variable held 2, the condition was `2 == 0`). The folded and open card now show `==`, and the operator list offers `!=` (the runtime always accepted it).
- **After the run no longer says "the title was empty" when Notify me was never reached.** An older flow's On Flow End `notify` pin with nothing wired and no value made every run's outcome carry `notify: null`, which the gateway reports as an empty title. Such an inert pin is now removed when the flow opens (a used one is kept; save the flow so its runs no longer carry it), and the sentences say what happened: "Nothing to notify: the run did not reach a Notify me step." (and, for an older notify without a title, "…, and On Flow End’s notify (older flows) had no title.").

### Added

- **Node help.** **Help** in Properties opens a dialog (the kit's `AfModal`) with what the node is for, how it behaves, each input and output (name, type, meaning) and examples; written help for On Flow End, Notify me, Compare, Is Empty, Join, Add to List Variable, Get Variable, Array Length and If, the node's own words for every other node. It replaces the explanatory lines that sat under On Flow End's `notify` and `note` pins on the canvas.
- **Run as if triggered: which mailbox.** A mail trigger's test run says which mailbox it reads (**Mailbox for this test run**) and, with several, lets you pick another of your readable mailboxes (`GET /api/gateway/me/email`, by address, the main one first). The pick rides the sample request (`trigger.config.account` of `POST /api/gateway/triggers/sample`) for that run only; the automation keeps its own, and the panel says so.
- **Join: New line.** The delimiter is a list (Comma, Comma and space, New line, Blank line, Space, Tab) or **Custom…**, a text where `\n` is a new line and `\t` a tab, stored as those escapes (AbstractRuntime's Join reads them).

## [0.11.0] - 2026-10-28

Trigger connections need an AbstractGateway that serves `/api/gateway/triggers/connections` and accepts `trigger.connection_id` in `automation_defaults`; against an older Gateway the Automation dialog says connections are unavailable. The trigger event works with any Runtime that delivers `input_data.event`.

### Added

- **Notify me: Where is live.** Properties offers **All my channels**, **Tray**, **Watch and phone** and **Email** as chips (several allowed; All my channels clears the choice, removing the last chip returns to it); the card says what is chosen ("You: all my channels", "You: watch and phone", "You: tray · email"). The choice is saved in the node's `effectConfig.channels` (`["watch", "phone"]`; absent = every channel, so older flows behave as before) and the compiled workflow passes it to the gateway (AbstractRuntime: `channels` / `recipient` on the PUBLISH_EVENT payload), where the tray, push (watch first among the listed) and the email outbox each honour it; email is now sent for Notify me when Email is among its channels (All my channels included) and a mailbox is connected. After the run shows "asked: watch, phone" beside the deliveries. Who stays **Me**. Docs: [Web editor > Publish](docs/web-editor.md#publish), What happens after On Flow End.
- **After the run** (framework ADR-0041 "No hidden effects after a flow"). The run window's last section, for a triggered flow and any run an automation started, reads `GET /api/gateway/runs/{run_id}/after` and says what arrived ("4 new emails: “O” from … and 3 more" · "When mail arrives in …"), when the run started and ended, its note, the alert it raised and where it came from (Notify me, an older flow's notify, a failure, an approval waiting for you on one of its steps) and each delivery: channel, route (push notification, shown by the app, email), device, time, or why it was not delivered; when nothing rang, why ("Nothing to notify: the title was empty."). Spinner until the gateway answered, Retry after every try failed (ADR-0039); read again for a few seconds while deliveries are recorded.
- **On Flow End records the outcome; Notify me acts.** A new triggered flow's On Flow End has `response`, `success` and `note` (a short line of what happened and why, kept with the run, shown in After the run) and no `notify` pin; the canvas note says "On Flow End records the outcome: response, success and a note; it reaches nobody. Add Notify me to reach yourself." Saving a trigger on an existing flow adds `success` and `note`, never `notify`. An older flow's `notify` pin stays as its compatibility path and says so under the pin ("Older flows: a title here notifies you on every channel you have: tray, watch and phone, email when on. Empty: nothing rings. New flows use Notify me."); `note` says it reaches nobody.
- **Notify me says whom it reaches and how**, on the card; its Properties name **Who** (Me) and **Where** (see *Notify me: Where is live* above). docs/web-editor.md: What happens after On Flow End (one table), the explicit judge shape (judge → If title empty → Notify me), Notify me's words.
- **Open Flow from a trigger.** `?trigger=<connection id>` (a feed or webhook) or `?trigger=mail:<mailbox id>` on the editor's address (standalone or `/apps/flow/`) opens **New flow** with *What starts it?* on that trigger, picked from your connections, and the title focused with a proposed name ("<connection name> digest", "<mailbox> handling"); a trigger that is not among your connections leaves *When something arrives* with nothing picked and says "The trigger <id> is not among your connections.". The parameter leaves the address once read, so a reload does not reopen the dialog. For the Gateway console's Triggers page. Docs: [Web editor > Open Flow From A Trigger](docs/web-editor.md#open-flow-from-a-trigger).
- **Open a library flow from a link.** `?flow=<flow id>` on the editor's address (standalone or `/apps/flow/`) opens that flow of your Flow library, through the library's own load path (loading screen with Cancel, then the flow; Save updates it); a flow that is not in the library says "The flow <id> is not in your Flow library any more." and keeps the editor as it was. The parameter leaves the address once read. For the Gateway console's Triggers page, where the name of the flow that handles a trigger opens it; `?bundle=…&flow=…` stays the workflow link. Docs: [Web editor > Open A Library Flow From A Link](docs/web-editor.md#open-a-library-flow-from-a-link).
- **C and O.** With the focus on the canvas (or nowhere in particular), **C** opens New flow and **O** opens the Flow Library; never while typing in a field or with a dialog open. The tooltips say "New (C)" and "Open (O)"; Ctrl/⌘+S is unchanged. Docs: [Web editor > Flow Interfaces](docs/web-editor.md#flow-interfaces).
- **Trigger connections in Automation defaults.** A source that reads from a trigger connection (a feed, a webhook: `needs_connection` with the `trigger_connections` provider) shows a **Connection** selector with your connections of that source, **New connection…** (opens the Gateway console's Triggers page on that source) and **Refresh connections**. The choice is saved as `automation_defaults.trigger.connection_id`, required by such a source and refused by any other. Descriptors without `needs_connection` need no connection; an email trigger (`connection_provider: email_accounts`) names one of your mailboxes in its settings and takes no connection.
- **Triggerable workflows.** On Flow Start's Properties offer **Add trigger event**: an `event` output (the CloudEvents envelope a triggered run receives as `input_data.event`, typed with its schema) and a wired **Trigger event** node exposing `type`, `subject`, `time`, `data`, `count`, `events` (a feed's or webhook's batch of items) and `series` (schedules), in one undo step. The Automation dialog says whether a workflow is triggerable and refuses a connection source for one that is not. See [Web editor > The Trigger Event](docs/web-editor.md#the-trigger-event) and [VisualFlow JSON > The trigger event](docs/visualflow.md#the-trigger-event) (one example per source).

### Changed

- Shared UI kit raised to `@abstractframework/ui-kit` ^0.9.2 and `@abstractframework/panel-chat` ^0.5.0 (lock refreshed; `check:lock --latest` passes).
- **Waits: names that say what the nodes do.** A trigger starts a run, a wait pauses one that is already running. *On Schedule* is now **Wait Until** (recurrent: "Wait Until · every 15s" in its header), *On Event* is **Wait for Event**, **Emit Event** keeps its name; the three sit together in a new **Waits** palette section with a **Waits** badge (no longer under Events with an Event badge), and each description says it pauses this run and does not start the flow (an automation does). *Wait Event* (`wait_event`) folds into Wait for Event: the palette offers one Wait for Event (`on_event`: name and scope, its own branch), whose **Advanced > How it waits** switches a node to the step form (`wait_event`: event key, question and choices, `until`, `details`) and back, one undo step, saying first how many wires the other form has no pin for. Node types and saved fields are unchanged, so every saved flow and bundle compiles as before and loads and saves byte for byte: a saved node keeps its label in the file and its card shows the new name while that label is still the old default (a typed label stays); a saved `wait_event` renders as Wait for Event and is no longer offered to new flows (the authoring assistant's `add_node` refuses it). The palette search still finds the old names. **Delay** joins them: it carries the Waits badge and colour and says it pauses the run and does not start the flow (the palette still lists it under Events and time). Docs: [Web editor > Waits inside a flow](docs/web-editor.md#waits-inside-a-flow), FAQ, VisualFlow JSON, architecture, authoring skill, node catalog.
- **New, Open and Save stand out in the toolbar.** Each has its own colour from the app's palette, apart from Run (the theme accent) and Make it available (green): **New** violet, **Open** blue, **Save** amber (the colour the unsaved dot always had). On a wide window each carries its word ("New", "Open", "Save"); when the toolbar row is short of room, and always below 1440 px, they are icons with their tooltips. **Save** reads at a glance: filled amber with a dot when there are unsaved changes, a spinner while it saves ("Saving…"), quiet once saved; Ctrl/⌘+S is unchanged. Docs: [Web editor > Flow Interfaces](docs/web-editor.md#flow-interfaces).
- **A folded node shows only its wired pins.** Folded, a node draws the pins that carry a wire (inputs and outputs, plus any execution pin), one row each, and is only as tall as those rows: a Break Email with 16 fields and two of them wired is a small circle with its input and two outputs, no longer a pill as tall as the open card; with nothing wired it is just its sign (Get Variables: the names of the variables it wires out). The other pins keep their handles, invisible and not connectable, at the node's edge middle, so every wire stays attached; unfold to wire them. Docs: [Web editor > Folded operator nodes](docs/web-editor.md#folded-operator-nodes).
- **Flow does not set schedules.** A schedule is a property of an automation, set in Observer or the Assistant (and the coding agents); Flow designs and tests workflows. *On a schedule* is gone from New Flow's *What starts it?* and from the Automation dialog (both say "On a schedule? Schedules are set in Observer or the Assistant."), and the Flow Library has no Scheduled kind. A flow saved earlier with a schedule trigger (schedule@1 or @2) still loads: it is listed under **Triggered** with its schedule in words ("Every day at 08:00 (Paris)"), the Automation dialog shows it ("Now: … · a schedule from an earlier save, kept as it is") and keeps it until another start is picked, and Turn it on and Run as if triggered still work for it. Removed with it: the schedule editor (repeat, day chips, day of the month, every N minutes or hours, once on a date, the 24-hour time selects), the time-zone picker and its city list, and the account time-zone reads (`GET /api/gateway/accounts/me/preferences`). Docs: [Web editor > Kinds of flows](docs/web-editor.md#kinds-of-flows), [FAQ](docs/faq.md).
- **The Flow Library sorts flows by what starts them.** Three kinds, in the New flow question's words: **Chat** (declares an interface: runs when a person or an app asks), **Triggered** (mail, a feed, a webhook, Run now only, or a schedule from an earlier save) and **Other** (parts of other flows, and flows nothing starts yet). One row of pills with counts (**All · Chat · Triggered · Other**) replaces *All | Runnable*; the header says the counts in words; **All** groups the rows under foldable kind headings; a kind lists every flow of that kind, subflows included, with a plain empty state. Each row leads with the kind's icon and colour and what starts it ("Runs when you ask", "Every day at 08:00 (Paris)", "When mail arrives in …", "Runs inside deep-research"), then the description and a quiet date (no more *runnable* badge or monospace). The preview leads with the name, the kind and its start sentence; then the description, the interfaces (Chat; **Make it an automation…**) or the automation and its edit button (Triggered), the family, and the dates and size last. Docs: [Web editor > Kinds of flows](docs/web-editor.md#kinds-of-flows).
- **Automations start from New Flow.** The dialog asks **What starts it?** first: *A person, in a chat* (the default), *When something arrives* or *By hand (Run now only)*. A trigger choice creates the flow with its automation and the trigger's named outputs on `On Flow Start` (see *A triggered flow is your own workflow* below). The header shows the open flow's nature (**Automation · When mail arrives in me@example.org**, **Chat**) and opens the Automation dialog on it; the Flow Library sorts flows by the same answer (Chat, Triggered, Other: above), and the library's action is **Automation…**.
- **The Automation dialog speaks in human words.** Title **Automation**, one intro sentence, no source ids or versions. *What starts it?*: your mailboxes by address, saved as `trigger.config.account` (never a connection); your feeds and webhooks by name, saved as `trigger.connection_id`; Run now only. Each choice says what it does in one line. The trigger's other settings sit under **More settings** with plain labels (email: folder, batching, automatic messages, **Only mail that…**).
- **Context with a budget.** *Independent* or *Growing*; Growing shows **Remembers up to N tokens of earlier runs**, prefilled from the gateway's one default (`GET /api/gateway/automations/defaults`); a different budget is saved as `context.growing.max_tokens` (needs a Gateway that accepts it).
- **Inputs as a form.** One field per `On Flow Start` input (`prompt` = *What each run is asked to do*; text, number, yes/no; a JSON field only for object/list inputs; `event` never asked), with **Advanced: raw JSON** for anything else. Problems are named in words, above the buttons.
- **Save adds the trigger's pins itself.** Saving a trigger on a workflow without them adds `event` and the named outputs to `On Flow Start` (and `response`, `success`, `note` to `On Flow End`) in the same save; it never adds a node, and the dialog no longer asks you to.
- **Run as if triggered.** Run on a flow with an automation trigger reads the saved trigger ("Using: When mail arrives in …"), takes the last N messages / items / calls (or "as if it fired now" for a schedule) from the gateway (`POST /api/gateway/triggers/sample`) and starts a test run with them; the trigger-filled inputs sit under "Advanced: edit the inputs". Chat flows keep the plain run window.
- **Mail nodes and the Email type.** A *Mail and publish* palette section: Search mail, Get mail, Mark as read / unread, Flag / Unflag, Add / Remove label, Mark mail, Label mail, Move to folder, Delete, Send mail, Reply, Forward, Get attachment — deterministic, one runtime `mail.*` action each, a mailbox picker by address (empty = the trigger's mailbox), a plain refusal to send from a read-only mailbox. An *Email* pin type (hover lists the fields); a mail trigger's `messages` is an Email list and ForEach gives an Email; *Email fields* gives a pin per field. Needs AbstractRuntime 0.12.0.
- **Publish to channel and Notify me.** Publish a message on a channel applications subscribe to, with *Also notify me*; *Notify me* notifies you on the channels its **Where** names (above).
- **One automation per flow.** Once on, the dialog and the badge menu offer *Update the automation* and *Turn it off* / *Turn it back on*; Turn it on never duplicates.
- **The run window of a triggered flow** keeps session, prompt caches and ids under *Advanced settings*, shows what the person sees as the result, and says "Test run done with the latest 3 items of …".
- **Turn it on.** The Automation dialog and the header badge's menu make the flow available and create the automation through the gateway (`POST /api/gateway/automations`), then say "Release digest is on. See it in Observer or the Assistant." with **Open Observer**; refusals in plain words.
- **Publish is "Make it available".** One sentence before and after; the gateway name, version and the load switch under **Details**.
- **A triggered flow is your own workflow.** New flow with a trigger opens with only On Flow Start and On Flow End (no pre-built steps, no prompt) and a dismissible note. On Flow Start carries what arrives as typed, named outputs (mail: `messages`, `mailbox`; feed: `items`, `feed`; webhook: `calls`; schedule: `scheduled_at`, `occurrence`) beside `event`; On Flow End takes `response`, `success`, `note` (above). The Automation dialog adds them on Save (never a node); its Inputs list only the flow's own inputs. Saving a triggered flow with nothing on `response` warns.
- **New flow with a trigger** shows no Interfaces section and says "Runs by itself when its trigger fires: what arrives is on On Flow Start, build the steps on the canvas.". **Provider** and **Model** inputs are lists from the gateway with **Use the default (…)** first.
- **Trigger list** grouped (Your mailboxes / feeds / webhooks), paused or failing ones shown with their state, **Add a feed or webhook…**; "50,000 tokens"; no "occurrence" in the copy; library rows show "3 nodes · 1 edge" instead of ids.
- **Settings schemas never block a trigger.** Lists of strings render one per line, nested objects as a section, and a setting using a keyword the editor does not render is a JSON field of its own (checked by the gateway) instead of refusing the whole trigger. `email` and `uri` formats and `items`/`minItems`/`maxItems`/`uniqueItems` are checked.
- **A loop whose body ends the run is flagged, with a one-click fix.** When a ForEach, For or While body reaches On Flow End (which ends the run after the first item), the save notice and the run checks say "This loop stops after its first item: its body ends at On Flow End. Wire Done to On Flow End; the body's last node needs no wire out." The same sentence appears on save and in the run checks (advisory). **Fix the loop** removes the body's wires into On Flow End and wires `done` to it, in one undo step (also the `fix_loop_end` authoring command); it is not offered when `done` already leads elsewhere.
- **Break Email.** Dropping a wire from an Email output on empty canvas offers **Break Email** ("Expose this email's fields: from, subject, date, body, …"): a Break Object with every Email field as a typed output, wired, no field picking. It is also in the palette after Break Object, and a Break Object fed by an Email offers **Use the Email fields** in Properties. Break Object for plain objects is unchanged.
- **ForEach from a list drop.** Dropping a wire from a list output (array, Email list, file lists, assertions, tools) on empty canvas offers **ForEach** with that list on its `items` (an Email list gives Email items), beside Relay.

### Fixed

- **Open Flow from a trigger, through the Gateway.** The New flow dialog opened from the console's *New flow for this trigger…* showed "Loading your mailboxes and connections…" as plain text while a busy Gateway listed the connections, and a read over 30 s failed. The link now stays pending while the lists load (a spinner where the list will be) and is applied once when they answer: that trigger picked, a proposed title; what you changed in the meantime is kept, a later Refresh keeps the pick, and a list that failed applies the link when its Retry answers. The connections list gets 45 s per try. Docs: [Web editor > Open Flow From A Trigger](docs/web-editor.md#open-flow-from-a-trigger).
- **Loading states follow ADR-0039.** Reads are retried in one place (`gatewayFetch`, `utils/readRetry.ts`): a GET, the sign-in probe and the trigger sample are tried 3 times, 1 s then 3 s apart, on a timeout, a lost connection or 5xx/408/429; a refusal is final at once; writes are sent once; React Query no longer retries on top. Until a read answers, a spinner and an animated "Loading…" stand where the content will be (What starts it? in New flow and the Automation dialog, the Flow Library's counts, pills and list, Run history and the run switcher, Run as if triggered, artifact lists and players, the model residency panel, select menus, the sign-in check), never an empty state or a count; the reason and **Retry** appear only after every try failed. Docs: [Web editor > Loading and errors](docs/web-editor.md#loading-and-errors).
- Run as if triggered re-samples on every Run with the current count (a first sample's inputs were reused as if edited): only typing in the advanced inputs counts as editing ("Using your edited inputs." / "Use the sample again"), fewer results say "Only N messages found", an early stop "(stopped after 20 s)"; the window has one Run button.
- The unsaved-changes dot no longer stays after a save that followed an Automation change (the dirty check now follows the automation defaults and the description).
- The header no longer overlaps at 1440 px and up with the automation badge: the name and badge give way first and the actions scroll as one strip.

## [0.10.1] - 2026-10-18

### Added

- **If/Else from a dropped boolean wire.** Release a wire dragged from a boolean output on empty canvas and the menu now offers **If/Else** first: it arrives with that output wired to its `condition`.

## [0.10.0] - 2026-10-16

Requires AbstractGateway 0.15.0 over AbstractRuntime 0.10.2 for the sandbox's standard-library imports and the JSON-return rule; the editor itself runs against any 0.14+ gateway.

### Added

- **Code assistant in the Code node editor.** Below the test input, a chat with the gateway's default text model that knows the node: the workflow and node names, the variables `transform(_input)` can read, the current body, the test input and the sandbox's import rule (read from the gateway's code-execution policy). It answers in Python; every reply with code offers **Insert into editor** and **Copy**; **Stop** abandons a wait. One `basic-agent` run per question, sessionless (the recent turns ride in the prompt).

### Changed

- **Code node sandbox imports** (AbstractRuntime 0.10.2): the Code node and **Test code** accept `import json`, `re`, `datetime`, `math`… and refuse the modules that reach the machine, naming the reason. The `permissions` pin description, the authoring skill and the node catalog say so.
- **A non-JSON return is a sandbox error, not an HTTP 500**: `return _input, "…", time` (the module) is reported as `transform returned a value that cannot be sent as JSON: module 'time' at output[2]`.

### Fixed

- **One execution card per media node, updated in place.** Every progress tick of Generate Image (and the other media nodes) arrives as its own ledger record; the execution view opened a new RUNNING card per tick and never closed them. Ticks now join the node's running card (through the running step the runtime names in the tick, or the node's latest execution) and the card completes with the node.
- **Image nodes no longer pin 20 steps.** Generate Image, Edit Image and Image to Image leave `steps` to the model's own default (a distilled FLUX.2 klein runs 4), unless you set the pin; the generic default text-to-image route already picks the configured klein model.
- **A Code node body with an indented block compiles.** The editor's wrapper measured the body's common indentation on indented lines only, so a body holding an `if:`/`for:` block lost four characters off every unindented line (`# Available variables:` became `ailable variables:`, "Syntax error: invalid syntax (<unknown>, line 3)" on Test code and at run time). The wrapper now dedents by the common indentation of every line.

## [0.9.0] - 2026-10-15

### Added

- **Publish stands out**: the toolbar's Publish is now a labelled green button next to the gateway actions, as visible as Run (red), so the two primary actions read apart at a glance.
- **Execution view: bigger nodes, straight wires, a glimpse on hover.** The compact nodes are larger and more legible; a node with branch rows (ForEach, If/Else) keeps its way in on the header's middle line, so a wire from a single-row node runs straight. Hovering a node shows what it does: an LLM call or Agent shows its provider and model (and where they come from), what feeds its prompt, whether it returns a structured response and which fields, its tools and cycle cap, and the start of its system prompt; Set Variables lists its rows; If/Else its condition; ForEach its items; a String Template its text with chips; other nodes what feeds their inputs. A value that comes through a relay names what feeds the relay. If/Else keeps its drawn branch order (False above True) in the execution view too. The ↺ badge on a repeating wire and the Loop Limit circle share the same card: where the path repeats, its limit, and where the flow goes on at the limit.
- **A limit on a wire that repeats**: the editor finds the execution wires that make a path repeat (an If/Else wired back to a ForEach, for example) and shows a ↺ badge halfway along each. Click it and say how many times at most the path may repeat: the badge reads ↺3, nothing else to place or wire. When the limit is reached the wire is not taken and the flow goes on past the If/Else, on its other branch. The run checks warn when that branch is unwired, or when the wire starts from something other than an If/Else (the path then simply ends at the limit). The badge is faint when a Loop Limit node already limits the loop, and greyed on a wire that goes back out of a loop body (such a wire is refused: see Fixed). Deleting a Loop Limit node that sat on a wire draws the wire back. Needs AbstractRuntime with the wire-limit lowering.
- **String Template folds**: double-click (or the fold button) turns it into a small circle with its page-and-pen icon; hovering shows the text with its chips.
- **Get Variables** (Variables): reads several variables at once, one output per variable. Its properties panel adds rows (a name, picked from the flow's variables or typed, and a type, taken from where the variable is set). Double-click folds it into a compact list of the names, each beside its pin. Needs AbstractRuntime with `get_vars`.
- **String Template is a text with variable chips, written on the node**: type the text in the node itself (or in its properties panel); typing **@** lists the run's variables and the node's inputs, filtered as you type; Enter, Tab or a click puts the variable there as a chip. A run variable is filled in when the node runs, no wire or getter needed; a name that is neither becomes a new input of the node (a value that comes from a wire), shown as a pin to wire into. A chip is one unit (one Backspace removes it; Undo works), and one whose name matches nothing shows dashed red. The text pin has no ƒx expression and the raw `{{…}}` text is no longer shown. It is still stored as `{{name}}` text, so older templates open with chips and run unchanged. The node no longer has the `vars` input: opening an older flow drops an unwired `vars` that only passed all run variables (the `vars` pin expression) or carried nothing; one with a wire or a value set on it stays. Lists and objects are written as JSON. Needs AbstractRuntime with run variables in String Template.
- **Loop Limit** (Control flow): put it on the path that repeats. It lets execution through **again** at most *max* times (3 by default, set in the properties panel), then through **limit reached**; **count** is the pass number (1, 2, 3...). Inside a ForEach, For or While, each iteration gets its own count. It draws as a circle showing ↺3 with its exits labelled. Replaces a counter variable, its increment and a compare in review → refine loops. Needs AbstractRuntime with `loop_limit`.
- **Add to List Variable** (Variables): adds to a list variable in one step: **item** adds one element (whatever it is), **items** adds each element of a list; a variable not set yet starts as an empty list; **list** is the result. It picks the variable like Set Variable and names itself "Add to <name>". Replaces Get Variable → Array Append/Concat → Set Variable chains. Needs AbstractRuntime with `add_to_list`.
- **Set Variables, one row per variable**: in its properties panel, **+ Add variable** adds a row with a name, a type (text, number, boolean, array, object, any) and a value. Each row is an input on the node: unwired, it writes the value shown (a new row starts with the type's natural value: empty text, 0, false, [], {}); wired, it writes what the wire carries. All rows are set in one step, so one node replaces a chain of Set Variable nodes. Renaming a row keeps its wire; names are checked (no spaces, no leading `_`, no duplicates). An array row also says what it holds (**of text / number / boolean / json / any**, the same "array of X" the flow's inputs use); a value whose items do not fit is refused with the item named. The node no longer has a whole-object `updates` input or output: opening an older flow turns a value typed into `updates` into one row per key; an `updates` pin with a wire stays as it was. The authoring assistant writes rows through the node's `inputs` list. Get Variable's name list knows these variables and their types. Needs AbstractRuntime with Set Variables rows (older runtimes write only the `updates` object).
- **Run pulse**: while a run goes on, the run window's Execution header shows the time since it started, the best estimate of what is left, and what the run has done so far across the whole run tree: model calls, tokens in and out, tool calls (and how many failed), file reads, writes and searches, web searches, pages fetched, commands, approvals and sub-runs. The estimate is the median duration of this flow's finished runs minus the time spent ("About 38 min left (typical run 1 h 25, median of 2)"); past that time it says the run is longer than usual, and with no finished run it says there is no estimate yet. A loop's item i of n would be a better estimate once the runtime records it (backlog root 1013). Token totals read the input/output split from the provider's raw response when the normalised usage lost it.
- **Drop a wire on empty canvas**: releasing a dragged wire away from any pin opens a small menu there. **Relay** adds a dot wired to the pin you dragged from; connect the dot to as many inputs as you need, so one output feeds several inputs along a tidy path. From an object (or any) output, **Break Object** adds a Break Object wired to it, with its properties open to pick the fields. Execution pins get no menu (relays carry data only). A relay takes the type of the wire that feeds it (its colour and the connection checks follow it) and is visual only: the runtime wires the source straight to each input (needs AbstractRuntime with reroute lowering). Created and wired in one undo step.
- **Swap If/Else branches on the canvas**: an up/down arrows button at the top right of an If/Else node draws False above True (and back), so the branch whose wire goes up can sit on top and wires cross less. Display only: the runtime ignores it, and it is saved with the node (one undo step).
- **Per-path wires you can draw**: on a node entered by several execution wires (a ForEach entered from the Planner and from a reviewer's If/Else **False**), dragging a second wire onto an input that already has one now asks which entry path it feeds ("when entered from: Planner / If/Else / false") and draws it dashed, labelled with its path. The normal wire keeps feeding the other paths. Before, the drop was refused unless the wire came from the node right before that path, with a message saying the pin "already has a default value". The Properties panel's **Multi-entry routing** edits the same wires, so the canvas and the panel always agree, and it no longer offers a node's own outputs for its inputs.

- **Run spotlight** (optional): while a run goes on, every node and wire except the node running (or waiting on a person) and its own wires fades, in the full graph and in the execution view, so the current step stands out. The trail that led there stays visible: the last three nodes that ran before it, fainter and less vivid the further back, with the wires between them. A canvas control (**Run spotlight**, a pressed toggle, on by default) turns it off; the choice is remembered in this browser.
- **Tool approvals take less room**: in the run window, each pending tool call is collapsed to its name, a one-line preview of its arguments (`query="…", num_results=10, …`) and its call id; a click opens its full arguments. The approval panel never takes more than half the window's height; the calls scroll inside it.
- **Fold operator nodes**: an operator node folds into a small round node showing only its sign, its pins and its wires: with the fold button in its card header (one tap or click, on every device) or a double click (mouse or trackpad). A folded node unfolds with a double click, or with a finger tap on touch screens, which never opens the properties drawer there. Operators: math (`+`, `−`, `×`, `÷`, `%`, `^`, Absolute `|x|`, Round `≈`), text (Concat `++`, Length `len`, Is Empty `∅?`, Contains `∋`, Uppercase `AA`, Lowercase `aa`, Trim), data (Make Array `[ ]`, Array Append `+[ ]`, Array Concat `[ ]+[ ]`, Array Length `len`, Build JSON `{ }`, Merge Objects `{ }+{ }`, Break Object `{ }→`), logic (`&&`, `||`, `!`), Coalesce `??` and Compare (its operator). A **Get Variable** node folds the same way into a rounded rectangle showing the variable's name (operators are circles with a sign, variables rounded rectangles with a name). Hovering a folded node shows a card in the editor's style: what it is ("String concat", "Array concat", ...; a renamed node keeps its name on top), then what feeds each input (its expression, the variable it reads, the node output it is wired from, or its literal value), then its outputs: an operator's single result by type, named outputs (Break Object's fields) by name, path, type and what their schema says (`tasks: array of object {id, title, done}`). A folded node keeps its run status (running, waiting, failed, done), its hidden-connections badge and Compare's operator (shown only while the node sets it); a click on a connected pin disconnects it, as on the card; a Get Variable feeding it stays on the canvas (a folded node has no read pills). The properties panel has a **Folded** switch for these nodes (the keyboard path), and folding is off while the canvas is locked. Values set on the node stay, and the folded state is saved with the flow (one undo step). A double click on a pin or an inline editor does not fold.
- **Start screen**: before a flow is created or opened, the canvas shows two buttons side by side, **Create Flow** and **Open Flow**. Create Flow opens the New flow dialog, Open Flow the Flow Library (under the same rule as the toolbar's Open button). Once a flow is named, opened or has a node, the canvas shows the usual drag hint instead.
- **Interface picker** (New flow dialog and Flow Library): the interfaces are a list, one line each (name and the start of its description; names only on phones), with the number selected. Ticking or inspecting an interface opens a details panel beside the list: its full description, a **Declare** / **Remove** button, and the On Flow Start and On Flow End nodes drawn as on the canvas, with the pins the interface adds (canvas pin shapes and colours, each pin's type). The panel closes back to the list; on phones it covers the list, with a back button.
- **Flow Library edits**: while a name, description or interfaces edit is open, the footer bar says what is being edited and carries its **Cancel** and **Save** (they used to sit at the end of the preview panel, below the fold). Editing interfaces gives the interface picker the whole library body (list and details); the flow list comes back, where it was, when the edit ends. On phones the footer now covers the sheet's bottom edge (the list showed through below the buttons).
- **New flow dialog**: New Flow opens a dialog asking for the workflow's title, an optional description and its optional interfaces (the same interface picker as the Flow Library), in a window the size of the Flow Library: title and description above the interface list, the details panel beside it, and Cancel / Create flow always visible. Create flow opens the canvas with those values and, when the flow declares interfaces, with the nodes they need already in place: On Flow Start and On Flow End, carrying the interface pins, so only the steps between them are left to build (they are the new document's starting point, not an undo step). Save Flow stores the title, description, interfaces and nodes on the gateway. When the open flow has unsaved changes, the dialog says creating a new flow discards them (it replaces the old confirmation). The flow's description is now part of the open document: it is saved with the flow, and a description edited in the Flow library updates the open flow without marking it unsaved.

### Changed

- **An Agent's structured response is its `resp_schema` input, nothing else.** The properties panel's **Structured output** switch and its separate schema editor are gone: the switch could read Off while the `resp_schema` input made every run return structured data (the runtime always uses that input). In their place, **Structured response** lists the fields the schema promises (or says the Agent answers in free text) and opens the same schema editor as the node's **Edit** button, with **Remove**. An Agent saved with the older per-node setting (`agentConfig.outputSchema`, used by no shipped or stored flow today) opens with an enabled schema moved into `resp_schema`; the runtime still reads the old setting.
- **Run window: Workflow Parameters shows exactly the On Flow Start inputs.** The run-wide "MTP depth" field it added for any flow with an Agent or LLM Call node is gone: MTP is set per Agent or LLM Call node (Properties, or its `speculation` pin), for the models that support it. A flow that declares a `speculation` input still gets its MTP picker there.
- **Run window: no steering for now.** The "Steer this run" box is hidden; the run window is for observing a workflow (the code stays, behind one flag).
- **"Answer User" is now "Show Message"**: the node also shows messages that answer nothing (progress, a warning, an error: its level pin), and the run does not wait. Only the label changes: the node type stays `answer_user`, so saved flows and the runtime are unaffected; a saved node still labelled "Answer User" opens as "Show Message", and a label you chose is kept.
- **Assistant (v1)** (`abstractassistant.agent.v1`, was "Assistant orchestrator (v1)") has its own contract instead of repeating Runnable agent's: the same required pins (provider, model and prompt in; response, success and meta out on every end) plus **optional pins** for the provider and model of each generated modality (image, image edit, upscale, video, image to video, music), the sound output spec and the image a request refers to. An empty optional pin uses the gateway default. A test refuses two interfaces with the same contract.
- **Optional interface pins**: an interface can offer On Flow Start pins besides the ones it requires. Declaring it adds them like the required ones (a caller's value always has a pin to land on); Run preflight never asks for them.
- A declared interface this editor does not know is listed in the interface picker as itself, so it can be seen and unticked (it was counted as selected but shown nowhere).
- The interface descriptions, the node and editor texts and the docs no longer name the applications that run workflows: AbstractFlow describes a workflow's contract (what it takes and what it gives), never who uses it.

### Fixed

- **A wire that goes back out of a loop body is refused before the run** (backlog 1018): an execution wire from inside a ForEach, For or While body back to a node outside it (an inner loop's If/Else wired back to the outer ForEach, or to a ForEach from inside its own body) made the run never end. The runtime now refuses it when the flow is compiled, and the run checks say the same on the wire's source node, in the runtime's words: "its wire from false back to Outer ForEach goes back out of Outer ForEach's loop body: the run would never end. A path inside a loop body can only repeat within the body; to repeat the whole loop, wire the loop-back after the loop's done." The ↺ badge's card on such a wire gives the same advice. Needs AbstractRuntime with the loop-body check.
- **Dragging on the canvas no longer selects text.** In Safari, pressing on a wire (or a node's text) and dragging started the browser's text selection, which spread over part of the graph as a highlighted block. A press on the canvas now only selects text inside an editable field.
- **A relay can be moved**: its dot moves it; its pins are two small nubs on its sides (they used to cover the whole dot, so dragging it always started a wire).
- **A wire dragged from a pin sometimes never started.** Pressing a pin moved focus (Safari put its text selection in a String Template text box nearby; in any browser, a text field being edited lost focus), and the canvas took any element losing focus for the window losing focus and cancelled the wire. Now only the window losing focus cancels a wire; a press on a pin never starts a text selection, and the field being edited still loses focus (saves, and Undo returns to the canvas). Also, releasing a wire over its own node no longer opens that node's properties (the drawer then covered pins). Checked by dragging from every pin of a 20-node flow in WebKit (118/118) and Chromium.
- The run window listed each Agent execution twice ("Reviewer 0ms" then "Reviewer 14.5s"), and neither row had the real duration: one Agent execution writes several ledger steps (start sub-run, resume, structured-output call) and each step became a row. Rows are now one per node execution (`executionIdFor` in `src/utils/ledgerEvents.ts`, shared by live following and history replay): its duration runs from the first start to the last end, it keeps the sub-run link and the output of the phase that produced one. Approved tool calls, retries and duplicate resumes merge the same way; a node run twice in a row (a loop) stays two rows. On run b683459f: 60 rows became 40, the Reviewer's three runs read 29 s, 37 s and 50 s instead of six rows of 0 ms and 8–21 s.
- Agent cycles in the run window showed every tool call that needed approval as **WAITING**, forever, beside a second, completed copy of the same call. The runtime records an approved call's execution under a new step with the same idempotency key; the trace now merges them, so each call is one step with its real status (backlog root 1016 tracks reading step state from the runtime instead).
- Start screen: **Open Flow** pressed in the first seconds, while the editor was still checking the gateway's capabilities, refused with a "Checking Gateway capabilities" toast. The button now shows a spinner and "Connecting to the gateway…", then opens the Flow Library as soon as the check answers (a failed check is reported as before).
- A per-path value saved in a flow came back after you deleted its dashed wire (or cleared it in the Properties panel): the node kept a hidden copy that the next save restored. The wire is now the only copy in the editor.
- Phones and touchscreens: a tap on a pin (exec or data, in or out) opened the node's properties panel. A press that starts on one of the node's own controls (a pin, a `nodrag` area such as an inline editor, a form control) is now that control's gesture: a tap on a connected pin disconnects it, as a click does, and neither selects the node nor opens its properties. A tap on the node's body still opens them. The same rule applies to mouse clicks.

## [0.8.1] - 2026-10-08

### Changed

- Requires `@abstractframework/ui-kit` 0.8.6 (`^0.8.6`; the dedicated icons below).
- **Dedicated node and control icons.** The palette, the canvas cards and the Properties header draw the ui-kit 0.8.6 icon made for each node instead of the nearest stand-in: `image` (generate / edit / image-to-image / upscale), `video`, `camera`, `music`, `database` (stored memory), `branch` (If, Switch), `loop` (Loop, For, While), `variable`, `minus` (Subtract), `divide`, `function` (Modulo, Power, Abs, Round). The canvas controls use the kit's `zoomIn`, `zoomOut`, `fitView` and `lock` (the locally drawn glyphs are gone). A test proves every mapping names an icon in the kit's `ICON_NAMES`. Requires `@abstractframework/ui-kit` ^0.8.6.
- **Category colours** (see [Web Editor](docs/web-editor.md#node-palette-and-node-cards)): every palette section has one colour — a dot and a tinted count on its header, and each node's icon drawn in that colour on a faint tile, with hover and keyboard focus in the same colour. A node keeps its home section's colour in Essentials, in search results, on its canvas card (header band, header tint and icon tile — no longer the saved `headerColor`, which stays in the file for older clients), in the run view and in the preview map. Seven hues from the dataviz skill's validated categorical palette, one step per theme (light themes use the ui-kit light-theme group), assigned so neighbouring sections stay distinct for colour-blind readers; related sections share one (Variables + Values, Data + Math, Files + Media, Memory + Entity mind); red is reserved for failed runs. All hues live in one token file (`src/styles/categories.css`); text keeps the kit's text tokens (≥ 4.5:1 measured in both themes). The **Nodes** title's tooltip is the legend ("Colours mark the node's category"). The search box, the drag hint and the resize edge use the kit's field and surface styles.
- **Run status icon on canvas cards**: running, done, waiting and failed also show as an icon with the status name (spinner, check, pause, warning) in the card header, so the status colour is never the only cue.
- **Tap, click and drag on canvas nodes**: a press that moves beyond the drag threshold (about 10 px for touch, 4 px for a mouse) is a drag — it never selects the node or opens the properties panel (on a phone, the first touch-drag used to open it). A tap or click (a trackpad click that moves 1-3 px included — the decision is made when the pointer is released, not on the browser click) selects the node and opens its properties, also when it was already selected (closing the panel and tapping the same node used to leave it closed). Dragging a node leaves the current selection and its open panel unchanged.
- CI: `npm run check:lock` (also a CI step) fails when `package-lock.json` lags `package.json` or resolves an `@abstractframework/*` dependency below its floor; the lock now resolves `@abstractframework/app-server` 0.1.12. See [CONTRIBUTING](CONTRIBUTING.md#lockfile-check).

## [0.8.0] - 2026-10-05

### Changed

- **Node palette, rebuilt for reading and finding** (see [Web Editor](docs/web-editor.md#node-palette-and-node-cards)): one column with full node names (wrapped, never truncated); a monochrome kit icon per node (no emoji); sections with a count, Essentials open and the others closed until you open them (remembered per browser); search filters every section, opens the matching ones and highlights the match; a kit tooltip with each node's one-line description; keyboard navigation (arrows, Home/End, Right/Left to open/close a section, Enter adds the node at the centre of the canvas); the palette is resizable on wide windows (remembered; the narrowest width still shows full names). Drag-and-drop is unchanged.
- **Canvas node cards**: one consistent card for every node — header with the kit icon, the full title (wrapped, never truncated) and a type badge (Event, Core, Control, …), the category colour as the header's top band, labelled ports left and right in their type colours. Selected nodes get the theme accent ring. Run status colours come from the theme tokens: running (success), just finished (info), waiting (warning, dashed) and failed (error) — waiting and failed are new. The Properties panel header uses the same kit icon.
- **Zoom controls and preview map** are kit icon buttons with kit tooltips (Zoom in, Zoom out, Fit view, Canvas lock as a pressed toggle; Show/Hide the canvas preview); the preview map follows the light and dark themes. No change to node semantics, ports or the saved flow format (a node's stored `icon` is kept, no longer drawn).
- Requires `@abstractframework/ui-kit` ^0.8.5 and `@abstractframework/panel-chat` ^0.4.1 (the round-13 kit; icons and tooltip unchanged).
- Run window → **File System Access** is the kit `WorkspaceChooser` (ui-kit 0.8.3) at the run level: "Gateway: <the admin's eligible workspaces>" on top, **Use my default** (on by default), the posture, each workspace with Read-only / Read & write / Refused (a mode above the gateway's cap disabled), **Add a workspace path** and the effective line — the same words as the gateway console, AbstractCode, Observer and the AbstractAssistant. Each change is checked by the gateway (`POST /api/gateway/workspace/effective/me`, nothing stored); a refusal shows its sentence with "Not saved.". The run's workspaces ride the run-start body as `workspace: {posture, default_mode, folders}` (nothing when **Use my default** is on), never `input_data`. Requires the AbstractGateway round-11 workspace model.
- A workspace refusal at run start (`{"detail": {"reason": "workspace_refused", "message"}}`) is shown as the gateway's sentence, without the HTTP prefix.
- Run window wording: **Private workspace per run** (was "New folder per run"), **Run workspace** (was "Workspace folder").
- **About is the shared compact kit card.** The top-bar About opens ui-kit's `AfAboutDialog`: AbstractFlow
  name and version, the AbstractFramework and AbstractGateway versions, links (website, source, docs,
  issues, feedback, contact) and one author/licence line. It no longer lists the gateway's package
  versions. A failed `GET /api/gateway/about` reads `unavailable (...)` in place of the gateway version.
  `useAboutAction()` returns `{ identity, versions, onOpen }` (`fetchGatewayAboutVersions` replaces
  `fetchGatewayAboutRows`). See [Web Editor](docs/web-editor.md#about).
- **Audio previews use the shared waveform player.** The artifact player and the run modal's generated-audio
  card play audio in ui-kit's `AfAudioPlayer` (play/pause, click/drag/arrow-key seek on a waveform, elapsed /
  total time) in place of the browser's bare audio controls. See [Architecture](docs/architecture.md#audio-previews).
- The footer prints the editor's real version (from package.json, the same source as About) instead of a fixed "v0.1.0".
- Dependencies: `@abstractframework/ui-kit` ^0.8.0 and, new, `@abstractframework/panel-chat` ^0.4.0.

### Removed

- The run window's **Access mode** select and **Ignored folders** list, and the `workspace_access_mode` / `workspace_ignored_paths` parameters the server-file browser and artifact import sent (the gateway scopes them to your folders).

### Added

- **Docs assistant** (book icon in the top bar, beside the Authoring assistant): the kit's shared `DocsAssistantDrawer`, the same chat as the gateway console and the other apps, answering from AbstractFlow's llms.txt (served by this app at `/llms.txt`, read by the gateway at `docs/corpus?app=flow`) through the gateway's docs-qa workflow, with attachments, streaming, copy and an icon-only New conversation. See [Web Editor](docs/web-editor.md#docs-assistant).
- **A loading screen while a flow opens** from a `?bundle=` link or **Open**: the flow's name and **Cancel** (or Esc), which stops the gateway requests and keeps the flow you had. See [Web Editor](docs/web-editor.md#open-a-gateway-workflow-from-a-link).

## [0.7.0] - 2026-10-01


### Added

- **Open a Gateway workflow from a link.** `/apps/flow/?bundle=<bundle_id>&version=<bundle_version>[&flow=<flow_id>]`
  opens that workflow in the editor; the Gateway console's Workflows **Open** button uses it. A bundle
  published from one of your flows opens that flow; any other bundle opens as an unsaved copy titled
  `<name> · <bundle_id>@<version>`, and Save creates your own flow. A workflow that ships with the Gateway shows
  "Shipped workflow — read-only. Save creates your own copy." A workflow the Gateway no longer has, or refuses to
  show, opens nothing and says why. See [Web Editor](docs/web-editor.md#open-a-gateway-workflow-from-a-link).

## [0.6.0] - 2026-10-01

Phones and tablets get more of the screen for reading, and on/off options in
the editor are switches labelled by what they control. Desktop windows 1024 px
or wider with a mouse keep the 0.5.0 layout, with text at 12 px or more. Anyone editing node properties,
publishing, starting a run or using the Resources panel sees the switches.
Nothing changes in VisualFlow documents, the server, or the Gateway contract.

### Added
- **Collapsible lists.** In the flow library and the run window, the list
  above the detail has a header you tap to hide or show it (Flows,
  Execution), with a mouse, a tap, or Enter and Space. Lists start open. The
  editor remembers your choice in this browser. Hiding the list gives the
  preview or the step details the whole sheet.

### Changed
- **Plain names and descriptions for the shipped workflows.** Every shipped
  entrypoint has a name a person would use ("Basic agent", "Coding agent
  (chat)", "Deep research") and one sentence of at most 140 characters that
  says what it takes and what it returns, instead of its id and a developer
  note. The text lives in one table, `scripts/workflow_labels.py`; the
  generators take it from there, and `scripts/relabel_shipped_bundles.py`
  writes it into the latest shipped bundle of each family and the example
  JSONs (`apply`) and checks that generators, examples and bundles agree
  (`check`). Only the labels change: graphs, versions and older versions stay
  as they were, except docs-qa, which the gateway keeps in its catalog and
  therefore ships the new text as 0.1.2.
- **One scroll per sheet.** On phones and tablets, the flow library, the run
  window and the run history scroll as one page. Lists no longer scroll inside
  their own box, and sections are flat, with a thin line between items.
- **Full width on phones.** The run window's text uses the width of the
  screen: a 12 px margin, label and value on one line when they fit, JSON and
  paths without a box. The assistant's replies are plain text across the
  drawer. The Assistant, Properties and Functions tabs sit in a row at the
  top, so the canvas and the open panel lose no side column. In the flow
  library, a flow's name starts at the margin and the expand arrow sits at
  the end of its row.
- **Larger text on touch screens.** Phones and tablets use a larger type
  scale: body text 14 to 15 px, secondary text 13 px. Your font-size setting
  still applies. Text inside canvas nodes keeps its size and grows when you
  zoom.
- **No text under 12 px on desktops.** Dense text (badges, keys, list
  details) is at least 12 px and secondary text 13 px, so the palette, the
  properties panel and the run history read at 12 to 13 px instead of 11 px.
  Some palette names are shortened one character sooner.
- Dialogs opened from the toolbar are no longer inside the page header, so
  screen readers no longer read them as part of the header.

### Fixed
- On phones, a notice raised while a dialog is open appears below the
  dialog's title bar. It used to cover the run window's close button, and a
  tap copied the error instead of closing the window.
- **Switches show their state.** A switch is highlighted with a check mark
  when on, plain when off.
- **Node settings.** **Structured output** (Agent), **Recurrent** (On
  Schedule) and **Free text answers** (Ask User) are switches in the
  properties panel. Recurrent no longer shows an "Enabled" / "Disabled" label.
- **Dialog options.** **Reload gateway bundles** (Publish), **New folder per
  run** (the run window's workspace folder), **Durable** (sending an event to
  a waiting run), **Lock after load** and **Cached and non-resident models**
  (Resources) are switches. In the run window, New folder per run shows why it
  cannot change while the gateway manages the workspace or a run is in
  progress.
- Pause and Resume on a running run stay buttons: they act on the run once,
  they are not a setting.
- **Plain http from another machine** (LAN, Tailscale). Browsers withhold
  `crypto.randomUUID`, the clipboard API and the microphone outside https and
  localhost. Request, session and switch-case ids now come from the kit's
  `randomId()` (v4 UUIDs everywhere), every **Copy** falls back to a
  text-selection copy and says "Copied" or "Copy failed — select and copy",
  and a voice wait over plain http disables **Record** and says why: "This
  page is loaded over http, so voice and camera is unavailable — open it over
  https (for example through tailscale serve; the gateway console's Network
  page explains how) or on the gateway's own computer." Needs
  `@abstractframework/ui-kit` 0.4.0.

## [0.5.0] - 2026-09-30

The editor works on phones, tablets, and browser windows of any size. On a
desktop window 1024 px or wider with a mouse, the layout is the same as in
0.4.0. Everyone who opens the editor on a touch device or in a narrow
window is affected. Nothing changes in VisualFlow documents, the server, or
the Gateway contract.

### Added
- **Drawers below 1024 px.** The canvas uses the whole width. The node palette
  opens as a drawer from a header button. The properties, assistant and
  functions panels open over the canvas next to their rail. Close a drawer
  with Escape, its × button, or a tap on the backdrop. Focus moves into the
  drawer and back to the button that opened it. Only one drawer is open at a
  time.
- **Tap to add nodes.** On a touch screen, or when the palette is a drawer,
  tapping a palette node adds it at the centre of the visible canvas.
- The canvas fits the view again when the device rotates.

### Changed
- **Side panels follow the window.** When a window narrows below 1024 px the
  panels close. When it widens again, the panel that was open is docked
  again.
- **Header.** Below 1440 px the toolbar scrolls sideways within its row.
  Below 768 px the header has two rows: palette button, flow name and top-bar
  buttons, then the toolbar with Run first.
- **Dialogs** (flow library, run window, sign-in, code editor, confirmations)
  always fit the screen. Below 768 px wide or 500 px tall they open as bottom
  sheets with their action row pinned at the bottom. On phones the flow
  library shows the list above the preview (side by side in landscape), and
  the run window shows steps above details.
- **On-screen keyboard.** The assistant composer and the sheets' action rows
  (such as the library's Load) stay above the keyboard.
- **Touch.** Toolbar, palette, zoom controls, minimap toggle, library rows,
  selects and dialog buttons are at least 44 px. Inputs use 16 px text so iOS
  does not zoom in on focus. On touch screens the properties panel's help
  text is 14 px.
- Below 768 px wide or 500 px tall, notifications appear at the top of the
  screen.
- The minimap starts collapsed on screens narrower than 768 px or shorter than
  500 px. The footer is hidden on phones.
- Safe-area insets (notch, home indicator) pad the header, drawers, zoom
  controls and sheets. The page height follows the dynamic viewport.
- The pin legend sits to the right of the zoom controls.
- Uses `@abstractframework/ui-kit` 0.3.2.

## [0.4.0] - 2026-09-28

Serving the editor through the Gateway at `/apps/flow/` needs AbstractGateway
0.7.0 or later. The bundled entity flows need AbstractRuntime 0.7.0 or later.
Standalone use at `/` works with any supported Gateway.

### Added
- **Served through the Gateway at `/apps/flow/`.** The Flow server runs on
  `@abstractframework/app-server`: it announces
  `X-AbstractFramework-App: flow; mount=1`, reads the base path and the
  browser's address from the Gateway's proxy (from a connection on the same
  computer only), injects `<base href>` and `base_path` into the page, and
  scopes session cookies to `Path=<base path>/`. Open it from the Gateway
  console (**Apps > Flow Editor > Open**); `npx @abstractframework/flow` keeps
  serving it at `/`. See [API and contracts > Serving Under A Base Path](docs/api.md#serving-under-a-base-path).
- **Shared launch flags.** `--gateway-url` accepts the aliases `--gateway` and
  `--url`; `--name=value` works; an unknown flag or missing value exits with
  code 2.
- **Finds the Gateway installed on this computer.** Without a flag or
  environment variable, the server uses the saved login, then
  `~/.abstractframework/gateway.json`, then `http://127.0.0.1:8080`, and follows
  the Gateway to a new port when a connection is refused.
- entity-chat and entity-goodbye set the agent.v1 `success` and `meta` end
  pins; multiagent-coding sets the coding.v1 `passed` end pin (the verification
  verdict, `false` on a preflight refusal).
- CI runs `npm test` and the bundled-flow smokes (the shipped workflows
  through the real AbstractRuntime with scripted models, no network).

### Changed
- The server listens on `127.0.0.1` by default (it was `0.0.0.0`). Pass
  `--host 0.0.0.0` to accept other computers directly; through the Gateway no
  change is needed.
- The editor names every same-origin URL relatively (the build uses
  `base: './'`); `npm run build` fails on an app-absolute `/api/` or `/assets/`
  URL.
- `GET /api/connection/gateway` answers `{ok, gateway_url, has_session,
  gateway}` (the shared app-server shape); `/api/health` adds `base_path`.
- `npm run dev` uses the same server-side Gateway session as the built server.
- The entity flows keep the whole session history: entity-chat and
  entity-goodbye fold every replayed message, the turn prompt shows every turn
  of the session in full, and the session log keeps every turn. The only
  bound is the Gateway's replay window (the most recent 50,000 tokens of whole
  turns, with a labeled notice when older turns are dropped). Needs
  AbstractRuntime 0.7.0 or later.
- The multi-agent coding workflow's embedded verify gates match
  `coding-verify-gates` exactly again.
- The entity flows store and show whole content: episode titles, digests,
  keywords and failure messages, the session-close summary (linked to every
  episode of the session) and diary note, every tool and tend refusal in the
  turn log, the whole recall cue, every granted tool, refusal and participant
  in the turn prompt, whole tool results between rounds, and every item of the
  day cue. The `digest_truncated` and `sources_truncated` record attributes
  are gone (nothing is cut any more).
- **The coding workflows hand the fixer the whole failure text (ADR-0026).**
  In `coding-verify-gates`, `coding-agent`, `multiagent-coding` and the
  `spec-*` families, the failure lines the builder reads next round cut
  listing, read and probe errors, SELFCHECK lines, verifier notes, feature
  names and evidence to 40–300 characters. They now carry the whole text, so
  the decisive end of an error message is no longer lost.
- **The verify and judge agents have no output-token cap.** The verifier in
  `coding-verify-gates` (and its copies `multiagent-verify-gates`,
  `spec-verify-gates`, `spec-std-verify-gates`) and the `spec_judge` coverage
  judge set `max_output_tokens: 4000` on their structured verdict call. The
  cap had already been raised once, from 2000, because it cut multi-feature
  verdicts. The model default now applies; the `max_output_tokens` pin remains
  for an explicit budget. A test fails if any shipped workflow sets this
  default on an agent or LLM call node again.
- **The authoring assistant replays its conversation through the 50,000-token
  history window.** Earlier assistant turns were cut to 1,200 characters,
  which dropped the unfinished items of long plans. The prompt now carries the
  newest whole turns up to 50,000 estimated tokens (AbstractRuntime's rule),
  states how many turns it holds, and adds a labeled `#TRUNCATION` line with
  the count when older turns are dropped.
- **Draft test reports reach the assistant whole.** The report the assistant
  reads after a test run cut each step's inputs, the run's inputs and its
  outputs to 500 characters and listed at most 8 failed steps. It now carries
  every failed step and the whole inputs and outputs. The test card in the
  drawer still shows a short preview.
- **No shipped workflow cuts what a model reads (ADR-0026).**
  - `co-scientist` 0.2.1: the next cycle's feedback carries every reviewer
    critique and debate reason whole (it kept 6 of each, cut to 400 and 300
    characters). The expansion prompt lists every open question (it listed 6).
    The meta-review and the figure-spec prompt read every ranked hypothesis
    (they read the top 5), with the whole literature base (cut at 2,500
    characters), whole reviewer notes (300) and whole statements (200).
    Citation-check reasons and the dropped-source warning quote whole titles.
  - `goal-agent` 0.0.2: the verifier reads the worker's whole report (it was
    cut at 6,000 characters). The worker reads the whole verified progress log
    (it read the last 6 entries) and the verifier's whole summary and
    remaining work. The run keeps every log entry.
  - `ralph-coding` / `ralph-coder` 0.2.1: the warm-start progress tail is the
    newest whole entries up to the 50,000-token history window, and older
    entries are dropped with a stated notice. Before, it held the last 3
    entries within 6,000 characters, or a 2,500-character tail when the file
    had no `## ` entries. `warm_entries` defaults to `0` (no count bound); a
    positive value is still honored. The per-cycle step trace has no default
    bound (`max_chars` was `20000`).
  - `map-reduce` 0.1.2: the reducer reads every per-item result whole (cut at
    1,200 characters).
  - `diagram-render` 0.2.1: the `#FALLBACK` warnings carry the whole spec or
    render error.
  - `react-coding` / `react-coder` 0.1.2 and `ralph-coding`: the one-line
    progress message ends with `… (truncated)` when it shortens the last
    action; the model still reads it whole.
  - `coding-agent` 0.2.8 packs the whole-failure-text and no-output-cap
    changes above (0.2.7 is not used).
  - The Flow Library runs these versions: `coding-agent@0.2.8` (it pointed at
    0.2.5), `co-scientist@0.2.1`, `diagram-render@0.2.1`, `map-reduce@0.1.2`,
    `react-coding@0.1.2` and `ralph-coding@0.2.1` (it pointed at 0.1.1).
    Gateway builds that ship `coding-agent@0.2.8` and `co-scientist@0.2.1`
    serve these library runs out of the box. The others run once their
    bundles are published to your Gateway.
- The workflow generators accept `--bundles-dir <dir>` to write their `.flow`
  bundle outside the sibling Gateway checkout. A regenerated flow keeps its
  `created_at`, and its `updated_at` changes only when its content changes.

### Removed
- WebSocket forwarding under `/api/*` (the editor opens none); upgrades are
  refused.
- The ignored `--gateway-token` flag: it is now an unknown flag.

### Security
- Requires `@abstractframework/app-server` 0.1.11 or newer. A request counts
  as coming from this computer only when both its connection address and the
  host name the browser addressed are loopback, so a page served from another
  site under a name that resolves to `127.0.0.1` is treated as remote.

## [0.3.22] - 2026-09-27

### Added
- **Automation defaults.** Flow Library > **Automation** stores what an
  automation created from a runnable workflow starts with: a trigger source
  discovered from the gateway, its settings in a form built from the source's
  own schema, the context mode (independent or growing), an optional title and
  the default `input_data`. The values are saved in the workflow as
  `automation_defaults`, carried by save, duplicate and publish, and published
  in the bundle manifest as `metadata.automation_defaults[<flow id>]`. A save
  succeeds only when the gateway's answer contains the stored defaults. Needs
  a gateway with automations. See
  [Web Editor > Automation Defaults](docs/web-editor.md#automation-defaults).
- **Trigger-source discovery.** The editor lists the trigger sources the
  gateway serves (the path advertised in its capabilities, else
  `GET /api/gateway/trigger-sources`), so sources added on the gateway appear
  without an editor update. Sources the gateway cannot load are listed
  disabled with their reason; **Refresh sources** asks again.
- Trigger settings are validated against the source's `config_schema` with a
  documented JSON Schema subset. A source whose schema uses any other keyword
  or format is refused with each unsupported keyword named, and an unknown,
  unavailable or unserved source version is refused with a message.

### Fixed
- The Flow Library's one-click runs of `deep-research` and the basic agent
  point at the versions a fresh Gateway ships (`deep-research@0.1.8`,
  `basic-agent@0.0.5`); they asked for 0.1.7 and 0.0.4 and failed with 404.
- `On Schedule` and `On Event` are described as what they are: waits inside a
  run that has already started. They do not start a workflow; recurring runs
  are automations. The schedule setting accepts an interval (`15s`, `5m`,
  `2h`, `1d`) or an ISO timestamp; cron expressions are not supported.

## [0.3.21] - 2026-09-26

### Changed
- **Declaring an interface adds its pins.** Declaring an interface on a
  workflow (Flow Library > Interfaces, or the authoring assistant's
  `set_flow_interfaces` command) adds every missing pin the interface requires
  to the `On Flow Start` and `On Flow End` nodes, typed per the contract (for
  `abstractcode.agent.v1`: `provider`, `model`, `prompt` in; `response`,
  `success`, `meta` out). Existing pins are kept as authored. Saved workflows
  that declare an interface receive any missing pin when opened and then show
  unsaved changes with a notice until you save them. The interface
  editor lists the typed pins of each selected interface. An `On Flow Start`
  or `On Flow End` node added to a workflow that declares interfaces arrives
  with their pins. See
  [VisualFlow JSON > Interfaces](docs/visualflow.md#interfaces).
- Opening or importing a workflow keeps every stored connection. Connections
  that use a pin their node does not declare (a code node's returned key, a
  subflow's `child_output`) or a pair the editor's connection rules refuse
  (e.g. a model into a plain string pin) are kept and saved as stored, though
  not drawn; each node with such connections shows an "N hidden" badge whose
  tooltip lists them. Only a connection to a node that does not exist is
  removed. A notice lists what was kept or removed and why.
- Changing the name, description or interfaces of the workflow open in the
  editor from the Flow Library keeps your unsaved edits and undo history.
- The bundled `deep-research` workflow researches the `prompt` an agent host
  sends (AbstractCode) when no `request` is given, and reports `success`
  (true when a report was produced). The bundled `entity-chat`,
  `entity-goodbye` and `multiagent-coding` workflows declare the pins their
  interfaces require; some of them are not connected yet.

### Added
- **About dialog.** The top-bar cluster has an About button (shared
  AbstractFramework dialog from `@abstractframework/ui-kit`) showing the
  AbstractFlow version, author, license and project links, plus the versions
  the connected gateway reports through `GET /api/gateway/about`; a failed
  request is shown as `Gateway: unavailable (...)`. The app version comes from
  `package.json` at build time. See [Web Editor > About](docs/web-editor.md#about).
- Interfaces `abstractassistant.agent.v1` (AbstractAssistant orchestrator:
  `provider`, `model`, `prompt` in; `response`, `success`, `meta` out) and
  `abstractcode.goal.v1` (AbstractCode `/goal`: `goal`, `max_cycles`,
  `provider`, `model`, `tools` in; `result`, `success`, `cycles_used`,
  `stopped_reason` out) can be declared from the Flow Library.
- Run preflight warns when an `On Flow Start` or `On Flow End` node lacks a
  pin required by a declared interface, when a required `On Flow End` pin is
  not connected (hosts would read `null`), and when a required pin has
  another type than the interface expects.
- Documentation: a [troubleshooting guide](docs/troubleshooting.md) for
  sign-in, proxy, editor and local-development problems, component and
  load-path diagrams in [Architecture](docs/architecture.md), the complete
  server environment reference in [API and contracts](docs/api.md#cli), and a
  [Code of Conduct](CODE_OF_CONDUCT.md). Local development requires Node.js 20
  or later.

### Security
- The `abstractflow-editor` server now tells the gateway which machine each
  browser connects from, the same way the other AbstractFramework apps do.
  Every request it sends to the gateway (sign-in, sign-out, the signed-in
  check, API calls, live streams and WebSocket connections) carries
  `X-Forwarded-For` set to the browser connection's own address and
  `X-AbstractFramework-App-Proxy: abstractflow`. Values a browser sends for
  `X-Forwarded-For`, `X-Forwarded-Host`, `X-Forwarded-Proto`, `X-Real-IP`,
  `Forwarded` or `X-AbstractFramework-App-Proxy` are dropped, so a remote
  browser cannot pass itself off as the gateway's own machine. A connection
  whose address cannot be determined is refused with HTTP 400.

## [0.3.20] - 2026-09-23

This release brings pin expressions and a per-flow function library, canvas
undo/redo, a Resources panel for model residency and host memory, MTP depth
controls, deterministic camera nodes, and a larger catalog of shipped
workflows. It is built against AbstractUIC 0.1.10 (`ui-kit` 0.1.10 and the
monitor packages, including `monitor-memory`).

### Added
- **MTP depth controls.** Agent and LLM Call nodes expose an **MTP depth**
  setting in Properties (inherit, Off, or a depth advertised by the selected
  provider/model), and the Run dialog offers a run-scoped override. A connected
  `speculation` pin wins over the node setting, then the run override, then the
  execution host's Core default. Discovery is read-only: Flow never downloads
  or loads an MTP head, and unknown support, readiness, reload requirements and
  unavailable saved choices are shown explicitly.
- **Resources panel.** The toolbar's **Resources** button opens a tabbed panel
  (**Models / Memory / Session caches**) built on Gateway's typed model
  residency rows: per-model modality, residency, size, context length and lock
  state with Unload / Force Unload, Lock / Unlock and context-estimate actions;
  host RAM, device and per-GPU memory meters from `GET /host/state` (polled only
  while the tab is open); and per-session prompt caches with a clear action.
  Gateways that do not report the row schema keep the previous residency list.
- Optional `<monitor-memory>` top-bar widget (host RAM + device memory) beside
  the GPU widget, enabled with the `monitor_memory` UI config flag,
  `VITE_MONITOR_MEMORY`, or the `?monitor-memory=1` query parameter.
- **Inline pin expressions.** A data input pin can carry a small sandboxed
  Python expression (`node.data.pinExpressions`) that reads run variables
  (`vars.*`) and the pin's own wire/default (`value`). Hover a pin for the `ƒx`
  control; computed pins show an amber chip. Preflight validates expressions
  before a run, and the authoring assistant can set them with
  `set_pin_expression`. See [VisualFlow JSON](docs/visualflow.md).
- **Flow function library.** Flows can carry named helper functions
  (`flow.functions`) callable from pin expressions, managed in a right-rail
  **Functions** drawer (search, used-by counts with jump-to-node, inline
  create/edit, **Promote to function…** from an expression). The authoring
  assistant gains `set_function` / `remove_function`.
- **Canvas undo/redo** over graph edits (bounded 50-entry history).
- **Deterministic camera nodes**: Camera Open, Capture Photo, Capture Video,
  Analyze Media and Camera Close run one fixed camera verb through Runtime's
  `tool_invoke` effect without an approval prompt, for flows that must capture
  on an event with no agent deciding.
- `Wait Event` node gains optional `until` (idle deadline) and `details` input
  pins; the run modal renders event waits as parks (or as a message composer
  for `details.kind="visitor_message"`) instead of inventing a question.
- Wait handling across the editor: reason-aware notifications and a toolbar
  badge for runs that need input; a visible, revocable **Auto-approving tool
  calls** chip after Approve-All, with auto-approval markers in the timeline.
- Run totals in the execution view: total wall-clock time and input/output
  tokens summed across the whole run tree.
- The authoring assistant can create and update helper workflows (subflows) in
  the same conversation, and its system prompt now includes the core
  AbstractFlow documentation.
- Shipped workflow sources and generators (see
  [Shipped workflow sources](docs/shipped-workflow-sources.md)):
  `multiagent-coding` / `multiagent-coder`, the `entity-life` family (see
  [The entity brain](docs/entity-brain.md)), `coding-agent`, a rebuilt
  `co-scientist`,
  `diagram-render` for publication figures, the `meta-*` deliberation family,
  and `event-inbox-react-agent` / `agora-react-agent` examples.
- Workflow-generated PDF/DOCX reports carry LLM-derived titles with an
  abstract, a discreet framework identity line and page footer, inline
  figures, and are registered as durable run artifacts.
- Flow Library: family grouping, an executable view, a persistent
  `Cancel | Rename | Duplicate | Load` footer, and Rename/Duplicate for
  bundled workflows (duplicating a family root duplicates its subflows).
- A first-class `Write DOCX` node for Markdown/report exports.

### Changed
- The bundled `basic-agent` flow (`basic-agent@0.0.5`) no longer waits three
  seconds after its final "Done" status, so every chat turn completes sooner.
- The `dp-*` research workflows are renamed `deep-*` (`deep-research`,
  `deep-plan`, `deep-investigate`, `deep-review`, `deep-render`).
- The node palette is reorganized: an always-visible Essentials strip plus
  ordered sections grouped by build frequency.
- The header's assistant, appearance and connection controls use the shared
  AbstractUIC top bar.
- File sizes render with GB/TB units.

### Fixed
- Cancelling a running or waiting workflow now takes effect visibly; a refused
  or timed-out cancel re-enables the button and reports the error.
- Artifact previews retry once on transient Gateway load and offer a manual
  retry.
- Saving or duplicating a flow keeps its function library, and imported files
  open as new drafts instead of overwriting an existing flow.
- Expression-adapter edges (any data type into a pin whose expression consumes
  it as `value`) are kept when a flow is loaded.
- Pure code nodes no longer gain phantom execution pins in the editor.
- Stale-draft recovery states which side is newer, and bundled-flow drafts no
  longer reappear on an empty canvas.
- Run-failure toasts show the error text.

## [0.3.19] - 2026-06-14

### Changed
- Media node authoring now surfaces Gateway/Core vision route features directly in the Properties drawer: `Generate Image`, `Edit Image`, `Generate Video`, and `Image To Video` expose task-filtered provider/model discovery, batch controls (`count`, `seeds`), ordered `lora_adapters` stacks, and plural media outputs (`image_artifacts`, `video_artifacts`) for compatible routes. Legacy node normalization now rebuilds media input pins from the shared node templates so reopened/imported flows retain the newer vision fields instead of dropping them.
- Workflow Authoring Assistant switched from incremental command-batch negotiation to direct document authoring: the model now emits the complete workflow as one JSON document (`flow_name`, `nodes`, `edges`) every cycle, and the editor diffs it against the current graph (`src/utils/flowAuthoringDocument.ts`) and compiles the diff into the existing validated command machinery, so all validators, canonicalization (exec fan-out, loop-back removal, route overrides), and security guards remain the single source of truth. Nodes, edges, and dynamic pins omitted from the document are deleted — removal is implicit, and the assistant can no longer ask the user to "remove manually". `pin_defaults` merge per key, node ids are stable identities (type changes require a new id), existing node positions never move, new nodes get execution-depth auto-layout, and secrets round-trip as a `<redacted>` sentinel the diff never writes back. An idempotent re-emit compiles to zero changes, so unchanged documents are correctly detected as stalls. The first cycle aims to one-shot the workflow; later cycles only repair validator errors, readiness issues, and acceptance findings.
- Workflow Authoring Assistant prompt is leaner per cycle (~86k chars / ~21k tokens baseline, down from ~151k chars) with **zero semantic loss** (ADR-0026): the node catalog renders one line per template (`type [template] (category) in[...] out[...] dyn[...] cfg[...] cap:... :: description`) keeping every full node description, pin label, and pin description intact — only repeated headings and command-JSON scaffolding were removed. `docs/workflow-authoring-skill.md` was rewritten for document authoring (the obsolete 17-command schema is gone because it would contradict document mode; ownership semantics, dynamic-pin lists, and repair guidance replace it). A catalog-fidelity test asserts no template or pin description is ever dropped or sliced from the prompt; there is no prompt size budget and no imposed output token budget on planner runs.
- Workflow Authoring Assistant now reports token usage in token terms end to end: every outgoing planner request is logged with an explicit estimated size (`Sending plan request (~21k tokens est. (86k chars) — authoring the full workflow document)`), and after each planner response, `result.usage` is summed across the Gateway run-tree ledgers (root run and subruns, tolerant of `input/output_tokens` and `prompt/completion_tokens` field families) and logged as `Response received (41.2k in / 1.1k out tokens · 12k chars · 1:59)`; cumulative turn totals appear in the status card footer. Usage collection is best-effort observability and never blocks the loop; estimates are labeled `est.` and never used for budgeting decisions.
- Workflow Authoring Assistant requests and responses are now inspectable: `Sending plan request`, `Response received`, and acceptance-review activity entries carry an expandable "Inspect payload" section with the exact system prompt + user prompt sent (or the raw model response) and a one-click copy. Payloads are session-only (persisted activity keeps the entry text but drops the attached payload to protect the localStorage quota).
- Workflow Authoring Assistant live status: the card header now carries the cycle number (`Cycle 3 · Planning workflow graph`), and a shimmering in-flight ticker pinned at the bottom of the activity feed shows what the assistant is waiting on right now — including the request purpose ("authoring the full workflow document", "repairing 2 validation issues", "acceptance review") and the estimated tokens sent — with a per-stage elapsed counter that ticks every second (static under `prefers-reduced-motion`).
- Canvas maximum zoom-out increased from 13 to 17 zoom steps (min zoom ≈ 0.09, roughly 2x more dezoom) so large authored workflows fit on screen.
- `docs/workflow-node-catalog.md` generation now documents the authoring document format (document node snippets, `template` variant selection, document config fields) instead of `add_node` command JSON.

### Added
- Added a `remove_pin` authoring command (the document-ownership counterpart of `add_input_pin`/`add_output_pin`): dynamic, non-execution pins omitted from an emitted document pin list are removed together with their edges; template-owned pins are refused.
- Added a toolbar Execution View toggle that condenses the canvas to the control-flow skeleton: only nodes linked by execution edges (and those edges) stay visible, rendered as compact cards with per-family color, shape, and iconography (events, control flow, user interaction, generative AI, generated media, tools & files, memory, subflow, logic & state). Node positions are preserved so switching between views keeps the same layout.
- Added a `Ctrl/⌘+S` keyboard shortcut that saves the current flow and suppresses the browser "Save page" dialog inside the editor.
- Added a leave-page confirmation (`beforeunload`) when the flow has unsaved changes or a save is still in flight, preventing silent loss of graph edits.
- Added a node palette search empty state ("No nodes match …" with a Clear search action) instead of a blank list when a search has no results.
- Added a first-use empty-canvas hint that explains dragging nodes from the palette and disappears once the flow has nodes.
- Added first-class `Read PDF` and `Write PDF` VisualFlow nodes so workflows can extract PDF text/metadata and render report content to real PDF files through Runtime.
- Added a first-class Restore / Upscale Image media node backed by Gateway's `upscaled_image` contract and `image_upscale` vision catalog task.
- Added a right-drawer Workflow Authoring Assistant that reads `docs/workflow-authoring-skill.md` plus a complete generated node catalog, drafts edits through Gateway's default `output.text` model unless a model is pinned, applies only validated graph commands, and fails closed without draft changes when Gateway/model/JSON/command validation fails.
- Added capability-route filtering for text model discovery, including reusable `output.text` defaults and Models Catalog support for input/output-shaped routes such as `input.image,output.text`.
- Added reasoning/thinking controls for Agent and LLM Call nodes, with Gateway/Core-backed model capability lookup and inline/right-panel selectors for supported reasoning models.
- Added Vitest coverage for node pin disclosure behavior, including compact media nodes, default-value handling, and generated-video defaults.
- Added inline JSON Schema editing for unconnected schema input pins, including a Builder tab for fields and Choice/enum values plus an expert JSON Schema tab.
- Added switch-friendly structured-output authoring: enum-backed response fields can be discovered through Parse JSON / Break Object and synced into explicit Switch cases.

### Added
- The Workflow Authoring Assistant input row now has a max-cycles dropdown next to Send (10/20/40/60/80 autonomous planning cycles per turn, default 40, persisted across sessions). The cap is captured when a turn starts; changing it mid-turn applies from the next turn.

### Fixed
- The provider/model preflight rule for LLM Call and Agent nodes no longer produces unsatisfiable demands. The old rule ("Set both provider and model, or leave both blank for Gateway defaults") fired when the model pin was wired dynamically (e.g. a model pool feeding `llm_call.model` through a loop item) with provider on Gateway defaults — a valid runtime configuration the rule made impossible to satisfy without deleting a needed wire. It also read only the effect config, so typed pin defaults could never clear it. The rule now skips pairs where either pin is connected, reads pin defaults, and the remaining half-typed-default message names the current values (`Provider is "openai" but model is blank — …`) so users and the authoring model can see what to fix. This single false positive cost an authoring run 10 wasted cycles (~15 minutes) before failing the turn.
- Authoring loop stall guard: a cycle whose applied batch is identical to the previous one and leaves identical readiness issues counts as repetition, not progress. The first repeat sends the model a corrective note; the second stops the turn as "needs your input" with the remaining issues instead of grinding the full cycle budget. Rewriting an identical pin default is also now a warning no-op instead of counting as an applied change.
- Authoring applied-change logs now include the written value (`Set llm.provider = "openai"` instead of `Set llm.provider`), so users can see which provider/model/value the assistant actually chose.
- The authoring assistant now enforces its language contract at the boundary instead of trusting the model. A full ledger audit proved the planner model can reply in another language (English reasoning, French reply) with a 100% single-language 157k-char context at temperature 0 — and a replay of the exact same payload returned English, demonstrating serving-layer non-determinism no prompt can prevent. Every cycle's user-visible plan text is now language-checked against the user request (conservative stopword/script detector that abstains on ambiguity); mismatches trigger a bounded retry with a LANGUAGE CORRECTION note (2 per turn, live-validated to rewrite the same plan in the request language), then accept with a `#FALLBACK` activity note. The response schema also requires a leading `language` field as a decoding anchor.
- Switching to the Properties tab (or collapsing the right drawer) no longer wipes the Workflow Authoring Assistant: the drawer now stays mounted once opened (it renders nothing while hidden), so the in-flight autonomous authoring loop, conversation, plan, and activity feed all survive tab switches. Previously the tab switch unmounted the component, destroying the running turn and all in-memory state.
- The authoring status card (plan + activity feed + collapse state) is now persisted per workflow alongside the conversation: it survives page reloads and workflow switches, follows a draft promoted to a saved flow, and is only removed by Clear Chat. A turn that was in flight when the page reloaded is restored as "Interrupted (editor reloaded)" instead of pretending to still run; switching workflows now loads that workflow's own activity feed instead of leaking the previous one.

### Changed
- Workflow Authoring Assistant `connect` now mirrors the canvas connection semantics: connecting a different valid source to an occupied single-entry data input replaces the existing edge (the re-drag gesture), an exact duplicate connect is a no-op warning, and on multi-entry nodes (2+ incoming execution paths) connecting a data pin from a direct execution predecessor adds a per-path route override instead of replacing the base edge. A new `disconnect` command removes an edge by endpoints without replacing it, and "already connected" rejections now name the existing source so the planner can rewire instead of looping. When replacement is blocked by an invalid new edge (e.g. type mismatch), the underlying reason is reported instead of a misleading "already connected".
- Workflow Authoring Assistant planner runs now pin `temperature: 0` so structured command batches are deterministic instead of inheriting the Gateway agent default (0.7), which produced run-to-run language and command variance.
- Workflow Authoring Assistant session policy is now explicit: one durable Gateway session per workflow conversation (scoped to the workflow storage key, never shared across workflows), carried over when a draft is promoted to a saved flow, and rotated by Clear Chat so gateway-side agent memory restarts together with the visible conversation.
- Workflow Authoring Assistant prompt now anchors the language directive at the request site ("write … in the language of THIS request") and marks the replayed conversation as historical context that does not control the language. The gateway agent replays durable session memory into the model context, so without the anchored directive an English request kept producing French workflows when the session/conversation history was French.
- Workflow Authoring Assistant no longer hard-fails a turn when the planner returns `continue` with zero commands ("Gateway assistant returned no graph commands" discarded otherwise-progressing builds): command-less cycles get a corrective note for up to two consecutive cycles, then the turn ends as a "needs your input" message carrying the model's own reply so the user can guide the next turn.
- Workflow Authoring Assistant system prompt and skill now require all user-visible workflow content (flow name, node labels, prompts, replies) to match the language of the user request; the prompt's example label was also de-localized (an English request previously produced a French workflow because the only label example in the prompt was French).
- Workflow Authoring Assistant is now encouraged to ask follow-up questions mid-loop: the prompt/skill instruct the model to return `needs_user` with concrete questions when the request is ambiguous or repair cycles stop progressing, and `needs_user` replies render under an explicit "The assistant needs your input to continue" header.
- Research-scaffold readiness checks (Agent node, sources/citations, audit trace) now apply only when the request's deliverable is researched content (deep research, internet/web research, news, digest, jobs, or "research" coupled to a workflow/report deliverable in the same sentence). An incidental mention of "research" — e.g. "genuine discussion, research, and deepening of ideas" — previously forced 8 unfixable readiness issues onto a multi-LLM discussion workflow and stalled the loop.
- Workflow Authoring Assistant activity feed now groups entries under per-cycle divider rows, making iteration boundaries visible; the status card header gained a leading chevron with hover affordance (clear collapse signal) and a copy button that exports the activity feed (grouped by cycle with elapsed timestamps) to the clipboard.
- Workflow Authoring Assistant command batches are no longer atomic: commands are applied per-command in dependency order (nodes, then configuration, then connections), valid commands are kept even when others fail, and failed commands return to the planner as "skipped commands" feedback. Atomic rejection previously discarded whole batches, so the planner kept referencing nodes that never existed ("Source or target node not found" cascades across repair cycles).
- Workflow Authoring Assistant validator now auto-repairs execution fan-out: connecting an already-connected execution output inserts (or extends) a Sequence node and reports the rewiring as a warning instead of rejecting the edge ("Execution output pin already connected" was a recurring repair-loop trap).
- Workflow Authoring Assistant validator now drops loop-back edges from a loop body to the loop's `exec-in` (with a warning): AbstractRuntime control frames return to the loop automatically when the body chain ends, and an explicit loop-back resets the iteration counter. The authoring skill and system prompt now document these loop/control-frame semantics.
- Workflow Authoring Assistant working state is now a live activity feed (per-cycle plan request/response sizes, plan status and command counts, applied changes with labels, skipped/rejected commands, readiness and acceptance review events) with a spinner, elapsed timer, and cycle label, replacing the two static progress bars that conveyed no real-time information.
- Workflow Authoring Assistant turns can now be interrupted: a Stop control (in the status card and in place of Send while busy) aborts the autonomous loop between calls, best-effort cancels the in-flight Gateway planner run, and reports an explicit "Interrupted" message; applied edits stay in the draft and remain undoable via Undo Turn.
- Workflow Authoring Assistant drawer actions are now compact high-contrast icon buttons (copy, clear, undo at 19px/2px stroke in full text color) on the bottom row next to Send/Stop; the dedicated topbar action row is gone and the top of the drawer only shows the context-usage line while a request is being typed or running. Drawer chrome uses theme variables (`color-mix` on theme tokens) instead of hardcoded dark-biased rgba values so light themes render correctly.
- Workflow Authoring Assistant activity card is now collapsible (header toggles the log) and persists after the turn ends with a final state (green dot "Draft graph updated", red dot "Authoring failed"/"Interrupted by user") so the per-cycle history can be reviewed post-turn; Clear resets it.
- Fixed a loop-exit bug where an accepted `done` (including a passed acceptance review) was re-labeled "Autonomous authoring reached N cycles after validator rejections" because a stale rejected-batch marker from an earlier cycle survived the successful break; cap-exhaustion errors now apply only when the loop genuinely runs out of cycles.
- Workflow Authoring Assistant completion is now model-owned: the autonomous loop keeps cycling while the planner returns `continue` instead of force-stopping as soon as heuristic readiness checks pass (which previously cut the model off mid-build on requests outside the research/PDF/Markdown keyword heuristics, e.g. non-English multi-AI discussion workflows).
- Workflow Authoring Assistant now runs an acceptance review before accepting `done`: the planner declares per-request acceptance criteria, and a second model pass compares the draft graph against the original request; unmet findings are fed back into the loop as issues, and any findings left when the review budget is exhausted are reported with the result instead of being hidden.
- Workflow Authoring Assistant now preserves the planner's own plan memory: applied cycles carry one-line next-step notes into later cycles, and assistant turns are replayed across user turns as trimmed plan/result summaries (`#TRUNCATION`-labeled) so pending plan items are no longer forgotten between turns.
- Workflow authoring skill now documents iterative multi-participant discussion (loop + state) and multi-model fan-out patterns, and the system prompt explicitly forbids collapsing requested multi-participant/multi-model/iteration structure into a single Agent prompt simulation.
- Redesigned the editor toolbar: consistent stroke SVG icons replace mixed emoji/glyphs, actions are organized into segmented groups (file, import/export, run + history, gateway publish/lifecycle/models, workspace tools), Run is a labeled primary button with a running spinner, and the Connect/Disconnect button shows a live connection status dot.
- Execution View compact nodes now reuse the full-view node header (same per-node header color, uppercase title, and sheen) over a dark node body, so node identity carries across both modes while family icon and silhouette cues remain; the full-view header gained the same subtle sheen for harmony.
- Replaced the Execution View toolbar glyph (three dots on a line, easily read as a plain line) with a clearer node-to-node arrow icon, and toggle buttons now use accent-tinted pressed styling that works in all themes.
- Toolbar buttons now use fast AfTooltip hints (with disabled-state explanations and the save shortcut) instead of slow native `title` tooltips; `AfTooltip` gained a `minWidthPx` override for compact hints.
- Model residency and media provider/model selectors now include the `image_upscale` task for Gateway/Core upscaler discovery and explicit load/unload steps.
- Workflow Authoring Assistant PDF readiness now requires an executable `Write PDF` node and exposed PDF path instead of accepting Code or generic Write File workarounds.
- Compact node rendering now uses a shared pin disclosure policy so nodes show required, connected, or explicitly configured pins by default and hide optional/default/diagnostic pins behind a chevron.
- Workflow Authoring Assistant now shows prompt size plus Gateway-discovered model context/output limits and includes a Clear Chat control instead of trimming conversation history.
- Workflow Authoring Assistant now persists drawer chat/draft/session state across close/reopen and uses the authoring skill instead of generic `llms-full.txt` context for graph construction.
- Improved canvas rendering with clearer node cards, stronger edge readability, state-aware MiniMap node styling, and a pannable/zoomable preview.
- Restyled the MiniMap collapse/expand control as an icon button and moved React Flow attribution away from the preview while removing its grey backing.
- Restyled the schema-pin editor modal with clearer titles, validation, and editable Choice chips while keeping saved data as standard JSON Schema.

### Fixed
- Pin type compatibility now lets the dynamic `any` type connect to nominal provider/model pins: ForEach `item`, Get Variable `value`, Code outputs, and Parse JSON results are all `any`, so the documented multi-model pattern `loop.item -> llm_call.model` (and reading a model-typed variable) was unconstructible for both the authoring assistant and canvas users. Execution pins and non-`any` payload types (e.g. `string -> model`) keep their nominal guards.
- Authoring commands can now configure Variable nodes (`var_decl`/`bool_var`), which have no input pins: `set_pin_default` on pin `name`/`value` maps onto the declaration config, and `set_literal` accepts the canonical `{name, type, default}` object (or a bare value as the default), keeping the value output pin type in sync with the declared type. Previously these commands were refused ("unknown input pin 'name' on var_transcript") with no supported alternative.
- Connection and pin-default rejections now list the real pins so authors can self-correct: "Output pin 'end' not found (available outputs: loop, done, i, index)" and "unknown input pin 'instructions' on llm (available input pins: ...)" instead of dead-end messages.
- `add_node` without a descriptive label now records a non-blocking validator note (event nodes excepted), and the authoring prompt/skill instruct the model to label every node with its role in the user's language, so generated workflows stop shipping walls of "Variable"/"Array" default labels.
- Workflow Authoring Assistant plan parsing is now tolerant of model formatting: plan and acceptance-review JSON is extracted from markdown fences and prose-wrapped responses via a string-aware balanced-brace scan, instead of requiring the raw response to be bare JSON. Strict parsing previously made a fenced or prose-prefixed answer look like a missing response and killed the turn as "completed without an authoring response in its run tree ledger".
- Workflow Authoring Assistant no longer aborts the whole turn on one unusable planner response: an empty run output or unparseable/truncated plan JSON now retries the same cycle (up to 3 unusable responses per turn) with a corrective format note asking for bare JSON and smaller command batches, and the retry is logged in the activity feed. Previously a single bad cycle-2 response discarded an otherwise progressing turn, leaving nodes without edges.
- Theme support: the theme selector dropdown (and other AfSelect popovers) no longer hardcodes dark panel colors that broke light themes — app-level overrides were removed in favor of the ui-kit's theme-aware styles, with node-scoped colors kept for inline pin selects inside the intentionally dark node frames.
- Theme support: toolbar group chrome, toggle states, the offline connection dot, and the empty-canvas hint now derive from theme variables instead of white-alpha/hardcoded darks, so they stay visible in light themes.
- Theme support: the edge underlay now follows the canvas background color per theme, removing the chain-link edge artifacts that appeared on light themes.
- Workflow Authoring Assistant requests now keep full prior turns inside the current prompt instead of sending assistant-led chat history to OpenAI-compatible endpoints, avoiding LM Studio/Qwen prompt-template failures without imposing a local model-context cap.
- Model selectors now request provider models with the appropriate capability route so discovery stays aligned with Gateway/Core model capability metadata.
- Optional single-pin disclosures no longer collapse unnecessarily, and thinking pins stay hidden for models without detected thinking support unless already configured.
- Schema Builder mode no longer drops JSON Schema `enum` values when switching between Builder and JSON Schema editing.

## [0.3.18] - 2026-06-03

### Changed
- Reorganized AbstractFlow as the web editor package `@abstractframework/flow` at the repository root.
- Moved sample VisualFlow JSON files from `web/flows/` to `examples/flows/`.
- Rewrote current docs around the web package, Gateway connection flow, and Gateway/Runtime ownership boundaries.

### Removed
- Removed the Python package, Python packaging metadata, Python tests, FastAPI compatibility backend, generated Python docs site, and local runtime artifacts from the AbstractFlow repository.

## [0.3.17] - 2026-05-31

### Added
- Hosted Flow sessions can sign in with Gateway URL, user id, and token. Flow validates that the token resolves to the requested Gateway user, exchanges it for an opaque Gateway browser session, and stores only that session id in an HTTP-only browser-session cookie; the `/api/gateway/*` proxy resolves that request session before any server-wide Gateway token so different browsers can connect as different Gateway principals.
- Flow provider/model discovery now includes Gateway provider endpoint profiles as virtual providers, including OpenAI-compatible endpoints configured in the Gateway Console.

### Changed
- Remote browser connection updates may provide a token for the server-configured Gateway URL without mutating Flow server environment state. Remote browsers still cannot change the Gateway URL unless `ABSTRACTFLOW_ALLOW_REMOTE_BROWSER_GATEWAY_CONFIG=1` is enabled.
- Apple/GPU Flow profiles now require Gateway `>=0.2.23` and Agent `>=0.3.10`.

### Fixed
- Flow's Gateway proxy now strips browser-supplied `Authorization`, `Cookie`, forwarded, and other unapproved request headers before proxying, then injects only the resolved opaque Gateway browser session and CSRF token where required.

## [0.3.16] - 2026-05-29

### Added
- Artifact input selection in the Run modal, including Gateway-backed search/filtering for reusable text, document, image, video, voice, audio, and music artifacts.
- Artifact search/import/export contract support in the Gateway client layer, while keeping file read/write behavior as graph-level nodes rather than modal-only actions.
- Staged Deep Research demo workflow for authoring demonstrations.

### Changed
- Media nodes now surface the critical sampling controls (`steps`, `seed`, and `guidance`) consistently for image and video generation/editing, with model defaults used when fields are left empty.
- Run progress rendering now includes elapsed/estimated remaining time when Gateway progress events provide enough timing data.
- The Run modal now uses a window-style top bar and only shows lifecycle actions that match the current run state.
- Apple/GPU Flow profiles now require Gateway `>=0.2.21` and Agent `>=0.3.9`; hosted CI/release tests install the base Gateway package because HTTP/SSE is part of the light install.

### Fixed
- Media provider selectors now keep image/video provider defaults scoped to media providers instead of showing text-only providers.
- Canvas interactions avoid stale pointer-capture state after trackpad/mouse release events.
- Generated media cards no longer expose a modal-level export button; artifact-to-file workflows should use graph nodes.

## [0.3.15] - 2026-05-26

### Added
- Native Generate Video and Image-to-Video authoring in the Flow editor, including scoped video provider/model pins, Gateway readiness checks, run preflight, artifact previews, and Runtime compatibility execution.
- Gateway `abstract.progress` ledger events now render as running-step progress in the Run modal.

### Changed
- Apple/GPU Flow profiles now require Gateway `>=0.2.20` for the video media, progress, catalog, and model-residency contracts.
- Model residency and default routing now use task-scoped Gateway vision catalogs for `text_to_video` and `image_to_video` instead of reusing image defaults.
- Hosted CI/release tests now install the host-neutral Gateway HTTP stack instead of macOS-only Apple extras on Ubuntu runners.

## [0.3.14] - 2026-05-26

### Added
- Gateway-aware palette, preflight, live connection feedback, run lifecycle, workflow bundle, variable-name, and media artifact helpers for the thin-client editor.
- Validated code-editor execution policy and prompt-free variable selector improvements.

### Changed
- Apple/GPU Flow profiles now require Gateway `>=0.2.19` and Agent `>=0.3.8`; Runtime/Core are still consumed through Gateway extras.
- Media defaults and advanced media pin disclosure now use one editor surface backed by Gateway discovery.

### Fixed
- Code node, pin, media artifact, and run UI behave correctly with resumed runs, validated variables, and modality-specific source selection.

## [0.3.13] - 2026-05-22

### Added
- Native Generate Music authoring against the released Runtime/Gateway media contract, including Gateway music catalog selectors, music residency targeting, and advanced music controls.
- Image edit/image-to-image node templates and controls aligned with Gateway's generated media contracts.
- Gateway catalog v1 helpers that prefer canonical `items` envelopes while retaining legacy catalog fallbacks.
- Artifact reference primitives for text, image, voice, music, and video references in the palette.
- Artifact literal editor and built-in artifact content previews (image/audio/video) backed by Gateway artifact content endpoints.

### Changed
- Apple/GPU Flow profiles now require Gateway `>=0.2.18`; Runtime/Core are consumed through Gateway extras instead of direct Flow dependencies.
- Generated media readiness honors Gateway's `common.readiness` surface summary when available while remaining compatible with legacy direct endpoint descriptors.
- Gateway proxy/model residency operations now allow long media and warmup requests without the previous short frontend/backend timeout path.

### Fixed
- Removed browser-side Generate Music lowering. Old lowered flows are normalized back to native `generate_music` when loaded or saved.
- Python VisualFlow models now accept the new native media node types without importing Runtime/Core at package import time.
- Warm/unload authoring is Gateway-only, allows Gateway default provider/model selection, and no longer disables all media residency controls from stale per-task support flags.
- Music provider/model changes clear stale backend overrides so Stable Audio 3 and Stable Audio Open do not inherit the wrong backend.
- Media previews are modality-aware and can fetch child-run/projected artifacts without using the wrong run id.
- Run preflight now catches missing media prompts and required source artifacts before starting a run.

## [0.3.12] - 2026-05-19

### Fixed
- Generate Image, Generate Voice, Transcribe Audio, and Listen Voice selectors now rely on Gateway provider catalogs instead of hardcoded media model fallbacks.
- Supertonic voice options now come from the Gateway voice catalog, so Flow surfaces the same voices that Gateway can execute.
- Media nodes keep image, TTS, and STT provider/model selections in media-specific fields instead of falling back to generic LLM `provider`/`model` values.

### Changed
- Apple/GPU Flow profiles now require Gateway `>=0.2.14`, Runtime `>=0.4.14`, and Core `>=2.13.15`.

## [0.3.11] - 2026-05-13

### Fixed
- Media node controls keep image, TTS, and STT model selectors in media-specific fields so runtime LLM provider/model inputs no longer overwrite generated media routing.
- Listen Voice nodes now expose the Gateway STT model selector and pass the chosen transcription model through wait metadata.

### Changed
- Apple/GPU Flow profiles now require Runtime `>=0.4.11` and Core `>=2.13.14`.
- Frontend npm package metadata is aligned with the Python release version for the next npm publication.


## [0.3.10] - 2026-05-12

### Added
- AbstractFlow media node properties now load Gateway voice profiles, TTS models, STT models, provider image models, and cached local vision models from Gateway catalog routes.
- Generate Image, Generate Voice, Transcribe Audio, and Listen Voice nodes now expose simple Gateway Media controls for local/provider model selection.

### Fixed
- Image, TTS, and STT selectors now write media-specific fields (`image_provider`/`image_model`, `tts_model`, `stt_model`) instead of overloading LLM routing `provider`/`model`.
- Apple/GPU Flow release-profile installs now include `abstractagent>=0.3.7`, so Agent-node workflow validation matches the capabilities shipped in the local host profiles.

### Changed
- Apple/GPU Flow install profiles now require Runtime `>=0.4.10` and Core `>=2.13.13` while keeping Gateway as a separately installed server dependency to avoid a Flow/Gateway release-order cycle.

## [0.3.9] - 2026-05-11

### Changed
- Release/install profile guidance now consistently targets canonical install profiles: `abstractflow`, `abstractflow[apple]`, `abstractflow[gpu]`.
- Runtime profile references and CLI error messages were updated across docs/code paths to remove `all-apple`, `all-gpu`, `runtime`, and `standalone` guidance.

### Fixed
- Release workflow manual dispatch now handles existing tags safely:
  - existing `vX.Y.Z` tags for the same commit are reused,
  - mismatched tag/commit state now fails with a clear remediation message.

### Added
- Release notes/packaging metadata refresh for the corrected profile taxonomy and corrected dependency/error messaging.

## [0.3.8] - 2026-05-09

### Added
- **Gateway contract strictness for run detail helpers**: AbstractFlow now requires Gateway discovery descriptors for
  `capabilities.contracts.common.runs.input_data` and `capabilities.contracts.common.runs.history_bundle` (or
  `contracts.flow_editor.runs.*`) before enabling run rehydration and run history replay in the editor UX.
  Missing helper descriptors in versioned contracts now produce explicit readiness failures instead of
  implicit path assumptions.
- **Gateway capability readiness checks**: New `gatewayClient` helpers (`getGatewayFlowEditorReadiness`,
  `endpointFromDescriptor`, `descriptorEndpointAvailable`) and the `useGatewayCapabilities` hook
  (`gatewayReadinessFromCapabilities`) for frontend capability discovery.
- **Gateway connectivity check**: New `check_gateway_connection()` and `require_gateway_connectivity()`
  functions in `gateway_options.py` for early validation of gateway reachability.
- **Lazy runtime exports**: `abstractflow.__init__.py` now uses `__getattr__` to lazily import runtime
  dependencies (Flow, FlowRunner, compile_flow, etc.), enabling a true thin-client install profile.
- **npm publish job**: Release workflow now publishes the frontend CLI (`@abstractframework/flow`) to npm
  alongside the PyPI release.

### Changed
- **Descriptor-driven endpoint usage in editor paths**: `RunFlowModal` and `Toolbar` now resolve
  run helper endpoints through descriptors and only use fallback canonical paths for legacy, non-versioned
  Gateway contracts.
- **CLI workflow bundle loading**: `abstractflow bundle` commands now lazily import `abstractruntime` to
  avoid hard dependencies on the runtime stack for thin-client users.
- **Install profile names**: Updated all documentation and CLI error messages to use canonical profiles
  (`abstractflow`, `abstractflow[apple]`, `abstractflow[gpu]`).

### Fixed
- **Gateway auth token resolution**: Simplified `resolve_gateway_token()` to use a single env var
  (`ABSTRACTGATEWAY_AUTH_TOKEN`) and removed fragile comma-split fallback.

### Notable cleanup for thin-client direction
- Documentation and install guidance now use the canonical profiles:
  - `abstractflow` (thin client)
  - `abstractflow[apple]` / `abstractflow[gpu]` (local execution + gateway-compatible host stack)

## [0.3.7] - 2026-05-06

### Added
- **Release and documentation automation**:
  - GitHub Actions now builds the MkDocs documentation site in CI and on releases.
  - Tagged releases deploy the docs site to the `gh-pages` branch after PyPI and GitHub Release publication.
  - Added a MkDocs Material documentation site configuration.
- **Centralized package version source**: `abstractflow/_version.py` is now the single source of truth for release version metadata.
- **AbstractCode UI event demo flows** (`web/flows/*.json`):
  - `acagent_message_demo.json`: `abstractcode.message`
  - `acagent_ask_demo.json`: durable ask+wait via `wait_event.prompt`
  - `acagent_tool_events_demo.json`: `abstractcode.tool_execution` + `abstractcode.tool_result`
- **Tool observability wiring improvements (Visual nodes)**:
  - `LLM Call` exposes `tool_calls` as a first-class output pin (same as `result.tool_calls`) for easier wiring into `Tool Calls` / `Emit Event`.
  - `Agent` exposes best-effort `tool_calls` / `tool_results` extracted from its scratchpad trace (post-run ergonomics).
- **Pure Utility Nodes (Runtime-backed)**:
  - `Stringify JSON` (`stringify_json`): Render JSON (or JSON-ish strings) into text with a `mode` dropdown (`none` | `beautify` | `minified`). Implementation delegates to `abstractruntime.rendering.stringify_json` for consistent host behavior.
  - `Agent Trace Report` (`agent_trace_report`): Render an agent scratchpad (`node_traces`) into a condensed Markdown timeline of LLM calls and tool actions (full tool args + results, no truncation). Implementation delegates to `abstractruntime.rendering.render_agent_trace_markdown`.

### Changed
- **Run Flow modal (array parameters)**: Array pins now render as a Blueprint-style item list (add/remove items) with a "Raw JSON (advanced)" escape hatch for non-string arrays.

### Fixed
- **FlowRunner SUBWORKFLOW auto-drive**: `FlowRunner.run()` no longer hangs if the runtime registry contains only subworkflow specs (common in unit tests). It now falls back to the runner’s own root `WorkflowSpec` when resuming/bubbling parents.
- **GitHub CI portability**: Tests and frontend build now work from a clean GitHub checkout instead of relying on local workspace-only paths.

## [0.3.4] - 2026-02-06

### Added
- **More AbstractCore “common tools” in the editor**: `skim_url` and `skim_websearch` are now included in `/api/tools` and are executable by the default host tool executor.
- **Comms tools documentation**: clarified how to opt into email/WhatsApp/Telegram tools via env flags.

## [0.3.3] - 2026-02-06

### Added
- **Historical install profile**: `abstractflow[standalone]` was the then-current profile for the Visual Editor backend.
  It is now replaced by the current split: `abstractflow` (thin client),
  `abstractflow[apple]`, and `abstractflow[gpu]`.

## [0.3.2] - 2026-02-06

### Added
- **Packaged visual editor backend** (FastAPI) as part of the then-current `abstractflow[standalone]` profile:
  - `abstractflow serve ...` CLI subcommand
  - `abstractflow-backend ...` console script (alias of `python -m backend`)

### Changed
- **Backend runtime directory defaults**:
  - source checkout: `web/runtime/`
  - installed package: `~/.abstractflow/runtime`
  - override: `ABSTRACTFLOW_RUNTIME_DIR`
- **Backend flow storage can be overridden** via `ABSTRACTFLOW_FLOWS_DIR` (default remains `./flows`).
- **Default publish directory** is now `./flows/bundles/` (override via `ABSTRACTFLOW_PUBLISH_DIR`).

### Fixed
- **`npx @abstractframework/flow` UI server now proxies `/api/*`** (HTTP + WebSocket) to the backend, preventing “Save failed: JSON.parse …” when the backend is running.

## [0.3.1] - 2026-02-04

### Added
- **User-facing documentation set** for public release:
  - Core docs: `README.md`, `docs/getting-started.md`, `docs/architecture.md`, `docs/api.md`, `docs/faq.md`
  - Repo policies: `CONTRIBUTING.md`, `SECURITY.md`, `ACKNOWLEDMENTS.md`
  - Agentic index: `llms.txt`, `llms-full.txt`

### Changed
- **Documentation accuracy + structure**: refreshed docs to match the implemented code (VisualFlow portability, runtime wiring, CLI bundle tooling, web editor layout) and improved cross-references for first-time users.

## [0.3.0] - 2025-01-06

### Added
- **VisualFlow Interface System** (`abstractflow/visual/interfaces.py`): Declarative workflow interface markers for portable host validation, enabling workflows to be run as specialized capabilities with known IO contracts
  - `abstractcode.agent.v1` interface: Host-configurable prompt → response contract for running a workflow as an AbstractCode agent
  - Interface validation with required/recommended pin specifications (provider/model/tools/prompt/response)
  - Auto-scaffolding support: enabling `abstractcode.agent.v1` auto-creates `On Flow Start` / `On Flow End` nodes with required pins
- **Structured Output Support**: Visual `LLM Call` and `Agent` nodes accept optional `response_schema` input pin (JSON Schema object) for schema-conformant responses
  - New literal node `JSON Schema` (`json_schema`) to author schema objects
  - New `JsonSchemaNodeEditor` UI component for authoring schemas in the visual editor
  - Pin-driven schema overrides node config and enables durable structured-output enforcement via AbstractRuntime `LLM_CALL`
- **Tool Calling Infrastructure**:
  - Visual `LLM Call` nodes support optional **tool calling** via `tools` allowlist input (pin or node config)
  - Expose structured `result` output object (normalized LLM response including `tool_calls`, `usage`, `trace_id`)
  - Inline tools dropdown in node UI (when `tools` pin not connected)
  - Visual `Tool Calls` node (`tool_calls`) to execute tool call requests via AbstractRuntime `EffectType.TOOL_CALLS`
  - New pure node `Tools Allowlist` (`tools_allowlist`) with inline multi-select for workflow-scope tool lists
  - Dedicated `tools` pin type (specialized `string[]`) for `On Flow Start` parameters
- **Control Flow & Loop Enhancements**:
  - New control node `For` (`for`) for numeric loops with `start`/`end`/`step` inputs and `i`/`index` outputs
  - `While` node now exposes `index` output pin (0-based iteration count) and `item:any` output pin for parity with `ForEach`
  - `Loop` (Foreach) now invalidates cached pure-node outputs per-iteration (fixes scratchpad accumulation)
- **Workflow Variables**:
  - New pure node `Variable` (`var_decl`) to declare workflow-scope persistent variables with explicit types
  - New pure node `Bool Variable` (`bool_var`) for boolean variables with typed outputs
  - New execution node `Set Variables` (`set_vars`) to update multiple variables in a single step
  - New execution node `Set Variable Property` (`set_var_property`) to update nested object properties
  - `Get Variable` (`get_var`) reads from durable `run.vars` by dotted path
  - `Set Variable` (`set_var`) updates `run.vars` with pass-through execution semantics
- **Custom Events** (Blueprint-style):
  - `On Event` listeners compiled into dedicated durable subworkflows (auto-started, session-scoped)
  - `Emit Event` node dispatches durable events via AbstractRuntime
- **Run History & Observability**:
  - New web API endpoints: `/api/runs`, `/api/runs/{run_id}/history`, `/api/runs/{run_id}/artifacts/{artifact_id}`
  - UI "Run History" picker (🕘) to open past runs and apply pause/resume/cancel controls
  - Run modal shows clickable **run id** pill (hover → copy to clipboard)
  - Run modal header token badge reflects cumulative LLM usage across entire run tree
  - WebSocket events include JSON-safe ISO timestamp (`ts`)
  - Runtime node trace entries streamed incrementally over WebSocket (`trace_update`)
  - Agent details panel renders live sub-run trace with expandable prompts/responses/errors
- **Pure Utility Nodes**:
  - `Parse JSON` (`parse_json`) to convert JSON/JSON-ish strings into objects
  - `coalesce` (first non-null selection by pin order)
  - `string_template` (render `{{path.to.value}}` with filters: json, join, trim)
  - `array_length`, `array_append`, `array_dedup`
  - `Compare` (`compare`) now has `op` input pin supporting `==`, `>=`, `>`, `<=`, `<`
  - `get` (Get Property) supports `default` input and safer nested path handling (e.g. `a[0].b`)
- **Memory Node Enhancements**:
  - `Memorize` (`memory_note`) adds optional `location` input
  - `Memorize` supports **Keep in context** toggle to rehydrate notes into `context.messages`
  - `Recall` (`memory_query`) adds `tags_mode` (all/any), `usernames`, `locations` inputs
- **Subflow Enhancements**:
  - `Subflow` supports **Inherit context** toggle to seed child run's `context.messages` from parent
  - `multi_agent_state_machine` accepts `workspace_root` parameter to scope agent file/system tools
- **Visual Execution Defaults**:
  - Default **LLM HTTP timeout** (7200s, overrideable via `ABSTRACTFLOW_LLM_TIMEOUT_S`)
  - Default **max output token cap** (4096, overrideable via `ABSTRACTFLOW_LLM_MAX_OUTPUT_TOKENS`)
- **UI/UX Improvements**:
  - Run preflight validation panel with itemized "Fix before running" checklist
  - Node tooltips available in palette and on-canvas (hover > 1s)
  - Node palette exposed transforms (`trim`, `substring`, `format`) and math ops (`modulo`, `power`)
  - Enhanced `PropertiesPanel` with structured output configuration
  - Improved `RunFlowModal` with better input validation and error display
  - JSON validation and error handling across executor and frontend (`web/frontend/src/utils/validation.ts`)

### Changed
- **Workflow-Agent Interface UX**: Enabling `abstractcode.agent.v1` auto-scaffolds `On Flow Start` / `On Flow End` pins (provider/model/tools)
- **Memory Nodes UX**: `memory_note` labeled **Memorize** (was Remember) to align with AbstractCode `/memorize`
- **Flow Library Modal**: Flow name/description edited via inline pencil icons (removed Rename/Edit Description buttons)
- **Run Modal UX**:
  - String inputs default to 3-line textarea
  - Modal actions pinned in footer (body scrolls)
  - No truncation of sub-run/memory previews (full content on demand)
  - JSON panels (`Raw JSON`, `Trace JSON`, `Scratchpad`) syntax-highlighted
- **Node Palette Organization**:
  - Removed **Effects** category
  - Added **Memory** category (memories + file IO)
  - Added **Math** category (after Variables)
  - Moved **Delay** to **Events**
  - Split into **Literals**, **Variables**, **Data** (renamed from "Data" to **Transforms**)
  - Reordered **Control** nodes (loops → branching → conditions)
  - `System Date/Time` moved to **Events**
  - `Provider Catalog` + `Models Catalog` moved to **Literals**
  - `Tool Calls` moved from **Effects** to **Core** (reordered: Subflow, Agent, LLM Call, Tool Calls, Ask User, Answer User)
- **Models Catalog**: Removed deprecated `allowed_models` input pin (in-node multi-select synced with right panel)
- **Node/Pin Tooltips**: Appear after 2s hover, rendered in overlay layer (no clipping)
- **Python Code Nodes**: Include in-node **Edit Code** button; editor injects "Available variables" comment block
- **Execution Highlighting**: Stronger, more diffuse bloom for readability during runs; afterglow decays smoothly (3s), highlights only taken edges
- **Data Edges**: Colored by data type (based on source pin type)

### Fixed
- **Recursive Subflows**: Visual data-edge cache (`flow._node_outputs`) now isolated per `run_id` to prevent stale outputs leaking across nested runs (fixes self/mutual recursion with pure nodes like `compare`, `subtract`)
- **Durable Persistence**: `on_flow_start` no longer leaks internal `_temp` into cached node outputs (prevented `RecursionError: maximum recursion depth exceeded`)
- **WebSocket Run Controls**: Pause/resume/cancel no longer block on per-connection execution lock (responsive during long-running LLM/Agent nodes)
- **WebSocket Resilience**:
  - Controls resilient to transient disconnects (can send with explicit `run_id`, UI reconnects-and-sends)
  - Execution resilient to UI disconnects (dropped connection doesn't cancel in-flight run)
- **VisualFlow Execution**: Ignores unreachable/disconnected execution nodes (orphan `llm_call`/`subflow` can't fail initialization)
- **Loop Nodes**:
  - `Split` avoids spurious empty trailing items (e.g. `"A@@B@@"`) so `Loop` doesn't execute extra empty iteration
  - Scheduler-node outputs in WebSocket `node_complete`: Loop/While/For sync persisted `{index,...}` outputs to `flow._node_outputs` (UI no longer shows stale index)
- **Pure Node Behavior**:
  - `Concat` infers stable pin order (a..z) when template metadata missing
  - `Set Variable` defaulting for typed primitives: `boolean/number/string` pins default to `false/0/""` instead of `None`
- **Agent Nodes**: Reset per-node state when re-entered (e.g. inside `Loop` iterations) so each iteration re-resolves inputs
- **Run Modal Observability**:
  - WebSocket `node_start`/`node_complete` events include `runId` (distinguish root vs child runs)
  - Visual Agent nodes start ReAct subworkflow in **async+wait** mode for incremental ticking
  - Run history replay synthesizes missing `node_complete` events for steps left open in durable ledger
- **Canvas Highlighting**: Robust to fast child-run emissions (race with `node_start` before `runId` state update fixed)
- **WebSocket Subworkflow Waits**: Correctly close waiting node when run resumes past `WAITING(reason=SUBWORKFLOW)`
- **Web Run History**: Reliably shows persisted runs regardless of server working directory (backend defaults to `web/runtime` unless `ABSTRACTFLOW_RUNTIME_DIR` set)
- **Cancel Run**: No longer surfaces as `flow_error` from `asyncio.CancelledError` (treated as expected control-plane operation)
- **Markdown Code Blocks**: "Copy" now copies original raw code (preserves newlines/indentation) after syntax highlighting

### Technical Details
- **13 commits**, **48 files changed**: 12,142 insertions, 368 deletions
- New module: `abstractflow/visual/interfaces.py` (347 lines)
- New UI component: `web/frontend/src/components/JsonSchemaNodeEditor.tsx` (460 lines)
- New tests: `test_visual_interfaces.py`, `test_visual_agent_structured_output_pin.py`, `test_visual_llm_call_structured_output_pin.py`, `test_visual_subflow_recursion.py`
- Compiler enhancements: Interface validation, per-run cache isolation, structured output pin support
- Executor optimizations: Performance improvements for VisualFlow execution
- 12 new example workflow JSON files in `web/flows/`

### Notes
- This repository includes the published Python package (`abstractflow/`) and a reference visual editor app (`web/`).

## [0.1.0] - 2025-01-15

### Added
- Initial placeholder package to reserve PyPI name
- Basic project structure and packaging configuration
- Comprehensive README with project vision and roadmap
- MIT license and contribution guidelines
- CLI placeholder with planned command structure

### Notes
- This is a placeholder release to secure the `abstractflow` name on PyPI
- No functional code is included in this version
- Follow the GitHub repository for development updates and release timeline
