# Web Editor

AbstractFlow is the browser-based VisualFlow editor.

It talks to AbstractGateway for:

- user sessions and runtime routing
- workflow CRUD and publishing
- provider/model/capability discovery
- run start, commands, ledger replay, and ledger streaming
- automations, trigger connections, mailboxes and what happened after a run
- artifacts, media previews, and generated output downloads

## Run With A Gateway

```bash
export ABSTRACTGATEWAY_USER_AUTH=1
export ABSTRACTGATEWAY_DATA_DIR="$PWD/runtime/gateway"
abstractgateway serve --host 127.0.0.1 --port 8080
```

```bash
npx @abstractframework/flow --gateway-url http://127.0.0.1:8080
```

Open http://127.0.0.1:3003/.

## Browser Auth

Each browser signs in with a Gateway user id and that user's token. Flow exchanges the token with Gateway for an opaque browser session and keeps that session in HTTP-only cookies. Raw user tokens are not retained after sign-in.

Server/operator bearer tokens such as `ABSTRACTGATEWAY_AUTH_TOKEN` are not browser sign-in tokens. Use the Gateway user token, normally the bootstrap admin token for a first local install.

Remote browser-supplied Gateway URL changes are blocked by default. A hosted Flow instance should proxy only to its configured Gateway unless the operator explicitly enables `ABSTRACTFLOW_ALLOW_REMOTE_BROWSER_GATEWAY_CONFIG=1` behind their own access control.

Every request the Flow server sends to the Gateway carries `X-Forwarded-For` set to the browser's address and `X-AbstractFramework-App-Proxy: abstractflow`. The Gateway uses them to tell whether the browser runs on its own computer. Behind the Gateway at `/apps/flow/`, the browser's address is the one the Gateway forwarded; forwarding headers are believed only from a connection on the Flow server's own computer, and browser-supplied ones never reach the Gateway. The Vite development server (`npm run dev`) uses the same session proxy. See [Troubleshooting](troubleshooting.md#sign-in-and-connection) for sign-in and proxy errors.

Opened through the Gateway (**Apps > Flow Editor > Open** in the Gateway console), the editor lives at `/apps/flow/` and the browser arrives signed in. The session cookies there belong to `/apps/flow/` only. See [API and contracts > Serving Under A Base Path](api.md#serving-under-a-base-path).

## Open A Gateway Workflow From A Link

The Gateway console's **Workflows** page has an **Open** button (tooltip "Open in AbstractFlow") on every workflow. It opens the editor at:

```text
/apps/flow/?bundle=<bundle_id>&version=<bundle_version>[&flow=<flow_id>]
```

- `bundle` (required): the workflow id, as listed on the Workflows page.
- `version`: the bundle version. Without it, Flow opens the latest version the Gateway serves.
- `flow`: one flow inside the bundle. Without it, Flow opens the bundle's default entry point.

Once signed in, Flow reads the bundle from the Gateway (`GET /api/gateway/bundles/{bundle_id}?bundle_version=` and `GET /api/gateway/bundles/{bundle_id}/flows/{flow_id}?bundle_version=`) and opens it:

- If the bundle was published from a flow you still have (its `metadata.source.root_flow_id` is one of your flows), Flow opens that flow. Save updates it, as usual.
- Otherwise Flow opens the bundle's flow as an unsaved copy titled `<name> · <bundle_id>@<version>`. Save creates your own flow. Nothing is ever written back into the bundle.
- A workflow that ships with the Gateway shows the notice "Shipped workflow — read-only. Save creates your own copy."

While the flow loads (from a link or from **Open**), a loading screen covers the editor with the flow's name and **Cancel**. Cancel (or Esc) stops the requests to the Gateway; the editor keeps the flow it had and says so.

If the workflow cannot be opened, Flow says why: "This workflow isn't on this gateway any more." when the Gateway no longer has it, the Gateway's own reason when it refuses (for example a workflow an admin made unavailable to users), and "Sign in to the gateway to open …" when the session is missing. The link is read once per page load; reloading the page opens the workflow again.

## Open Flow From A Trigger

The Gateway console's **Triggers** page can open a new flow already set up for one of your trigger connections. The link is the editor's address (standalone, e.g. `http://127.0.0.1:3003/`, or through the Gateway, `/apps/flow/`) with one parameter:

```text
/apps/flow/?trigger=<connection_id>        a feed or webhook connection
/apps/flow/?trigger=mail:<mailbox_id>      a mailbox (the account id from GET /api/gateway/me/email)
```

Once signed in, Flow removes the parameter from the address (a reload does not reopen it) and opens **New flow** on *When something arrives*. Your mailboxes and connections are read through the same address (`/apps/flow/api/gateway/...` under the Gateway); listing the connections can take several seconds on a busy gateway (each try waits up to 45 s), and until both lists have answered the picker shows a spinner and "Loading your mailboxes and connections…" where the list will be. The link waits for them: when they arrive, that trigger is picked, once, and the title field is focused with a proposed name you can change: "<connection name> digest" for a feed or webhook, "<mailbox address> handling" for a mailbox. Anything you chose or typed while the lists loaded is kept. If the trigger is not one of your connections, the dialog stays on *When something arrives* with nothing picked and says "The trigger <id> is not among your connections." If a list could not be read after three tries, the picker says why, with **Retry**, and the link is applied when Retry brings the list. A link with an empty `trigger` says what it needs.

## Open A Library Flow From A Link

The Gateway console's **Triggers** page names, in each row's **Handled by**, the flow that handles that trigger; the name opens that flow here. The link is the editor's address (standalone or through the Gateway) with one parameter:

```text
/apps/flow/?flow=<flow_id>        a flow of your Flow library (its id)
```

The id is the library flow's id. A published workflow keeps it in its manifest (`metadata.source.root_flow_id`, written when Flow publishes), which is how the console finds the flow behind an automation; a workflow that ships with the Gateway, or one imported as a `.flow` file, has none, and the console shows its name without a link ("Not in the Flow library (ADR-0040)").

Once signed in, Flow removes the parameter from the address (a reload does not reopen it) and opens the flow the way the Flow Library does: the loading screen with the flow's name and **Cancel**, then the flow in the editor (Save updates it). If your library has no flow with that id, Flow says "The flow <id> is not in your Flow library any more." and keeps the editor as it was; a link with an empty `flow` says what it needs. `?bundle=<id>&flow=<flow_id>` is the workflow link above, where `flow` names a flow inside the bundle: a link with `bundle` is never read as a library link.

## Loading And Errors

Flow follows the framework's loading rule ([ADR-0039](https://github.com/lpalbou/AbstractFramework/blob/main/docs/adr/0039-loading-states-spinner-until-a-read-has-failed.md)). A list that has not answered yet shows a spinner and an animated "Loading…" where it will be, never an empty state or a count: the *What starts it?* picker (New flow and the Automation dialog), the Flow Library (its counts, its pills and "Loading your saved flows" above the bundled examples), Run history and the run switcher, the artifact lists and players, the model residency panel, the select menus, the sign-in check and the run window's [After the run](#what-happens-after-on-flow-end). A read that fails on a timeout, a lost connection or a server error (5xx, 408, 429) is tried again, three tries in all, 1 s then 3 s apart, with the spinner up throughout; a refusal (401, 403, 404, 422) is final at once. Only when every try has failed does the list say why, with **Retry**. Writes (save, publish, turn on, start a run) are sent once. In **Run as if triggered**, reading the sample is a read (tried like the others, 45 s per try); if it still fails, the panel says why and **Run** tries again.

## About

The About button (the `i` icon in the top-right cluster, between Appearance and the connection pill) opens the AbstractFramework About card: the AbstractFlow version, the AbstractFramework and AbstractGateway versions, links to the website, source, docs, issues, feedback and contact, and one author/licence line. When the card opens, Flow asks the connected gateway for its versions (`GET /api/gateway/about`); it shows only the framework and gateway versions, never a package list. If that request fails, the AbstractGateway line reads `unavailable (...)` with the HTTP status or error.

## Node Palette And Node Cards

The node palette on the left lists every node in one column, with its full
name (long names wrap onto a second line, they are never cut) and a
monochrome icon from the shared AbstractFramework icon set.

- **Icons.** Each node draws the kit icon made for its kind: image, video,
  camera and music for media nodes; a database for stored memory; a branch for
  If and Switch; a loop for Loop, For and While; a variable for the variable
  nodes; minus, divide and a function sign for math. The full set is listed in
  the ui-kit's [Icons](https://github.com/lpalbou/AbstractUIC/blob/main/docs/icons.md) page.

- **Colours.** Each section has one colour: a dot before its name and a tinted
  count, and every node draws its icon in that colour on a faint tile of it.
  A node keeps its home section's colour everywhere — in Essentials, in the
  search results, on its canvas card and in the preview map (On Flow Start is
  an Events and time node, Agent a Core node, If/Else a Control flow node).
  Hover the **Nodes** title for the legend: "Colours mark the node's
  category". Related sections share a colour so the palette stays readable;
  the section name, the icon and the card's badge always say which one it is,
  so the colour is never the only cue:

  | Colour | Sections |
  | --- | --- |
  | Violet | Core (agents, LLM calls, code, subflows) |
  | Orange | Control flow |
  | Aqua | Events and time, Waits |
  | Yellow | Variables, Values and schema |
  | Magenta | Data and text, Math |
  | Blue | Files and artifacts, Media |
  | Green | Memory, Entity mind |

  The light and dark themes each use their own step of the same seven hues,
  chosen so neighbouring sections stay distinct for colour-blind readers and
  every label keeps at least 4.5:1 contrast. Red is never a category colour:
  it means a failed run.
- **Sections.** Nodes are grouped into sections with a count: Essentials (the
  eight nodes nearly every flow uses), Core, Control flow, Events and time,
  Waits (see [Waits inside a flow](#waits-inside-a-flow)), Variables, Data and text, Values and schema, Files and artifacts, Media,
  Memory, Entity mind and Math. Essentials is open and the others are closed
  the first time; click a section header to open or close it. Your browser
  remembers which sections are open.
- **Search.** Type in **Search nodes** to filter every section at once by name,
  type or description (a renamed node is also found by its earlier name:
  "On Schedule" finds Wait Until). Sections with a match open and the matching part of
  each name is highlighted. Esc clears the search.
- **Descriptions.** Hover or focus a node to see its one-line description in a
  tooltip. A node that needs a gateway feature your gateway does not offer is
  dimmed, with a warning icon and the reason in the tooltip.
- **Keyboard.** From the search box, Down arrow moves into the list. Up and
  Down arrows, Home and End move between section headers and nodes; Right
  arrow opens a section and Left arrow closes it (from a node, it returns to
  the section header). Enter adds the focused node at the centre of the
  visible canvas, or opens and closes a section.
- **Adding nodes.** Drag a node onto the canvas to place it where you drop it.
  On touch screens, tap it to add it at the centre of the canvas.
- **Width.** On a wide window, drag the palette's right edge (or focus it and
  use the Left and Right arrows) to make it wider or narrower. The narrowest
  width still shows full names; your browser remembers the width.

Every node on the canvas is the same card: a header with the node's icon, its
full title (wrapped, never cut) and a small badge naming its kind (Event,
Waits, Core, Control, Value, Data, Math, File, Memory, Variable, Media, Entity,
Artifact, Schema), then the input ports on the left and the output ports on
the right, each labelled and coloured by its type (see **Pin Types**). The
node's category colour (the table above) is the band at the top of its
header, the header tint and the tile behind its icon; the edges keep the pin
type colours.

- **Selection and hover.** A selected node has an accent ring; a hovered node
  lifts with an outline in its category colour.
- **Tap, click and drag.** A tap or a click on a node selects it and opens its
  properties, also when it is already selected. Pressing a node and moving
  beyond a few pixels (about 10 px with a finger, 4 px with a mouse) drags it:
  a drag never selects the node or opens the properties panel, and the node
  you had selected stays selected with its panel open.
- **Run status.** While a run is live, the running node pulses in green, a
  node that just finished glows blue for a few seconds, the node a run is
  waiting on has a dashed amber outline, and the node a run failed on is
  outlined in red. The colours come from your theme, and the header also shows
  the status as an icon with its name in a tooltip (spinner Running, check
  Done, pause Waiting, warning Failed), so the colour is never the only cue.
- **Zoom controls.** The buttons at the bottom left zoom in, zoom out, fit the
  whole flow in view, and **Canvas lock** (pressed = nodes cannot be moved,
  connected or selected), each with its kit icon (magnifier with plus or
  minus, four corners, padlock) and a tooltip. The preview map in the bottom
  right has its own show/hide button.

### Node help

Select a node and press **Help** beside its type in **Properties**: a dialog says what the node is
for, how it behaves, each input and output (name, type, meaning) and, for the nodes people trip
on, examples (On Flow End, Notify me, Compare, Is Empty, Join, Add to List Variable, Get
Variable, Array Length, If). Every node has one: the others show their own description and pin
descriptions. The canvas carries no explanatory prose under pins.

- **Compare** shows the operator it runs on its card and folded: with none chosen it is `==`
  (equal to), so "Array Length `==` 0" reads as what it is (true only for an empty list). The
  operators are `==`, `!=`, `>`, `>=`, `<`, `<=`.
- **Join** takes its delimiter from a list (Comma, Comma and space, New line, Blank line, Space,
  Tab) or **Custom…**, a text where `\n` is a new line and `\t` a tab.

### Values typed on a card

A value you type in an unwired input's box is stored with the input's type, and the runtime
uses it as stored:

- A **number** input stores a number and a **true/false** input a boolean. A value that is not
  one (`abc` on a number input) is outlined, explained under its row ("a: “abc” is not a
  number"), and the run checks refuse to run the flow until you fix it.
- An input that takes **any value** but shares its type with other inputs of its node (Compare's
  `a` and `b`, Coalesce's inputs and result, the `default` of Get Property, Get Element, Get
  Random Element and Get Variable) takes the type of what is wired to them: with `a` wired to a
  number, `5` typed in `b` is the number 5, so `a == b` compares 5 with 5. A small tag beside the
  box says what you get: **number**, **text**, **true/false**, **JSON** or **list**.
- With nothing wired to give it a type, what you type is **text**. Make Array's elements, Add to
  List Variable's `item` and the other inputs that take any value are always text when typed;
  the ƒx control is the way to compute a value instead.
- Spaces around a number or a true/false are ignored, and true/false is read in any case
  (`True`, `FALSE`). A whole number larger than 9007199254740991 (2^53 − 1) cannot be stored
  exactly, so it stays text and is flagged. A number that becomes text is written the way
  JavaScript writes it (`1e21` becomes `1e+21`).
- When the wiring changes an input's type, its value follows when the conversion is exact (`5`
  and the text "5", `true` and the text "true"); otherwise the value stays as you typed it and is
  flagged. A value already stored with a type of its own keeps it while nothing wired says
  otherwise.

A flow saved before this rule may hold such a value as text next to a wired number. Opening it
converts the value, says which values changed ("2 typed values now take the type of their input
… Save to keep them"), and the flow shows unsaved changes until you save it. A flow run without
being opened and saved again keeps the value it stored. With AbstractRuntime 0.17.0 a Compare that
meets a number or true/false on one side and text on the other reads the text the way the editor
does (`"5"` is 5, `"true"` is true) and stops the run, naming the node and the pin, when the text is
not one (`b is text ('five'), not a number`).

### If/Else branch order

The up/down arrows button at the top right of an If/Else node swaps the order in which its True and
False outputs are drawn, so the branch whose wire goes up can sit on top. It changes only the
drawing: the runtime ignores it. It is saved with the node.

### Folded operator nodes

Fold an operator node into a small round node with only its sign, its wired pins and its wires: tap or
click the fold button in its header (any device), or double-click it (mouse or trackpad). Unfold it
with a double-click, or with a tap on a touch screen (a tap on a folded node never opens the
properties drawer). Operators are the math nodes, the
small text nodes (Concat, Length, Is Empty, Contains, Uppercase, Lowercase, Trim), the array and
object builders (Make Array, Array Append, Array Concat, Array Length, Build JSON, Merge Objects,
Break Object), the logic gates, Coalesce and Compare; a Get Variable node folds into a rounded
rectangle that shows the variable's name, and Get Variables into the names of the variables it
wires out. Folded, a node draws only the pins that carry a wire (and any execution pin), one row
each, so a Break Email with two fields wired is a small circle with two pins, not a pill as tall as
the open card; with nothing wired it is just its sign. The other pins are still there: unfold the
node to wire them, and every wire stays attached while it is folded. Hovering a folded node shows what it is, what
feeds each input (an expression, a variable, another node's output or a literal value) and its
outputs (Break Object: each field with its path, type and schema). The properties panel has a
**Folded** switch for these nodes, and folding is off while the canvas is locked. Values set on
the node are kept, and the folded state is saved with the flow. A double click on a pin or an
inline editor does not fold.

## Responsive Layout

The editor works on a desktop window, a laptop, a tablet, a phone, and a
browser window at any size. The canvas always fills the space between the
header and the bottom of the screen. The side panels change behaviour with
the window width:

| Window | Node palette | Properties, assistant, functions | Dialogs |
|---|---|---|---|
| 1024 px and wider | Docked on the left | Docked on the right, opened from the rail or by selecting a node | Centered |
| 768-1023 px (tablet portrait, narrow window) | Drawer from the left, opened with the palette button at the left of the header | Drawer over the canvas; the rail stays on the right edge | Centered, with a margin around them |
| Below 768 px, or below 500 px tall (phones) | Full-width drawer on phones in portrait | Full-width drawer on phones in portrait | Bottom sheets with the action row pinned at the bottom |

- **Drawers.** Only one drawer is open at a time. Close it with Escape, its ×
  button, or a tap on the dimmed canvas. Selecting a node opens its
  properties.
- **Changing the window size.** When the window narrows below 1024 px, the
  open panels close so the canvas stays visible. When it widens again, the
  panel that was open is docked again.
- **Header.** Between 1024 and 1439 px the toolbar scrolls sideways within
  its row, and New, Open, Save and Make it available are icons (the words show
  on wider windows, when the row has room). Below 768 px the header has two rows: the palette button, flow name
  and top-bar buttons, then the toolbar, with Run first.
- **Adding nodes on a touch screen.** Touch screens have no drag-and-drop. Tap
  a node in the palette to add it at the centre of the visible canvas; the
  palette closes so you can see it. The same tap works whenever the palette is
  a drawer. On a desktop with a mouse, drag nodes from the palette as usual.
- **Canvas.** Pinch to zoom and drag to pan. The zoom controls are 44 px on
  touch screens. The minimap starts collapsed on phones and short screens;
  use the toggle in the bottom-right corner to show it. The view fits the
  flow again when you rotate the device.
- **Flow library and run window on phones and tablets.** Below 1024 px the
  library shows the flow list above the preview (side by side in phone
  landscape), and the run window shows the execution steps above the step
  details. Each sheet scrolls as one page; the lists do not scroll inside
  their own box. Sections are flat, with a thin line between items. The
  list's header (**Flows**, or the chosen kind such as **Chat flows**;
  **Execution**) hides or shows the list with a
  tap, a click, Enter or Space; lists start open and the editor remembers
  your choice in this browser. On phones the run window uses the width of
  the screen with a 12 px margin, and label and value share a line when they
  fit.
- **Side panel tabs on phones.** The Assistant, Properties and Functions tabs
  sit in a row at the top of the drawer, so the open panel uses the full
  width.
- **On-screen keyboard.** The assistant composer and the sheets' action rows,
  such as the library's Load button, stay above the keyboard. In phone
  landscape a 200 px keyboard leaves room for the composer; a taller keyboard
  leaves less space than the composer needs.
- **Touch targets and text.** Toolbar buttons, palette nodes, library rows,
  selects and dialog buttons are at least 44 px on touch screens. Text on
  touch screens uses a larger scale: body text 14 to 15 px, secondary text
  13 px. Inputs use 16 px text so iOS does not zoom in when you focus them.
  Your font-size setting multiplies every size.
- **Notifications** appear at the top of the screen on phones, clear of the
  sheets' action rows, and at the bottom right elsewhere.

What stays desktop-sized: node cards and the controls inside them (pin
inputs, pin selects, "Edit Code") keep their compact design and scale with
the canvas zoom, so zoom in to work on them on a small screen. On a desktop
with a mouse, the panels keep their dense layout with text at 12 px or more
(secondary text 13 px).

## Switches

On/off settings are switches labelled by what they control; a switch is
highlighted with a check mark when on and plain when off. The properties
panel has **Recurrent** (Wait Until) and
**Free text answers** (Ask User). The dialogs have **Load it into the gateway now**
(Make it available, under Details), **Private workspace per run** (the run window's run workspace),
**Durable** (sending an event to a waiting run), and **Lock after load** and
**Cached and non-resident models** (Resources). When a switch cannot change,
it says why next to it: **Private workspace per run** is fixed while the gateway
manages the workspace or a run is in progress. Pause and Resume on a running
run are buttons, because they act on the run once.

## Provider And Model Discovery

Flow does not store API keys or endpoint secrets. It asks Gateway for provider catalogs, endpoint profiles, model lists, capability defaults, and media route descriptors.

Configure these in the Gateway console:

- OpenAI, Anthropic, OpenRouter, Portkey, Ollama, LM Studio
- custom OpenAI-compatible endpoint profiles
- Gateway-level and user-level capability defaults

Flow nodes then select providers and models from Gateway discovery.
Leave provider/model as **Auto (Gateway default)** when a workflow should use
the Gateway/Core capability route configured for the current runtime. This is
the portable default for LLM Call, Agent, and generated media nodes. If you pin
a provider and later want to return to runtime defaults, choose **Auto (Gateway
default)** again from the provider dropdown.

## Resources

The toolbar's **Resources** button opens the Resources panel, which reads
Gateway's model-residency, host-state, and session-cache endpoints across
three tabs:

- **Models** lists the models Gateway reports for the current runtime: a
  modality chip (colored from Gateway's `modality_ui` contract), provider,
  model, a tri-state Resident pill (Yes / No / Unknown), size, and context
  length (✓ marks a calibrated value). Locked models carry a lock marker;
  Lock/Unlock and a per-model context Estimate appear when Gateway advertises
  those endpoints. Unloading a locked model asks for an explicit Force Unload
  confirmation. The **Cached and non-resident models** switch reveals cached
  and configuration-only rows, and the load bar's **Lock after load** switch
  locks a model as part of loading it.
- **Memory** shows host RAM, device, and per-GPU meters, process RSS, and
  degraded-state reasons from Gateway host state, refreshed every 5 seconds
  while the tab is open.
- **Session caches** lists per-session prompt caches and clears a session's
  caches after confirmation.

The panel manages loaded models; it does not edit capability defaults.
Configure capability defaults in Gateway Console or with the Gateway/Core
config CLIs; changing a default does not load or unload a model.

## Flow Library

**Open Flow** (the toolbar, or the start screen) opens the Flow Library: your saved flows and the bundled examples, with search (`/`), a sort (Recent, Name) and **Load**, **Rename**, **Duplicate** and **Delete** at the bottom. The header says the counts in words ("147 flows: 32 chat, 1 triggered and 114 other"); until your saved flows have answered it says "Loading saved flows…" with a spinner instead, and the list shows "Loading your saved flows…" above the bundled examples (see [Loading and errors](#loading-and-errors)). Under it, one row of pills filters by [kind](#kinds-of-flows), each with its count: **All**, **Chat**, **Triggered**, **Other**. **All** groups the flows under one heading per kind (click a heading to fold it); a kind lists every flow of that kind, subflows included, and says so plainly when there is none ("No triggered flows yet. Press New flow and choose what starts it."). Each row starts with the kind's icon and colour and says what starts the flow ("Runs when you ask", "Every day at 08:00 (Paris)", "When mail arrives in me@example.org", "Runs inside deep-research"), then its description and when it last changed. A flow that uses subflows shows "2 subflows": click it or the chevron to unfold them under it. The preview starts with the name, the kind and what starts it, then the description, the interfaces (chat flows) or the automation and its edit button (triggered flows), the flows it uses and is used by, and last its dates and size. Arrow keys move through the list, → and ← unfold and fold, Enter loads.

### Kinds of flows

There is no separate "automation workflow" kind: an automation is a published flow plus what starts it. A flow's kind is what starts it:

- **Chat**: a person or an app runs it when they ask, in a conversation (the Assistant, Code, another app). It declares an interface such as **Runnable agent (v1)**. Create one with **New Flow** > **A person, in a chat**, or declare an interface on an existing flow in the Flow Library.
- **Triggered**: it runs by itself when something arrives (mail, a feed item, a webhook call) and is tailored to it: `On Flow Start` has typed pins for what arrived (`messages`, `items`, `calls`; see [What arrives, what the person sees](#what-arrives-what-the-person-sees)). Create one with **New Flow** > **When something arrives**. A **By hand (Run now only)** flow is listed here too: it is an automation without an interface, started with Run now in Observer or the Assistant, never from a chat. A flow saved earlier with a schedule is listed here as well, with its schedule in words ("Every day at 08:00 (Paris)").
- **Other**: nothing starts it by itself. It is a part of other flows (it runs as a step of the flows that use it: "Runs inside deep-research"), or it has no way to start yet and you run it from the editor. Declaring an interface makes it a chat flow; **Automation…** in the editor header gives it a trigger.

A flow with both an interface and a trigger is listed by its trigger. You design and test every kind here in Flow; Observer and the Assistant turn automations on and off and show their runs (**Turn it on** in the Automation dialog creates or updates the automation there).

There is no scheduled kind: Flow is not where automations are scheduled. A schedule belongs to the automation, not to the workflow: set it in [Observer](https://github.com/lpalbou/AbstractObserver) or the [Assistant](https://github.com/lpalbou/AbstractAssistant) (and the coding agents). A flow saved before this change with a schedule still loads, shows its schedule in words and keeps it until you choose another start in the Automation dialog.

## Flow Interfaces

When AbstractFlow opens on a blank canvas, it offers **Create Flow** (the New flow dialog) and **Open Flow** (the Flow Library) side by side; the toolbar's **New Flow** and **Open Flow** buttons do the same at any time.

In the toolbar, **New** (violet), **Open** (blue) and **Save** (amber) each have their own colour, and on a wide window the word next to the icon; when the row is short of room (always below 1440 px) they are icons, and hovering one says what it does. **Save** shows the state of the flow: filled amber with a dot when there are unsaved changes, a spinner while it saves, and quiet once everything is saved. Ctrl/⌘+S saves too; with nothing to save it says "No unsaved changes". With the focus on the canvas (or nowhere in particular), **C** opens New flow and **O** opens the Flow Library (the tooltips say "New (C)" and "Open (O)"); the letters do nothing while you type in a field or while a dialog is open.

**New Flow** first asks **What starts it?**, then the workflow's title, an optional description and the interfaces it declares (the same interface list as the Flow Library, with each interface's pins). The three answers are:

- **A person, in a chat** (the default): a flow for chat, created as before.
- **When something arrives**: grouped as **Your mailboxes** (by address: "When mail arrives in me@example.org"), **Your feeds** and **Your webhooks** (by name: "When Release notes has a new item", "When CI hook is called"). A paused, switched-off or failing one is listed with its state ("paused", "not working: The feed answered HTTP 404. Check the feed address."). **Add a mailbox…** opens the gateway console's account page and **Add a feed or webhook…** its Triggers page; **Refresh** reads the lists again.
- **By hand (Run now only)**: the automation runs only when someone presses Run now.

There is no schedule choice: under the answers the dialog says "On a schedule? Schedules are set in Observer or the Assistant." A schedule is a property of the automation, set there; Flow designs and tests the workflow.

The answer is the flow's kind in the Flow Library (Chat or Triggered; see [Kinds of flows](#kinds-of-flows)).

Each choice shows one line saying what it does. Once a trigger is chosen the dialog says "Runs by itself when its trigger fires: what arrives is on On Flow Start, build the steps on the canvas." and has no Interfaces section. A triggered flow is your own workflow: **Create automation flow** opens it with only `On Flow Start` and `On Flow End`, nothing between them, and a note over the canvas: "What arrives is on On Flow Start. On Flow End records the outcome: response, success and a note; it reaches nobody. Add Notify me to reach yourself." (dismiss it with ×; **Automation…** opens the dialog). See [What arrives, what the person sees](#what-arrives-what-the-person-sees). Otherwise **Create flow** places the `On Flow Start` and `On Flow End` nodes the declared interfaces need, already carrying their pins; you build the steps between them. **Save Flow** stores the title, description, interfaces, automation and nodes on the gateway. If the open flow has unsaved changes, the dialog says creating a new flow discards them.

The header shows what the open flow is, next to its name: **Automation · When mail arrives in me@example.org** or **Automation · By hand (Run now)** for an automation (a flow saved earlier with a schedule: **Automation · Every day at 08:00 (Paris)**), **Chat** for a runnable flow without one, and a dashed **Automation…** otherwise. Click it for **Automation…** (the dialog on the open flow; its changes are saved with the flow) and **Turn it on**. The badge keeps the word "Automation" and shortens the sentence when the header is narrow. The Flow Library sorts flows by the same answer: see [Kinds of flows](#kinds-of-flows). Flows with the same name are told apart by their size ("3 nodes · 1 edge").

To change the interfaces of an existing workflow, open the **Flow Library**, select a workflow and use the edit button next to **Interfaces** to declare the contracts it implements (for example **Runnable agent (v1)**). The interfaces are listed one per line; ticking or inspecting one opens its details beside the list, with the `On Flow Start` and `On Flow End` nodes drawn with the pins it requires. The footer carries **Cancel** and **Save Interfaces**. Saving adds the missing ones to the `On Flow Start` and `On Flow End` nodes: right away when the workflow is open in the editor (your unsaved edits and undo history are kept, and the flow shows unsaved changes until you **Save**), otherwise the next time you open it. Wire the added pins on the canvas so hosts get real values. See [VisualFlow JSON > Interfaces](visualflow.md#interfaces) for the pins of every interface.

## Automations

An automation runs a published workflow again and again: on a schedule, when mail or a feed item or a webhook call arrives, or only when someone presses Run now. It is not a separate kind of workflow: it is a published flow plus what starts it ([Kinds of flows](#kinds-of-flows)). You create, pause, delete and schedule automations in Observer or the Assistant (or with `POST /api/gateway/automations`): a schedule is a property of the automation and is never set in Flow. The editor stores what an automation made from a workflow starts with, in the workflow's `automation_defaults` field.

Open the **Automation** dialog from the header badge of the open flow, from **New Flow** (a trigger choice opens the flow with it already set), or from the **Flow Library**: select a triggered workflow and use the edit button (**Automation…**) next to **Automation** (its trigger is read back above it: "When mail arrives in me@example.org", "When CI hook is called"), or **Make it an automation…** under a chat flow's interfaces. The dialog says, in one sentence, what happens: when the trigger fires, the flow runs with these inputs. It has four parts:

- **What starts it?** The same choices as New Flow, without chat: **When something arrives** (your mailboxes by address, your feeds and webhooks by name) or **By hand (Run now only)**; no schedule (set it in Observer or the Assistant). A workflow saved earlier with a schedule (`schedule` version 1 or 2) shows it in words ("Now: Every day at 08:00 (Paris) · a schedule from an earlier save, kept as it is. Schedules are set in Observer or the Assistant. Choose below to replace it.") and keeps it until you choose another start. A mailbox is saved as `trigger.config.account`; a feed or webhook as `trigger.connection_id`. **More settings** shows the chosen trigger's other settings in plain words, built from its schema: for mail, the folder, how often new mail is gathered into one run, how many messages per run, automatic messages, and **Only mail that…** (comes from, comes from the domain, is sent to: one address or domain per line; has in its subject; has an attachment). Empty settings use the trigger's defaults.
- **Context.** **Independent** (every run starts fresh) or **Growing** (every run continues the same conversation). Growing shows **Remembers up to N tokens of earlier runs**, filled with the gateway's one default (`GET /api/gateway/automations/defaults`, `growing_max_tokens`). Keep it to follow that default wherever it changes; a different number is saved as `context.growing.max_tokens`. A larger budget lets each run build on more of the earlier runs and costs more tokens and time per run.
- **Inputs.** Only the workflow's own `On Flow Start` inputs, the ones the trigger does not fill (never `event`, `messages`, `items`, `calls`, `scheduled_at`…): a `prompt` input is **What each run is asked to do**, **Provider** and **Model** are lists from the gateway with **Use the default (…)** first, text, number and yes/no inputs get matching fields with their labels, and an object or list input a small JSON field of its own. A flow without its own inputs says "This flow takes no inputs besides what arrives." **Advanced: raw JSON** holds any other input as one JSON object.
- **Name** (optional): how automations made from the workflow are named in Observer and the Assistant; empty uses the workflow's name.

A flow has one automation. Once it is on, the dialog and the header badge's menu say **On · see it in Observer** and offer **Update the automation** (it is revised to the flow's saved trigger, context and inputs, on the newly available version: `PATCH /api/gateway/automations/{id}`) and **Turn it off** / **Turn it back on** (pause / resume); Turn it on never creates a second one. Flow remembers which automation a flow turned on in this browser, and otherwise finds it among your automations by its flow.

**Turn it on** saves, makes the workflow available (below) and creates the automation through the gateway (`POST /api/gateway/automations` with the published workflow and the saved trigger, context and inputs), then says "Release digest is on. See it in Observer or the Assistant." with **Open Observer**. A refusal is said in words (a feed or mailbox that is no longer yours, an expired session). Pause or stop it in Observer or the Assistant.

**Save** checks everything and names each problem in words (for example "Comes from: "x" is not an email address"); the problems stay visible above the buttons. When the workflow does not have the trigger's inputs yet, Save adds them to `On Flow Start` (and `response`, `success`, `note` to `On Flow End`; never `notify`, see [What happens after On Flow End](#what-happens-after-on-flow-end)) in the same save; it never adds a node. From the Flow Library the workflow is updated on the gateway (`PUT` on the workflow, with its nodes when pins were added) and the answer must contain the stored defaults, else the dialog shows an error instead of reporting a save; if that workflow is open in the editor, the change is applied to it and your unsaved edits are kept. From the header badge the change goes into the open flow and is saved with it. **Remove automation** clears the field. **Save**, **Duplicate** and **Make it available** carry the field with the workflow; see [VisualFlow JSON > Automation Defaults](visualflow.md#automation-defaults) for the stored shape.

**Make it available** (the toolbar, and part of Turn it on) makes the saved workflow available to Observer and the Assistant: "Release digest is ready for Observer and the Assistant." Each time adds a new version and keeps the earlier ones; the gateway name, the version and **Load it into the gateway now** are under **Details**.

The dialog does not set tool approval. When an automation is created, the gateway applies its default policy, in which creating the automation counts as consent for the tools the workflow uses; a creation request that sets `policy.tool_approval` to `ask` makes every run wait for approval instead. Questions from `Ask User` nodes always wait for a person.

### Waits inside a flow

A trigger starts a run; a wait pauses a run that is already running. The
**Waits** section of the palette holds the nodes that pause a run, under a
**Waits** badge: none of them starts a flow (an automation does, from
[What starts it?](#automations)), and only a run already waiting is woken.

- **Wait Until** (`on_schedule`) pauses this run until a time (an ISO
  timestamp) or for an interval (`15s`, `5m`, `2h`, `1d`; no cron), then runs
  its branch. With **Recurrent** on it waits again after the branch ends, and
  its header says so: "Wait Until · every 15s".
- **Wait for Event** pauses this run until a named event arrives. By default
  (`on_event`) it waits on its own branch for an event picked by **Name** and
  **Scope** (an empty name takes any event), runs the branch with the event and
  its payload, and waits again. Under **Advanced**, **How it waits** switches
  the node to *At this step, for an event key* (`wait_event`): the run stops at
  that step until the key arrives and goes on with `event_data`, with an
  optional question and choices for whoever runs it, a deadline (`until`) and
  wait details. Switching back and forth is one undo step; wires to pins the
  other form does not have are removed, and the panel says how many first.
- **Emit Event** (`emit_event`) sends a named event (name, scope, payload) that
  wakes the runs waiting for it in a Wait for Event.
- **Delay** (`wait_until`) pauses this run for a number of seconds (`duration`),
  then continues. It carries the Waits badge and colour and sits in the Waits
  section of the palette.

Compatibility: Wait Until and the two forms of Wait for Event were named On
Schedule, On Event and Wait Event. Their node types and saved fields are
unchanged, so a saved flow or bundle compiles exactly as before: a saved node
keeps its label in the file, and the card shows the current name while the
label is still the old default ("On Event" reads "Wait for Event"); a label you
typed is shown as typed. A saved `wait_event` node loads as a Wait for Event in
its step form; the palette and the authoring assistant offer only the one Wait
for Event, and the palette search still finds the old names.

### Trigger-Source Discovery

The editor reads the discovery path from the gateway's capabilities (`contracts.common.automations.trigger_sources_endpoint`) and falls back to `GET /api/gateway/trigger-sources`. The answer is kept per gateway URL; a failed request is not kept, and **Try again** asks again.

- When the capabilities report automations as unavailable, or the gateway does not serve the route (HTTP 404), the dialog shows that trigger sources are unavailable on this gateway.
- Any other failure, including an answer that does not match the trigger-source contract (`id`, `version`, `label`, `config_schema`, `event_schema`, `capabilities.kind` of `time`, `manual` or `event`, `available`; `needs_connection` a boolean when present, and a `connection_schema` object when it is true), is shown as a discovery error. A descriptor without `needs_connection` (a gateway that predates connections) needs no connection.

### Settings Validation

The settings form and its checks come from each trigger's `config_schema`. The editor renders text, numbers, yes/no, choices, durations, date-times, lists of strings (one per line) and nested objects (a section of fields), and checks `type`, `properties`, `required`, `additionalProperties`, `enum`, `pattern`, `minimum`, `maximum`, `minLength`, `maxLength`, `items`, `minItems`, `maxItems`, `uniqueItems` and the formats `date-time`, `duration`, `email` and `uri`. A setting whose schema uses another keyword is shown as a JSON field of its own and checked by the gateway; it never blocks the trigger. Defaults that name an unknown trigger, an unavailable one, or a version the gateway does not serve are refused with a message. The gateway validates the defaults again when you save and when an automation is created.

### What arrives, what the person sees

A triggered flow reads what arrived on `On Flow Start`, as typed, named outputs (hover one for its description):

| Trigger | `On Flow Start` outputs |
| --- | --- |
| Mail | `messages`: the new mail, each `{id, from, to, subject, date, body_text, attachments}`; `mailbox`: the address it arrived in |
| Feed | `items`: the new items, each `{id, title, link, published, summary, author}`; `feed`: `{title, url}` |
| Webhook | `calls`: the calls received, each `{id, received_at, headers, body}` |
| Schedule (set in Observer or the Assistant) | `scheduled_at` (when the run was due), `occurrence` (run #1, #2, …) |
| By hand | nothing extra |

Every triggered flow also has `event`, the whole raw event. Your own inputs (a threshold, a `prompt` if you want one) stay on `On Flow Start` and are set under **Inputs** in the Automation dialog. `On Flow End` records the run's outcome and reaches nobody (framework ADR-0041): `response` (what the person sees as the run's answer), `success` (the run's own verdict: false marks the run failed, it is retried, then an alert says so) and `note` (a short line of what happened and why, kept with the run and shown in **After the run**). To reach yourself, add **Notify me** on the canvas. Flows saved before keep their `notify` pin (`{title, body}`) when it is used (wired, or a value or expression set): it still raises an alert after the run, and On Flow End's [help](#node-help) says so. An unused one (nothing wired, no value) is removed when the flow opens (the flow then shows unsaved changes): save it, and its runs no longer carry an empty `notify`; new flows never get it. Saving a triggered flow with nothing connected to `response` saves it and says so. The runtime's side of this contract: [AbstractRuntime > Occurrence inputs and outputs](https://github.com/lpalbou/abstractruntime/blob/main/docs/automations.md#occurrence-inputs-and-outputs-the-flow-contract).

**Run as if triggered.** Pressing **Run** on a flow with an automation trigger opens the run window with **Run as if triggered** first: "Using: When mail arrives in me@example.org", one control (**Use the last [100] messages**; items for a feed, calls for a webhook; nothing for a schedule or by hand) and one sentence saying what **Run** will do ("Run reads the last 100 messages of me@example.org again and runs the flow on them."). A mail trigger also says which mailbox the test run reads (**Mailbox for this test run**) and, when you have several, lets you pick another of your mailboxes (those connected with an incoming server, from `GET /api/gateway/me/email`; the main one first, by address): the pick rides the sample request (`trigger.config.account`) for that run only, and the panel says "For this test run only: the automation keeps reading …". The window has one **Run** button, at the bottom. Every Run asks the gateway for a fresh sample with the current count (`POST /api/gateway/triggers/sample {trigger, count}` → `{inputs, truncated, summary}`), fills those inputs and starts a normal run with them, saying "Running with the last 100 messages of me@example.org (test run)", or "Only 3 messages found: running with them (test run)" when fewer came back, with "(stopped after 20 s)" when the gateway stopped reading early. Nothing is turned on. Your own inputs stay under **Your inputs**; what the trigger fills (`messages`, `mailbox`, `event`, …) is under **Advanced: edit the inputs**, filled from the last sample. Only typing in them counts as editing: the panel then says "Using your edited inputs." with **Use the sample again**, and Run uses your values until then (each opening of the window starts fresh). A failure is said in words (a mailbox that cannot be reached, a feed that answered 404). Flows without a trigger keep the plain run window.

In the run window, a triggered flow keeps the session, the prompt caches and the run and step ids behind **Advanced settings**; its result shows what the person sees (On Flow End's `response`), or "Each run's result will be empty unless something is connected to On Flow End's response.", with the whole result under **Details**, and the finished test run says "Test run done with the latest 3 items of Python news". Its last section is **After the run** (see [What happens after On Flow End](#what-happens-after-on-flow-end)).

**Worked example: a safe-mail judge.** A mail trigger, and a deterministic flow that never lets a model act on untrusted mail with tools:

1. `On Flow Start`: `messages` (an Email list) → **ForEach** (each `item` is an Email).
2. **Email fields** on the item (`from`, `subject`, `body_text`) → **String Template** → **LLM Call** with **no tools**, `system` "Is this mail safe to act on? Answer yes or no, and why.", and a `resp_schema` `{safe: boolean, why: string}` (structured answer).
3. **Break Object** on the LLM Call's `data` (`safe`, `why`) → **If/Else** on `safe`.
4. True: **Mark as read** (the item) → **Add label** `["triaged"]` (the item); a second **LLM Call** can summarise it for `On Flow End` `response`.
5. False: **Notify me** (`title` "Suspicious mail", `body` ← `why`) → `On Flow End` (`response` ← `why`, `note` ← "1 suspicious mail").

Turn it on from the Automation dialog: each new mail runs the judge; safe mail is marked read and labelled, and only a suspicious one reaches you, through the Notify me you can see on the canvas.

### What happens after On Flow End

Nothing acts after the end node (framework ADR-0041: On Flow End records the outcome; Notify nodes act).

| On the canvas | What it does | Who it reaches |
| --- | --- | --- |
| `On Flow End` `response` | The run's answer: Observer shows it, Discuss starts from it | Nobody: you read it when you open the run |
| `On Flow End` `success` | The run's own verdict; false = failed, retried, then a failure alert | You, only when it failed after the retries |
| `On Flow End` `note` | One line of what happened and why, kept with the run | Nobody: shown in **After the run** |
| **Notify me** | An alert with its title and body | You, on the channels its **Where** names: all of them (tray, watch or phone, email) unless you choose |
| **Publish to channel** | A message for applications subscribed to the channel; **Also notify me** adds the alert | The subscribed apps; you with Alert on |
| `On Flow End` `notify` (older flows only) | After the run, a title raises an alert; empty: nothing | You: every channel you have, email when the automation's **Email result** is on |

The run window's last section, **After the run** (for a triggered flow, and any run an automation started), shows what really happened, read from the gateway (`GET /api/gateway/runs/{run_id}/after`): what arrived ("4 new emails: “O” from … and 3 more"), when the run started and ended, its note, the alert it raised and where it came from (Notify me, an older flow's notify, a failure, an approval waiting for you on one of its steps), and each delivery: the channel, its route (push notification, shown by the app, email), the device and the time, or why it was not delivered. When nothing rang it says why: "Nothing to notify: the run did not reach a Notify me step." (the flow has none, or the run ended on a path without it), or, when the run's outcome carried On Flow End's older `notify` without a title, "Nothing to notify: the run did not reach a Notify me step, and On Flow End’s notify (older flows) had no title." A spinner shows until the gateway answered ([Loading and errors](#loading-and-errors)); when the read failed it says "Could not read what happened after the run: …" with **Retry** (a Gateway without the route answers 404, which is final at once). Deliveries arrive a few seconds after the end, so the section reads again while they are being recorded. Observer's run card shows the same section.

**The explicit shape for a judge.** A flow that judges what arrived and should reach you only sometimes (like the library's "Judge what arrived") puts the decision on the canvas instead of in an empty-or-not `notify` title:

1. `On Flow Start` `messages` → the judge (an **LLM Call** with a `resp_schema` `{title: string, body: string}`, no tools) → **Break Object** (`title`, `body`).
2. **If/Else** on "title is empty" (a **Compare** `title == ""`).
3. False (there is something to say): **Notify me** (`title` ← title, `body` ← body) → `On Flow End` (`response` ← body, `note` ← "notified: " + title).
4. True: `On Flow End` (`response` ← "Nothing worth your time.", `note` ← "quiet: nothing to notify").

Whoever opens the flow sees who is reached and how (the Notify me card says "You: all my channels", or what you chose, such as "You: watch and phone"), and After the run shows what it asked for and each delivery. Flows in your library are yours to change: an agent may draft this shape as a new flow for review (framework ADR-0040), and you publish it.

### The Trigger Event

The **Trigger event** node is an optional helper for the raw envelope: most flows read the named outputs above instead. A run an automation starts receives the event that caused it as `event`. A workflow created with a trigger, or saved with one in the Automation dialog, already has the `event` output; to break it into fields, select the workflow's **On Flow Start** and press **Add trigger event** (Properties): the node gets an `event` output (the CloudEvents envelope, typed so path pickers know its fields) and a **Trigger event** node (a Break Object) is wired to it, with the outputs `type`, `subject`, `time`, `data`, `count`, `events` and `series`. A feed or a webhook delivers a batch: `count` items in `events`, oldest first, each with its own `data` (a feed item's `title`, `link`, `published`, `summary`; a webhook call's `body`); loop over `events` (For Each) or add a path such as `data.events.0.data.title` to the Trigger event node. `email.received` lists the messages in `data.messages` (the bodies are the run's `emails` input); `series` is a schedule's occurrence (`occurrence`, `scheduled_at`, `next_at`). When the workflow is run by hand, `event` is empty. Examples per source: [VisualFlow JSON > The trigger event](visualflow.md#the-trigger-event).

A workflow with the `event` output is *triggerable*. **New Flow** with a trigger and **Save** in the Automation dialog add it (and the named outputs) for you; the Trigger event node is never placed by default. See [VisualFlow JSON > The trigger event](visualflow.md#the-trigger-event) for the envelope's fields.

**Wait Until**, **Wait for Event** and **Delay** are different: they pause a run that has already started and never start a workflow. See [Waits inside a flow](#waits-inside-a-flow) and the [Workflow node catalog](workflow-node-catalog.md).

## Mail

The **Mail and publish** section of the palette handles mail deterministically, with no model: each node is one fixed action of the runtime (`mail.*`) on a mailbox of yours, and a refusal (a read-only mailbox, a message the server no longer has) comes back as `success` false with the reason in `result`. The mail nodes run on AbstractRuntime 0.12.0 or later behind the Gateway.

- **Email** is a data type: one email has `id` (where the message is: what the mail nodes act on), `message_id`, `mailbox`, `folder`, `thread_id`, `from`, `to`, `cc`, `subject`, `date`, `body_text`, `body_html`, `attachments` (`index`, `name`, `size`, `type`), `seen`, `flagged` and `labels`; hover an Email pin to see them. A mail trigger's `messages` is an Email list; **ForEach** over an Email list gives one Email per item, which the mail nodes take as it is. **Email fields** (or **Break Email** beside Break Object, or the wire-drop menu on an Email) turns one Email into a pin per field, each with its type.
- **Search mail** (mailbox, folder, limit; in Properties: from, to, subject has, contains, since, until, unread only, flagged only, with labels) gives an Email list, newest first, without bodies; **Get mail** reads emails with their bodies.
- **Mark as read**, **Mark as unread**, **Flag**, **Unflag**, **Add label**, **Remove label**, **Move to folder** (pick the folder in Properties: the mailbox's folders, special ones with their role, e.g. "[Gmail]/Trash · Trash"; when the gateway cannot list them, type the name) and **Delete** (to the Trash; **Delete for good** under More options) change the emails they are given. **Mark mail** and **Label mail** do several of these at once.
- **Send mail** (to, cc, bcc, subject, text, html, attachments), **Reply** (reply all) and **Forward** (to, note) send through your mailbox's recipient policy; **Get attachment** stores one attachment as a file.
- **Mailbox**: every node has a mailbox picker in Properties (your mailboxes by address). Empty means the trigger's mailbox, else your main one. Sending from a read-only mailbox (no outgoing server) is refused there, in words, before you run anything.

## Publish

**Publish to channel** sends a message (channel, type, title, body, subject, data) that any application subscribed to that channel receives (`GET /api/gateway/me/events?channel=…`). Channel names use lowercase letters, digits, `.`, `_` or `-`; `attention` is the gateway's own. Turn on **Also notify me** to be notified on the tray, the Assistant, the watch and the phone as well. **Notify me** is the short form and the node that reaches you: a title and a body; its card says whom it reaches and how ("You: all my channels", "You: watch and phone", "You: tray · email"). Its Properties name the recipient (**Who**: Me; notifying someone else comes later) and the channels (**Where**, chips, several allowed):

- **All my channels** (the default, and every flow saved before the choice existed): the tray, the watch or the phone by push (the watch first when it is in use, else the phone), and email when a mailbox is connected.
- **Tray**, **Watch and phone**, **Email**: only those. Pressing a chip adds or removes it; **All my channels** clears the choice, and removing the last chip returns to it.

The choice is saved in the node (`effectConfig.channels`, e.g. `["watch", "phone"]`; absent = all), passed by the compiled workflow to the gateway, and honoured there by each channel: the tray shows (and counts) only an alert that lists it, push rings only the listed devices, the email outbox mails only when Email is listed. The console lists every alert (it is the record itself). After the run shows "asked: watch, phone" (or "asked: all my channels") beside the deliveries.

## Relays and the wire-drop menu

Release a dragged wire on empty canvas (away from any pin or node) and a small menu opens there:

- **Relay** adds a dot wired to the pin you dragged from. Drag from the dot's right half to as many
  inputs as you need: one output then feeds several inputs along a tidy path. A relay takes the type
  of the wire that feeds it (its colour, and the connection checks, follow it); relays can be
  chained. It is visual only: when the flow runs, the runtime wires the source straight to each
  input, as if the dot were not there (AbstractRuntime `reroute_lowering.py`, which must be deployed
  for a flow with relays to run).
- **If/Else** (from a boolean output, listed first) adds an If/Else whose `condition` is that
  output; wire its execution input and its `true` / `false` outputs to the steps around it.
- **Break Object** (from an object or `any` output) adds a Break Object wired to it and opens its
  properties, where you pick the fields.
- **Break Email** (from an Email output, listed first: "Expose this email's fields: from, subject,
  date, body, …") adds a Break Object already set up with every Email field as an output with its
  type (`id` text, `to` list, `seen` boolean, `attachments` list, `labels` list, …), wired to the
  email; there are no fields to pick. Break Email is also in the palette, right after Break Object,
  and a Break Object you wire to an Email by any other route offers **Use the Email fields** in its
  properties.
- **ForEach** (from a list output: an array, an Email list, a list of files, of assertions or of
  tools; listed first) adds a ForEach whose `items` is that list (over an Email list each `item` is
  an Email). Wire the steps to run for each item to `loop`, and what comes after the last item to
  `done`. For, While and Loop Limit are not offered: they count numbers, test a condition or cap a
  repeating path, and none of them takes a list.

Execution pins get no menu: relays carry data only. The relay and its wire are one undo step. A
relay is also in the palette (Data and text → Relay).

## Several entry paths into one node

A node can be entered by several execution wires, for example a ForEach entered from the Planner
and again from a reviewer's If/Else **False** to redo work with new tasks. Each input then takes
one value per entry path. Its normal wire (or value) feeds every path; a **per-path wire** replaces
it on one path. To draw one, drag a second wire onto the input: the editor asks "when entered
from" which path (Planner, If/Else / false, ...), then draws the wire dashed, labelled
"when from If/Else / false". Dropping another wire on the same path replaces it, and deleting
the wire puts the normal value back on that path. When the wire comes from the node that runs
right before the node on one path, that path is chosen without asking. The node's properties
panel lists the same values under **Multi-entry routing**, one choice per input and path; the
canvas and the panel edit the same wires. At run time the runtime picks the value for the path
that arrived (`multi_entry_lowering.py` in AbstractRuntime).

## Paths that repeat

An execution wire that goes back to an earlier node (an If/Else **False** wired back to a
ForEach, for example) makes that path repeat. The editor finds such wires and shows a **↺** badge
halfway along each one. Click the badge and say how many times at most the path may repeat: the
badge then reads **↺3**, and the limit travels with the wire; nothing else to place or wire. When
the limit is reached the wire is not taken and the flow goes on past the If/Else, on its other
branch (the report, for example). The run checks warn when that branch is unwired, or when the
wire starts from something other than an If/Else: the path then simply ends at the limit (inside
a loop body it returns to the loop; at the top level the run ends). Each pass of an enclosing
ForEach counts on its own. For a round number or an explicit exit, place a **Loop Limit** node on
the loop instead (its **count** is the pass number); the badge then shows faint. A wire that goes
back out of a loop body (an inner ForEach's If/Else wired back to the outer ForEach) shows the
badge greyed, the run checks refuse it, and the runtime refuses the flow at compile time with the
same words: "Wire S.pin -> T goes back out of L's loop body: the run would never end. A path inside
a loop body can only repeat within the body; to repeat the whole loop, wire the loop-back after
the loop's done." (backlog 1018).

## A loop whose body ends the run

A ForEach runs its body (the steps wired to `loop`) once per item; when the body's last step
finishes, the next item starts, and `done` runs after the last one. **On Flow End** ends the run
wherever it is reached, inside a loop body too. A body that reaches On Flow End therefore stops
after the first item: a ForEach over five emails shows one message.

The editor says so when you save and in the run checks: "This loop stops after its first item: its
body ends at On Flow End. Wire Done to On Flow End; the body's last node needs no wire out." (For and
While say "first pass"). The canvas itself stays quiet: the shape is legitimate when the first match
should end the run. **Fix the loop**, next to the warning, removes the body's wires into On Flow End and wires
the loop's `done` to it, in one undo step; the data wires into On Flow End stay, and carry the last
item's values. When `done` already leads to another node, the fix is not offered: remove the
body's wire into On Flow End and end the path after `done` with On Flow End yourself. An On Flow
End inside an inner loop's body is that inner loop's case. A body that ends the run on purpose (the
first match ends it) can keep its shape: the warning never blocks a run.

## Hidden Connections

Some workflows wire pins the editor cannot draw: a code node's returned keys and a subflow's `child_output` are resolved by name when the workflow runs, but they are not declared pins, and a few connections (for example a model into a plain string pin) are refused by the editor's connection rules. AbstractFlow keeps these connections exactly as stored and saves them back. A node that has any shows an **N hidden** badge in its header; hover it to list the connections (`source.pin -> target.pin`). They disappear from the saved workflow only when you delete one of their nodes. Opening or importing such a workflow also shows a notice listing them. Only a connection to a node that does not exist is removed, and the notice says so. Drawing these connections as editable pins is planned (backlog 0157).

## Code Node Editor

A Code node's **Code** field opens the editor modal: you edit only the body of
`transform(_input)` (the `def` line and the "Available variables" header are kept
for you), the right column lists the variables the body can read (`_input`, then
one variable per input pin with its access expression), and **Test code** runs the
body on the JSON test input through the gateway's sandbox and shows the result or
the sandbox's refusal. The sandbox imports Python's standard library (`import json`,
`re`, `datetime`, `math`…) and refuses the modules that reach the machine; the
returned value must be JSON data (a module or a function in the return is reported
with its place).

Below the test input sits the **Code assistant**: a chat with the gateway's default
text model (the `output.text` capability default, shown in its head) that knows this
node — the workflow and node names, the variables, the current body, the test input
and the sandbox's import rule — and answers in Python. Describe what you need
("add the current date to the output", "validate the input and return an error
when a field is missing"); every reply that carries code offers **Insert into
editor** (replaces the body; Save keeps it) and **Copy**. Each question is one
`basic-agent` run on the gateway; **Stop** abandons the wait. The assistant needs a
configured default text model; without one its head says so and the composer stays
disabled.

## Docs Assistant

The book icon in the top bar opens the **Docs assistant**: the same chat as the Gateway console and the other apps, separate from the Authoring assistant below. It answers questions about AbstractFlow from its llms.txt (the editor serves it at `/llms.txt`; the Gateway reads it at `GET /api/gateway/docs/corpus?app=flow`) through the Gateway's docs-qa workflow, in its own Gateway session. Questions sit on the right and answers on the left with Markdown, code and links; you can attach files, each message has **Copy**, the answer streams when the Gateway's **Streamed replies** setting is on, and the icon in its header starts a new conversation.

## Workflow Authoring Assistant

The star button on the right side of the toolbar opens a conversational
assistant in the right drawer. The drawer shares space with Properties, so users
can switch between assistant guidance and node editing while keeping the canvas
visible.

The assistant uses `docs/workflow-authoring-skill.md` plus a complete generated
node catalog from `src/types/nodes.ts` as its graph-authoring context. This
replaces generic `llms-full.txt` context for workflow construction. By default
it resolves Gateway's configured `output.text` capability route and starts a
short-lived Gateway `basic-agent` planner run through the normal
`/api/gateway/runs/start` path. Users can pin a specific assistant
provider/model from the drawer. The assistant authors the workflow as one
complete JSON document (direct document authoring): each cycle the model emits
the full graph — every node and edge — and the editor diffs that document
against the current draft, compiles the diff into validated graph mutations,
applies them, and continues until the model declares the request satisfied or
is explicitly blocked. Anything the document omits is deleted, so removals are
implicit and the assistant never asks the user to delete nodes manually. The
first cycle aims to one-shot the workflow; later cycles exist to repair
validator errors, readiness issues, and acceptance findings.

Completion is model-owned: readiness checks are a structural floor that can
demand more work, but they never stop the loop while the model returns
`continue`. When the model declares `done` with clean readiness, the editor runs
an acceptance review — a second model pass that compares the draft graph against
the original request and the model's own declared acceptance criteria. Unmet
findings are fed back into the loop as issues; if the review budget is exhausted
the remaining findings are reported with the result instead of being hidden.

The planner run receives a single prompt plus a system prompt with strict JSON
instructions. Its runtime tool list is explicitly empty: authoring edits must
come back as the workflow document JSON, not as Gateway tool calls. Prior turns
are included inside the current prompt through the history window: the newest
whole turns up to 50,000 estimated tokens (AbstractRuntime's rule, ADR-0026). No
turn is cut, so the pending items of a long plan survive across turns. The block
states how many turns it holds, and a labeled `#TRUNCATION` line gives the count
when older turns are dropped. Applied cycles within a turn carry one-line notes
of the model's own next steps. After a test run, the next cycle reads every
failed step with its whole inputs, the run's inputs and, on a pass, its whole
outputs. The visible graph remains the source of applied draft state.

Session policy (revised 2026-07-11, backlog 0112): the per-workflow session id
remains the conversation identity — scoped to the workflow storage key (never
shared across workflows), following a draft when it is promoted to a saved
flow, and rotated by Clear Chat — but planner runs are SESSIONLESS. The
gateway agent replays session memory into the model context; with a shared
session, cycle N re-billed cycles 1..N-1's prompts and responses even though
the client prompt already carries the conversation, cycle notes, and current
document explicitly. Session-carrying run starts also mint a persistent
session-memory owner run per new session server-side, so per-cycle derived
sessions would leave one orphan run per cycle — omitting the session id
avoids both. Continuity across turns lives in the client-persisted
conversation block. The prompt still anchors a language directive at the
request site and marks replayed conversation as historical, so the active
request — not history in another language — controls the output language.

Prompt placement is cache-first (backlog 0112): the large stable context
(authoring skill, node catalog, gateway tool schemas) is byte-identical
across cycles within a turn and rides the SYSTEM message — the runtime
prepends a volatile grounding envelope (with a second-resolution timestamp)
to every user prompt, so only system content can form a wire-stable prefix
for provider caches. The user prompt carries the volatile block
(conversation, authoring brief, current document, the active request).
Nothing is dropped — placement only (ADR-0026 forbids lossy compaction).

Plan responses are parsed tolerantly: the JSON object is extracted even when the
model wraps it in markdown fences or surrounding prose. A planner response that
is still unusable (empty run output, or truncated/invalid plan JSON) does not
abort the turn: the same cycle is retried with a corrective format note (bare
JSON only, shorten free-text fields rather than the graph document), up to
three unusable responses per turn. Each retry is logged in the activity feed.

A `continue` cycle whose document matches the existing graph exactly (no
changes) does not abort the turn either: the model gets a corrective note
(emit a document that addresses the issues, declare done, or ask the user) for
up to two consecutive unchanged cycles, after which the turn ends as "needs
your input" with the model's own reply — never as a hard authoring failure. The system
prompt and skill explicitly tell the model to return `needs_user` with concrete
questions when the request is ambiguous or repair cycles stop making progress;
the user's answer in the next turn resumes with the full draft graph and
conversation context. All user-visible workflow content (flow name, labels,
prompts, replies) must match the language of the user request unless the user
asks otherwise.

While a turn runs, a live status card shows the current phase with the cycle
number in the header, an elapsed timer, and a real-time activity feed (plan
request/response sizes, per-cycle token usage read from the Gateway run-tree
ledgers with cumulative turn totals in the footer, compiled document change
counts, applied changes with labels, document issues, retries, readiness
counts, and acceptance review events). A shimmering in-flight ticker pinned at
the bottom of the feed shows what the assistant is waiting on right now — the
request purpose ("authoring the full workflow document", "repairing 2
validation issues", "acceptance review") — with a per-stage elapsed counter
that ticks every second.
Feed entries are grouped under per-cycle divider rows so iteration boundaries
are scannable at a glance. The header carries a leading chevron with a hover
state (collapse toggle) and a copy button that exports the whole activity feed
— grouped by cycle, with elapsed timestamps — to the clipboard. The card
persists after the turn ends with its final state (green dot for "Draft graph
updated", red dot for "Authoring failed" or "Interrupted by user") so the
cycle history can be reviewed post-turn. A Stop control — in the status card
and beside the Send button while busy — interrupts the autonomous loop between calls
and best-effort cancels the in-flight Gateway planner run; applied edits stay
in the draft and remain undoable via Undo Turn.

The input is the shared AbstractFramework chat composer: a rounded multiline box where
Ctrl/⌘+Enter sends (Enter adds a line, since each message starts an authoring run).
Conversation actions are compact icon buttons on the input row (copy
conversation, clear conversation, undo last turn) next to the Send/Stop button;
the estimated context usage appears above the model row while a request is
typed or running. AbstractFlow does not truncate the assistant conversation,
selected docs sections, or graph summary to fit a local limit, and it does not
hardcode model context windows. The drawer conversation and draft text are
persisted locally so closing and reopening the Assistant rail does not erase
the ongoing authoring discussion. Clear resets the local assistant
conversation, rotates the workflow's durable Gateway session, and clears the
persisted status card without changing the current graph. If the Gateway run, model call, structured
response, or ledger read fails after the retry budget, the drawer reports that
failure directly.

Assistant output is treated as an untrusted edit proposal. The emitted
document is compiled by a diff against the current graph into the editor's
internal validated command set (node creation/deletion, safe dynamic pins,
pin defaults, pin expressions, literals, Code node bodies, labels, concat
separators, and validated connections), so every existing validator and
security guard stays
the single source of truth for graph mutation. The reducer rejects unknown
node types, invalid edges, secret-looking values, Code `full_access`, and Tool
Calls nodes without an explicit `allowed_tools` allowlist. Node deletions are
allowed as part of document ownership and remain recoverable with Undo Turn;
secrets are serialized to the model as `<redacted>` and the diff never writes
that sentinel back. `pin_defaults` and `pin_expressions` merge per key (an
empty-string expression removes one), node ids are stable identities (a type
change requires a new id), existing node positions are never moved, and new
nodes without explicit positions get execution-depth auto-layout.

Compiled changes are applied per-command in dependency order (nodes first, then
configuration, then connections, with disconnects before connects). Valid
changes are kept even when others fail; the failures are reported back to the
planner as document-issue feedback for the next cycle. The validator also
performs deterministic repairs that a human author would make: connecting an
already-connected execution output is rewired through an auto-inserted (or
extended) Sequence node, and loop-back edges from a loop body to the loop's
`exec-in` are dropped with a warning because AbstractRuntime control frames
return to the loop automatically when the body chain ends. Rejection messages
list the node's real pins so a wrong handle guess can be corrected on the next
cycle, and Variable nodes are configurable through the same document fields
used elsewhere (`pin_defaults` on `name`/`value`, or `literal` with the
declaration config). Unlabeled nodes are flagged as non-blocking notes so
generated graphs stay readable.

Research-oriented readiness checks require an authored Agent system prompt,
explicit tool configuration when web tools are needed, prompt-building nodes,
sources/citations that are not `Agent.meta`, an audit trace, and final outputs.
`Agent Trace Report` is accepted only for audit output, not as a report source.
These checks apply only when the request's deliverable is researched content
(deep research, internet/web research, news, digests, job search, or "research"
coupled to a workflow/report deliverable in the same sentence); an incidental
mention of "research" — such as "discussion, research, and deepening of ideas"
— does not force the research scaffold onto an unrelated workflow.
When a request asks for Markdown/PDF/DOCX artifacts, the assistant must create
an executable `Write File` node for Markdown, an executable `Write PDF` node for
PDF, and an executable `Write DOCX` node for DOCX. `Write PDF` and `Write DOCX`
render report text or Markdown-style content to real document bytes in Runtime
and expose the resulting paths through `On Flow End`. Generic `Write File` and
sandbox Code are not treated as document generation.

Tool-dependent requests use Gateway's advertised tool inventory and exact tool
names. If Gateway defaults, advertised discovery endpoints, the planner run,
strict JSON parsing, or document validation fail, the assistant reports the error
instead of synthesizing a substitute plan. Completed cycle edits remain visible in
the draft; the failed cycle is not applied, and Undo Turn restores the pre-turn
snapshot.

Each assistant turn ends with how the draft works, how to test it, and what to
expect. The assistant changes the in-memory draft only. Users still review the
graph, Save, Publish, and Run through the normal Gateway-backed controls.

## Execution View

The toolbar's execution-view toggle (node-to-node arrow icon) condenses the
canvas to the control-flow skeleton. Only nodes linked by execution edges
remain visible, along with those edges; data-only nodes (literals, concat,
parsers) and data edges are hidden. Node positions are unchanged, so the
layout matches the full view when switching back and forth.

Each condensed node reuses the full-view node header — the same header color,
uppercase title, and sheen — so a node is instantly recognizable across both
modes. A family icon and silhouette add a second cue: events (pill), control
flow such as Sequence or If/Else (sharp corners, with named branch rows in the
dark node body), user interaction (speech-bubble corner), generative AI and
generated media (rounded), tools & files, memory, subflow (double border), and
logic/state. Runtime highlights (executing/recent) still apply in this view.

The execution view is a reading mode: dropping new palette nodes is blocked
with a hint, while moving nodes and rewiring execution pins remain available.

A node with branch rows (ForEach, If/Else, Sequence) keeps its way in on the header's middle
line, so a wire from a single-row node at the same height runs straight; If/Else keeps the
branch order drawn in the full view (the up/down arrows). Hovering a node shows what it does in a
glimpse: an LLM call or Agent shows its provider and model and where they come from (a value set
on the node, a wire, a run variable), what feeds its prompt, whether it returns a structured
response and which fields, its tools and cycle cap, and the start of its system prompt; Set
Variables lists its rows; If/Else its condition; ForEach its items; a String Template its text
with chips; other nodes what feeds their inputs. A value that arrives through a relay names what
feeds the relay.


### Run pulse

While a run goes on, the Execution header shows how long it has run, the best estimate of what is
left, and running totals over the whole run tree (the root run and every agent or subflow
sub-run): model calls, tokens in and out, tool calls and failures, file reads, writes and
searches, web searches, pages fetched, commands, approvals and sub-runs. The estimate is the
median duration of this flow's finished runs minus the time spent; with no finished run there is
no estimate, and past the median the header says the run is longer than usual.

### Run spotlight

While a run goes on, the canvas fades every node and wire except the node running (or waiting
on a person) and its own wires, in the full graph and in the execution view. The trail that
led there stays visible: the last three nodes that ran before it, each fainter and less vivid
the further back, with the wires between them. The trail counts the nodes the editor sees
running (models, tools, messages, subflows); control and variable nodes join it once the runtime
records them (backlog 1013). The **Run
spotlight** control under the zoom buttons turns it off or on; the choice is remembered in this
browser.

## Structured Output Schemas

LLM Call and Agent nodes expose `resp_schema` as an optional JSON Schema input.
When that input is not connected, the node shows an inline schema editor. The
Builder tab is for object fields, required/optional fields, descriptions, and
Choice fields. Choice fields are saved as standard JSON Schema string enums.

The JSON Schema tab accepts advanced object schemas directly, including `$ref`
schemas that Runtime can resolve. Switching back to Builder preserves supported
top-level fields and Choice values.

Connected schema inputs always override the inline default. When a workflow is
published, Gateway stores and packs the VisualFlow JSON unchanged; Runtime then
applies unconnected `pinDefaults.resp_schema` values and Core enforces the
structured output schema.

The `resp_schema` input is the only place a structured response is defined: with a schema there
the node returns a JSON object matching it on its `data` output; with none it answers in free
text. There is no separate on/off switch. For an Agent, the properties panel's **Structured
response** section lists the schema's fields and opens the same editor. An Agent saved with the
older per-node setting (`agentConfig.outputSchema`) opens with that schema moved into
`resp_schema`.

For branch routing, define a Choice field such as `choice`, wire the
LLM/Agent `data` output into Break Object, expose `choice`, and connect it to a
Switch node. `response` remains available as text for display and compatibility.
The Switch panel can sync explicit cases from the discovered enum values, so the
published workflow contains stable `switchConfig.cases`.

## Decision Node

**Decision** (`decide`, in Essentials next to Agent and LLM Call) asks one question about one
text and answers it in a single pass with a decision model (Kev / Lev / Laya locally, Jev through
`typesafe`). It needs a Gateway that advertises the `decision` capability (AbstractRuntime 0.16.0).

- Inputs: `state` (the text), `question`, `question_type`, `options` (choice), `levels` (score),
  `provider` and `model`, `truncate`, and the advanced `questions` object (several named
  questions; it replaces the single question).
- **Question type** is an enum pin (`choice` | `noul` | `score`): a select on the card and in
  the Properties panel. Changing it either way rewrites the typed output pins, like Switch
  cases: `choice` gives `choice`, `confidence`, `probabilities`; `noul` (yes/no) gives `noul`
  (P(true)) and `verdict` (noul ≥ 0.5); `score` gives `score`, `level`, `confidence`,
  `probabilities`. Every type also has `answer` (the whole typed answer), `model`, `success`, and
  the advanced `answers` and `meta`.
- **Provider** and **Model** are the same catalog pickers as the other nodes' `provider` /
  `model` pins, scoped to the decision catalog: the provider list is every provider with at
  least one model on the `output.decision` route, the model list that provider's decision
  models (a bare id, sent with `provider`); with no provider the model list is every
  `provider/model` handle, and a handle can be typed (`typesafe/jev-latest`). Empty: the
  Gateway `output.decision` default.
- **Run dialog.** A flow input wired only to Decision `model` inputs (the example's On Flow Start
  `model`) is a decision-model picker in the Run dialog: every `provider/model` handle on the
  `output.decision` route, no provider input needed. Empty: the Gateway `output.decision` default.
- The option names and level labels are edited as lists in the panel; they become the `enum` of
  `choice` / `level` and the keys of `probabilities`, so **Break Object** splits `answer` by
  name and a **Switch** wired from `choice` or `level` offers **Sync cases from enum**. A wire
  dragged out of `options` or `levels` onto empty canvas lists the array outputs already in the
  flow to wire in, then **Make Array** (builds the list from its pins) and a relay.
- Run checks require `state`, `question`, at least one option for a choice and at least two
  ordered levels (lowest first) for a score, unless the advanced `questions` object is used.

## Ask User Questions

**Ask User** pauses the run until a person answers. Its Properties panel sets the
**Question policy**:

- **Standard question**: waits for an answer.
- **Essential**: a tracked conversational question that waits for an answer, with no deadline
  and no fallback.
- **Clarification**: declares how long to wait (**Wait at most**, 120 to 300 seconds, 180 by
  default) and **If no answer arrives**, the fallback that says exactly how the work continues.
  The fallback is required; silence never counts as consent. The run checks refuse a
  clarification without a fallback or with a deadline outside 120 to 300 seconds.

The node's outputs are `response`, `timed_out` (true when a clarification's deadline passed with
no answer), `fallback` (the declared fallback after expiry, never an invented answer) and
`question` (the question's identity and how it was resolved), so a flow can branch on an expired
clarification with an If on `timed_out`. The policy is saved in the node's
`effectConfig.question` and needs AbstractRuntime 0.16.0.

In the run window, a waiting question is answered in the chat composer: Enter sends,
Shift+Enter adds a line. **Follow Up** after a run uses the same composer, with Ctrl/⌘+Enter
to send and the + button (or drag and drop) for attachments.

## Media Nodes

Flow exposes media nodes only when Gateway advertises the corresponding capability:

- Generate Image
- Edit Image / Image-to-Image
- Restore / Upscale Image
- Generate Video
- Image-to-Video
- Generate Voice
- Generate Music
- Transcribe Audio
- Listen Voice

Generate Music offers the music backends and models the Gateway lists
(`GET /api/gateway/audio/music/providers` and `/audio/music/models?provider=`),
with no list kept in the editor: a backend a plugin registers appears without
an editor release. The Properties drawer, the node, the Run dialog and the
Models panel read these catalogs one way (`src/hooks/useMusicCatalog.ts`).

- Provider: every registered backend, by the name the Gateway gives it. One
  that cannot run on the gateway's machine is labelled "not usable here", with
  the plugin's reason under it (no API key configured, runtime dependencies
  are not installed ...). Empty is "Auto (Gateway default)": nothing is sent
  and the Gateway's default applies. A name can be typed: the short name
  (`minimax-music3`) or the registered backend id
  (`abstractmusic:minimax-music3`); it is stored as typed and the Gateway
  resolves it.
- Model: every model the Gateway declares for that name, as it lists them,
  each with its state in words on a line of its own: "Not downloaded · 9.6 GB"
  (`downloaded: false`, with the size when the Gateway gives it),
  "Downloaded · cannot run here" (`downloaded: true`, `usable: false`), "Cannot
  run here" (`downloaded: null`, `usable: false`: a remote service or an
  unknown download state, so no download is claimed). Every model stays
  selectable and is kept as chosen; the node, the Properties drawer and the Run
  dialog then say before the run that a run with it is refused, and for a model
  not downloaded how to download it (a run never downloads weights; the editor
  has no download button): in the gateway console's Multimodal tab, Outputs ›
  Music, Configure (or Edit), choose the backend and the model, Save (this sets
  it as the gateway's default music model), then Download on that row; or,
  without changing the default, on the gateway's machine:
  `abstractcore models download <backend> <model>`. The console's Models tab
  does not list a music plugin's models. A Gateway that sends none of
  these fields shows no state. A model id can be typed.
- A name the Gateway refuses (one no plugin registers) keeps its value; the
  Gateway's sentence, which lists the registered backends, is shown under the
  picker, and a run with it fails with the Gateway's error.
- Every request field a music backend reads is an input of the node:
  `lyrics` (several lines with section tags: edit them in Properties; the node
  shows them read-only with their line breaks marked), `duration_s`, `seed`,
  `instrumental`, `bpm`, `keyscale`, `timesignature`, `vocal_language`,
  `allow_early_end`, `fade_out_s`, `structure_fill`, `silence_after_song_end`
  and the others in the [node catalog](workflow-node-catalog.md). A true/false
  input left unset reads "The model's default" (nothing is sent; some models
  default to on), never "False". `seed`, `num_inference_steps` and
  `sample_rate` take whole numbers only. A backend that has no such option
  refuses it. `extra` carries only a backend's own options the node has no
  input for (sampling settings).
- A new node names no `format`: the model writes its own (MiniMax-Music3 WAV,
  ElevenLabs Music MP3); the field offers the formats the Gateway reports,
  otherwise takes free text, and empty sends none. A flow saved with
  `format: wav` keeps it and shows it on the compact node.
- A finished step shows the song in the waveform player with the backend and
  model that produced it, as the run reports them (`backend_id`, `model`,
  `model_id_source`); the download keeps the artifact's own type (`.mp3` for
  `audio/mpeg`, `.wav` for `audio/wav`).

Generated outputs are Gateway artifacts. The run modal renders image/video/audio previews (audio in the shared ui-kit waveform player) and keeps the artifact content link available for open/download. When Gateway returns a media child run, Flow streams the child-run ledger and renders `abstract.progress` records for image, image-edit, image-upscale, video, and image-to-video runs when available.

Unconnected artifact input pins expose a browser upload affordance directly on the node. Uploads go to Gateway and are stored as session-visible artifacts, then the node stores the canonical artifact ref as its pin default. Flow does not use server workspace paths for browser-local uploads.

`Listen Voice` waits are handled as Gateway/Runtime waits. Flow only captures audio in the browser, uploads it to Gateway as an audio artifact, and resumes the waiting run with that artifact ref; transcription and downstream execution remain Gateway/Runtime work.

For the vision routes, the Properties drawer follows the Gateway media
contract closely:

- `Generate Image`, `Edit Image`, `Generate Video`, and `Image To Video` expose
  task-filtered provider/model selectors backed by Gateway discovery.
- Compatible routes expose batch controls through `count` and ordered `seeds`.
- Compatible routes expose ordered `lora_adapters` stacks with per-adapter
  scale and optional target role.
- Batched routes surface plural artifact outputs such as `image_artifacts` and
  `video_artifacts` alongside the singular compatibility pins.

Flow only shows those editors when the current node contract advertises the
corresponding support. Provider/model selection remains optional; leaving them
on `Auto (Gateway default)` keeps the workflow portable across runtimes and
users.

![Generate Image batch + LoRA authoring](assets/flow-generate-image-batch-lora.png)

## Files, folders, and artifacts

Flow uses one explicit source model for file-like work:

- `Artifact`: a saved Runtime-owned payload that can be reused across runs.
- `Local File`: a browser upload from this computer. For artifact-style inputs,
  Flow uploads it to Gateway and stores the resulting artifact ref.
- `Local Folder`: a browser-selected folder from this computer. In hosted
  Flow, each file is uploaded to Gateway and the workflow receives an ordered
  multi-artifact input with preserved relative member paths.
- `Server File` / `Server Folder`: a file or folder inside the active Gateway
  workspace scope. The underlying engineering contract is a canonical
  `Workspace File` / `Workspace Folder` path such as `docs/report.md` or
  `mount_alias/reports`.

**File System Access** in the run window is the kit `WorkspaceChooser` for THIS
run, the same words as the gateway console: the gateway's line on top ("Gateway: …", the eligible
workspaces the admin allows), **Use my default** (on by default: the run uses
your account's default workspaces), the posture ("Deny everything, allow listed
workspaces" / "Allow everything, refuse listed workspaces"), each workspace with
Read & write / Read-only / Refused (a mode above the gateway's cap is disabled,
with the tooltip "The gateway allows this workspace read-only"), **Add a workspace
path**, and the effective line. Turning **Use my default** off starts from your
default; each change is checked by the gateway (`POST
/api/gateway/workspace/effective/me`, nothing stored) and a refused one shows the
gateway's sentence with "Not saved.". When you run, the choice rides the run-start
body as `workspace: {posture, default_mode, folders}`; with **Use my default** on
nothing is sent and the gateway applies your default. The gateway clamps the run to
the eligible workspaces and refuses a wider request with its sentence, shown as is.
The run's private workspace (**Run workspace** below) is always Read & write.

The run modal and node defaults expose workspace path browsing for
`Workspace File` / `Workspace Folder` pins, plus artifact-backed local intake
for one file, many files, or one or more local folders. Typical graph patterns are:

- `List Folder Files` to enumerate a workspace-scoped server folder with family
  and extension filters.
- `Import Server File` to snapshot a server file into a durable artifact.
- `Read Artifact` to inspect text, JSON, or bounded binary projections from any
  artifact-backed file.
- `Read Artifact` -> `content_family` / `content_type` -> `Switch` to route
  image, audio, text, PDF, or other file inputs through different subgraphs.
- `Export Artifact` to write a durable artifact back into the current server
  workspace.
- `ForEach` / array nodes over an `array<file>` input to analyze local files or
  local-folder contents file by file. `Local Folder` in the run form is a
  source for `array<file>`, so the workflow still receives files with
  preserved relative member paths rather than a live folder path.

## Development

A local checkout builds the shared UI packages from a sibling AbstractUIC checkout; see [Getting started > Local Development](getting-started.md#local-development).

```bash
npm install
npm run dev
```

Useful environment variables:

- `ABSTRACTFLOW_GATEWAY_URL` or `ABSTRACTGATEWAY_URL`: Gateway target (legacy aliases of `--gateway-url`).
- `ABSTRACTFLOW_ALLOW_REMOTE_BROWSER_GATEWAY_CONFIG=1`: allow non-local browsers to change the Gateway URL.

See [API and contracts](api.md#cli) for the complete list of options and environment variables.

## Build And Serve

```bash
npm run build
npm start -- --port 3003 --gateway-url http://127.0.0.1:8080
```
