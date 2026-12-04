/**
 * The gateway's music catalogs, read one way by every music picker (the Properties drawer, the
 * Generate Music node and the Run dialog).
 *
 * - `GET /audio/music/providers` (gateway_catalog_v1, kind `providers`): one item per REGISTERED
 *   backend: `id` (the short name a node may carry), `backend_id`, `usable`, `status` and the
 *   plugin's `metadata.detail` when it cannot run here.
 * - `GET /audio/music/models?provider=<name>` (kind `models`): the models of the backend the
 *   gateway resolved `<name>` to (short name or registered id): one item per model, with
 *   `downloaded` true / false / null and `usable` when the gateway knows them.
 *
 * The editor keeps no list of backends or models and matches no name by spelling: it shows the
 * gateway's items as they are, says what the gateway says about each (not usable here, not
 * downloaded), and keeps every one selectable: a run with a value the gateway refuses fails with
 * the gateway's error, never with another backend or model.
 */
import type { GatewayContracts } from './gatewayClient';

export interface MusicCatalogEndpoints {
  providers: string;
  models: string;
  task: string;
}

export interface MusicCatalogOption {
  value: string;
  label: string;
  /** The gateway's words about the option (why it cannot run here, how to get it), under the label. */
  reason?: string;
  /** The option's state in words ("Not downloaded · 9.6 GB"), its own line in the picker, never cut. */
  state?: string;
  /** What the node says before the run when this model is the one chosen ('' / absent: nothing to say). */
  runNotice?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function musicCatalogEndpoints(contracts: GatewayContracts | null | undefined): MusicCatalogEndpoints {
  const media = contracts?.flow_editor?.media?.generated_music || contracts?.assistant?.media?.generated_music;
  const direct = isRecord(media?.direct_endpoint) ? (media?.direct_endpoint as Record<string, unknown>) : {};
  const discovery = contracts?.common?.discovery || {};
  return {
    providers: text(discovery.audio_music_providers) || text(direct.providers_endpoint),
    models: text(discovery.audio_music_models) || text(direct.provider_models_endpoint),
    task: text(direct.provider_models_task) || 'text_to_music',
  };
}

function catalogItems(payload: unknown, kind: 'providers' | 'models'): Record<string, unknown>[] {
  if (!isRecord(payload)) return [];
  const catalog = isRecord(payload.catalog) ? payload.catalog : null;
  if (!catalog || catalog.contract !== 'gateway_catalog_v1' || (catalog.kind && catalog.kind !== kind)) return [];
  return Array.isArray(payload.items) ? payload.items.filter(isRecord) : [];
}

function withNote(label: string, note: string): string {
  return note ? `${label} (${note})` : label;
}

function dedupe(options: MusicCatalogOption[]): MusicCatalogOption[] {
  const seen = new Set<string>();
  return options.filter((option) => {
    if (!option.value || seen.has(option.value)) return false;
    seen.add(option.value);
    return true;
  });
}

/** Every backend the gateway registers, as it names them; one that cannot run here says so and why. */
export function musicProviderOptions(payload: unknown): MusicCatalogOption[] {
  return dedupe(
    catalogItems(payload, 'providers').map((item) => {
      const value = text(item.id) || text(item.provider) || text(item.provider_id) || text(item.backend_id);
      const label = text(item.label) || value;
      if (item.usable !== false) return { value, label };
      const metadata = isRecord(item.metadata) ? item.metadata : {};
      const why = text(metadata.detail) || text(item.status);
      return { value, label: withNote(label, 'not usable here'), ...(why ? { reason: why } : {}) };
    })
  );
}

/** A download size as people read it: 9.6 GB, 640 MB (decimal units). */
export function formatDownloadSize(bytes: unknown): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
  const units: Array<[number, string]> = [
    [1e12, 'TB'],
    [1e9, 'GB'],
    [1e6, 'MB'],
    [1e3, 'kB'],
  ];
  for (const [size, unit] of units) {
    if (bytes >= size) return `${Number((bytes / size).toFixed(1))} ${unit}`;
  }
  return `${bytes} B`;
}

/**
 * How a model's weights get onto the gateway's machine, UI first. The gateway console's Multimodal tab
 * (Outputs, Music row) downloads a music plugin's model once it is that row's model: Configure (or Edit),
 * choose the backend and the model, Save ("Persist this provider/model as the capability default": it
 * becomes the gateway's default music model), then the row's Download action (`POST /models/download`).
 * Its Models tab does not list a music plugin's models, so nothing sends anyone there. The command line
 * does the same download without changing the default.
 */
export function musicModelDownloadCommand(backend: string, model: string): string {
  return `abstractcore models download ${backend || '<backend>'} ${model}`;
}

/** The short form, for a picker row. */
export function musicModelDownloadHint(backend: string, model: string): string {
  return `Download: gateway console › Multimodal › Music (set it as the music output, then Download), or on the gateway's machine: ${musicModelDownloadCommand(backend, model)}`;
}

/** The long form, under the model field and in the Run dialog. */
export function musicModelDownloadSteps(backend: string, model: string): string {
  return (
    `To download it: in the gateway console, Multimodal tab, Outputs › Music: Configure (or Edit), choose ` +
    `${backend || 'the backend'} and this model, Save (this sets it as the gateway's music output, its default ` +
    `music model), then Download on that row; or, without changing the default, run on the gateway's machine: ` +
    `${musicModelDownloadCommand(backend, model)}`
  );
}

/**
 * The models the gateway lists for the provider asked (`GET /audio/music/models?provider=`: every model the
 * backend declares), as they are and in its order. What the gateway says about each is said in words on a
 * line of its own (`state`), never by colour alone, and every model stays selectable (kept as chosen):
 * - `downloaded: false`: "Not downloaded · 9.6 GB" (the size when the gateway gives it), and how to download it;
 * - `downloaded: true`, `usable: false`: "Downloaded · cannot run here";
 * - `downloaded: null`, `usable: false`: "Cannot run here" (a remote service, or the state is not known:
 *   nothing is claimed about a download).
 * The item gives no reason why a model cannot run (its backend, or a task the model does not do): none is said;
 * - fields absent (a gateway before 0.27.0), or usable: nothing is said.
 */
export function musicModelOptions(payload: unknown): MusicCatalogOption[] {
  return dedupe(
    catalogItems(payload, 'models').map((item) => {
      const value = text(item.model_id) || text(item.id) || text(item.model);
      const label = text(item.label) || value;
      const backend = text(item.provider) || text(item.backend_id);
      if (item.downloaded === false) {
        const size = formatDownloadSize(item.download_size_bytes);
        return {
          value,
          label,
          state: `Not downloaded${size ? ` · ${size}` : ''}`,
          reason: musicModelDownloadHint(backend, value),
          runNotice:
            `${value} is not downloaded${size ? ` (${size})` : ''}: a run with it is refused until its weights are on ` +
            `the gateway's machine (a run never downloads them). ${musicModelDownloadSteps(backend, value)}`,
        };
      }
      if (item.usable === false) {
        // The item says it cannot run here now and gives no reason (its backend may be unusable, or the model
        // may not do the listed task): only that is said, with no cause made up.
        return {
          value,
          label,
          state: item.downloaded === true ? 'Downloaded · cannot run here' : 'Cannot run here',
          runNotice: `The gateway lists ${value} as not able to run here now.`,
        };
      }
      return { value, label };
    })
  );
}

/** What the node says before the run about the model chosen ('' when the gateway says nothing against it). */
export function musicModelRunNotice(options: MusicCatalogOption[], model: string): string {
  const chosen = model.trim();
  return (chosen && options.find((entry) => entry.value === chosen)?.runNotice) || '';
}

/** The gateway's own sentence for a catalog request it refused (a provider no plugin registers: 400). */
export function musicCatalogRefusal(error: unknown): string {
  if (!error) return '';
  return error instanceof Error ? error.message.trim() : String(error).trim();
}

/**
 * The options a picker shows: the gateway's, plus the value the flow carries when the gateway does not
 * list it (a typed or refused name is kept and shown, never replaced).
 */
export function musicOptionsWithCurrent(options: MusicCatalogOption[], current: string): MusicCatalogOption[] {
  const clean = current.trim();
  if (!clean || options.some((option) => option.value === clean)) return options;
  return [...options, { value: clean, label: clean }];
}
