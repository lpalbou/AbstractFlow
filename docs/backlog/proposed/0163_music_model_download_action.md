# 0163 — A download action for a music model that is not downloaded

- Status: PROPOSED 2026-12-04
- Created: 2026-12-04
- Owner: flow
- Source: the 0.14.3 music-stack release audit (Generate Music with MiniMax-Music3 on AbstractGateway
  0.27.0); not built in 0.14.3 by decision.

## Problem

Since 0.14.3 the Generate Music model picker lists every model the gateway declares for a backend,
with its state on a line of its own ("Not downloaded · 9.6 GB"), and keeps a not-downloaded model as
chosen. The editor cannot download it. It says that a run with the model is refused until its weights
are on the gateway's machine, and where to download them:

- picker row: `src/utils/musicCatalog.ts:117` `musicModelDownloadHint` ("gateway console › Multimodal ›
  Music (set it as the music output, then Download), or on the gateway's machine: `abstractcore models
  download <backend> <model>`");
- under the node's model field (`src/components/nodes/BaseNode.tsx:5888`), in the Properties drawer and
  in the Run dialog (`src/components/RunFlowModal.tsx:8490`): `musicModelDownloadSteps`
  (`src/utils/musicCatalog.ts:122`), the console path first (which also makes the model the gateway's
  default music model), then the command line (which does not).

Live evidence (2026-12-03, gateway a3849311 on a Mac with only the 8-bit weights): the picker shows
`AbstractFramework/minimax-music3-4bit` "Not downloaded · 9.6 GB" and `MiniMaxAI/MiniMax-Music3`
"Not downloaded · 28.6 GB". The gateway console's Models tab (`GET /api/gateway/models/catalog`) does
not list these models; its Multimodal tab, Outputs › Music row, downloads them only after Save makes the
model the default music model. A user who wants the 4-bit model for one flow, without changing the
gateway's default, must use a terminal on the gateway's machine.

## Proposal

A "Download" action next to a not-downloaded model (picker row or the notice under the field), shown
only to a user allowed to start it:

1. Start: `POST /api/gateway/models/download` with `{"provider": "<backend short name, as the models
   item's provider>", "artifact": "<model id>"}` (the gateway passes music plugins' declared downloads
   through; `dry_run: true` answers the plan and size first, to confirm "about 9.6 GB" before starting).
2. Progress: the job the start returns; `GET /api/gateway/models/download/{job_id}` (user-level) or
   the stream `GET /api/gateway/models/downloads/stream`; cancel with
   `POST /api/gateway/models/download/{job_id}/cancel`.
3. Authorization: starting a download is admin-only on the gateway (`security/authorization.py`, the
   `models` policy, `admin_required`): a non-admin sees the state and the instructions, not the button.
   The editor needs to know the signed-in principal is an admin (it has `principal.admin` from the
   connection status).
4. When the job ends, the models listing is asked again (`useMusicCatalog`), so the row's state changes
   to downloaded with no reload; a failed job shows the gateway's sentence.

Never a download started by choosing a model or by a run: the action is explicit (rule: weights are
fetched only on an explicit request).

## Acceptance

- An admin chooses a not-downloaded MiniMax model, confirms the size, starts the download, sees its
  progress, and the row then reads downloaded; the flow keeps the model as chosen throughout.
- A non-admin sees no button and the same instructions as in 0.14.3.
- A gateway without the download route (or a 403) shows the instructions, never a dead button.
- Tests with the gateway's job JSON as fixtures; a headless check of the row before and after.
