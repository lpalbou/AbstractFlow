# AbstractFlow

AbstractFlow is the visual workflow editor for AbstractFramework.

It is a web package (`@abstractframework/flow`). It runs a browser editor and a small Node server that serves the built UI and forwards `/api/*` to AbstractGateway. The server runs on its own (`http://127.0.0.1:3003/`) or behind the Gateway at `/apps/flow/`, where the Gateway console opens it signed in. AbstractGateway owns users, sessions, runtime routing, provider configuration, workflow storage, run execution, ledgers, artifacts, and media catalogs.

## What's New In 0.14.3

Works with AbstractGateway 0.27.0.

- Generate Music offers every music backend and model the gateway lists, with no list kept in the editor:
  a node can pin a backend by its short name or registered id (for example `minimax-music3`) and one of its
  models. Each model says its state ("Not downloaded · 9.6 GB"), and the editor says before the run where
  to download a model that is not on the gateway's machine.
- Every request field a music backend reads is a node input (lyrics, duration, seed, instrumental, bpm,
  key, time signature, vocal language, allow early end, fade-out ...); unset sends nothing.
- A backend or model the gateway refuses is shown with the gateway's reason, and the flow keeps the value you chose.
- A new Generate Music node names no output format: the model writes its own. A finished step shows the
  backend and model that produced the song.

See the [changelog](CHANGELOG.md#0143---2026-12-04) for details.

## What's New In 0.14.2

- A new Agent node starts with an iteration limit of 50, the framework default. A limit you set yourself is kept as
  saved.

See the [changelog](CHANGELOG.md#0142---2026-11-10) for details.

## What's New In 0.14.1

- Changing a node's model resets its reasoning and MTP to the default, and MTP is offered only for models that
  support it.
- Reasoning choices come from what the gateway says about the model, never from its name.

See the [changelog](CHANGELOG.md#0141---2026-11-07) for details.

## Install

```bash
npx @abstractframework/flow --gateway-url http://127.0.0.1:8080
```

For a local checkout, clone [AbstractUIC](https://github.com/lpalbou/AbstractUIC)
next to this repository (`../abstractuic`): the editor builds the monitor
widgets from that sibling checkout. `@abstractframework/ui-kit` installs from
npm with `npm install`.

```bash
git clone https://github.com/lpalbou/AbstractUIC.git ../abstractuic
npm install
npm run dev
```

Open the address Vite prints and sign in with the Gateway user and token created by AbstractGateway.
Leave provider/model selectors on `Auto (Gateway default)` for portable
workflows. Gateway/Core capability defaults choose the actual provider/model at
run time for the current user/runtime.

Text model selectors use Gateway's Core-backed `capability_route` discovery
filters, so normal LLM pickers request `output.text` models. The Models Catalog
node can store a route such as `input.image,output.text` to discover provider
models for a specific input/output shape while the workflow runs.

LLM Call and Agent nodes include a Reasoning control backed by Core's
`thinking` option. Leave it on Auto to inherit the Gateway/runtime default, or
set/pin values such as `off`, `low`, `medium`, `high`, or `xhigh` for reasoning
models that support explicit effort controls.

LLM Call and Agent nodes also expose an **MTP depth** setting (inherit, Off, or
a depth the selected provider/model advertises, offered only when the gateway says that model
supports MTP), set per node; changing the model puts reasoning and MTP back on the default. See
[Getting started](docs/getting-started.md) for precedence.

Data input pins can carry small sandboxed Python expressions over run variables,
and flows can define a library of named helper functions used by those
expressions (the **Functions** drawer). See [VisualFlow JSON](docs/visualflow.md).

LLM Call and Agent response schemas can be defined directly on the unconnected
`resp_schema` pin. The Builder tab creates ordinary JSON Schema, including
Choice fields saved as `enum` values. Connected schema inputs override the
inline default, and published workflows keep the schema in
`data.pinDefaults.resp_schema` for Gateway/Runtime execution. When a response
schema is configured, `response` remains the text output and a structured
`data` object output is shown for Break Object, Switch, and other object-aware
nodes.

Media artifact inputs can be wired from another node or uploaded directly on
the node when the artifact pin is unconnected. Uploaded browser files are stored
as Gateway artifacts. Image generation, editing, restoration/upscaling, video,
voice, music, and transcription nodes all execute through Gateway-advertised
capabilities. During `Listen Voice` waits, Flow records in the browser,
uploads the captured audio artifact, and resumes the Gateway run; Flow does not
execute local audio or transcription logic itself.

Vision media nodes surface Gateway/Core's route contract directly in
authoring:

- task-scoped provider/model discovery for `text_to_image`, `image_to_image`,
  `text_to_video`, and `image_to_video`
- batch generation controls with `count` and explicit ordered `seeds`
- ordered `lora_adapters` stacks for compatible image/video models
- plural media outputs such as `image_artifacts` and `video_artifacts` when a
  route returns more than one artifact in one call

The editor keeps those controls in the right-side Properties drawer and only
surfaces them on nodes whose Gateway contract advertises the corresponding
support.

File and document workflows can use `Write File` for Markdown/JSON/text paths,
`Read File` for UTF-8/JSON inputs, `Read PDF` for extracting PDF text/metadata,
and `Write PDF` for rendering report content to a real PDF path through
Runtime.

The toolbar star opens the Workflow Authoring Assistant in the right drawer.
The assistant reads `docs/workflow-authoring-skill.md` plus a compact generated
node catalog, uses Gateway's default `output.text` model by starting normal
Gateway planner runs unless a model is pinned, and reads planner responses from
run ledgers. The model authors the complete workflow as one JSON document; the
editor diffs it against the draft canvas and applies only validated edits. It can
create or refine common workflows such as internet research, deep research, news
digests, and job searches; Save, Make it available, and Run remain explicit user actions.

Workflows can declare the interfaces they implement (for example
`abstractcode.agent.v1`, so they can be run as agents). Declaring an interface
adds its typed pins to `On Flow Start` and `On Flow End`, and Run preflight
warns about missing, unconnected, or mistyped interface pins. See [VisualFlow JSON > Interfaces](docs/visualflow.md#interfaces).

A workflow can also be an automation. **New Flow** asks *What starts it?*: a
person in a chat, something arriving (one of your mailboxes, feeds or
webhooks, listed by name) or Run now only (a schedule is set on the automation
in Observer or the Assistant, never in Flow). The Flow Library sorts flows by
that answer: **Chat**, **Triggered** and **Other**. The **Automation** dialog
(the header badge, or Flow Library > **Automation…**) sets what starts it, the
context (independent runs, or a growing conversation that remembers up to the
gateway's default token budget) and the inputs, as a form built from
`On Flow Start`; **Turn it on** makes the flow available and creates the
automation. A triggered flow is your own workflow: it opens with only
`On Flow Start` (what arrives: `messages`, `items`, `calls`, … typed) and
`On Flow End`, which records the outcome (`response`, `success`, `note`) and
reaches nobody. **Notify me** is the node that reaches you, on the channels you
choose; the run window's **After the run** shows what arrived, the alert and
each delivery. **Run as if triggered** tests the flow on the latest mail, feed
items or webhook calls. The **Mail and publish** palette section acts on your
mailboxes (search, mark, label, move, send, reply) without a model, and the
**Waits** section holds the nodes that pause a running flow. See
[Web editor > Automations](docs/web-editor.md#automations),
[What happens after On Flow End](docs/web-editor.md#what-happens-after-on-flow-end),
[Mail](docs/web-editor.md#mail) and
[Waits inside a flow](docs/web-editor.md#waits-inside-a-flow).

The Gateway console links into the editor: `?trigger=<connection id>` opens
**New flow** on that trigger, and `?flow=<flow id>` opens a flow of your Flow
library. See [Web editor > Open Flow From A Trigger](docs/web-editor.md#open-flow-from-a-trigger).

The About button in the top bar opens the shared AbstractFramework About card:
the AbstractFlow version, the AbstractFramework and AbstractGateway versions the
connected Gateway reports, the project links and the licence line. Audio
artifacts play in the shared ui-kit waveform player. See
[Web editor > About](docs/web-editor.md#about).

## Gateway Setup

```bash
export ABSTRACTGATEWAY_USER_AUTH=1
export ABSTRACTGATEWAY_DATA_DIR="$PWD/runtime/gateway"
abstractgateway serve --host 127.0.0.1 --port 8080
cat "$ABSTRACTGATEWAY_DATA_DIR/auth/bootstrap-admin-token"
```

Use:

- Gateway URL: `http://127.0.0.1:8080`
- User: `admin`
- Token: the `agw_...` token printed by Gateway or stored in `auth/bootstrap-admin-token`

## Phones And Tablets

The editor adapts to phones, tablets, and resized browser windows. Below
1024 px the canvas fills the width and the node palette, properties,
assistant and functions panels open as drawers. On touch screens you tap a
palette node to add it to the canvas, and dialogs open as bottom sheets on
phones. See [Web editor > Responsive Layout](docs/web-editor.md#responsive-layout).

## What Lives Here

- `src/` - React/Vite visual editor.
- `bin/cli.js` - npm CLI/static server and Gateway proxy.
- `examples/flows/` - sample and shipped VisualFlow JSON files.
- `scripts/` - generators and packers for the shipped workflows, and the documentation generators.
- `docs/` - external documentation for users and contributors.

AbstractFlow does not ship a Python package or local execution host. VisualFlow compilation, bundle execution, runtime state, and provider calls are handled by AbstractGateway and AbstractRuntime.

## Scripts

```bash
npm run dev
npm run build
npm run lint
npm test
npm run docs:llms
```

## Documentation

- [Documentation index](docs/README.md)
- [Getting started](docs/getting-started.md)
- [Web editor](docs/web-editor.md) (including the [responsive layout](docs/web-editor.md#responsive-layout) and [automations](docs/web-editor.md#automations))
- [Workflow node catalog](docs/workflow-node-catalog.md)
- [Architecture](docs/architecture.md)
- [API and contracts](docs/api.md)
- [VisualFlow JSON](docs/visualflow.md)
- [CLI](docs/cli.md)
- [Workflow authoring skill](docs/workflow-authoring-skill.md)
- [Shipped workflow sources](docs/shipped-workflow-sources.md)
- [FAQ](docs/faq.md)
- [Troubleshooting](docs/troubleshooting.md)

## Related Projects

- AbstractFramework: https://github.com/lpalbou/AbstractFramework
- AbstractGateway: https://github.com/lpalbou/AbstractGateway
- AbstractRuntime: https://github.com/lpalbou/AbstractRuntime
- AbstractCore: https://github.com/lpalbou/AbstractCore

## Policies

- Changelog: [CHANGELOG.md](CHANGELOG.md)
- Contributing: [CONTRIBUTING.md](CONTRIBUTING.md)
- Security: [SECURITY.md](SECURITY.md)
- Code of conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- Acknowledgments: [ACKNOWLEDGMENTS.md](ACKNOWLEDGMENTS.md)
- License: [LICENSE](LICENSE)
