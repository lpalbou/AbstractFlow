/**
 * Type definitions for the AbstractFlow visual editor.
 */

import type { SpeculationValue } from '@abstractframework/ui-kit';
// Pin types with their colors (Blueprint-inspired)
export type PinType =
  | 'execution' // White #FFFFFF - Flow control
  | 'string'    // Magenta #FF00FF - Text data
  | 'number'    // Green #00FF00 - Integer/Float
  | 'boolean'   // Red #FF0000 - True/False
  | 'object'    // Cyan #00FFFF - JSON objects
  | 'json_schema' // Cyan #00FFFF - JSON Schema objects
  | 'artifact'  // Generic saved artifact reference object
  | 'artifact_image' // Image artifact reference object
  | 'artifact_audio' // Audio artifact reference object (voice/music/sound)
  | 'artifact_text'  // Text/transcript artifact reference object
  | 'artifact_video' // Video artifact reference object
  | 'artifacts' // Ordered list of generic saved artifact reference objects
  | 'artifacts_image' // Ordered list of image artifact refs
  | 'artifacts_audio' // Ordered list of audio artifact refs (voice/music/sound)
  | 'artifacts_text' // Ordered list of text/transcript artifact refs
  | 'artifacts_video' // Ordered list of video artifact refs
  | 'workspace_file' // Canonical workspace-scoped server file path (string-backed)
  | 'workspace_folder' // Canonical workspace-scoped server folder path (string-backed)
  | 'memory'    // Mint - Memory configuration object (KG/span/session controls)
  | 'assertion' // Teal - KG assertion object (subject/predicate/object + metadata)
  | 'assertions' // Teal - List of KG assertion objects (assertion[])
  | 'array'     // Orange #FF8800 - Collections
  | 'tools'     // Orange - Tool allowlist (string[])
  | 'provider'  // Legacy text/LLM provider id/name (string-like)
  | 'model'     // Model id/name (string-like; scoped by the selected provider pin)
  | 'provider_text'  // Text/LLM provider id/name (string-like)
  | 'model_text'     // Compatibility alias for old saved flows; new flows use `model`
  | 'provider_image' // Image provider/backend id (string-like)
  | 'model_image'    // Compatibility alias for old saved flows; new flows use `model`
  | 'provider_video' // Video provider/backend id (string-like)
  | 'model_video'    // Compatibility alias for old saved flows; new flows use `model`
  | 'provider_voice' // Voice/TTS/STT provider/backend id (string-like)
  | 'model_voice'    // Compatibility alias for old saved flows; new flows use `model`
  | 'provider_music' // Music-generation provider/backend id (string-like)
  | 'model_music'    // Compatibility alias for old saved flows; new flows use `model`
  | 'agent'     // Blue #4488FF - Agent reference
  | 'email'     // Amber - one Email record (utils/emailType.ts)
  | 'emails'    // Deep amber - a list of Email records (Email[])
  | 'any';      // Gray #888888 - Accepts any type

// Pin colors
export const PIN_COLORS: Record<PinType, string> = {
  execution: '#FFFFFF',
  string: '#FF00FF',
  number: '#00FF00',
  boolean: '#FF0000',
  object: '#00FFFF',
  json_schema: '#00FFFF',
  artifact: '#5EEAD4',
  artifact_image: '#19D3B8',
  artifact_audio: '#22D3EE',
  artifact_text: '#D946EF',
  artifact_video: '#A855F7',
  artifacts: '#2DD4BF',
  artifacts_image: '#0F766E',
  artifacts_audio: '#0891B2',
  artifacts_text: '#C026D3',
  artifacts_video: '#7C3AED',
  workspace_file: '#84CC16',
  workspace_folder: '#65A30D',
  memory: '#00C49A',
  assertion: '#00B8D4',
  assertions: '#00B8D4',
  array: '#FF8800',
  tools: '#FF8800',
  provider: '#00D2FF',
  model: '#9D4EDD',
  provider_text: '#00D2FF',
  model_text: '#9D4EDD',
  provider_image: '#19D3B8',
  model_image: '#9D4EDD',
  provider_video: '#A855F7',
  model_video: '#9D4EDD',
  provider_voice: '#22D3EE',
  model_voice: '#9D4EDD',
  provider_music: '#F59E0B',
  model_music: '#9D4EDD',
  agent: '#4488FF',
  email: '#FBBF24',
  emails: '#D97706',
  any: '#888888',
};

// Fallback modality colors for the Resources panel chips, aligned with
// the provider/artifact pin palette above. The Gateway's
// contracts.common.model_residency.modality_ui color map is CANONICAL and
// wins whenever it is present; these only keep the panel legible without it.
export type ResidencyModality =
  | 'text'
  | 'image'
  | 'video'
  | 'voice'
  | 'music'
  | '3d'
  | 'embedding'
  | 'unknown';

export const MODALITY_COLORS: Record<ResidencyModality, string> = {
  text: '#00D2FF',
  image: '#19D3B8',
  video: '#A855F7',
  voice: '#22D3EE',
  music: '#F59E0B',
  '3d': '#9D4EDD',
  embedding: '#94A3B8',
  unknown: '#6B7280',
};

// A connection point on a node
export interface Pin {
  id: string;
  label: string;
  type: PinType;
  /**
   * Optional pin documentation (shown as a delayed tooltip on hover in the editor).
   * Keep it short and action-oriented: what this pin represents + how it affects runtime behavior.
   */
  description?: string;
  /**
   * Optional JSON Schema metadata for structured object pins.
   * This is authoring metadata only; runtime values still flow by pin id.
   */
  schema?: Record<string, unknown>;
  /**
   * A type variable on an `any` pin of a node template: the pins of one node
   * that name the same variable carry one type (Compare's `a` and `b`,
   * Coalesce's inputs and result). The editor resolves it from the wires, and
   * a value typed on an unwired pin of the variable takes that type
   * (utils/pinLiterals.ts, root ADR 0049). Read from the template, never
   * from a saved pin.
   */
  typeVar?: string;
  /**
   * A `number` pin of a node template that takes whole numbers only (a seed, a step count): the
   * editor's fields refuse a decimal, as the runtime does. Read from the template, never from a
   * saved pin (utils/wholeNumberPins.ts).
   */
  wholeNumber?: boolean;
}

export type PinConnectionFeedback = {
  status: 'valid' | 'invalid';
  message: string;
};

export type ConnectionPreviewState = {
  active: true;
  sourceType?: PinType;
  inputs?: Record<string, PinConnectionFeedback>;
  outputs?: Record<string, PinConnectionFeedback>;
};

// JSON-serializable values used for pin defaults and literals.
export type JsonValue =
  | null
  | string
  | number
  | boolean
  | JsonValue[]
  | { [key: string]: JsonValue };

// Node types
export type NodeType =
  // Event/Trigger nodes (only exec OUT - entry points for flow)
  | 'on_flow_start'      // Triggered when a flow starts running
  | 'on_user_request'    // Triggered by user input
  | 'on_agent_message'   // Triggered by inter-agent communication
  | 'on_schedule'        // Waits INSIDE a running flow for a time/interval (not how automations are scheduled)
  | 'on_event'           // Waits INSIDE a running flow for a custom durable event (session-scoped by default)
  // Flow IO nodes
  | 'on_flow_end'        // Terminal node to expose flow outputs
  // Core execution nodes (exec IN and OUT)
  | 'agent'
  | 'function'
  | 'code'
  | 'subflow'
  // Math - Pure functions (no exec pins)
  | 'add' | 'subtract' | 'multiply' | 'divide' | 'modulo' | 'power' | 'abs' | 'round'
  | 'random_int' | 'random_float'
  // String - Pure functions (no exec pins)
  | 'concat' | 'split' | 'join' | 'format' | 'string_template' | 'uppercase' | 'lowercase' | 'trim' | 'substring' | 'length'
  | 'is_empty_string' | 'contains' | 'replace'
  // Control - if/loop/while have exec, logic gates are pure
  | 'if' | 'switch' | 'loop' | 'loop_limit' | 'while' | 'sequence' | 'parallel' | 'compare' | 'not' | 'and' | 'or' | 'coalesce'
  | 'for'
  // Data - Pure functions (no exec pins)
  | 'get' | 'set' | 'merge' | 'make_array' | 'array_map' | 'array_filter' | 'array_concat' | 'array_length' | 'array_append' | 'array_dedup'
  | 'make_object'
  | 'edit_json_schema'
  | 'get_element'
  | 'get_random_element'
  | 'make_context' | 'make_meta' | 'make_scratchpad'
  | 'add_message'
  | 'has_tools'
  | 'get_context'
  | 'get_var' | 'get_vars' | 'set_var' | 'set_vars' | 'add_to_list' | 'set_var_property'
  | 'parse_json' | 'stringify_json' | 'format_tool_results' | 'agent_trace_report' | 'break_object' | 'reroute' | 'system_datetime'
  | 'provider_catalog' | 'provider_models'
  // Backward-compat: deprecated
  | 'model_catalog'
  // Literals - Pure value nodes (no exec pins, no inputs)
  | 'literal_string' | 'literal_number' | 'literal_boolean' | 'literal_json' | 'literal_array'
  | 'tool_parameters'
  | 'json_schema'
  // Mail and publish (deterministic, no model; runtime mail.* / publish.event effects)
  | 'mail_search' | 'mail_get' | 'mail_mark' | 'mail_label' | 'mail_move' | 'mail_delete' | 'mail_send'
  | 'mail_reply' | 'mail_forward' | 'mail_attachment' | 'publish_event'
  // Effects - Side-effect nodes (require execution pins)
  | 'ask_user'
  | 'answer_user'
  | 'llm_call'
  | 'decide'
  | 'model_residency'
  | 'generate_image'
  | 'edit_image'
  | 'image_to_image'
  | 'upscale_image'
  | 'generate_video'
  | 'text_to_video'
  | 'image_to_video'
  | 'generate_voice'
  | 'generate_music'
  | 'transcribe_audio'
  | 'listen_voice'
  | 'wait_until'
  | 'wait_event'
  | 'emit_event'
  | 'read_file'
  | 'write_file'
  | 'read_pdf'
  | 'write_pdf'
  | 'write_docx'
  | 'write_chart'
  // Deterministic camera nodes (fixed-verb tool_invoke: no agent, no approval;
  // the tool verb is baked into the node type at compile time, never a pin)
  | 'camera_open'
  | 'camera_capture_photo'
  | 'camera_capture_video'
  | 'camera_analyze_media'
  | 'camera_close'
  // Entity mind nodes (first-class MEMORY_*/DIARY_* effects; handlers exist
  // only on a stamped ENTITY runtime — the channel carries authorship)
  | 'memory_recall'
  | 'memory_commit'
  | 'memory_form'
  | 'memory_adjust'
  | 'memory_appraise'
  | 'diary_write'
  | 'diary_read'
  | 'memory_consolidate'
  | 'memory_probe'
  | 'life_query'
  | 'memory_tend'
  | 'entity_tools_query'
  | 'entity_tools_execute'
  | 'read_artifact'
  | 'list_folder_files'
  | 'import_workspace_file'
  | 'export_artifact'
  | 'memory_note'
  | 'memory_query'
  | 'memory_tag'
  | 'memory_compact'
  | 'memory_rehydrate'
  | 'memory_kg_assert'
  | 'memory_kg_query'
  | 'memory_kg_resolve'
  | 'memact_compose'
  | 'tool_calls'
  | 'call_tool'
  | 'tools_allowlist'
  | 'bool_var'
  | 'var_decl';

export const ENTRY_NODE_TYPES: NodeType[] = [
  'on_flow_start',
  'on_user_request',
  'on_agent_message',
  'on_schedule',
  'on_event',
];

export function isEntryNodeType(nodeType: NodeType): boolean {
  return ENTRY_NODE_TYPES.includes(nodeType);
}

// Node data stored in React Flow nodes
export interface FlowNodeData {
  nodeType: NodeType;
  label: string;
  icon: string;
  headerColor: string;
  inputs: Pin[];
  outputs: Pin[];
  /**
   * Render-only connection drag feedback injected by the canvas.
   * This is not part of the persisted VisualFlow JSON.
   */
  connectionPreview?: ConnectionPreviewState;
  /**
   * Blueprint-style default values for *unconnected* input pins.
   * Keys are pin ids; values are JSON-serializable (persisted in the flow JSON).
   */
  pinDefaults?: Record<string, JsonValue>;
  /**
   * Inline pin expressions (tier 1, 2026-07-25): small sandboxed Python
   * expressions evaluated at input resolution on the consuming node. The
   * expression may read `vars.*` (run vars, read-only) and `value` (the
   * pin's wire value if wired, else its pin default). Stored in its OWN
   * field — deliberately never inside pinDefaults — so pre-expression
   * runtimes skew SAFE: an unread key means the pin falls back to its
   * default (falsy conditions keep loops bounded) instead of a truthy
   * expression-dict spinning a while loop (the fail-dangerous encoding the
   * design verdict rejected).
   */
  pinExpressions?: Record<string, string>;
  /**
   * Stable route order for nodes with multiple incoming execution edges.
   * The editor derives this from exec-in wires on save; the runtime lowers it
   * into internal join/path-mux nodes.
   */
  entryRoutes?: { key: string; sourceNodeId: string; sourceHandle: string; label?: string }[];
  /**
   * Optional per-entry data overrides for multi-entry nodes.
   * Shape: input pin id -> route key -> source pin ref.
   */
  inputRouteOverrides?: Record<string, Record<string, { sourceNodeId: string; sourceHandle: string }>>;
  // Node-specific config
  code?: string;           // For code nodes
  codeBody?: string;       // For code nodes (body-only editor)
  functionName?: string;   // For code nodes
  inputKey?: string;       // Input key mapping
  outputKey?: string;      // Output key mapping
  agentConfig?: {          // For agent nodes
    provider?: string;
    model?: string;
    temperature?: number;  // Sampling temperature (0 = deterministic)
    seed?: number;         // Seed for deterministic outputs (-1 = random/unset)
    thinking?: string;     // Reasoning/thinking control for models that support it
    speculation?: SpeculationValue; // Absent inherits; false explicitly disables MTP.
    max_iterations?: number; // Safety cap for agent loop iterations
    tools?: string[];      // Allowlisted tool names (0..N)
    include_context?: boolean; // When true, include run context/messages as history (Recall into context)
    outputSchema?: {       // Optional structured output schema
      enabled?: boolean;
      mode?: 'fields' | 'json';
      jsonSchema?: Record<string, any>; // JSON Schema object (subset)
    };
  };
  subflowId?: string;      // For subflow nodes
  // Event node configuration
  eventConfig?: {
    // For on_event
    name?: string;
    scope?: 'session' | 'workflow' | 'run' | 'global';
    channel?: string;        // For on_agent_message: channel to listen to
    agentFilter?: string;    // For on_agent_message: specific agent to listen to
    // For on_schedule: an interval `<number><ms|s|m|h|d>` (e.g. '15s', '5m', '2h',
    // '1d') or an ISO 8601 timestamp. The runtime rejects anything else,
    // including cron expressions. The wait runs inside an already-started run;
    // recurring runs of a flow are automations (see `automation_defaults`).
    schedule?: string;
    recurrent?: boolean;     // For on_schedule: re-arm after firing
    description?: string;    // Description of what triggers this event
  };
  // Literal node value
  literalValue?: JsonValue;

  // Tool Parameters node configuration
  toolParametersConfig?: {
    tool?: string; // tool name
  };
  // Break Object node configuration
  breakConfig?: {
    selectedPaths?: string[];
  };
  /** Operator nodes only: drawn as a small round node (operator sign, pins, wires); a double click toggles it. */
  /**
   * If/Else only, display only: draw False above True (the runtime ignores it).
   * Lets the branch whose wire goes up sit on top, so wires cross less.
   */
  branchesSwapped?: boolean;
  collapsed?: boolean;
  // Concat node configuration
  concatConfig?: {
    separator?: string; // Default: " "
  };
  // Switch node configuration
  switchConfig?: {
    cases?: { id: string; value: string }[];
  };
  // Effect node configuration
  effectConfig?: {
    channels?: string[];   // For publish_event (Notify me "Where"): tray | watch | phone | email; absent = every channel
    recipient?: string;    // For publish_event (Notify me "Who"): "me" (absent = me)
    provider?: string;     // For llm_call
    model?: string;        // For llm_call
    operation?: string;    // For model_residency: list_loaded, load, unload
    task?: string;         // For model_residency: text_generation, image_generation, image_to_image, image_upscale, text_to_video, image_to_video, tts, stt, music_generation
    runtime_id?: string;   // For model_residency unload
    base_url?: string;     // For model_residency disambiguation/remote provider override
    timeout_s?: number;    // For model_residency load/unload control calls
    provider_api_key?: string; // For model_residency provider-scoped control calls
    options?: Record<string, any>; // Legacy/advanced model_residency provider-specific options
    pin?: boolean;         // Legacy hidden model_residency input
    required?: boolean;    // Legacy hidden model_residency input
    runtime_provider?: string; // Advanced: runtime LLM provider override for generated media orchestration
    runtime_model?: string;    // Advanced: runtime LLM model override for generated media orchestration
    temperature?: number;  // For llm_call
    seed?: number;         // For llm_call (-1 = random/unset)
    thinking?: string;     // For llm_call reasoning/thinking control
    speculation?: SpeculationValue;
    tools?: string[];      // For llm_call (tool allowlist; resolved to ToolSpecs at execution)
    include_context?: boolean; // For llm_call: include run context/messages as history (Recall into context)
    image_provider?: string; // For generated image backend/catalog selection
    image_model?: string;    // For generated image backend/catalog selection
    image_artifact?: any;    // For image edit source artifact
    source_image?: any;      // For image edit/source-image alias
    mask_artifact?: any;     // For optional image edit mask artifact
    scale?: string;       // For image upscale, for example 2x
    resolution?: number | string; // For image upscale target resolution, for example 2048 or 2x
    softness?: number;     // For image upscale softness control
    quantize?: number;     // For image upscale backend quantization hint
    vae_tiling?: boolean;  // For image upscale tiled VAE decode
    video_provider?: string; // For generated video backend/catalog selection
    video_model?: string;    // For generated video backend/catalog selection
    tts_provider?: string;   // For generated voice backend/catalog selection
    tts_model?: string;      // For generated voice backend/catalog selection
    stt_provider?: string;   // For audio transcription backend/catalog selection
    stt_model?: string;      // For audio transcription backend/catalog selection
    music_provider?: string; // For generated music backend/catalog selection
    music_model?: string;    // For generated music backend/catalog selection
    format?: string;       // For generated media nodes
    size?: string;         // Legacy OpenAI-compatible image size selector; Flow UI uses width/height.
    width?: number;        // For generated image
    height?: number;       // For generated image
    frames?: number;       // For generated video
    fps?: number;          // For generated video
    negative_prompt?: string; // For generated image
    steps?: number;        // For generated image/video
    guidance_scale?: number; // For generated image/video
    strength?: number;     // For image edit / image-to-image / image-to-video
    quality?: string;      // For generated image
    style?: string;        // For generated image
    voice?: string;        // For generated voice
    profile?: string;      // For generated voice
    quality_preset?: string; // For generated voice quality preset
    speed?: number;        // For generated voice
    instructions?: string; // For generated voice
    lyrics?: string;       // For generated music
    duration_s?: number;   // For generated music
    num_inference_steps?: number; // For generated music
    instrumental?: boolean; // For generated music
    enhance_prompt?: boolean; // For generated music
    structure_prompt?: boolean; // For generated music
    auto_lyrics?: boolean; // For generated music
    text_planner_mode?: string; // For generated music
    vocal_language?: string; // For generated music
    sample_rate?: number;  // For generated music
    bpm?: number;          // For generated music
    keyscale?: string;     // For generated music
    timesignature?: string; // For generated music
    composition_plan?: any; // For generated music
    positive_styles?: string[]; // For generated music
    negative_styles?: string[]; // For generated music
    planning?: boolean;    // For generated music
    extra?: Record<string, any>; // Provider-specific media options
    language?: string;     // For audio transcription/listen
    wait_key?: string;     // For listen_voice
    max_duration_s?: number; // For listen_voice
    allowFreeText?: boolean; // For ask_user
    question?: { importance: 'essential' | 'clarification'; timeout_s?: number; fallback?: string }; // Optional ask_user conversation policy
    durationType?: 'seconds' | 'minutes' | 'hours' | 'timestamp'; // For wait_until
    allowed_tools?: string[]; // For tool_calls (tool name allowlist; empty => allow none)
    // For emit_event
    name?: string;
    scope?: 'session' | 'workflow' | 'run' | 'global';
    sessionId?: string; // Optional target session id when not connected via pin
    // For memory_note
    keep_in_context?: boolean; // When true, store the note AND rehydrate it into context.messages (as a synthetic system message).
    // For subflow
    inherit_context?: boolean; // When true, seed the child run's context.messages from the parent run's active context view.
  };

  // Model Catalog node configuration
  modelCatalogConfig?: {
    // Optional allowlists to restrict the catalog; when empty/undefined, everything is allowed.
    allowedProviders?: string[];
    allowedModels?: string[]; // Supports either "provider/model" ids or raw model names.
    // Selection of an active pair (used to output `provider` + `model`).
    index?: number; // Default: 0
  };

  providerModelsConfig?: {
    provider?: string;
    capabilityRoute?: string;
    allowedModels?: string[];
  };
}

// Visual flow definition
/**
 * A named flow-level helper function (tier 2 of the expression redesign,
 * 2026-07-26). `code` is the full `def name(...): ...` source; it compiles
 * runtime-side into the SAME RestrictedPython sandbox as code-node bodies,
 * and pin expressions call it by name (`build_again(vars.state, 3)`).
 * `kind` is a display tag (checker / shaper / parser / composer); it carries
 * no runtime meaning.
 */
export interface FlowFunction {
  name: string;
  code: string;
  kind?: string;
  description?: string;
}

export interface VisualFlow {
  id: string;
  name: string;
  description?: string;
	  /**
	   * Optional interface markers for host contracts.
	   * Example: ["abstractcode.agent.v1"] to indicate this workflow can be run as a RunnableFlow in chat-like clients.
	   */
	  interfaces?: string[];
  nodes: VisualNode[];
  edges: VisualEdge[];
  entryNode?: string;
  /**
   * Flow-level named helper functions callable from pin expressions.
   * Skew-safe: older runtimes never read this field (and never read
   * pinExpressions either, so calling pins fall back to their defaults).
   */
  functions?: FlowFunction[];
  /**
   * Defaults for automations created from this flow (Automations v1). The
   * gateway publishes the object as
   * `manifest.metadata.automation_defaults[<flow id>]`. Authoring data only:
   * no binding id, credentials or instantiated ids (those are server-owned).
   * Shape and validation: `utils/triggerBindings.ts`.
   */
  automation_defaults?: AutomationDefaults;
  created_at?: string;
  updated_at?: string;
}

/** One trigger binding draft: a `TriggerBinding` without the server-minted `binding_id`. */
export interface AutomationTriggerDefaults {
  source_id: string;
  source_version: number;
  config: Record<string, JsonValue>;
  /**
   * The trigger connection the automation listens to (sources with
   * `needs_connection`; root backlog 1047): one of the author's connections,
   * created on the gateway console's Triggers page. Absent for other sources.
   */
  connection_id?: string;
}

export type AutomationContextMode = 'independent' | 'growing';

/** `VisualFlow.automation_defaults` (contract C6, `schema_version: 1`). */
export interface AutomationDefaults {
  schema_version: 1;
  title?: string;
  trigger: AutomationTriggerDefaults;
  /**
   * `growing.max_tokens`: how much of the earlier runs a growing automation
   * reads. Absent = the gateway's one central default
   * (`GET /api/gateway/automations/defaults` -> `growing_max_tokens`).
   */
  context: { mode: AutomationContextMode; growing?: { max_tokens: number } };
  input_data: Record<string, JsonValue>;
}

export interface VisualNode {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: FlowNodeData;
}

export interface VisualEdge {
  id: string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
  animated?: boolean;
  /** Authoring data on the wire: `loopLimit` caps how many times a repeating wire is taken (utils/loopBackEdges.ts). */
  data?: { loopLimit?: { max: number } };
}

// Execution events from WebSocket
export interface ExecutionEvent {
  type:
    | 'node_start'
    | 'node_complete'
    | 'flow_start'
    | 'flow_complete'
    | 'flow_error'
    | 'flow_waiting'
    | 'flow_paused'
    | 'flow_resumed'
    | 'flow_cancelled'
    | 'trace_update'
    | 'node_progress'
    | 'subworkflow_update';
  // ISO 8601 UTC timestamp for event emission (host-side observability).
  ts?: string;
  runId?: string;
  threadRunId?: string;
  // Durable ledger step id (when sourced from the gateway ledger stream).
  stepId?: string;
  /**
   * One execution of a node, across the several ledger steps it may write
   * (an Agent: start sub-run, resume, structured-output call; an approved tool
   * call; a retry). Rows in the run window are one per execution
   * (utils/ledgerEvents.ts `executionIdFor`).
   */
  execId?: string;
  nodeId?: string;
  result?: unknown;
  progress?: Record<string, unknown>;
  // subworkflow_update payload
  sub_run_id?: string;
  // trace_update payload (runtime-owned node traces; streamed as deltas)
  steps?: unknown[];
  error?: string;
  meta?: ExecutionMetrics;
  // Waiting payload (for ASK_USER / WAIT_EVENT / subworkflow bubbling)
  prompt?: string;
  choices?: string[];
  allow_free_text?: boolean;
  wait_key?: string;
  reason?: string;
  // Optional deadline (ISO timestamp) carried by deadline-bearing waits
  // (e.g. WAIT_EVENT with an idle timeout — frozen seam spec D3).
  until?: string;
  details?: Record<string, unknown>;
  // Tool-approval resume marker (backlog 0138): set on the node_complete
  // mapped from an APPROVED tool-approval resume record so the timeline can
  // show which tool calls ran with (auto-)approval instead of silently
  // suppressing the resume as bookkeeping. `auto` is true when the resume
  // was issued by the Approve-All auto-approve path.
  approval?: { approved: boolean; auto: boolean };
}

export interface ExecutionMetrics {
  duration_ms?: number;
  input_tokens?: number;
  output_tokens?: number;
  tokens_per_s?: number;
}

// Flow run result
export interface FlowRunResult {
  success: boolean;
  result?: unknown;
  error?: string;
  run_id?: string;
  /** A cancelled run is not a FAILED run — the UI labels it CANCELLED. */
  cancelled?: boolean;
}

// Persisted run summary (for run history UX)
export interface RunSummary {
  run_id: string;
  workflow_id?: string | null;
  status: string;
  current_node?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  parent_run_id?: string | null;
  error?: string | null;
  flow_warnings?: string[] | null;
  wait_reason?: string | null;
  wait_key?: string | null;
  paused?: boolean;
  is_draft?: boolean;
  run_lifecycle?: Record<string, unknown> | null;
  // The automation that started it (an occurrence) and the run's recorded origin (backlog 1038).
  automation_id?: string | null;
  origin?: { kind?: string | null } | null;
  // Present only when the run is waiting for real user input (not pause/subworkflow)
  prompt?: string | null;
  choices?: string[] | null;
  allow_free_text?: boolean | null;
}

export interface RunHistoryResponse {
  run: RunSummary;
  events: ExecutionEvent[];
  traceEvents: ExecutionEvent[];
}

// Provider information from AbstractCore
export interface ProviderInfo {
  name: string;
  display_name: string;
  status: string;
  model_count: number;
  description?: string;
  local_provider?: boolean;
  models?: string[];
}
