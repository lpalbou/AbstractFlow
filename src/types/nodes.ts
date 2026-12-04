/**
 * Node template definitions for the visual editor.
 */

import type { NodeType, FlowNodeData, JsonValue, Pin } from './flow';
import { generatePythonTransformCode, upsertPythonAvailableVariablesComments } from '../utils/codegen';
import { NODE_GATEWAY_CAPABILITIES, type GatewayAuthoringCapability } from '../utils/nodeCapabilities';
import { BREAK_EMAIL_LABEL, breakEmailInputPin, emailFieldPins, emailPin, emailsPin } from '../utils/emailType';
import { DECISION_QUESTION_TYPE_SCHEMA, decisionOutputPins } from '../utils/decisionPins';
import { AGENT_MAX_ITERATIONS_DEFAULT } from '../utils/agentIterationDefaults';

// Node template used in the palette
export interface NodeTemplate {
  type: NodeType;
  icon: string;
  label: string;
  description: string;
  headerColor: string;
  inputs: Pin[];
  outputs: Pin[];
  category: string;
  /**
   * Gateway surface required before this node can execute successfully.
   */
  gatewayCapability?: GatewayAuthoringCapability;
  /**
   * Hide this template from the Node Palette.
   */
  hiddenInPalette?: boolean;
  /**
   * Mark as deprecated; existing flows can still load/run it.
   */
  deprecated?: boolean;
  /**
   * A palette preset of another node type (e.g. "Email fields" is a Break
   * Object on an email): never the canonical template of its type, and the
   * authoring assistant uses it only when it names it.
   */
  preset?: boolean;
  /**
   * Other words the palette search finds this node by (an earlier name such
   * as "On Schedule", a common synonym). Search only; never displayed.
   */
  aliases?: string[];
}

// Node categories
export interface NodeCategory {
  label: string;
  icon: string;
  nodes: NodeTemplate[];
}

// Event/Trigger nodes - Only have execution OUT (entry points for flow)
// Like UE4 Blueprint Event nodes (red title bar, white arrow on right)
const EVENT_NODES: NodeTemplate[] = [
  {
    type: 'on_flow_start',
    icon: '&#x1F3C1;', // Checkered flag
    label: 'On Flow Start',
    description: 'Entry point for a workflow run. Emits exec-out and any configured inputs as outputs. Triggerable: declare the `event` output (Properties > Add trigger event) and a run started by an automation (schedule, feed, email, webhook) receives its CloudEvents envelope there (type, subject, time, data; feeds and webhooks deliver a batch data.count + data.events, schedules data.series), wired to a "Trigger event" Break Object exposing those fields.',
    headerColor: '#C0392B', // Red for events (like UE4)
    inputs: [], // No inputs - this is the entry point
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
    ],
    category: 'events',
  },
  {
    type: 'on_flow_end',
    icon: '&#x23F9;', // Stop button
    label: 'On Flow End',
    description: 'Terminal node. End execution and expose the flow result via upstream data wiring.',
    headerColor: '#C0392B',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
    ],
    outputs: [],
    category: 'events',
  },
  {
    type: 'on_user_request',
    icon: '&#x1F4AC;', // Speech bubble
    label: 'On User Request',
    description: 'Entry point for a run started from a user prompt. Outputs the user message and initial context.',
    headerColor: '#C0392B', // Red for events (like UE4)
    inputs: [], // No inputs - this is the entry point
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'message', label: 'message', type: 'string' },
      { id: 'context', label: 'context', type: 'object' },
    ],
    category: 'events',
  },
  {
    type: 'on_agent_message',
    icon: '&#x1F4E8;', // Incoming envelope
    label: 'On Agent Message',
    description: 'Entry point triggered by an agent-to-agent message (broadcast or direct).',
    headerColor: '#C0392B',
    inputs: [], // No inputs - triggered by external event
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'sender', label: 'sender', type: 'agent' },
      { id: 'message', label: 'message', type: 'string' },
      { id: 'channel', label: 'channel', type: 'string' },
    ],
    category: 'events',
  },
  {
    type: 'system_datetime',
    icon: '&#x1F552;', // Clock
    label: 'System Date/Time',
    description: 'Return current time metadata (ISO string, timezone, UTC offset, locale).',
    headerColor: '#3498DB',
    inputs: [],
    outputs: [
      { id: 'iso', label: 'iso', type: 'string' },
      { id: 'timezone', label: 'timezone', type: 'string' },
      { id: 'utc_offset_minutes', label: 'utc_offset_minutes', type: 'number' },
      { id: 'locale', label: 'locale', type: 'string' },
    ],
    category: 'events',
  },
];

// Waits: nodes that pause a run that is ALREADY running, until a time or a
// named event (Emit Event wakes the runs waiting for one). None of them starts
// a flow: a trigger does (an automation: Automation… in the editor header or
// the Flow Library). Node types are unchanged from when these lived under
// Events (`on_schedule`, `on_event`, `wait_event`, `emit_event`), so every
// saved flow and bundle compiles exactly as before; only the names, the
// palette section and the card badge changed (utils/waitNodes.ts maps the
// earlier default names to the current ones on the card).
const WAIT_NODES: NodeTemplate[] = [
  {
    type: 'wait_until',
    icon: '&#x23F3;', // Hourglass
    label: 'Delay',
    description: 'Pauses this run for a number of seconds, then continues. It does not start the flow (an automation does).',
    headerColor: '#F39C12', // Orange - timing
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'duration', label: 'duration', type: 'number' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
    ],
    category: 'waits',
  },
  {
    type: 'on_schedule',
    icon: '&#x23F0;', // Alarm clock
    label: 'Wait Until',
    description: 'Pauses this run until a time (ISO timestamp) or for an interval (15s, 5m, 2h, 1d; no cron); it does not start the flow (an automation does: Automation… in the editor header or the Flow Library). Its branch runs when the time comes; with recurrent on it waits again after the branch ends (the header reads "Wait Until · every 15s"). Outputs the fire time.',
    headerColor: '#C0392B',
    inputs: [
      // Configuration pins (Blueprint-style): configurable via inline quick access when unconnected.
      { id: 'schedule', label: 'timestamp', type: 'string' },
      { id: 'recurrent', label: 'recurrent', type: 'boolean' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'timestamp', label: 'time', type: 'string' },
    ],
    category: 'waits',
    aliases: ['On Schedule', 'schedule', 'timer', 'interval'],
  },
  {
    type: 'on_event',
    icon: '&#x1F4E3;', // Megaphone
    label: 'Wait for Event',
    description: 'Pauses this run until a named event arrives (an Emit Event in this or another run, or a host sending it); it does not start the flow (an automation does): only a run already waiting receives the event. Its branch then runs with the event and its payload, and it waits again when the branch ends. Name and scope pick the event (an empty name takes any event); Advanced switches it to waiting at a step for an event key, with an optional question, choices and deadline.',
    headerColor: '#C0392B', // Red for events (like UE4)
    inputs: [
      // Configuration pins (Blueprint-style): configurable via inline quick access when unconnected.
      { id: 'scope', label: 'scope', type: 'string' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'event', label: 'event', type: 'object' },
      { id: 'payload', label: 'payload', type: 'any' },
    ],
    category: 'waits',
    aliases: ['On Event', 'Wait Event', 'listen', 'custom event'],
  },
  {
    // The step form of Wait for Event (the runtime's WAIT_EVENT on a raw key).
    // Never offered to new flows on its own: the palette has one Wait for
    // Event (`on_event`) whose Advanced section switches a node to this form;
    // saved `wait_event` nodes load, render as Wait for Event and compile as
    // before.
    type: 'wait_event',
    icon: '&#x1F514;', // Bell
    label: 'Wait for Event',
    description:
      'Pauses this run at this step until the event with this event_key arrives, then continues with event_data; it does not start the flow (an automation does). Optional pins (prompt/choices/allow_free_text) enable a durable “ask + wait” prompt for whoever runs the workflow. Optional `until` (ISO timestamp, normalized to UTC) adds a durable idle deadline: if no event arrives in time the wait resumes with {"timed_out": true} in event_data. Optional `details` (object) rides the ledger wait record so clients can render the park honestly (e.g. {"kind": "visitor_message"} renders a message composer).',
    headerColor: '#C0392B',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'event_key', label: 'event_key', type: 'string' },
      { id: 'prompt', label: 'prompt', type: 'string' },
      { id: 'choices', label: 'choices', type: 'array' },
      { id: 'allow_free_text', label: 'allow_free_text', type: 'boolean' },
      // Pin ids match the runtime effect payload spelling exactly
      // (visualflow_compiler create_wait_event_handler passthrough);
      // friendlier labels would need a template-layer mapping — avoided.
      { id: 'until', label: 'until', type: 'string', description: 'Optional idle deadline (ISO timestamp; runtime-normalized to UTC). Past-deadline resume carries {"timed_out": true}.' },
      { id: 'details', label: 'details', type: 'object', description: 'Optional wait metadata carried into the ledger wait record (e.g. {"kind": "visitor_message"}); lets clients render the park honestly.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'event_data', label: 'event_data', type: 'object' },
    ],
    category: 'waits',
    hiddenInPalette: true,
  },
  {
    type: 'emit_event',
    icon: '&#x1F4E3;', // Megaphone
    label: 'Emit Event',
    description: 'Sends a named event (name and scope, with a payload) that wakes the runs waiting for it in a Wait for Event; it does not start a flow (an automation does). Outputs how many waiting runs received it.',
    headerColor: '#C0392B',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'name', label: 'name', type: 'string' },
      { id: 'scope', label: 'scope', type: 'string' },
      { id: 'payload', label: 'payload', type: 'any' },
      { id: 'session_id', label: 'session_id', type: 'string' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'delivered', label: 'delivered', type: 'number' },
      { id: 'delivered_to', label: 'delivered_to', type: 'array' },
      { id: 'wait_key', label: 'wait_key', type: 'string' },
    ],
    category: 'waits',
  },
];

// Core nodes
const CORE_NODES: NodeTemplate[] = [
  {
    type: 'agent',
    icon: '&#x1F916;', // Robot
    label: 'Agent',
    description: 'Run an agent (ReAct) that can call tools. Outputs response, success, meta, and a runtime scratchpad.',
	    headerColor: '#4488FF',
	    inputs: [
	      { id: 'exec-in', label: '', type: 'execution' },
	      {
	        id: 'use_context',
	        label: 'use_context',
	        type: 'boolean',
	        description:
	          "When true, include this run's active context messages (context.messages) as agent history. If the pin is not connected, the node checkbox is used. Default: false.",
	      },
	      {
	        id: 'context',
	        label: 'context',
	        type: 'object',
	        description:
	          'Optional explicit context object for the agent (e.g. {messages:[...]}). If provided, context.messages overrides the inherited run context messages.',
	      },
	      {
	        id: 'memory',
	        label: 'memory',
	        type: 'memory',
	        description:
	          'Memory configuration object (KG/span/session controls). If set, overrides this node’s recall/ingest behavior; if unset, runtime defaults apply.',
	      },
	      { id: 'provider', label: 'provider', type: 'provider_text', description: 'Text/LLM provider id (e.g. LMStudio). If unset, uses the node’s configured provider.' },
	      { id: 'model', label: 'model', type: 'model', description: 'Text/LLM model id/name. If unset, uses the node’s configured model.' },
	      { id: 'system', label: 'system', type: 'string', description: 'Optional system prompt for this agent instance (high priority instructions).' },
	      { id: 'prompt', label: 'prompt', type: 'string', description: 'User prompt/task string for the agent to solve.' },
	      { id: 'tools', label: 'tools', type: 'tools', description: 'Allowlist of tool names this agent can call (defense-in-depth; runtime still enforces allowlists).' },
	      {
	        id: 'prompt_cache_binding',
	        label: 'prompt_cache_binding',
	        type: 'any',
	        description:
	          'Advanced: durable exact-reuse prompt-cache binding from Gateway blocs. Accepts a binding object or binding_id string; this does not create or load blocs during the run.',
	      },
	      { id: 'max_iterations', label: 'max_iterations', type: 'number', description: 'Maximum internal ReAct iterations (safety cap). Higher values allow more tool-use steps.' },
		      {
		        id: 'max_in_tokens',
		        label: 'max_in_tokens',
		        type: 'number',
		        description:
		          "Optional per-agent input token budget (max_input_tokens). When set, overrides the run's default _limits.max_input_tokens for the agent sub-run.",
		      },
		      {
		        id: 'max_output_tokens',
		        label: 'max_output_tokens',
		        type: 'number',
		        description:
		          'Optional output token cap for the agent sub-run (max_output_tokens). When set, bounds each LLM response the agent generates.',
		      },
		      { id: 'temperature', label: 'temperature', type: 'number', description: 'Sampling temperature (0 = deterministic). If unset, uses the node’s configured temperature.' },
		      { id: 'seed', label: 'seed', type: 'number', description: 'Seed for deterministic sampling (-1 = random/unset). If unset, uses the node’s configured seed.' },
		      { id: 'thinking', label: 'thinking', type: 'string', description: 'Reasoning/thinking control for supported models. If unset, uses the Gateway/runtime default.' },
		      { id: 'speculation', label: 'MTP', type: 'any', description: 'Native MTP request: false disables; {mode: "native_mtp", num_draft_tokens: 2, require_acceleration: true} requests depth. Unset inherits.' },
		      { id: 'resp_schema', label: 'resp_schema', type: 'json_schema', description: 'Optional JSON Schema object (type=object) the final answer must conform to.' },
		    ],
	    outputs: [
	      { id: 'exec-out', label: '', type: 'execution' },
	      {
	        id: 'response',
	        label: 'response',
	        type: 'string',
	        description:
	          'Final response text. When resp_schema is provided, the structured object is also exposed on data.',
	      },
	      {
	        id: 'data',
	        label: 'data',
	        type: 'object',
	        description:
	          'Structured response object matching resp_schema. Visible by default when a response schema is configured.',
	      },
	      {
	        id: 'success',
	        label: 'success',
	        type: 'boolean',
        description: 'True if the Agent node completed successfully.',
      },
      {
        id: 'meta',
        label: 'meta',
        type: 'object',
        description:
          'Host-facing meta envelope (schema=abstractcode.agent.v1.meta). Includes provider/model and lightweight execution metadata.',
      },
      {
        id: 'scratchpad',
        label: 'scratchpad',
        type: 'object',
        description:
          'Runtime-owned execution trace/scratchpad for observability (LLM/tool steps, timings). Includes best-effort tool_calls/tool_results extracted post-run.',
      },
    ],
    category: 'core',
  },
  {
    type: 'subflow',
    icon: '&#x1F4E6;', // Package
    label: 'Subflow',
    description: 'Run another saved workflow (subflow) and return its output object.',
    headerColor: '#00CCCC',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      {
        id: 'inherit_context',
        label: 'inherit_context',
        type: 'boolean',
        description:
          "When true, seed the child run's context.messages from the parent's active context messages. If the pin is not connected, the node checkbox is used. Default: false.",
      },
      { id: 'input', label: 'input', type: 'object' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'output', label: 'output', type: 'object' },
      {
        id: 'child_output',
        label: 'child_output',
        type: 'object',
        description:
          'RUNTIME-PROVIDED child metadata: null while the child run is healthy; {success: false, error} when the child run dies. Wire it to fold child death honestly instead of reading a silent empty output.',
      },
    ],
    category: 'core',
  },
  {
    type: 'llm_call',
    icon: '&#x1F4AD;', // Thought bubble
    label: 'LLM Call',
    description: 'Single LLM call (no autonomous loop). Can optionally request tool calls via the tools allowlist.',
	    headerColor: '#3498DB', // Blue - AI
	    inputs: [
	      { id: 'exec-in', label: '', type: 'execution' },
	      {
	        id: 'use_context',
	        label: 'use_context',
	        type: 'boolean',
	        description:
	          "When true, include this run's active context messages (context.messages) in the LLM request. If the pin is not connected, the node checkbox is used. Default: false.",
	      },
	      {
	        id: 'context',
	        label: 'context',
	        type: 'object',
	        description:
	          'Optional explicit context object for this call (e.g. {messages:[...]}). If provided, context.messages overrides inherited run context messages.',
	      },
	      {
	        id: 'memory',
	        label: 'memory',
	        type: 'memory',
	        description:
	          'Memory configuration object (KG/span/session controls). If set, overrides this call’s recall behavior; if unset, runtime defaults apply.',
	      },
	      { id: 'provider', label: 'provider', type: 'provider_text', description: 'Text/LLM provider id (e.g. LMStudio). If unset, uses the node’s configured provider.' },
	      { id: 'model', label: 'model', type: 'model', description: 'Text/LLM model id/name. If unset, uses the node’s configured model.' },
	      { id: 'system', label: 'system', type: 'string', description: 'Optional system prompt for this single call.' },
	      { id: 'prompt', label: 'prompt', type: 'string', description: 'User prompt/content for this single call.' },
	      { id: 'tools', label: 'tools', type: 'tools', description: 'Allowlist of tools exposed to the model as ToolSpecs (model may request tool calls; execution is done via a Tool Calls node).' },
	      {
	        id: 'prompt_cache_binding',
	        label: 'prompt_cache_binding',
	        type: 'any',
	        description:
	          'Advanced: durable exact-reuse prompt-cache binding from Gateway blocs. Accepts a binding object or binding_id string; this does not create or load blocs during the run.',
	      },
		      {
		        id: 'max_in_tokens',
		        label: 'max_in_tokens',
		        type: 'number',
		        description:
		          "Optional per-call input token budget (max_input_tokens). When set, overrides the run's default _limits.max_input_tokens for this call.",
		      },
		      {
		        id: 'max_output_tokens',
		        label: 'max_output_tokens',
		        type: 'number',
		        description:
		          'Optional output token cap for this call (max_output_tokens). When set, bounds the assistant response length.',
		      },
		      { id: 'temperature', label: 'temperature', type: 'number', description: 'Sampling temperature (0 = deterministic). If unset, uses the node’s configured temperature.' },
		      { id: 'seed', label: 'seed', type: 'number', description: 'Seed for deterministic sampling (-1 = random/unset). If unset, uses the node’s configured seed.' },
		      { id: 'thinking', label: 'thinking', type: 'string', description: 'Reasoning/thinking control for supported models. If unset, uses the Gateway/runtime default.' },
		      { id: 'speculation', label: 'MTP', type: 'any', description: 'Native MTP request: false disables; {mode: "native_mtp", num_draft_tokens: 2, require_acceleration: true} requests depth. Unset inherits.' },
		      { id: 'resp_schema', label: 'resp_schema', type: 'json_schema', description: 'Optional JSON Schema object (type=object) the assistant content must conform to.' },
		    ],
	    outputs: [
	      { id: 'exec-out', label: '', type: 'execution' },
	      { id: 'response', label: 'response', type: 'string', description: 'Assistant text content (best-effort). For tool calls, content may be empty.' },
	      {
	        id: 'data',
	        label: 'data',
	        type: 'object',
	        description:
	          'Structured assistant output object matching resp_schema. Visible by default when a response schema is configured.',
	      },
	      { id: 'success', label: 'success', type: 'boolean', description: 'True if the LLM call completed successfully.' },
      {
        id: 'meta',
        label: 'meta',
        type: 'object',
        description:
          'Host-facing meta envelope (schema=abstractflow.llm_call.v1.meta). Includes provider/model, usage, trace ids, and lightweight execution metadata.',
      },
      {
        id: 'tool_calls',
        label: 'tool_calls',
        type: 'array',
        description:
          'Normalized tool call requests. This pin exists to make wiring into Tool Calls / Emit Event nodes simpler.',
      },
    ],
    category: 'core',
  },
  {
    type: 'decide',
    icon: '&#x2696;', // Balance scale
    label: 'Decision',
    description:
      'One question about one text, answered in a single pass by a decision model: a choice among options, a yes/no probability (noul), or a score on ordered levels. The typed output pins follow the question type.',
    headerColor: '#3498DB', // Blue - AI
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.decide,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'state', label: 'state', type: 'string', description: 'The document / text the question is about.' },
      { id: 'question', label: 'question', type: 'string', description: 'The instructions ("Which team should handle this?").' },
      {
        id: 'question_type',
        label: 'question_type',
        type: 'string',
        description: 'choice | noul (yes/no probability) | score. Default: choice. Changing it rewrites the typed output pins.',
        schema: DECISION_QUESTION_TYPE_SCHEMA,
      },
      {
        id: 'options',
        label: 'options',
        type: 'array',
        description: 'Choice only: the option names, typed as "returns, shipping, billing" on the card (or a {name: description} object from the panel). At least one.',
        schema: { type: 'array', items: { type: 'string' } },
      },
      {
        id: 'levels',
        label: 'levels',
        type: 'array',
        description: 'Score only: the ordered level labels, lowest first, typed as "Calm, Frustrated, Very angry". At least two.',
        schema: { type: 'array', items: { type: 'string' } },
      },
      {
        id: 'provider',
        label: 'provider',
        type: 'provider',
        description:
          'Optional decision provider (one with a model on the output.decision route: mlx, huggingface, typesafe…). Empty: the provider of a provider/model handle in `model`, else the Gateway default.',
      },
      {
        id: 'model',
        label: 'model',
        type: 'model',
        description:
          'Optional decision model: a bare id with `provider` set (jaredpalmer/kev-4b), or a provider/model handle on its own (mlx/jaredpalmer/kev-4b, huggingface/ggml-org/Kev-4B-GGUF:Q4_K_M, typesafe/jev-latest). Empty: the Gateway output.decision default.',
      },
      {
        id: 'truncate',
        label: 'truncate',
        type: 'boolean',
        description: 'Read only the first 65,536 tokens of an over-long state instead of failing.',
      },
      {
        id: 'questions',
        label: 'questions',
        type: 'object',
        description:
          'Advanced: several named questions {name: {type, instructions, criteria}}. When wired or non-empty it REPLACES the single question; every answer lands in `answers`.',
      },
    ],
    outputs: decisionOutputPins('choice'),
    category: 'core',
  },
  {
    type: 'model_residency',
    icon: '&#x25EB;',
    label: 'Model Residency',
    description: 'Gateway/Runtime model residency controls for listing, loading, and unloading resident models.',
    headerColor: '#14B8A6',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.model_residency,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'operation', label: 'operation', type: 'string', description: 'list_loaded, load, or unload.' },
      { id: 'task', label: 'task', type: 'string', description: 'text_generation, image_generation, image_to_image, image_upscale, text_to_video, image_to_video, tts, stt, or music_generation.' },
      { id: 'provider', label: 'provider', type: 'provider', description: 'Provider/backend id to load or filter.' },
      { id: 'model', label: 'model', type: 'model', description: 'Model id to load or filter.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'success', label: 'success', type: 'boolean' },
      { id: 'affected_models', label: 'affected_models', type: 'array' },
      { id: 'models', label: 'models', type: 'array' },
      { id: 'error', label: 'error', type: 'string' },
      { id: 'warnings', label: 'warnings', type: 'array' },
      { id: 'result', label: 'result', type: 'object' },
    ],
    category: 'core',
  },
  {
    type: 'generate_image',
    icon: '&#x1F5BC;',
    label: 'Generate Image',
    description: 'Generate an image through Gateway vision capability and return an artifact reference.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.generate_image,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string', description: 'Image prompt.' },
      { id: 'image_provider', label: 'provider', type: 'provider_image', description: 'Optional image provider/backend.' },
      { id: 'image_model', label: 'model', type: 'model', description: 'Optional image model id for the selected image provider.' },
      { id: 'width', label: 'width', type: 'number' },
      { id: 'height', label: 'height', type: 'number' },
      { id: 'format', label: 'format', type: 'string', description: 'png, jpg, or webp.' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'steps', label: 'steps', type: 'number' },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'guidance_2', label: 'guidance_2', type: 'number', description: 'Optional second-stage guidance for models that expose it.' },
      { id: 'count', label: 'count', type: 'number', description: 'Optional number of images to generate in one call.' },
      { id: 'seeds', label: 'seeds', type: 'array', description: 'Optional explicit batch seeds. When provided, their length defines the batch size unless count is also set.' },
      { id: 'lora_adapters', label: 'lora_adapters', type: 'array', description: 'Optional ordered LoRA adapter stack for compatible image models.' },
      { id: 'negative_prompt', label: 'negative', type: 'string' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'image_artifact', label: 'image_artifact', type: 'artifact_image', description: 'Artifact ref for the generated image.' },
      { id: 'image_artifacts', label: 'image_artifacts', type: 'artifacts_image', description: 'Ordered artifact refs for batched image generation.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'edit_image',
    icon: '&#x1F58C;',
    label: 'Edit Image',
    description: 'Edit or transform an input image through Gateway image editing and return an image artifact.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.edit_image,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string', description: 'Instruction for the image edit.' },
      { id: 'image_artifact', label: 'image_artifact', type: 'artifact_image', description: 'Source image artifact ref. Wire from Generate Image, or use an uploaded/selected artifact.' },
      { id: 'mask_artifact', label: 'mask_artifact', type: 'artifact_image', description: 'Optional mask artifact ref.' },
      { id: 'image_provider', label: 'provider', type: 'provider_image', description: 'Optional image edit provider/backend.' },
      { id: 'image_model', label: 'model', type: 'model', description: 'Optional image edit model id for the selected provider.' },
      { id: 'format', label: 'format', type: 'string', description: 'png, jpg, or webp.' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'steps', label: 'steps', type: 'number' },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'guidance_2', label: 'guidance_2', type: 'number', description: 'Optional second-stage guidance for models that expose it.' },
      { id: 'count', label: 'count', type: 'number', description: 'Optional number of edited images to generate in one call.' },
      { id: 'seeds', label: 'seeds', type: 'array', description: 'Optional explicit batch seeds. When provided, their length defines the batch size unless count is also set.' },
      { id: 'lora_adapters', label: 'lora_adapters', type: 'array', description: 'Optional ordered LoRA adapter stack for compatible image-edit models.' },
      { id: 'strength', label: 'strength', type: 'number', description: 'Optional edit strength for image-to-image backends.' },
      { id: 'negative_prompt', label: 'negative', type: 'string' },
      { id: 'extra', label: 'extra', type: 'object', description: 'Optional provider-specific image edit options.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'image_artifact', label: 'image_artifact', type: 'artifact_image', description: 'Artifact ref for the edited image.' },
      { id: 'image_artifacts', label: 'image_artifacts', type: 'artifacts_image', description: 'Ordered artifact refs for batched image editing.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'image_to_image',
    icon: '&#x1F58C;',
    label: 'Image To Image',
    description: 'Compatibility alias for Edit Image.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.image_to_image,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string' },
      { id: 'source_image', label: 'source_image', type: 'artifact_image' },
      { id: 'image_provider', label: 'provider', type: 'provider_image' },
      { id: 'image_model', label: 'model', type: 'model' },
      { id: 'strength', label: 'strength', type: 'number' },
      { id: 'format', label: 'format', type: 'string' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'steps', label: 'steps', type: 'number' },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'guidance_2', label: 'guidance_2', type: 'number', description: 'Optional second-stage guidance for models that expose it.' },
      { id: 'count', label: 'count', type: 'number', description: 'Optional number of edited images to generate in one call.' },
      { id: 'seeds', label: 'seeds', type: 'array', description: 'Optional explicit batch seeds. When provided, their length defines the batch size unless count is also set.' },
      { id: 'lora_adapters', label: 'lora_adapters', type: 'array', description: 'Optional ordered LoRA adapter stack for compatible image-edit models.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'image_artifact', label: 'image_artifact', type: 'artifact_image' },
      { id: 'image_artifacts', label: 'image_artifacts', type: 'artifacts_image', description: 'Ordered artifact refs for batched image editing.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
    hiddenInPalette: true,
  },
  {
    type: 'upscale_image',
    icon: '&#x1F50D;',
    label: 'Restore / Upscale Image',
    description: 'Restore or upscale an input image through Gateway image upscaling and return an image artifact.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.upscale_image,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'image_artifact', label: 'image_artifact', type: 'artifact_image', description: 'Source image artifact ref. Wire from an image node, or use an uploaded/selected artifact.' },
      { id: 'image_provider', label: 'provider', type: 'provider_image', description: 'Optional image upscaler provider/backend.' },
      { id: 'image_model', label: 'model', type: 'model', description: 'Optional image upscaler model id for the selected provider.' },
      { id: 'scale', label: 'scale', type: 'string', description: 'Upscale factor such as 2x.' },
      { id: 'resolution', label: 'resolution', type: 'string', description: 'Target shortest edge in pixels or scale factor such as 2x.' },
      { id: 'softness', label: 'softness', type: 'number', description: 'Optional restoration softness in [0.0, 1.0].' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'quantize', label: 'quantize', type: 'number', description: 'Optional backend quantization hint.' },
      { id: 'vae_tiling', label: 'vae_tiling', type: 'boolean', description: 'Force tiled VAE encode/decode when true, explicitly disable it when false, or leave unset for the MLX-Gen SeedVR2 runtime policy.' },
      { id: 'format', label: 'format', type: 'string', description: 'png, jpg, or webp.' },
      { id: 'extra', label: 'extra', type: 'object', description: 'Optional provider-specific image upscaler options.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'image_artifact', label: 'image_artifact', type: 'artifact_image', description: 'Artifact ref for the upscaled image.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'generate_video',
    icon: '&#x1F3AC;',
    label: 'Generate Video',
    description: 'Generate a video through Gateway vision capability and return a video artifact.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.generate_video,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string', description: 'Video prompt.' },
      { id: 'video_provider', label: 'provider', type: 'provider_video', description: 'Optional video provider/backend.' },
      { id: 'video_model', label: 'model', type: 'model', description: 'Optional video model id for the selected video provider.' },
      { id: 'width', label: 'width', type: 'number' },
      { id: 'height', label: 'height', type: 'number' },
      { id: 'frames', label: 'frames', type: 'number' },
      { id: 'fps', label: 'fps', type: 'number' },
      { id: 'format', label: 'format', type: 'string', description: 'mp4, mov, or gif.' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'steps', label: 'steps', type: 'number' },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'guidance_2', label: 'guidance_2', type: 'number', description: 'Optional second-stage guidance for dual-transformer video models.' },
      { id: 'count', label: 'count', type: 'number', description: 'Optional number of videos to generate in one call.' },
      { id: 'seeds', label: 'seeds', type: 'array', description: 'Optional explicit batch seeds. When provided, their length defines the batch size unless count is also set.' },
      { id: 'flow_shift', label: 'flow_shift', type: 'number', description: 'Optional flow-shift control for compatible video models.' },
      { id: 'lora_adapters', label: 'lora_adapters', type: 'array', description: 'Optional ordered LoRA adapter stack for compatible video models.' },
      { id: 'negative_prompt', label: 'negative', type: 'string' },
      { id: 'extra', label: 'extra', type: 'object', description: 'Optional provider-specific video-generation options.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'video_artifact', label: 'video_artifact', type: 'artifact_video', description: 'Artifact ref for the generated video.' },
      { id: 'video_artifacts', label: 'video_artifacts', type: 'artifacts_video', description: 'Ordered artifact refs for batched video generation.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'text_to_video',
    icon: '&#x1F3AC;',
    label: 'Text To Video',
    description: 'Compatibility alias for Generate Video.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.text_to_video,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string' },
      { id: 'video_provider', label: 'provider', type: 'provider_video' },
      { id: 'video_model', label: 'model', type: 'model' },
      { id: 'frames', label: 'frames', type: 'number' },
      { id: 'fps', label: 'fps', type: 'number' },
      { id: 'format', label: 'format', type: 'string' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'steps', label: 'steps', type: 'number' },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'guidance_2', label: 'guidance_2', type: 'number', description: 'Optional second-stage guidance for dual-transformer video models.' },
      { id: 'count', label: 'count', type: 'number', description: 'Optional number of videos to generate in one call.' },
      { id: 'seeds', label: 'seeds', type: 'array', description: 'Optional explicit batch seeds. When provided, their length defines the batch size unless count is also set.' },
      { id: 'flow_shift', label: 'flow_shift', type: 'number', description: 'Optional flow-shift control for compatible video models.' },
      { id: 'lora_adapters', label: 'lora_adapters', type: 'array', description: 'Optional ordered LoRA adapter stack for compatible video models.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'video_artifact', label: 'video_artifact', type: 'artifact_video' },
      { id: 'video_artifacts', label: 'video_artifacts', type: 'artifacts_video', description: 'Ordered artifact refs for batched video generation.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
    hiddenInPalette: true,
  },
  {
    type: 'image_to_video',
    icon: '&#x1F39E;',
    label: 'Image To Video',
    description: 'Animate an input image through Gateway image-to-video capability and return a video artifact.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.image_to_video,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string', description: 'Instruction for the image-to-video generation.' },
      { id: 'source_image', label: 'source_image', type: 'artifact_image', description: 'Source image artifact ref.' },
      { id: 'video_provider', label: 'provider', type: 'provider_video', description: 'Optional image-to-video provider/backend.' },
      { id: 'video_model', label: 'model', type: 'model', description: 'Optional image-to-video model id for the selected provider.' },
      { id: 'width', label: 'width', type: 'number' },
      { id: 'height', label: 'height', type: 'number' },
      { id: 'frames', label: 'frames', type: 'number' },
      { id: 'fps', label: 'fps', type: 'number' },
      { id: 'format', label: 'format', type: 'string', description: 'mp4, mov, or gif.' },
      { id: 'seed', label: 'seed', type: 'number' },
      { id: 'steps', label: 'steps', type: 'number' },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'guidance_2', label: 'guidance_2', type: 'number', description: 'Optional second-stage guidance for dual-transformer video models.' },
      { id: 'count', label: 'count', type: 'number', description: 'Optional number of videos to generate in one call.' },
      { id: 'seeds', label: 'seeds', type: 'array', description: 'Optional explicit batch seeds. When provided, their length defines the batch size unless count is also set.' },
      { id: 'flow_shift', label: 'flow_shift', type: 'number', description: 'Optional flow-shift control for compatible video models.' },
      { id: 'lora_adapters', label: 'lora_adapters', type: 'array', description: 'Optional ordered LoRA adapter stack for compatible video models.' },
      { id: 'strength', label: 'strength', type: 'number', description: 'Optional conditioning strength for image-to-video backends.' },
      { id: 'negative_prompt', label: 'negative', type: 'string' },
      { id: 'extra', label: 'extra', type: 'object', description: 'Optional provider-specific image-to-video options.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'video_artifact', label: 'video_artifact', type: 'artifact_video', description: 'Artifact ref for the generated video.' },
      { id: 'video_artifacts', label: 'video_artifacts', type: 'artifacts_video', description: 'Ordered artifact refs for batched image-to-video generation.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'generate_voice',
    icon: '&#x1F50A;',
    label: 'Generate Voice',
    description: 'Generate speech audio through Gateway voice capability and return an audio artifact.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.generate_voice,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'text', label: 'text', type: 'string', description: 'Text to speak.' },
      { id: 'tts_provider', label: 'provider', type: 'provider_voice', description: 'Optional media/voice provider id.' },
      { id: 'tts_model', label: 'model', type: 'model', description: 'Optional TTS model/language/voice model for the selected provider.' },
      { id: 'voice', label: 'voice', type: 'string', description: 'Optional base or cloned voice for the selected provider.' },
      { id: 'profile', label: 'profile', type: 'string', description: 'Optional voice profile override.' },
      { id: 'quality_preset', label: 'quality', type: 'string', description: 'Optional AbstractVoice quality preset: low, standard, or high.' },
      { id: 'format', label: 'format', type: 'string', description: 'wav or mp3.' },
      { id: 'speed', label: 'speed', type: 'number' },
      { id: 'instructions', label: 'instructions', type: 'string' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'audio_artifact', label: 'audio_artifact', type: 'artifact_audio', description: 'Artifact ref for generated audio.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'generate_music',
    icon: '&#x1F3B5;',
    label: 'Generate Music',
    description: 'Generate music through Gateway music capability and return an audio artifact.',
    headerColor: '#0EA5A4',
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.generate_music,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string', description: 'Music prompt.' },
      { id: 'music_provider', label: 'provider', type: 'provider_music', description: 'Optional music backend, as the gateway lists it: the registered backend id (abstractmusic:minimax-music3) or its short name (minimax-music3). One no plugin registers fails the run with the registered backends; another backend is never used instead. Empty: the backend that declares the named model, else the gateway default (output.music).' },
      { id: 'music_model', label: 'model', type: 'model', description: 'Optional music model id (AbstractFramework/minimax-music3-8bit). A model the backend does not run fails the run; weights are never downloaded by a run.' },
      { id: 'lyrics', label: 'lyrics', type: 'string', description: 'Optional lyrics for vocal music backends.' },
      { id: 'duration_s', label: 'duration_s', type: 'number', description: 'Optional requested duration in seconds.' },
      { id: 'format', label: 'format', type: 'string', description: 'Optional output format (wav, mp3, flac ...). Empty: the model writes its own; a format the model does not write fails the run.' },
      { id: 'seed', label: 'seed', type: 'number', wholeNumber: true },
      { id: 'num_inference_steps', label: 'steps', type: 'number', wholeNumber: true },
      { id: 'guidance_scale', label: 'guidance', type: 'number' },
      { id: 'instrumental', label: 'instrumental', type: 'boolean' },
      { id: 'enhance_prompt', label: 'enhance', type: 'boolean' },
      { id: 'structure_prompt', label: 'structure', type: 'boolean' },
      { id: 'auto_lyrics', label: 'auto_lyrics', type: 'boolean' },
      { id: 'text_planner_mode', label: 'planner', type: 'string' },
      { id: 'vocal_language', label: 'language', type: 'string' },
      { id: 'negative_prompt', label: 'negative', type: 'string' },
      { id: 'sample_rate', label: 'sample_rate', type: 'number', wholeNumber: true },
      { id: 'bpm', label: 'bpm', type: 'number' },
      { id: 'keyscale', label: 'key', type: 'string' },
      { id: 'timesignature', label: 'time', type: 'string' },
      { id: 'composition_plan', label: 'plan', type: 'object' },
      { id: 'positive_styles', label: 'styles', type: 'array' },
      { id: 'negative_styles', label: 'avoid_styles', type: 'array' },
      { id: 'planning', label: 'planning', type: 'boolean' },
      { id: 'allow_early_end', label: 'allow_early_end', type: 'boolean', description: 'Optional: the model may end the song before duration_s. A backend that has no such option refuses it.' },
      { id: 'fade_out_s', label: 'fade_out_s', type: 'number', description: 'Optional fade-out at the end, in seconds. A backend that has no such option refuses it.' },
      { id: 'structure_fill', label: 'structure_fill', type: 'boolean', description: 'Optional: add instrumental sections when the lyrics are too short for duration_s. A backend that has no such option refuses it.' },
      { id: 'silence_after_song_end', label: 'silence_after_end', type: 'boolean', description: 'Optional: keep the silence after the song ends up to duration_s. A backend that has no such option refuses it.' },
      { id: 'extra', label: 'extra', type: 'object', description: "Optional options of the backend's own that the node has no input for (sampling settings ...); a key the node has as an input is set there, not here." },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'music_artifact', label: 'music_artifact', type: 'artifact_audio', description: 'Artifact ref for generated music.' },
      { id: 'audio_artifact', label: 'audio_artifact', type: 'artifact_audio', description: 'Alias artifact ref for audio-compatible downstream nodes.' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'outputs', label: 'outputs', type: 'object' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'transcribe_audio',
    icon: '&#x1F399;',
    label: 'Transcribe Audio',
    description: 'Transcribe an audio artifact through Gateway audio capability.',
    headerColor: '#0EA5A4',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'audio_artifact', label: 'audio_artifact', type: 'artifact_audio', description: 'Audio artifact ref.' },
      { id: 'stt_provider', label: 'provider', type: 'provider_voice', description: 'Optional audio/STT provider id.' },
      { id: 'language', label: 'language', type: 'string' },
      { id: 'stt_model', label: 'model', type: 'model', description: 'Optional STT model id for the selected voice provider.' },
      { id: 'prompt', label: 'prompt', type: 'string' },
      { id: 'format', label: 'format', type: 'string' },
      { id: 'temperature', label: 'temperature', type: 'number' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'text', label: 'text', type: 'string' },
      { id: 'transcript_artifact', label: 'transcript_artifact', type: 'artifact_text' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'meta', label: 'meta', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'listen_voice',
    icon: '&#x1F3A4;',
    label: 'Listen Voice',
    description: 'Pause the workflow and ask the host UI to capture a voice/audio response.',
    headerColor: '#0EA5A4',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string' },
      { id: 'language', label: 'language', type: 'string' },
      { id: 'stt_provider', label: 'provider', type: 'provider_voice', description: 'Optional STT provider id for host-side voice transcription.' },
      { id: 'stt_model', label: 'model', type: 'model', description: 'Optional STT model id for the selected voice provider.' },
      { id: 'max_duration_s', label: 'max_duration_s', type: 'number' },
      { id: 'wait_key', label: 'wait_key', type: 'string' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'audio_artifact', label: 'audio_artifact', type: 'artifact_audio' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'text', label: 'text', type: 'string' },
    ],
    category: 'media',
  },
  {
    type: 'tool_calls',
    icon: '&#x1F528;', // Hammer
    label: 'Tool Calls',
    description: 'Execute one or more tool calls via the runtime. Outputs per-call results and a success boolean.',
    headerColor: '#16A085', // Teal - IO/tools
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.tool_calls,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      {
        id: 'tool_calls',
        label: 'tool_calls',
        type: 'array',
        description:
          'List of tool call requests. Each entry shape: {name, arguments, call_id?}. Often comes from LLM Call.tool_calls.',
      },
      {
        id: 'allowed_tools',
        label: 'allowed_tools',
        type: 'array',
        description:
          'Optional allowlist of tool names enforced by the runtime effect handler (empty list => allow none). If not connected, the node config (if any) is used.',
      },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      {
        id: 'results',
        label: 'results',
        type: 'array',
        description:
          "Per-call results in input order. Each entry shape: {call_id, name, success, output, error}. When success=true, output contains the tool output and error is null; when success=false, error contains the failure message and output is null (or best-effort structured output for some tools).",
      },
      {
        id: 'success',
        label: 'success',
        type: 'boolean',
        description: 'Aggregate: true only if all per-call results have success=true (see results[].success/results[].error for per-call failures).',
      },
    ],
    category: 'core',
  },
  {
    type: 'ask_user',
    icon: '&#x2753;', // Question mark
    label: 'Ask User',
    description: 'Pause execution and ask the user for input (free text or choices).',
    headerColor: '#9B59B6', // Purple - human interaction
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'prompt', label: 'prompt', type: 'string' },
      { id: 'choices', label: 'choices', type: 'array' },
      { id: 'question', label: 'question', type: 'object', description: 'Optional conversation policy: essential waits for an answer; clarification declares a 120–300 second deadline and fallback.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'response', label: 'response', type: 'string' },
      { id: 'timed_out', label: 'timed_out', type: 'boolean', description: 'True when the declared clarification deadline expired without an answer.' },
      { id: 'fallback', label: 'fallback', type: 'string', description: 'Declared fallback after expiry; never a fabricated user answer.' },
      { id: 'question', label: 'question', type: 'object', description: 'Question identity and resolution metadata.' },
    ],
    category: 'core',
  },
  {
    type: 'answer_user',
    icon: '&#x1F4AC;', // Speech bubble
    label: 'Show Message',
    description: 'Show a message to the user (level: message, warning or error); the run does not wait.',
    headerColor: '#9B59B6', // Purple - human interaction
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'message', label: 'message', type: 'string' },
      {
        id: 'level',
        label: 'level',
        type: 'string',
        description: "Message level for hosts (message|warning|error). Defaults to 'message' when unset.",
      },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'message', label: 'message', type: 'string' },
    ],
    category: 'core',
  },
  {
    type: 'code',
    icon: '&#x1F40D;', // Python snake
    label: 'Code',
    description: 'Run a Python transform body as `transform(_input)` in the Runtime sandbox.',
    headerColor: '#9B59B6',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'input', label: 'input', type: 'any' },
      {
        id: 'permissions',
        label: 'permissions',
        type: 'string',
        description:
          'Execution policy for this Code node. sandbox is the protected default: Python\'s standard library is importable, except the modules that reach processes, files, the network or code loading. full_access imports anything; it requires explicit Runtime/Gateway policy and otherwise fails closed.',
      },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'output', label: 'output', type: 'any', description: 'Value returned by transform(_input).' },
      { id: 'success', label: 'success', type: 'boolean', description: 'True when the transform ran without error.' },
      {
        id: 'execution',
        label: 'execution',
        type: 'object',
        description: 'Execution metrics such as duration_ms, cpu_time_ms, cpu_percent, memory_rss_mb, and memory_rss_delta_mb.',
      },
    ],
    category: 'core',
  },
  {
    type: 'add_message',
    icon: '&#x1F4AC;', // Speech bubble
    label: 'Add Message',
    description: 'Append a canonical message to the run active context (context.messages).',
    headerColor: '#3498DB',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'role', label: 'role', type: 'string', description: 'Message role (e.g. user, assistant, system, tool).' },
      { id: 'content', label: 'content', type: 'string', description: 'Message content.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'message', label: 'message', type: 'object', description: 'Message object {role, content, timestamp, metadata.message_id}.' },
      { id: 'context', label: 'context', type: 'object', description: 'Updated active context object (run.vars.context).' },
      { id: 'task', label: 'task', type: 'string', description: 'Convenience output for context.task.' },
      { id: 'messages', label: 'messages', type: 'array', description: 'Updated context.messages list.' },
    ],
    category: 'core',
  },
  {
    type: 'call_tool',
    icon: '&#x1F527;', // Wrench
    label: 'Call Tool',
    description: 'Deprecated (use Tool Calls). Execute a single tool call via the runtime.',
    headerColor: '#16A085', // Teal - IO/tools
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.call_tool,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      {
        id: 'tool_call',
        label: 'tool_call',
        type: 'object',
        description: 'Single tool call request shape: {name, arguments, call_id?}.',
      },
      {
        id: 'allowed_tools',
        label: 'allowed_tools',
        type: 'array',
        description:
          'Optional allowlist of tool names enforced by the runtime effect handler (empty list => allow none). If not connected, the node config (if any) is used.',
      },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'result', label: 'result', type: 'any', description: 'Tool output when success=true; otherwise the error string.' },
      { id: 'success', label: 'success', type: 'boolean', description: 'True if the tool executed successfully.' },
    ],
    category: 'core',
    deprecated: true,
    hiddenInPalette: true,
  },
  // Deterministic camera nodes — fixed-verb tool_invoke effects. The camera
  // tool verb is baked into the node type by the compiler; there is no
  // tool-name pin by design (an editable verb would bypass tool approval).
  {
    type: 'camera_open',
    icon: '&#x1F4F7;', // Camera
    label: 'Camera Open',
    description: 'Deterministically turn a camera on (no agent, no approval). Returns the device uid all other camera nodes use.',
    headerColor: '#16A085', // Teal - IO/tools
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'camera_id', label: 'camera_id', type: 'string', description: 'Discovery id from Camera List (empty = default device).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'camera', label: 'camera', type: 'string', description: 'Device uid for downstream camera nodes.' },
      { id: 'result', label: 'result', type: 'any' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'camera_capture_photo',
    icon: '&#x1F4F7;', // Camera
    label: 'Capture Photo',
    description: 'Deterministically take one photo now (no agent, no approval) and wait for the file. Returns the file path + a media ref wireable into Analyze Media or an LLM/Agent node.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'camera', label: 'camera', type: 'string', description: 'Device uid from Camera Open.' },
      { id: 'timeout_s', label: 'timeout_s', type: 'number', description: 'Max seconds to wait for the file (default 30).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'path', label: 'path', type: 'string', description: 'Captured image path (null on an honest deferred/on-device note).' },
      { id: 'media', label: 'media', type: 'array', description: 'Media refs for downstream analysis.' },
      { id: 'result', label: 'result', type: 'any' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'camera_capture_video',
    icon: '&#x1F3A5;', // Movie camera
    label: 'Capture Video',
    description: 'Deterministically record a video clip (0.5-600s, no agent, no approval) and wait for the file.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'camera', label: 'camera', type: 'string', description: 'Device uid from Camera Open.' },
      { id: 'duration_s', label: 'duration_s', type: 'number', description: 'Clip length in seconds (default 5).' },
      { id: 'timeout_s', label: 'timeout_s', type: 'number', description: 'Max seconds to wait for the file.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'path', label: 'path', type: 'string', description: 'Clip path (may be null when the body keeps the movie on its own storage).' },
      { id: 'media', label: 'media', type: 'array', description: 'Media refs for downstream analysis.' },
      { id: 'result', label: 'result', type: 'any' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'camera_analyze_media',
    icon: '&#x1F50D;', // Magnifier
    label: 'Analyze Media',
    description: 'Deterministically analyze an image/video with the vision capability (no agent, no approval). Wire a captured path in; get a text description out.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'string', description: "Path to the media to analyze (wire from Capture Photo/Video's path)." },
      { id: 'question', label: 'question', type: 'string', description: 'Optional question to focus the analysis.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'analysis', label: 'analysis', type: 'string', description: "The vision model's description/answer." },
      { id: 'result', label: 'result', type: 'any' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
  {
    type: 'camera_close',
    icon: '&#x1F4F7;', // Camera
    label: 'Camera Close',
    description: 'Deterministically turn the camera off and release the device (no agent, no approval).',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'camera', label: 'camera', type: 'string', description: 'Device uid from Camera Open (empty = active camera).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'result', label: 'result', type: 'any' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'media',
  },
];

// Entity mind nodes — first-class MEMORY_*/DIARY_* effects over an ENTITY's
// home (identity + memory graph + diary + valence). These resolve ONLY inside
// a stamped entity runtime (the gateway door / open_entity_runtime binds the
// handlers to one home); on a plain runtime they fail loudly. Authorship is
// carried by the CHANNEL, never a pin — no node has an "entity" input by
// design (the deposit-gate rule). Together they animate the entity cognition
// graph (GET /api/gateway/entities/spec/cognition-graph) as visual subflows.
const ENTITY_NODES: NodeTemplate[] = [
  {
    type: 'memory_recall',
    icon: '&#x1F9E0;', // Brain
    label: 'Memory Recall',
    description:
      "Reconstruct the entity's working memory for a cue (passive recall). PURE READ — nothing strengthens until Memory Commit. Identity is present by right (self seats); cue-free reads are legal only as self-core reads.",
    headerColor: '#7D3C98', // Violet — entity mind
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'cue_text', label: 'cue_text', type: 'string', description: 'The stimulus cue (what arrived). Keep it SHORT — long cues dilute the reach.' },
      { id: 'scopes', label: 'scopes', type: 'array', description: 'Scope ladder, e.g. ["self","diary","life"] (default: the run\'s session scope).' },
      { id: 'view', label: 'view', type: 'string', description: "'working_set' (default) or 'shelf'." },
      { id: 'effort', label: 'effort', type: 'string', description: "Budget preset: 'light' | 'standard' | 'deep' (ignored when budget is wired)." },
      { id: 'budget', label: 'budget', type: 'object', description: 'Explicit RecallBudget fields (self_fraction, shelf size, token budget...).' },
      { id: 'participants', label: 'participants', type: 'array', description: 'Who is present (person:/entity: ids) — drives shared-context scoring.' },
      { id: 'anchor_record_ids', label: 'anchor_record_ids', type: 'array', description: 'Deliberate reach: recall around these records.' },
      { id: 'turn_id', label: 'turn_id', type: 'string', description: 'Turn correlation id (derives the replay-safe trace id).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'handles', label: 'handles', type: 'array', description: 'Admitted memory handles (working_set view): record ids + digests + admission labels.' },
      { id: 'trace_id', label: 'trace_id', type: 'string', description: 'Wire into Memory Commit after the turn uses the memories.' },
      { id: 'as_of_seq', label: 'as_of_seq', type: 'number', description: 'Journal high-water mark of this reconstruction.' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_commit',
    icon: '&#x1FAA8;', // Rock (the trail deposits)
    label: 'Memory Commit',
    description:
      'Deposit the involuntary usage trail: commit which recalled memories the turn ACTUALLY used. The ONLY strengthening path (selected + co-use pair trails). Empty selection = honest no-op.',
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'trace_id', label: 'trace_id', type: 'string', description: 'From Memory Recall.' },
      { id: 'used_record_ids', label: 'used_record_ids', type: 'array', description: 'The record ids the turn actually used.' },
      { id: 'prompt_token_estimate', label: 'prompt_token_estimate', type: 'number' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'committed', label: 'committed', type: 'number' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_form',
    icon: '&#x1F331;', // Seedling (formation)
    label: 'Memory Form',
    description:
      "Land typed records in the entity's graph (episode/summary/lesson/interest/world-model...). Verbatim text goes to the artifact store; the graph keeps the digest. turn_id is REQUIRED (replay-safe idempotency).",
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'records', label: 'records', type: 'array', description: 'Record dicts: {kind, title, digest, keywords?, edges?, verbatim?, attributes?...}.' },
      { id: 'scope', label: 'scope', type: 'string', description: "Scope name (e.g. 'self' | 'life' | session scope; default: the run's scope)." },
      { id: 'turn_id', label: 'turn_id', type: 'string', description: 'REQUIRED: derives the content-aware idempotency key.' },
      { id: 'idempotency_key', label: 'idempotency_key', type: 'string', description: 'Optional explicit key (wins over the derived one).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'record_ids', label: 'record_ids', type: 'array', description: 'Graph ids of the formed records.' },
      { id: 'formed', label: 'formed', type: 'number' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_adjust',
    icon: '&#x2696;', // Balance scale
    label: 'Memory Adjust',
    description:
      'Deliberate salience act on one record: reinforce / attenuate / refocus / close. Reason + turn_id are REQUIRED (deliberate acts are audited; replays stay idempotent).',
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'op', label: 'op', type: 'string', description: "'reinforce' | 'attenuate' | 'refocus' | 'close'." },
      { id: 'record_id', label: 'record_id', type: 'string', description: 'Target record (not needed for refocus).' },
      { id: 'reason', label: 'reason', type: 'string', description: 'REQUIRED: why this deliberate act.' },
      { id: 'weight', label: 'weight', type: 'number', description: 'Salience weight (1-25).' },
      { id: 'ttl_activity', label: 'ttl_activity', type: 'number', description: 'Bounds a refocus (ttl_activity, NOT ttl — the misnamed pin silently inverted a bounded refocus into never-expires).' },
      { id: 'scope', label: 'scope', type: 'string', description: 'Scope name.' },
      { id: 'turn_id', label: 'turn_id', type: 'string', description: 'REQUIRED: replay idempotency.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_appraise',
    icon: '&#x2764;', // Heart (feelings)
    label: 'Memory Appraise',
    description:
      'Elected feeling toward a target (person:/tool:/idea:/record id): signed valence, routine band ±1..3, clamped loudly. Also heals scars / breaks bonds (marker lifecycle). Reason + turn_id REQUIRED.',
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'op', label: 'op', type: 'string', description: "'appraise' (default) | 'heal_scar' | 'break_bond' | gradation reads." },
      { id: 'target_id', label: 'target_id', type: 'string', description: "Namespace-prefixed target ('person:laurent', 'idea:...', or a record id)." },
      { id: 'sign', label: 'sign', type: 'number', description: '+1 or -1.' },
      { id: 'magnitude', label: 'magnitude', type: 'number', description: 'Routine band 1..3 (higher needs the entity-reflection/operator channel).' },
      { id: 'reason', label: 'reason', type: 'string', description: 'REQUIRED: why it felt this way.' },
      { id: 'turn_id', label: 'turn_id', type: 'string', description: 'REQUIRED for op=appraise.' },
      { id: 'scope', label: 'scope', type: 'string', description: "Scope name (the shipped turn pins scope='self' — feelings are identity-plane)." },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'diary_write',
    icon: '&#x1F4D6;', // Open book
    label: 'Diary Write',
    description:
      "Append one entry to the entity's book (the elected, conscious history — sole-author, hash-chained, never purged). visibility 'self' projects an act-frame digest into the graph; 'private' stays chain-only. turn_id REQUIRED.",
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'text', label: 'text', type: 'string', description: 'Full first-person prose, verbatim (never truncated).' },
      { id: 'gist', label: 'gist', type: 'string', description: 'Entity-authored one-line digest for the projection.' },
      { id: 'kind', label: 'kind', type: 'string', description: "'note' | 'idea' | 'reflection' | 'commitment' | 'question' | 'problem' ..." },
      { id: 'visibility', label: 'visibility', type: 'string', description: "'self' (default) or 'private' (chain only, words never leave the book)." },
      { id: 'anchor_graph_ids', label: 'anchor_graph_ids', type: 'array', description: 'Graph ids attended at write time (written_amid edges).' },
      { id: 'turn_id', label: 'turn_id', type: 'string', description: 'REQUIRED: derives the replay-safe entry id.' },
      { id: 'digest_method', label: 'digest_method', type: 'string', description: "Writer-declared MECHANICAL authorship (e.g. 'mechanical-flow-v1') — set ONLY on machine-worded writes; entity-elected words never carry it." },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'entry_id', label: 'entry_id', type: 'string' },
      { id: 'projected_record_id', label: 'projected_record_id', type: 'string', description: 'Graph projection id (visibility=self only).' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'diary_read',
    icon: '&#x1F50E;', // Magnifier over the book
    label: 'Diary Read',
    description:
      "Read one diary entry by id from the entity's book (with its re-entry key + birth trail). Reads are visible acts on the entity's home channel.",
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'entry_id', label: 'entry_id', type: 'string', description: 'The diary entry id (diary_...).' },
      { id: 'reason', label: 'reason', type: 'string', description: 'Why this read (auditable).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'text', label: 'text', type: 'string', description: 'The entry prose.' },
      { id: 'result', label: 'result', type: 'object', description: 'Full entry: kind, written_at, re_entry key, birth trail.' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_consolidate',
    icon: '&#x1F319;', // Crescent moon — the night
    label: 'Memory Consolidate (sleep)',
    description:
      "The night: ONE engine sleep pass — dream-resolution, maintenance, world models, lesson mining, identity review, one dream (sleep proposes; waking evidence disposes). Honest non-runs return ran=false + reason (another writer holds the home; operator pause). report_only is a pure read.",
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'scopes', label: 'scopes', type: 'array', description: 'Scope ladder (default: self/diary/life).' },
      { id: 'include_dream', label: 'include_dream', type: 'boolean', description: 'One novel dream per night (default true).' },
      { id: 'include_identity', label: 'include_identity', type: 'boolean', description: 'Nightly identity review (default true; a short maintenance nap must not touch the self).' },
      { id: 'report_only', label: 'report_only', type: 'boolean', description: 'Pure read — no writes (legal under a freeze).' },
      { id: 'max_candidates', label: 'max_candidates', type: 'number' },
      { id: 'scan_limit', label: 'scan_limit', type: 'number', description: 'Cap on records scanned by the pass.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'ran', label: 'ran', type: 'boolean', description: 'False = honest non-run (see reason).' },
      { id: 'reason', label: 'reason', type: 'string' },
      { id: 'dream_record_id', label: 'dream_record_id', type: 'string', description: 'The night\'s dream, when one formed.' },
      { id: 'maintenance_candidates', label: 'maintenance_candidates', type: 'array' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_probe',
    icon: '&#x1F9ED;', // Compass — the deliberate reach
    label: 'Memory Probe (deliberate reach)',
    description:
      'Active reconstruction: the entity goes looking. op=probe (cue + MANDATORY reason), expand (from record_ids), familiarity (the anti-fabrication reflex: density only, no content). Pure reads, shelf-race-exempt; strengthening still only happens at Memory Commit.',
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'op', label: 'op', type: 'string', description: "'probe' | 'expand' | 'familiarity'." },
      { id: 'cue', label: 'cue', type: 'string', description: 'The deliberate cue (probe/familiarity).' },
      { id: 'record_ids', label: 'record_ids', type: 'array', description: 'Roots for expand.' },
      { id: 'reason', label: 'reason', type: 'string', description: 'MANDATORY on probe+expand (deliberate acts are audited).' },
      { id: 'effort', label: 'effort', type: 'string', description: "'quick' | 'standard' | 'deep'." },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'hits', label: 'hits', type: 'array' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'life_query',
    icon: '&#x1FA78;', // Drop — the pulse
    label: 'Life Query',
    description:
      "Pure life reads: op=alive_drives (what is alive — open questions/interests/problems; the day-open cue), cognition_health (drive ratios), entity_card (the identity view, as_of-anchored). Being described deposits nothing.",
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'op', label: 'op', type: 'string', description: "'alive_drives' | 'cognition_health' | 'entity_card'." },
      { id: 'k', label: 'k', type: 'number', description: 'Top-k drives (default 5).' },
      { id: 'as_of', label: 'as_of', type: 'number', description: 'Historical anchor (entity_card).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'items', label: 'items', type: 'array', description: 'Drive items (alive_drives).' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'memory_tend',
    icon: '&#x1F331;', // Seedling — tending
    label: 'Memory Tend (elections)',
    description:
      "The ONE tend-election route shared with the chat driver: the body carries a ```tend fence VERBATIM (verbs pin/silence/refocus/heal_scar/break_bond/revisit/dispose — grammar and vocabulary stay engine-owned, one line one act, reason mandatory, ≤5 per block). Dream disposal rides dispose confirm|reject. Refusals return as DATA (shown to the author unedited); a refused election never fails the effect. Home-only (channel authority).",
    headerColor: '#7D3C98',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'body', label: 'body', type: 'string', description: 'The tend fence body, verbatim (empty body fails loudly — gate dispatch on has_tend).' },
      { id: 'scope', label: 'scope', type: 'string', description: "Scope name (default 'life')." },
      { id: 'channel', label: 'channel', type: 'string', description: "The door-verified reflection channel — tending REFUSES without it (the privileged default was removed). Own-time = 'entity-reflection' by construction; the door re-verifies against the stamp." },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'applied', label: 'applied', type: 'array', description: 'Elections applied.' },
      { id: 'refused', label: 'refused', type: 'array', description: 'Refusals — data, never a failure.' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'entity_tools_query',
    icon: '&#x1F511;', // Key — what may I touch
    label: 'Entity Tools (grant)',
    description:
      "The phase's tool grant resolves (pure read): tool_policy.yaml when the operator wrote one, the RULED per-phase defaults otherwise. Outputs the granted names (teach them in the prompt) and the native declaration specs (wire them to the llm tools pin). The grant is the ONE authority — execution re-resolves it server-side, so this node can never widen access. Home-only (channel authority).",
    headerColor: '#B7950B',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'phase', label: 'phase', type: 'string', description: 'visit | work | personal | sleep (required).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'tools', label: 'tools', type: 'array', description: 'Granted tool names.' },
      { id: 'specs', label: 'specs', type: 'array', description: 'Native declaration payloads for the llm tools pin.' },
      { id: 'notes', label: 'notes', type: 'array', description: 'Grant resolution notes (legacy spellings, dropped names).' },
      { id: 'source', label: 'source', type: 'string', description: "'policy-file' (tool_policy.yaml) or 'default' (the ruled defaults)." },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
  {
    type: 'entity_tools_execute',
    icon: '&#x1F6E0;', // Hammer and wrench — the granted tools run
    label: 'Entity Tools (execute batch)',
    description:
      "ONE batch of native tool calls executes under the grant (re-resolved at execution — a caller-carried list can never widen it; tier gating stays runtime-owned). Rounds live in the FLOW graph: loop llm → this node → fold results, bounded. Refusals return as marker lines shown to the mind verbatim; tools_ran carries the host-authored unique names for honest gauges (never parsed from prose). Home-only (channel authority).",
    headerColor: '#B7950B',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'tool_calls', label: 'tool_calls', type: 'array', description: "The model reply's native tool_calls list (wire shape)." },
      { id: 'phase', label: 'phase', type: 'string', description: 'visit | work | personal | sleep (required).' },
      { id: 'max_calls', label: 'max_calls', type: 'number', description: 'Batch cap (default 6, hard-capped runtime-side).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'results_message', label: 'results_message', type: 'string', description: 'The TOOL RESULTS text to fold back into the prompt.' },
      { id: 'tools_ran', label: 'tools_ran', type: 'array', description: 'Unique tool names actually executed (the honest gauge).' },
      { id: 'results', label: 'results', type: 'array', description: 'Per-election rows (name + result) — the ruled turn budget spends by counting these.' },
      { id: 'markers', label: 'markers', type: 'array', description: 'Refusal marker lines (ungranted names) — show them to the mind.' },
      { id: 'notices', label: 'notices', type: 'array', description: 'Execution notices.' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'entity',
  },
];

// Math nodes - Pure functions (no execution pins, just data in/out)
const MATH_NODES: NodeTemplate[] = [
  { type: 'add', icon: '+', label: 'Add', description: 'Add two numbers.', headerColor: '#27AE60', inputs: [{ id: 'a', label: 'a', type: 'number' }, { id: 'b', label: 'b', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'subtract', icon: '-', label: 'Subtract', description: 'Compute a - b.', headerColor: '#27AE60', inputs: [{ id: 'a', label: 'a', type: 'number' }, { id: 'b', label: 'b', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'multiply', icon: '&#xD7;', label: 'Multiply', description: 'Multiply two numbers.', headerColor: '#27AE60', inputs: [{ id: 'a', label: 'a', type: 'number' }, { id: 'b', label: 'b', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'divide', icon: '&#xF7;', label: 'Divide', description: 'Compute a / b (error on division by zero).', headerColor: '#27AE60', inputs: [{ id: 'a', label: 'a', type: 'number' }, { id: 'b', label: 'b', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'modulo', icon: '%', label: 'Modulo', description: 'Compute a % b (error on modulo by zero).', headerColor: '#27AE60', inputs: [{ id: 'a', label: 'a', type: 'number' }, { id: 'b', label: 'b', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'power', icon: 'x^y', label: 'Power', description: 'Compute base ** exp.', headerColor: '#27AE60', inputs: [{ id: 'base', label: 'base', type: 'number' }, { id: 'exp', label: 'exp', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'abs', icon: '|x|', label: 'Absolute', description: 'Absolute value of a number.', headerColor: '#27AE60', inputs: [{ id: 'value', label: 'value', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'round', icon: '&#x223C;', label: 'Round', description: 'Round a number to N decimals.', headerColor: '#27AE60', inputs: [{ id: 'value', label: 'value', type: 'number' }, { id: 'decimals', label: 'decimals', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'random_int', icon: '&#x1F3B2;', label: 'Random Int', description: 'Generate a random integer in [min, max] (inclusive).', headerColor: '#27AE60', inputs: [{ id: 'min', label: 'min', type: 'number', description: 'Minimum integer (inclusive).' }, { id: 'max', label: 'max', type: 'number', description: 'Maximum integer (inclusive).' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
  { type: 'random_float', icon: '&#x1F3B2;', label: 'Random Float', description: 'Generate a random float in [min, max].', headerColor: '#27AE60', inputs: [{ id: 'min', label: 'min', type: 'number', description: 'Minimum (inclusive).' }, { id: 'max', label: 'max', type: 'number', description: 'Maximum (inclusive).' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'math' },
];

// String nodes - Pure functions (no execution pins, just data in/out)
const STRING_NODES: NodeTemplate[] = [
  { type: 'concat', icon: '&#x2795;', label: 'Concat', description: 'Concatenate two strings.', headerColor: '#E74C3C', inputs: [{ id: 'a', label: 'a', type: 'string' }, { id: 'b', label: 'b', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'split', icon: '&#x2702;', label: 'Split', description: 'Split text by a delimiter into an array (with trimming/drop-empty defaults).', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }, { id: 'delimiter', label: 'delimiter', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'string' },
  { type: 'join', icon: '&#x1F517;', label: 'Join', description: 'Join array items into a string using a delimiter.', headerColor: '#E74C3C', inputs: [{ id: 'items', label: 'items', type: 'array' }, { id: 'delimiter', label: 'delimiter', type: 'string', description: 'What goes between two items (not set: a comma); \\n is a new line, \\t a tab.' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'format', icon: '&#x1F4DD;', label: 'Format', description: 'Python-style string format: template.format(**values).', headerColor: '#E74C3C', inputs: [{ id: 'template', label: 'template', type: 'string' }, { id: 'values', label: 'values', type: 'object' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  // Text with variables: the properties panel edits the text with variable chips (run variables, or
  // an input of the node for a value that comes from a wire); stored as `{{name}}` placeholders.
  { type: 'string_template', icon: '&#x1F9FE;', label: 'String Template', description: 'Write a text and insert variables into it: a run variable, or an input of this node for a value that comes from a wire. Lists and objects are written as JSON.', headerColor: '#E74C3C', inputs: [{ id: 'template', label: 'text', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'uppercase', icon: 'AA', label: 'Uppercase', description: 'Convert text to UPPERCASE.', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'lowercase', icon: 'aa', label: 'Lowercase', description: 'Convert text to lowercase.', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'trim', icon: '&#x2702;', label: 'Trim', description: 'Trim whitespace from both ends of a string.', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'is_empty_string', icon: '""', label: 'Is Empty', description: 'True if a text is empty or a list has no items (nothing connected counts as empty).', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'value', type: 'any', description: 'A text or a list (an object too): empty text, no items, or nothing is empty.' }], outputs: [{ id: 'result', label: 'result', type: 'boolean' }], category: 'string' },
  { type: 'contains', icon: 'in', label: 'Contains', description: 'True if text contains pattern.', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }, { id: 'pattern', label: 'pattern', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'boolean' }], category: 'string' },
  { type: 'replace', icon: '&#x21BA;', label: 'Replace', description: 'Replace pattern with replacement (mode: first|all).', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }, { id: 'pattern', label: 'pattern', type: 'string' }, { id: 'replacement', label: 'replacement', type: 'string' }, { id: 'mode', label: 'mode', type: 'string', description: "Replacement mode: 'first' or 'all' (default: all)." }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'substring', icon: '&#x1F4CC;', label: 'Substring', description: 'Extract a substring by start/end indices (end is optional).', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }, { id: 'start', label: 'start', type: 'number' }, { id: 'end', label: 'end', type: 'number' }], outputs: [{ id: 'result', label: 'result', type: 'string' }], category: 'string' },
  { type: 'length', icon: '#', label: 'Length', description: 'String length (number of characters).', headerColor: '#E74C3C', inputs: [{ id: 'text', label: 'text', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'string' },
];

// Control flow nodes
// If/Else and ForEach need execution pins (they control flow)
// Compare and logic gates (NOT, AND, OR) are pure functions (no execution pins)
const CONTROL_NODES: NodeTemplate[] = [
  // Execution nodes - ordered by intent: loops → branching → conditions
  // Loops
  { type: 'loop', icon: '&#x1F501;', label: 'ForEach', description: 'Iterate over an array. Outputs current item and 0-based index.', headerColor: '#F39C12', inputs: [{ id: 'exec-in', label: '', type: 'execution' }, { id: 'items', label: 'items', type: 'array' }], outputs: [{ id: 'loop', label: 'loop', type: 'execution' }, { id: 'done', label: 'done', type: 'execution' }, { id: 'item', label: 'item', type: 'any' }, { id: 'index', label: 'index', type: 'number' }], category: 'control' },
  { type: 'for', icon: '&#x1F522;', label: 'For', description: 'Numeric loop from start to end with step. Outputs i and a 0-based index.', headerColor: '#F39C12', inputs: [{ id: 'exec-in', label: '', type: 'execution' }, { id: 'start', label: 'start', type: 'number' }, { id: 'end', label: 'end', type: 'number' }, { id: 'step', label: 'step', type: 'number' }], outputs: [{ id: 'loop', label: 'loop', type: 'execution' }, { id: 'done', label: 'done', type: 'execution' }, { id: 'i', label: 'i', type: 'number' }, { id: 'index', label: 'index', type: 'number' }], category: 'control' },
  { type: 'while', icon: '&#x267B;', label: 'While', description: 'Loop while condition is true. Outputs a pass-through item and a 0-based iteration index.', headerColor: '#F39C12', inputs: [{ id: 'exec-in', label: '', type: 'execution' }, { id: 'condition', label: 'condition', type: 'boolean' }], outputs: [{ id: 'loop', label: 'loop', type: 'execution' }, { id: 'done', label: 'done', type: 'execution' }, { id: 'item', label: 'item', type: 'any' }, { id: 'index', label: 'index', type: 'number' }], category: 'control' },

  {
    type: 'loop_limit',
    icon: '&#x21BA;',
    label: 'Loop Limit',
    description:
      'Put it on the path that repeats: lets execution through again at most max times, then takes limit reached. count is the number of passes so far (1, 2, 3...).',
    headerColor: '#F39C12',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'max', label: 'max', type: 'number', description: 'How many passes are allowed.' },
    ],
    outputs: [
      { id: 'again', label: 'again', type: 'execution' },
      { id: 'limit_reached', label: 'limit reached', type: 'execution' },
      { id: 'count', label: 'count', type: 'number', description: 'Passes so far, this one included.' },
    ],
    category: 'control',
  },

  // Branching
  { type: 'if', icon: '&#x2753;', label: 'If/Else', description: 'Branch execution based on a boolean condition.', headerColor: '#F39C12', inputs: [{ id: 'exec-in', label: '', type: 'execution' }, { id: 'condition', label: 'condition', type: 'boolean' }], outputs: [{ id: 'true', label: 'true', type: 'execution' }, { id: 'false', label: 'false', type: 'execution' }], category: 'control' },
  {
    type: 'switch',
    icon: '&#x1F500;', // Shuffle
    label: 'Switch',
    description: 'Branch execution by matching a string value to configured cases (default branch always exists).',
    headerColor: '#F39C12',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'value', label: 'value', type: 'string' },
    ],
    outputs: [
      { id: 'default', label: 'default', type: 'execution' },
    ],
    category: 'control',
  },
  {
    type: 'sequence',
    icon: '&#x21E5;', // Rightwards arrow to bar (sequence-ish)
    label: 'Sequence',
    description: 'Run multiple branches in order (Then 0, Then 1, ...).',
    headerColor: '#F39C12',
    inputs: [{ id: 'exec-in', label: '', type: 'execution' }],
    outputs: [
      { id: 'then:0', label: 'Then 0', type: 'execution' },
      { id: 'then:1', label: 'Then 1', type: 'execution' },
    ],
    category: 'control',
  },
  {
    type: 'parallel',
    icon: '&#x2225;', // Parallel lines
    label: 'Parallel',
    description: 'Run multiple branches concurrently and emit Completed when all finish.',
    headerColor: '#F39C12',
    inputs: [{ id: 'exec-in', label: '', type: 'execution' }],
    outputs: [
      { id: 'then:0', label: 'Then 0', type: 'execution' },
      { id: 'then:1', label: 'Then 1', type: 'execution' },
      { id: 'completed', label: 'Completed', type: 'execution' },
    ],
    category: 'control',
  },

  // Pure functions - just produce data
  {
    type: 'compare',
    icon: '=?',
    label: 'Compare',
    description: 'Compare a and b using operator op (==, !=, <, <=, >, >=); no operator set compares with ==.',
    headerColor: '#F39C12',
    inputs: [
      // a and b carry one type (T): a value typed on one takes the type wired to the other.
      { id: 'a', label: 'a', type: 'any', typeVar: 'T' },
      { id: 'op', label: 'op', type: 'string', description: 'The operator: ==, !=, >, >=, <, <= (not set: ==).' },
      { id: 'b', label: 'b', type: 'any', typeVar: 'T' },
    ],
    outputs: [{ id: 'result', label: 'result', type: 'boolean' }],
    category: 'control',
  },
  { type: 'and', icon: '&&', label: 'AND', description: 'Logical AND.', headerColor: '#F39C12', inputs: [{ id: 'a', label: 'a', type: 'boolean' }, { id: 'b', label: 'b', type: 'boolean' }], outputs: [{ id: 'result', label: 'result', type: 'boolean' }], category: 'control' },
  { type: 'or', icon: '||', label: 'OR', description: 'Logical OR.', headerColor: '#F39C12', inputs: [{ id: 'a', label: 'a', type: 'boolean' }, { id: 'b', label: 'b', type: 'boolean' }], outputs: [{ id: 'result', label: 'result', type: 'boolean' }], category: 'control' },
  { type: 'not', icon: '!', label: 'NOT', description: 'Logical NOT.', headerColor: '#F39C12', inputs: [{ id: 'value', label: 'value', type: 'boolean' }], outputs: [{ id: 'result', label: 'result', type: 'boolean' }], category: 'control' },
];

// Data nodes - Pure functions (no execution pins, just data in/out)
const DATA_NODES: NodeTemplate[] = [
  { type: 'coalesce', icon: '&#x21C4;', label: 'Coalesce', description: 'Return the first non-null value (A, then B, ...).', headerColor: '#3498DB', inputs: [{ id: 'a', label: 'a', type: 'any', typeVar: 'T' }, { id: 'b', label: 'b', type: 'any', typeVar: 'T' }], outputs: [{ id: 'result', label: 'result', type: 'any', typeVar: 'T' }], category: 'data' },
  { type: 'get', icon: '&#x1F4E5;', label: 'Get Property', description: 'Safely read a nested path from an object (dot/bracket path) with an optional default.', headerColor: '#3498DB', inputs: [{ id: 'object', label: 'object', type: 'object' }, { id: 'key', label: 'key', type: 'string' }, { id: 'default', label: 'default', type: 'any', typeVar: 'T' }], outputs: [{ id: 'value', label: 'value', type: 'any', typeVar: 'T' }], category: 'data' },
  {
    type: 'get_element',
    icon: '&#x1F449;', // Pointing hand
    label: 'Get Element',
    description: 'Get a single array element by index (supports negative indices).',
    headerColor: '#3498DB',
    inputs: [
      { id: 'array', label: 'array', type: 'array', description: 'Input array (list/tuple).' },
      { id: 'index', label: 'index', type: 'number', description: '0-based index (negative allowed; -1 is last).' },
      { id: 'default', label: 'default', type: 'any', typeVar: 'T', description: 'Fallback value when index is invalid (default null).' },
    ],
    outputs: [
      { id: 'result', label: 'result', type: 'any', typeVar: 'T', description: 'Element value (or default when not found).' },
      { id: 'found', label: 'found', type: 'boolean', description: 'True when index is valid for the given array.' },
    ],
    category: 'data',
  },
  {
    type: 'get_random_element',
    icon: '&#x1F3B2;', // Die
    label: 'Get Random Element',
    description: 'Pick a random element from an array.',
    headerColor: '#3498DB',
    inputs: [
      { id: 'array', label: 'array', type: 'array', description: 'Input array (list/tuple).' },
      { id: 'default', label: 'default', type: 'any', typeVar: 'T', description: 'Fallback value when the array is empty (default null).' },
    ],
    outputs: [
      { id: 'result', label: 'result', type: 'any', typeVar: 'T', description: 'Random element (or default when not found).' },
      { id: 'found', label: 'found', type: 'boolean', description: 'True when an element was selected.' },
    ],
    category: 'data',
  },
  { type: 'set', icon: '&#x1F4E4;', label: 'Set Property', description: 'Pure transform: return a new object with key set. To persist state, use Set Variable (dotted path) or Set Variable Property.', headerColor: '#3498DB', inputs: [{ id: 'object', label: 'object', type: 'object' }, { id: 'key', label: 'key', type: 'string' }, { id: 'value', label: 'value', type: 'any' }], outputs: [{ id: 'result', label: 'result', type: 'object' }], category: 'data' },
  { type: 'merge', icon: '&#x1F517;', label: 'Merge Objects', description: 'Shallow merge two objects (b overrides a).', headerColor: '#3498DB', inputs: [{ id: 'a', label: 'a', type: 'object' }, { id: 'b', label: 'b', type: 'object' }], outputs: [{ id: 'result', label: 'result', type: 'object' }], category: 'data' },
  { type: 'make_array', icon: '[]', label: 'Make Array', description: 'Build an array from 1+ inputs in pin order (Blueprint-style). Skips null/unset inputs.', headerColor: '#3498DB', inputs: [{ id: 'a', label: 'a', type: 'any' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'data' },
  { type: 'make_object', icon: '{}', label: 'Build JSON', description: 'Build a JSON object from live input pins. Use the JSON literal node for static objects.', headerColor: '#3498DB', inputs: [{ id: 'value', label: 'value', type: 'any', description: 'First object field. Rename/add fields in the Properties panel.' }], outputs: [{ id: 'result', label: 'result', type: 'object' }], category: 'data' },
  {
    type: 'make_context',
    icon: '&#x1F4AC;', // Speech bubble
    label: 'Make Context',
    description: 'Build a context object {task, messages, ...context_extra}.',
    headerColor: '#3498DB',
    inputs: [
      { id: 'task', label: 'task', type: 'string', description: 'Task / user request string (context.task).' },
      { id: 'messages', label: 'messages', type: 'array', description: 'Conversation messages list (context.messages).' },
      {
        id: 'context_extra',
        label: 'context_extra',
        type: 'object',
        description: 'Optional extra context fields merged into the context (task/messages win). Common: session, attachments.',
      },
    ],
    outputs: [{ id: 'context', label: 'context', type: 'object', description: 'Context object {task, messages, ...context_extra}.' }],
    category: 'data',
  },
  {
    type: 'make_meta',
    icon: '&#x1F4CC;', // Pushpin (meta/info)
    label: 'Make Meta',
    description: 'Build a host-facing meta envelope (Agent / LLM Call).',
    headerColor: '#3498DB',
    inputs: [
      { id: 'schema', label: 'schema', type: 'string', description: 'Schema identifier (default: abstractcode.agent.v1.meta).' },
      { id: 'version', label: 'version', type: 'number', description: 'Schema version number (default: 1).' },
      { id: 'output_mode', label: 'output_mode', type: 'string', description: 'Output mode: unstructured | structured.' },
      { id: 'provider', label: 'provider', type: 'provider_text', description: 'Text/LLM provider id/name (e.g. lmstudio).' },
      { id: 'model', label: 'model', type: 'model', description: 'Text/LLM model id/name.' },
      { id: 'sub_run_id', label: 'sub_run_id', type: 'string', description: 'Optional sub-run id (Agent nodes).' },
      { id: 'iterations', label: 'iterations', type: 'number', description: 'Optional iteration count (Agent nodes).' },
      { id: 'tool_calls', label: 'tool_calls', type: 'number', description: 'Optional tool call count.' },
      { id: 'tool_results', label: 'tool_results', type: 'number', description: 'Optional tool result count.' },
      { id: 'finish_reason', label: 'finish_reason', type: 'string', description: 'Optional finish reason (LLM Call nodes).' },
      { id: 'gen_time', label: 'gen_time', type: 'number', description: 'Optional generation time (LLM Call nodes).' },
      { id: 'ttft_ms', label: 'ttft_ms', type: 'number', description: 'Optional time-to-first-token in ms (LLM Call nodes).' },
      { id: 'usage', label: 'usage', type: 'object', description: 'Usage object (e.g. {input_tokens, output_tokens}).' },
      { id: 'trace', label: 'trace', type: 'object', description: 'Optional trace object (e.g. {trace_id:"..."}). Treat as opaque.' },
      { id: 'warnings', label: 'warnings', type: 'array', description: 'Optional list of warning strings.' },
      { id: 'debug', label: 'debug', type: 'object', description: 'Optional debug payload (host-facing).' },
      { id: 'extra', label: 'extra', type: 'object', description: 'Optional extra fields merged into the meta object (reserved keys win).' },
    ],
    outputs: [{ id: 'meta', label: 'meta', type: 'object', description: 'Meta object (portable host-friendly envelope).' }],
    category: 'data',
  },
	  {
	    type: 'make_scratchpad',
	    icon: '&#x1F4DD;', // Memo
	    label: 'Make Scratchpad',
	    description: 'Build a scratchpad/trace envelope (commonly from Agent outputs).',
	    headerColor: '#3498DB',
	    inputs: [
	      { id: 'sub_run_id', label: 'sub_run_id', type: 'string', description: 'Optional sub-run id associated with the trace.' },
	      { id: 'workflow_id', label: 'workflow_id', type: 'string', description: 'Optional workflow id associated with the trace.' },
	      { id: 'task', label: 'task', type: 'string', description: 'Agent task/prompt string for this run.' },
	      { id: 'messages', label: 'messages', type: 'array', description: 'Agent-internal transcript messages for this run.' },
	      {
	        id: 'context_extra',
	        label: 'context_extra',
	        type: 'object',
	        description: 'Additional context fields passed into the agent (excluding task/messages).',
	      },
	      { id: 'node_traces', label: 'node_traces', type: 'object', description: 'Per-node trace mapping (node_id -> trace object).' },
	      { id: 'steps', label: 'steps', type: 'array', description: 'Flattened trace steps list (optional; used by some UIs).' },
	      { id: 'tool_calls', label: 'tool_calls', type: 'array', description: 'Tool calls extracted from steps (best-effort).' },
	      { id: 'tool_results', label: 'tool_results', type: 'array', description: 'Tool results extracted from steps (best-effort).' },
	    ],
	    outputs: [{ id: 'scratchpad', label: 'scratchpad', type: 'object', description: 'Scratchpad object containing trace info.' }],
	    category: 'data',
	  },
  { type: 'array_length', icon: '#', label: 'Array Length', description: 'Return the length of an array.', headerColor: '#3498DB', inputs: [{ id: 'array', label: 'array', type: 'array' }], outputs: [{ id: 'result', label: 'result', type: 'number' }], category: 'data' },
  { type: 'has_tools', icon: '&#x1F9F0;', label: 'Has Tools', description: 'True if the input array has at least one element (commonly: LLM tool_calls).', headerColor: '#3498DB', inputs: [{ id: 'array', label: 'array', type: 'array' }], outputs: [{ id: 'result', label: 'result', type: 'boolean' }], category: 'data' },
  { type: 'array_append', icon: '&#x2795;', label: 'Array Append', description: 'Append an item to an array (returns a new array).', headerColor: '#3498DB', inputs: [{ id: 'array', label: 'array', type: 'array' }, { id: 'item', label: 'item', type: 'any' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'data' },
  { type: 'array_dedup', icon: '&#x1F5C3;', label: 'Array Dedup', description: 'Stable-order dedup for arrays (optionally by key path).', headerColor: '#3498DB', inputs: [{ id: 'array', label: 'array', type: 'array' }, { id: 'key', label: 'key', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'data' },
  { type: 'array_map', icon: '&#x1F5FA;', label: 'Map Array', description: 'Map array items by extracting a field (key) from objects.', headerColor: '#3498DB', inputs: [{ id: 'items', label: 'items', type: 'array' }, { id: 'key', label: 'key', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'data' },
  { type: 'array_filter', icon: '&#x1F50D;', label: 'Filter Array', description: 'Filter array items where item[key] == value (or item == value).', headerColor: '#3498DB', inputs: [{ id: 'items', label: 'items', type: 'array' }, { id: 'key', label: 'key', type: 'string' }, { id: 'value', label: 'value', type: 'any' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'data' },
  { type: 'array_concat', icon: '&#x2795;', label: 'Array Concat', description: 'Concatenate arrays (a then b).', headerColor: '#3498DB', inputs: [{ id: 'a', label: 'a', type: 'array' }, { id: 'b', label: 'b', type: 'array' }], outputs: [{ id: 'result', label: 'result', type: 'array' }], category: 'data' },
  { type: 'parse_json', icon: '&#x1F5C2;', label: 'Parse JSON', description: 'Parse JSON (or JSON-ish) text into an object/array suitable for downstream nodes.', headerColor: '#3498DB', inputs: [{ id: 'text', label: 'text', type: 'string' }], outputs: [{ id: 'result', label: 'result', type: 'object' }], category: 'data' },
  {
    type: 'stringify_json',
    icon: '&#x1F4DD;', // Memo
    label: 'Stringify JSON',
    description: 'Render a JSON value (object/array/scalar) into a string. Mode: none | beautify | minified.',
    headerColor: '#3498DB',
    inputs: [
      { id: 'value', label: 'value', type: 'any', description: 'JSON value (or JSON-ish string) to stringify.' },
      { id: 'mode', label: 'mode', type: 'string', description: 'Rendering mode: none | beautify | minified. Default beautify.' },
    ],
    outputs: [{ id: 'result', label: 'result', type: 'string' }],
    category: 'data',
  },
  {
    type: 'format_tool_results',
    icon: '&#x1F4CB;', // Clipboard
    label: 'Format Tool Results',
    description: 'Convert Tool Calls results [{call_id,name,success,output,error}, ...] into a condensed human-readable digest string.',
    headerColor: '#3498DB',
    inputs: [
      {
        id: 'tool_results',
        label: 'tool_results',
        type: 'array',
        description: 'Array of tool results (typically from Tool Calls.results).',
      },
    ],
    outputs: [{ id: 'result', label: 'result', type: 'string' }],
    category: 'data',
  },
  {
    type: 'agent_trace_report',
    icon: '&#x1F4CB;', // Clipboard
    label: 'Agent Trace Report',
    description: 'Render an agent scratchpad (runtime-owned node_traces) into a condensed Markdown report of actions and tool results.',
    headerColor: '#3498DB',
    inputs: [
      { id: 'scratchpad', label: 'scratchpad', type: 'object', description: 'Agent scratchpad object (typically contains node_traces).' },
    ],
    outputs: [{ id: 'result', label: 'result', type: 'string' }],
    category: 'data',
  },
  {
    type: 'break_object',
    icon: '&#x1F9E9;', // Puzzle piece
    label: 'Break Object',
    description: 'Expose selected fields of an object as individual output pins (configured paths).',
    headerColor: '#3498DB',
    inputs: [{ id: 'object', label: 'object', type: 'object', description: 'Input object to decompose into selected output fields.' }],
    outputs: [], // Dynamic pins based on selected paths
    category: 'data',
  },
  {
    // Break Object already set up for one Email (operator 2026-10-25): every
    // Email field as an output with its real type, no field picking. The same
    // node type (the runtime knows break_object); also offered where a wire
    // from an Email pin is dropped on empty canvas.
    type: 'break_object',
    icon: '&#x1F9E9;', // Puzzle piece
    label: BREAK_EMAIL_LABEL,
    preset: true,
    description: 'Expose this email’s fields as outputs: from, to, cc, subject, date, body_text, attachments, seen, flagged, labels…',
    headerColor: '#3498DB',
    inputs: [breakEmailInputPin()],
    outputs: emailFieldPins(),
    category: 'data',
  },
  {
    // Visual only (operator 2026-10-11): a dot that lets one output feed several
    // inputs along a tidy path. The runtime rewires every chain source -> target
    // before compiling (abstractruntime visual/reroute_lowering.py), as if the
    // relay had never been drawn. Its pins take the type of the wire feeding it
    // (utils/relays.ts). Data wires only.
    type: 'reroute',
    icon: '&#x25CF;', // Black circle
    label: 'Relay',
    description: 'A dot that passes a value through unchanged so one output can feed several inputs along a tidy path (visual only: the runtime wires the source straight to each input).',
    headerColor: '#3498DB',
    inputs: [{ id: 'in', label: 'in', type: 'any', description: 'The value to pass on.' }],
    outputs: [{ id: 'out', label: 'out', type: 'any', description: 'The same value; connect it to as many inputs as needed.' }],
    category: 'data',
  },
];

// Variable nodes (Blueprint-style)
const VARIABLE_NODES: NodeTemplate[] = [
  {
    type: 'var_decl',
    icon: '𝑥',
    label: 'Variable',
    description: 'Declare a workflow-scope typed variable (name/type/default) and output its current value.',
    headerColor: '#16A085', // Teal
    inputs: [],
    outputs: [
      { id: 'name', label: 'name', type: 'string' },
      { id: 'value', label: 'value', type: 'any' },
    ],
    category: 'variables',
  },
  {
    type: 'bool_var',
    icon: '&#x1F7E5;', // Red square (boolean-ish)
    label: 'Bool Variable',
    description: 'Declare a workflow-scope boolean variable (name + default).',
    headerColor: '#16A085', // Teal (variables)
    inputs: [],
    outputs: [
      { id: 'name', label: 'name', type: 'string' },
      { id: 'value', label: 'value', type: 'boolean' },
    ],
    category: 'variables',
  },
  {
    type: 'get_var',
    icon: '&#x1F4E5;', // Reuse "inbox tray" as a getter-ish icon
    label: 'Get Variable',
    description:
      'Read a variable from workflow state by name. Supports dotted paths (state.provider); default is returned when the path is missing.',
    headerColor: '#16A085', // Teal
    inputs: [
      { id: 'name', label: 'name', type: 'string' },
      // The runtime has always honoured `default` (executor.py _create_get_var_handler
      // reads it off the resolved payload), but the template never declared the pin —
      // so a getter dropped from the palette could not express the second argument of
      // `vars.x.get(key, fallback)` and silently resolved to None on a missing path.
      // On a boolean control pin (`wait_gating`) that flips a gate from shown to
      // skipped, which is why every trivial-read expression had to stay an expression.
      // default and value carry one type (T): the variable's, once its name is picked.
      { id: 'default', label: 'default', type: 'any', typeVar: 'T', description: 'Value used when the path is missing.' },
    ],
    outputs: [{ id: 'value', label: 'value', type: 'any', typeVar: 'T' }],
    category: 'variables',
  },
  {
    type: 'get_vars',
    icon: '&#x1F4E5;',
    label: 'Get Variables',
    description:
      'Read several variables at once: one output per variable, added as rows in the properties panel (name and type). A variable not set yet reads as empty. Folds to a compact list of names.',
    headerColor: '#16A085',
    inputs: [],
    outputs: [],
    category: 'variables',
  },
  {
    type: 'get_context',
    icon: '&#x1F4AC;', // Speech bubble
    label: 'Get Context',
    description: "Read the current run's context namespace (run.vars.context).",
    headerColor: '#16A085', // Teal
    inputs: [],
    outputs: [
      { id: 'context', label: 'context', type: 'object', description: 'Full context object from workflow state (run.vars.context).' },
      { id: 'task', label: 'task', type: 'string', description: 'Convenience output for context.task.' },
      { id: 'messages', label: 'messages', type: 'array', description: 'Convenience output for context.messages (conversation history).' },
    ],
    category: 'variables',
  },
  {
    type: 'set_var',
    icon: '&#x1F4E4;', // Reuse "outbox tray" as a setter-ish icon
    label: 'Set Variable',
    description: 'Write a variable into workflow state by name (supports dotted paths for nested updates; updates run vars).',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'name', label: 'name', type: 'string' },
      { id: 'value', label: 'value', type: 'any' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'value', label: 'value', type: 'any' },
    ],
    category: 'variables',
  },
  {
    type: 'set_var_property',
    icon: '&#x1F4E4;', // Setter-ish
    label: 'Set Variable Property',
    description: 'Update a nested property on an object variable in workflow state (name + key), then continue.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'name', label: 'name', type: 'string' },
      { id: 'key', label: 'key', type: 'string' },
      { id: 'value', label: 'value', type: 'any' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'value', label: 'value', type: 'object' },
    ],
    category: 'variables',
  },
  {
    type: 'set_vars',
    icon: '&#x1F4E4;&#xFE0F;', // Outbox tray (plural setter)
    label: 'Set Variables',
    description:
      'Write several variables in one step. Add one row per variable in the properties panel (name, type, value; an array also says what it holds): each row is an input on the node, so a value can also be wired in.',
    headerColor: '#16A085',
    // One input per variable, added as rows in the properties panel. (Older flows may
    // still carry a whole-object `updates` input; the runtime still reads it.)
    inputs: [{ id: 'exec-in', label: '', type: 'execution' }],
    outputs: [{ id: 'exec-out', label: '', type: 'execution' }],
    category: 'variables',
  },
  {
    type: 'add_to_list',
    icon: '&#x2795;',
    label: 'Add to List Variable',
    description:
      'Add to a list variable in one step: item adds one element (whatever it is), items adds each element of a list. A variable not set yet starts as an empty list.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'name', label: 'name', type: 'string', description: 'The list variable to add to.' },
      { id: 'item', label: 'item', type: 'any', description: 'Added as one element.' },
      { id: 'items', label: 'items', type: 'array', description: 'Each element of this list is added.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'list', label: 'list', type: 'array', description: 'The list after the addition.' },
    ],
    category: 'variables',
  },
];

// Literal/Value nodes - Output constant values (no execution pins, no inputs)
// Colors match the output type for visual consistency
const LITERAL_NODES: NodeTemplate[] = [
  {
    type: 'literal_string',
    icon: '"',
    label: 'String',
    description: 'String literal value.',
    headerColor: '#FF00FF', // Magenta - matches string pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'value', type: 'string' }],
    category: 'literals',
  },
  {
    type: 'literal_number',
    icon: '#',
    label: 'Number',
    description: 'Number literal value.',
    headerColor: '#00FF00', // Green - matches number pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'value', type: 'number' }],
    category: 'literals',
  },
  {
    type: 'literal_boolean',
    icon: '?',
    label: 'Boolean',
    description: 'Boolean literal value.',
    headerColor: '#FF0000', // Red - matches boolean pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'value', type: 'boolean' }],
    category: 'literals',
  },
  {
    type: 'literal_json',
    icon: '{}',
    label: 'JSON',
    description: 'Object (JSON) literal value.',
    headerColor: '#00FFFF', // Cyan - matches object pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'value', type: 'object' }],
    category: 'literals',
  },
  {
    type: 'literal_json',
    icon: '&#x1F4BE;', // Floppy disk (memory/config)
    label: 'Memory',
    description: 'Memory configuration object for Agent/LLM Call recall and KG settings.',
    headerColor: '#00C49A', // Memory pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'memory', type: 'memory' }],
    category: 'literals',
  },
  {
    type: 'literal_json',
    icon: '&#x1F9E0;', // Brain (semantic object)
    label: 'Assertion',
    description: 'KG assertion literal value (subject/predicate/object + optional metadata).',
    headerColor: '#00B8D4', // Assertion pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'assertion', type: 'assertion' }],
    category: 'literals',
  },
  {
    type: 'literal_array',
    icon: '&#x1F9E0;', // Brain (semantic list)
    label: 'Assertions',
    description: 'KG assertion list literal value (assertion[]).',
    headerColor: '#00B8D4', // Assertion pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'assertions', type: 'assertions' }],
    category: 'literals',
  },
  {
    type: 'json_schema',
	    icon: '&#x1F4CB;', // Clipboard
	    label: 'JSON Schema',
	    description:
	      'Define a JSON Schema object for schema-constrained responses. Connect to `resp_schema` on LLM Call / Agent nodes.',
	    headerColor: '#00FFFF', // object pin color (schema is an object)
	    inputs: [],
	    outputs: [{ id: 'value', label: 'schema', type: 'json_schema' }],
	    category: 'literals',
	  },
  {
    type: 'literal_array',
    icon: '[]',
    label: 'Array',
    description: 'Array literal value.',
    headerColor: '#FF8800', // Orange - matches array pin color
    inputs: [],
    outputs: [{ id: 'value', label: 'value', type: 'array' }],
    category: 'literals',
  },
  {
    type: 'provider_catalog',
    icon: '&#x1F4E6;', // Package-ish (catalog)
    label: 'Provider Catalog',
    description: 'List available LLM providers (optionally filtered by an allowlist).',
    headerColor: '#3498DB',
    inputs: [{ id: 'allowed_providers', label: 'allowed_providers', type: 'array' }],
    outputs: [{ id: 'providers', label: 'providers', type: 'array' }],
    category: 'literals',
  },
  {
    type: 'provider_models',
    icon: '&#x1F4DA;', // Books
    label: 'Models Catalog',
    description: 'List models for a provider. Optionally restrict the list by capability route and selected allowed models.',
    headerColor: '#3498DB',
    inputs: [
      {
        id: 'provider',
        label: 'provider',
        type: 'provider_text',
        description: 'Provider id to list models for. If this pin is not connected, the node’s selected provider is used.',
      },
      {
        id: 'capability_route',
        label: 'capability_route',
        type: 'string',
        description: 'Optional comma-separated route filter such as output.text or input.image,output.text.',
      },
    ],
    outputs: [
      { id: 'provider', label: 'provider', type: 'provider_text', description: 'Resolved provider id used to compute the models list.' },
      {
        id: 'models',
        label: 'models',
        type: 'array',
        description: 'Array of model ids/names for the provider (filtered to the selected allowed models when set).',
      },
    ],
    category: 'literals',
  },
  {
    type: 'tools_allowlist',
    icon: '&#x1F9F0;', // Toolbox
    label: 'Tools Allowlist',
    description: 'Select an allowlist of tool names once and reuse it across LLM/Agent/Tool Calls nodes.',
    headerColor: '#FF8800', // Orange - array output
    inputs: [],
    outputs: [{ id: 'tools', label: 'tools', type: 'tools' }],
    category: 'literals',
  },
  {
    type: 'tool_parameters',
    icon: '&#x2699;', // Gear
    label: 'Tool Parameters',
    description: 'Pick a tool and set its arguments (typed + defaults). Outputs a tool call object for Tool Calls.',
    headerColor: '#FF8800', // Orange - tools/config
    inputs: [], // Dynamic pins based on selected tool
    outputs: [
      {
        id: 'tool_call',
        label: 'tool_call',
        type: 'object',
        description: 'Single tool call request object: {name, arguments, call_id?}.',
      },
    ],
    category: 'literals',
  },
];

const ARTIFACT_LITERAL_NODES: NodeTemplate[] = [
  {
    type: 'literal_json',
    icon: '&#x1F4CE;',
    label: 'Artifact',
    description: 'Saved artifact reference object for any runtime-owned file or payload. Use this with Read Artifact or artifact-aware media/file nodes.',
    headerColor: '#5EEAD4',
    inputs: [],
    outputs: [{ id: 'value', label: 'artifact', type: 'artifact' }],
    category: 'artifacts',
  },
  {
    type: 'literal_json',
    icon: '&#x1F4DD;',
    label: 'Text Artifact',
    description: 'Saved artifact reference object for a text/plain artifact. Paste an uploaded, imported, or generated artifact id into $artifact.',
    headerColor: '#64748B',
    inputs: [],
    outputs: [{ id: 'value', label: 'text_artifact', type: 'artifact_text' }],
    category: 'artifacts',
  },
  {
    type: 'literal_json',
    icon: '&#x1F5BC;',
    label: 'Image Artifact',
    description: 'Saved artifact reference object for an image artifact. Wire this into Edit Image image_artifact or mask_artifact.',
    headerColor: '#19D3B8',
    inputs: [],
    outputs: [{ id: 'value', label: 'image_artifact', type: 'artifact_image' }],
    category: 'artifacts',
  },
  {
    type: 'literal_json',
    icon: '&#x1F50A;',
    label: 'Voice Artifact',
    description: 'Saved artifact reference object for a speech/audio artifact.',
    headerColor: '#22D3EE',
    inputs: [],
    outputs: [{ id: 'value', label: 'voice_artifact', type: 'artifact_audio' }],
    category: 'artifacts',
  },
  {
    type: 'literal_json',
    icon: '&#x1F3B5;',
    label: 'Music Artifact',
    description: 'Saved artifact reference object for a music/audio artifact.',
    headerColor: '#F59E0B',
    inputs: [],
    outputs: [{ id: 'value', label: 'music_artifact', type: 'artifact_audio' }],
    category: 'artifacts',
  },
  {
    type: 'literal_json',
    icon: '&#x1F3AC;',
    label: 'Video Artifact',
    description: 'Saved artifact reference object for a video artifact.',
    headerColor: '#A855F7',
    inputs: [],
    outputs: [{ id: 'value', label: 'video_artifact', type: 'artifact_video' }],
    category: 'artifacts',
  },
];

// File nodes - workspace file + artifact IO side effects.
// Split from the Memory category (2026-07-11 review): files and memory are
// distinct concepts the palette must teach separately.
const FILE_NODES: NodeTemplate[] = [
  {
    type: 'read_file',
    icon: '&#x1F4C4;', // Page facing up
    label: 'Read File',
    description: 'Read a workspace-scoped server file path and output UTF-8 text or JSON content. In Gateway-hosted runs, access stays within the allowed workspace policy.',
    headerColor: '#16A085', // Teal - IO
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'content', label: 'content', type: 'any' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
    ],
    category: 'files',
  },
  {
    type: 'write_file',
    icon: '&#x1F4BE;', // Floppy disk
    label: 'Write File',
    description: 'Write content to a workspace-scoped server file path (creates parent folders if needed). In local Runtime-only runs without workspace scope, relative paths fall back to the process working directory.',
    headerColor: '#16A085', // Teal - IO
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'content', label: 'content', type: 'any' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'bytes', label: 'bytes', type: 'number' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
    ],
    category: 'files',
  },
  {
    type: 'read_pdf',
    icon: '&#x1F4D6;', // Open book
    label: 'Read PDF',
    description: 'Extract text and metadata from a workspace-scoped server PDF path using the Runtime permissive PDF reader.',
    headerColor: '#16A085', // Teal - IO
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'page_start', label: 'page_start', type: 'number', description: 'Optional 1-based first page to read.' },
      { id: 'page_end', label: 'page_end', type: 'number', description: 'Optional 1-based last page to read.' },
      { id: 'max_chars', label: 'max_chars', type: 'number', description: 'Optional explicit text limit. If used, output warnings include #TRUNCATION.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'content', label: 'content', type: 'string' },
      { id: 'pages', label: 'pages', type: 'number' },
      { id: 'processed_pages', label: 'processed_pages', type: 'number' },
      { id: 'metadata', label: 'metadata', type: 'object' },
      { id: 'warnings', label: 'warnings', type: 'array' },
      { id: 'truncated', label: 'truncated', type: 'boolean' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'content_type', label: 'content_type', type: 'string' },
    ],
    category: 'files',
  },
  {
    type: 'write_pdf',
    icon: '&#x1F4D5;', // Closed book
    label: 'Write PDF',
    description: 'Render text or Markdown-style report content to a real workspace-scoped server PDF path using the Runtime permissive PDF writer. Documents carry a discreet AbstractFramework/AbstractFlow identity (workflow version, report date, abstractframework.ai) by default.',
    headerColor: '#16A085', // Teal - IO
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'content', label: 'content', type: 'any' },
      { id: 'title', label: 'title', type: 'string', description: 'Optional PDF document title.' },
      { id: 'branding', label: 'branding', type: 'any', description: 'Framework identity on the document (meta line, running footer, PDF metadata). Default on with run provenance; set false to disable or pass an object to override fields (framework/app/url/date/workflow).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'bytes', label: 'bytes', type: 'number' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'sha256', label: 'sha256', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
    ],
    category: 'files',
  },
  {
    type: 'write_docx',
    icon: '&#x1F4D8;', // Blue book
    label: 'Write DOCX',
    description: 'Render text or Markdown-style report content to a workspace-scoped DOCX document using the Runtime stdlib DOCX writer. Documents carry a discreet AbstractFramework/AbstractFlow identity (workflow version, report date, abstractframework.ai) by default.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'content', label: 'content', type: 'any' },
      { id: 'title', label: 'title', type: 'string', description: 'Optional DOCX document title.' },
      { id: 'branding', label: 'branding', type: 'any', description: 'Framework identity on the document (meta line, page footer, core properties). Default on with run provenance; set false to disable or pass an object to override fields (framework/app/url/date/workflow).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'bytes', label: 'bytes', type: 'number' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'sha256', label: 'sha256', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
    ],
    category: 'files',
  },
  {
    type: 'write_chart',
    icon: '&#x1F4CA;', // Bar chart
    label: 'Write Chart',
    description:
      'Render a STRUCTURED chart spec (pure data — never code) to a workspace-scoped PNG (+ a .pdf sibling) via the Runtime in-process matplotlib renderer. Spec kinds: layered (architecture boxes/arrows in columns) and line (trajectories). Same trust class and path containment as Write PDF — no shell, no tool approval. Render failures return ok:false + warnings (the flow continues) so callers keep honest text fallbacks.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file', description: 'Output PNG path (must end in .png); a .pdf sibling is written beside it.' },
      {
        id: 'spec',
        label: 'spec',
        type: 'object',
        description:
          'Chart spec. layered: {kind:"layered", title, caption, layers:[{label, nodes:[{id,label}]}], edges:[{from,to,label?,style:"solid"|"dashed"}]}. line: {kind:"line", title, caption, x_label, y_label, y_min?, series:[{label, points:[[x,y],...]}]}. Oversized specs are refused with ok:false (hard resource caps).',
      },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'ok', label: 'ok', type: 'boolean', description: 'True when the chart rendered and the PNG exists with real bytes.' },
      { id: 'rendered', label: 'rendered', type: 'boolean' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file', description: 'Rendered PNG path (null when not rendered).' },
      { id: 'pdf_path', label: 'pdf_path', type: 'string', description: 'PDF sibling path (null when unavailable).' },
      { id: 'error', label: 'error', type: 'string', description: 'Specific failure reason when ok is false (invalid spec, matplotlib unavailable, render failed).' },
      { id: 'warnings', label: 'warnings', type: 'array', description: '#FALLBACK-labeled degradation notes.' },
    ],
    category: 'files',
  },
  {
    type: 'list_folder_files',
    icon: '&#x1F4C1;',
    label: 'List Folder Files',
    description: 'List files inside a workspace-scoped server folder, with optional family and extension filters.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'folder_path', label: 'folder_path', type: 'workspace_folder' },
      { id: 'recursive', label: 'recursive', type: 'boolean', description: 'When true, recurse into subfolders.' },
      { id: 'family', label: 'family', type: 'string', description: 'Optional family filter: any | image | video | audio | document | text | code | json | archive | other.' },
      { id: 'extensions', label: 'extensions', type: 'array', description: 'Optional list of file extensions without dots.' },
      { id: 'include_directories', label: 'include_directories', type: 'boolean', description: 'When true, include folder entries in the structured results.' },
      { id: 'limit', label: 'limit', type: 'number', description: 'Maximum number of returned entries. Default: 500.' },
      { id: 'max_depth', label: 'max_depth', type: 'number', description: 'Optional recursive depth limit. Use 0 for unlimited depth.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'folder_path', label: 'folder_path', type: 'workspace_folder' },
      { id: 'files', label: 'files', type: 'array' },
      { id: 'entries', label: 'entries', type: 'array' },
      { id: 'count', label: 'count', type: 'number' },
      { id: 'truncated', label: 'truncated', type: 'boolean' },
    ],
    category: 'files',
  },
  {
    type: 'import_workspace_file',
    icon: '&#x2B07;',
    label: 'Import Server File',
    description: 'Snapshot a workspace-scoped server file into a runtime-owned Artifact for reuse across downstream steps and future runs.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'content_type', label: 'content_type', type: 'string', description: 'Optional MIME override when the filename extension is misleading.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'artifact', label: 'artifact', type: 'artifact' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'size_bytes', label: 'size_bytes', type: 'number' },
      { id: 'source_path', label: 'source_path', type: 'workspace_file' },
    ],
    category: 'files',
  },
  {
    type: 'read_artifact',
    icon: '&#x1F4C2;',
    label: 'Read Artifact',
    description: 'Read any Artifact payload and expose bounded text, JSON, or base64 projections plus content metadata.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'artifact', label: 'artifact', type: 'artifact' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'artifact', label: 'artifact', type: 'artifact' },
      { id: 'artifact_ref', label: 'artifact_ref', type: 'artifact' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
      { id: 'content_family', label: 'content_family', type: 'string' },
      { id: 'size_bytes', label: 'size_bytes', type: 'number' },
      { id: 'filename', label: 'filename', type: 'string' },
      { id: 'source_path', label: 'source_path', type: 'string' },
      { id: 'content', label: 'content', type: 'any' },
      { id: 'text', label: 'text', type: 'string' },
      { id: 'json', label: 'json', type: 'object' },
      { id: 'binary_base64', label: 'binary_base64', type: 'string' },
      { id: 'is_binary', label: 'is_binary', type: 'boolean' },
      { id: 'warnings', label: 'warnings', type: 'array' },
      { id: 'truncated', label: 'truncated', type: 'boolean' },
    ],
    category: 'files',
  },
  {
    type: 'export_artifact',
    icon: '&#x2B06;',
    label: 'Export Artifact',
    description: 'Write an Artifact payload to a workspace-scoped server file path.',
    headerColor: '#16A085',
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'artifact', label: 'artifact', type: 'artifact' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'artifact_id', label: 'artifact_id', type: 'string' },
      { id: 'file_path', label: 'file_path', type: 'workspace_file' },
      { id: 'bytes', label: 'bytes', type: 'number' },
      { id: 'sha256', label: 'sha256', type: 'string' },
      { id: 'content_type', label: 'content_type', type: 'string' },
    ],
    category: 'files',
  },
];

// Memory nodes - durable memory operations (notes, recall, KG, compaction).
// These nodes have execution pins and represent side effects.

// Mail nodes (operator wave 2026-10-25): deterministic, fixed-verb mail
// actions, no model involved. Exactly the runtime's contract (abstractruntime
// 0.12.0 mail_verbs.py + visualflow_compiler CAMERA_TOOL_INVOKE_ARG_PINS):
// each type compiles to ONE mail.* verb baked from the type; outputs are
// `result` + `success` plus the convenience pins `emails` / `artifact` /
// `message_id`. `mailbox` empty = the run's trigger mailbox, else the main one.
// Presets ("Mark as read", "Add label", "Notify me") set the verb's fixed
// arguments as pin defaults.
const MAILBOX_PIN: Pin = { id: 'mailbox', label: 'mailbox', type: 'string', description: 'Which mailbox (its id). Empty: the trigger’s mailbox, else your main one.' };
const IDS_PIN = (description: string): Pin => emailsPin('ids', 'emails', description);
const ID_PIN = (description: string): Pin => emailPin('id', 'email', description);
const MAIL_RESULT: Pin[] = [
  { id: 'exec-out', label: '', type: 'execution' },
  { id: 'result', label: 'result', type: 'object', description: 'What the mail server answered.' },
  { id: 'success', label: 'success', type: 'boolean', description: 'False when the mail action was refused (the result says why).' },
];
const MAIL_HEADER = '#D97706';
const MAIL_ICON = '&#x2709;'; // Envelope
const EXEC_IN: Pin = { id: 'exec-in', label: '', type: 'execution' };

function mailNode(type: NodeType, label: string, description: string, inputs: Pin[], extraOutputs: Pin[] = [], preset = false): NodeTemplate {
  return { type, icon: MAIL_ICON, label, description, headerColor: MAIL_HEADER, inputs: [EXEC_IN, ...inputs], outputs: [...MAIL_RESULT, ...extraOutputs], category: 'mail', ...(preset ? { preset: true } : {}) };
}

/** Preset → the verb's fixed arguments (pin defaults, applied by the runtime even without a pin). */
export const MAIL_PRESET_DEFAULTS: Readonly<Record<string, Record<string, JsonValue>>> = {
  'Mark as read': { seen: true },
  'Mark as unread': { seen: false },
  Flag: { flagged: true },
  Unflag: { flagged: false },
  'Notify me': { channel: 'me', alert: true },
};

const MAIL_NODES: NodeTemplate[] = [
  mailNode(
    'mail_search',
    'Search mail',
    'Find emails in a mailbox: by sender, recipient, subject, words, dates, unread / flagged, labels (set them in Properties). Outputs an Email list, newest first, without bodies (Get mail reads them).',
    [
      MAILBOX_PIN,
      { id: 'query', label: 'query', type: 'object', description: 'What to look for: from, to, subject, text, since, until, unseen, flagged, labels (Properties fills it).' },
      { id: 'folder', label: 'folder', type: 'string', description: 'The folder to search (empty: the inbox).' },
      { id: 'limit', label: 'limit', type: 'number', description: 'At most this many (the newest).' },
    ],
    [emailsPin('emails', 'emails', 'The emails found (Email list), newest first.')]
  ),
  mailNode('mail_get', 'Get mail', 'Read emails with their bodies and attachment lists.', [MAILBOX_PIN, IDS_PIN('The emails to read (Email list, or one Email).')], [
    emailsPin('emails', 'emails', 'The emails, with their bodies.'),
  ]),
  mailNode('mail_mark', 'Mark mail', 'Mark emails read / unread and flagged / not flagged.', [
    MAILBOX_PIN,
    IDS_PIN('The emails to mark.'),
    { id: 'seen', label: 'read', type: 'boolean', description: 'True: read. False: unread. Empty: unchanged.' },
    { id: 'flagged', label: 'flagged', type: 'boolean', description: 'True: flagged. False: not flagged. Empty: unchanged.' },
  ]),
  mailNode('mail_mark', 'Mark as read', 'Mark the emails as read.', [MAILBOX_PIN, IDS_PIN('The emails (from the trigger, Search mail or ForEach).')], [], true),
  mailNode('mail_mark', 'Mark as unread', 'Mark the emails as not read.', [MAILBOX_PIN, IDS_PIN('The emails.')], [], true),
  mailNode('mail_mark', 'Flag', 'Flag the emails.', [MAILBOX_PIN, IDS_PIN('The emails.')], [], true),
  mailNode('mail_mark', 'Unflag', 'Remove the emails’ flag.', [MAILBOX_PIN, IDS_PIN('The emails.')], [], true),
  mailNode('mail_label', 'Label mail', 'Add and / or remove labels on emails.', [
    MAILBOX_PIN,
    IDS_PIN('The emails to label.'),
    { id: 'add', label: 'add', type: 'array', description: 'Labels to add, e.g. ["triaged"].' },
    { id: 'remove', label: 'remove', type: 'array', description: 'Labels to remove.' },
  ]),
  mailNode('mail_label', 'Add label', 'Add labels to the emails.', [MAILBOX_PIN, IDS_PIN('The emails to label.'), { id: 'add', label: 'labels', type: 'array', description: 'The labels to add, e.g. ["triaged"].' }], [], true),
  mailNode('mail_label', 'Remove label', 'Remove labels from the emails.', [MAILBOX_PIN, IDS_PIN('The emails.'), { id: 'remove', label: 'labels', type: 'array', description: 'The labels to remove.' }], [], true),
  mailNode('mail_move', 'Move to folder', 'Move the emails to another folder of their mailbox.', [
    MAILBOX_PIN,
    IDS_PIN('The emails to move.'),
    { id: 'folder', label: 'folder', type: 'string', description: 'The folder to move them to (pick one in Properties).' },
  ]),
  mailNode('mail_delete', 'Delete', 'Move the emails to the Trash (deleted for good only with permanent on, under More options).', [
    MAILBOX_PIN,
    IDS_PIN('The emails to delete.'),
    { id: 'permanent', label: 'permanent', type: 'boolean', description: 'Off (default): to the Trash. On: deleted for good.' },
  ]),
  mailNode(
    'mail_send',
    'Send mail',
    'Send a new email from a mailbox that can send.',
    [
      MAILBOX_PIN,
      { id: 'to', label: 'to', type: 'array', description: 'Recipients (addresses).' },
      { id: 'cc', label: 'cc', type: 'array', description: 'Copied (addresses).' },
      { id: 'bcc', label: 'bcc', type: 'array', description: 'Blind-copied (addresses).' },
      { id: 'subject', label: 'subject', type: 'string', description: 'The subject.' },
      { id: 'text', label: 'text', type: 'string', description: 'The message as plain text.' },
      { id: 'html', label: 'html', type: 'string', description: 'Optional HTML version.' },
      { id: 'attachments', label: 'attachments', type: 'artifacts', description: 'Files to attach.' },
    ],
    [{ id: 'message_id', label: 'message_id', type: 'string', description: 'The Message-ID of the sent email.' }]
  ),
  mailNode(
    'mail_reply',
    'Reply',
    'Reply to the email, from its mailbox.',
    [
      MAILBOX_PIN,
      ID_PIN('The email to answer.'),
      { id: 'text', label: 'text', type: 'string', description: 'The answer as plain text.' },
      { id: 'html', label: 'html', type: 'string', description: 'Optional HTML version.' },
      { id: 'reply_all', label: 'reply all', type: 'boolean', description: 'Also answer everyone who received it.' },
    ],
    [{ id: 'message_id', label: 'message_id', type: 'string', description: 'The Message-ID of the reply.' }]
  ),
  mailNode(
    'mail_forward',
    'Forward',
    'Forward the email, with its attachments, to other people.',
    [
      MAILBOX_PIN,
      ID_PIN('The email to forward.'),
      { id: 'to', label: 'to', type: 'array', description: 'Recipients (addresses).' },
      { id: 'note', label: 'note', type: 'string', description: 'A note above the forwarded message.' },
    ],
    [{ id: 'message_id', label: 'message_id', type: 'string', description: 'The Message-ID of the forwarded email.' }]
  ),
  mailNode(
    'mail_attachment',
    'Get attachment',
    'Read one attachment of the email as a file.',
    [MAILBOX_PIN, ID_PIN('The email.'), { id: 'index', label: 'index', type: 'number', description: 'Which attachment: its index in the email’s attachments (from 0).' }],
    [{ id: 'artifact', label: 'file', type: 'artifact', description: 'The attachment, stored as a file.' }]
  ),
  {
    // An Email's fields as pins: a Break Object preset (the runtime already
    // knows break_object), its input typed `email`.
    type: 'break_object',
    icon: MAIL_ICON,
    label: 'Email fields',
    preset: true,
    description: 'The fields of one email as outputs: from, to, cc, subject, date, body_text, attachments, seen, flagged, labels…',
    headerColor: MAIL_HEADER,
    inputs: [emailPin('object', 'email', 'The email to read.')],
    outputs: emailFieldPins(),
    category: 'mail',
  },
  {
    type: 'publish_event',
    icon: '&#x1F4E1;', // Satellite antenna
    label: 'Publish to channel',
    description: 'Applications that subscribe to this channel receive it; with Alert on, you are notified on the tray, the Assistant, the watch and the phone.',
    headerColor: MAIL_HEADER,
    inputs: [
      EXEC_IN,
      { id: 'channel', label: 'channel', type: 'string', description: 'A name applications subscribe to (lowercase letters, digits, . _ -), e.g. results.' },
      { id: 'type', label: 'type', type: 'string', description: 'What kind of message it is, your own name (default: <channel>.message).' },
      { id: 'title', label: 'title', type: 'string', description: 'A short title (required).' },
      { id: 'body', label: 'body', type: 'string', description: 'The text (optional).' },
      { id: 'subject', label: 'subject', type: 'string', description: 'What it is about (optional).' },
      { id: 'data', label: 'data', type: 'object', description: 'Any extra JSON for the applications.' },
      { id: 'alert', label: 'alert', type: 'boolean', description: 'On: also notify me (tray, Assistant, watch or phone).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'result', label: 'result', type: 'object', description: 'The published event: event_id, sequence, alerted.' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'mail',
  },
  {
    // Publish to channel with Alert on (its fixed arguments are pin defaults).
    type: 'publish_event',
    icon: '&#x1F514;', // Bell
    label: 'Notify me',
    preset: true,
    description: 'Reach yourself: on all your channels (the tray, the watch or the phone, email) or the ones you choose in Properties. The one node that notifies you (On Flow End only records the outcome).',
    headerColor: MAIL_HEADER,
    inputs: [
      EXEC_IN,
      { id: 'title', label: 'title', type: 'string', description: 'What the notification says (required).' },
      { id: 'body', label: 'body', type: 'string', description: 'More text (optional).' },
      { id: 'data', label: 'data', type: 'object', description: 'Any extra JSON.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'result', label: 'result', type: 'object' },
      { id: 'success', label: 'success', type: 'boolean' },
    ],
    category: 'mail',
  },
];

const MEMORY_NODES: NodeTemplate[] = [
  {
    type: 'memory_note',
    icon: '&#x1F4DD;', // Memo
    label: 'Memorize',
    description: 'Store a durable memory note with optional tags/sources and a scope (run/session/global).',
    headerColor: '#2ECC71', // Green - memory
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      {
        id: 'keep_in_context',
        label: 'in_context',
        type: 'boolean',
        description:
          "When true, also insert the stored note into this run's context.messages (synthetic system message). If the pin is not connected, the node checkbox is used. Default: false.",
      },
      {
        id: 'scope',
        label: 'scope',
        type: 'string',
        description:
          'Where to store/index the note: run (this run), session (all runs with the same session_id; owned by an internal session memory run), or global (shared global memory run). If session_id is missing, session falls back to the run-tree root.',
      },
      { id: 'content', label: 'content', type: 'string', description: 'The note text to store durably (keep it short; prefer references in sources for large payloads).' },
      { id: 'location', label: 'location', type: 'string', description: 'Optional location label (where the note was produced, e.g. "flow:my_flow/node-12"). Useful for filtering.' },
      { id: 'tags', label: 'tags', type: 'object', description: 'Key/value tags for filtering (e.g. {topic:"memory", person:"laurent"}). Values must be strings.' },
      { id: 'sources', label: 'sources', type: 'object', description: 'Optional provenance refs (e.g. {run_id, span_ids, message_ids}). The note stores refs, not the full source content.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'note_id', label: 'note_id', type: 'string', description: 'The stored note’s span_id / artifact_id. Use it for Recall into context (span_ids) or for precise Recall.' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_query',
    icon: '&#x1F50D;', // Magnifying glass
    label: 'Recall',
    description: 'Query memory by text/tags and return structured results plus a rendered summary.',
    headerColor: '#2ECC71', // Green - memory
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'query', label: 'query', type: 'string', description: 'Keyword query (substring match over span metadata and small previews). Combined with tags/authors/locations using AND semantics.' },
      { id: 'recall_level', label: 'recall_level', type: 'string', description: 'Recall effort policy: urgent | standard | deep (optional; when set, applies bounded budgets and no-silent-downgrade semantics).' },
      { id: 'limit', label: 'limit', type: 'number', description: 'Maximum number of spans to return (limit_spans). Default: 5.' },
      { id: 'tags', label: 'tags', type: 'object', description: 'Tag filters as key→string or key→list[string]. Reserved key "kind" is ignored.' },
      { id: 'tags_mode', label: 'tags_mode', type: 'string', description: 'How to combine tag keys: all (AND) or any (OR). Within a single key, list values are OR.' },
      { id: 'usernames', label: 'usernames', type: 'array', description: 'Filter by created_by (actor id). Case-insensitive exact match. Empty means no filter.' },
      { id: 'locations', label: 'locations', type: 'array', description: 'Filter by location metadata (or tags.location). Case-insensitive exact match.' },
      { id: 'since', label: 'since', type: 'string', description: 'ISO8601 start time. Matches spans whose [from,to] intersects this range.' },
      { id: 'until', label: 'until', type: 'string', description: 'ISO8601 end time. Matches spans whose [from,to] intersects this range.' },
      {
        id: 'scope',
        label: 'scope',
        type: 'string',
        description:
          'Which span index to query: run | session | global | all. (all queries run+session+global. session uses session_id authority; if session_id is missing, it falls back to the run-tree root.)',
      },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'results', label: 'results', type: 'array', description: 'Structured match list (meta.matches). Use it to extract span_ids for Recall into context.' },
      { id: 'rendered', label: 'rendered', type: 'string', description: 'Human-readable recall summary (tool-style output string).' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_tag',
    icon: '&#x1F3F7;', // Label
    label: 'Tag memory',
    description: 'Apply/merge tags onto an existing memory span record (conversation span or memory note).',
    headerColor: '#2ECC71', // Green - memory
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'span_id', label: 'span_id', type: 'string', description: 'Target span_id (artifact id). Also accepts a 1-based span index as a string/number in some hosts.' },
      { id: 'scope', label: 'scope', type: 'string', description: 'Which span index to tag: run | session | global | all. (all tags every matching record across run+session+global; indices are not allowed with all.)' },
      { id: 'tags', label: 'tags', type: 'object', description: 'Key/value tags to set (values must be strings). Reserved key "kind" is ignored.' },
      { id: 'merge', label: 'merge', type: 'boolean', description: 'When true, merges with existing tags. When false, replaces the tag dict. Default: true.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'success', label: 'success', type: 'boolean', description: 'Whether the tag operation succeeded.' },
      { id: 'rendered', label: 'rendered', type: 'string', description: 'Human-readable result string.' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_compact',
    icon: '&#x1F5DC;', // Clamp (compression)
    label: 'Compact memory',
    description:
      'Runtime-owned compaction: archives older messages into an artifact span and inserts a summary message with an LLM-visible span_id handle.',
    headerColor: '#2ECC71', // Green - memory
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'preserve_recent', label: 'preserve_recent', type: 'number', description: 'Number of most recent non-system messages to keep verbatim (default 6).' },
      { id: 'compression_mode', label: 'compression_mode', type: 'string', description: 'light | standard | heavy (default standard).' },
      { id: 'focus', label: 'focus', type: 'string', description: 'Optional topic/focus hint for the compaction summary.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'span_id', label: 'span_id', type: 'string', description: 'The archived conversation span_id (artifact id). Use it for tagging or recall.' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_rehydrate',
    icon: '&#x1F4AC;', // Speech balloon
    label: 'Recall into context',
    description: 'Insert recalled message spans into the active context so future LLM/Agent calls can “see” them.',
    headerColor: '#2ECC71', // Green - memory
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'span_ids', label: 'span_ids', type: 'array', description: 'List of span_ids (artifact_ids) to insert into context.messages. Typically comes from Recall results.' },
      { id: 'placement', label: 'placement', type: 'string', description: 'Where to insert: after_summary | after_system | end.' },
      { id: 'recall_level', label: 'recall_level', type: 'string', description: 'Recall effort policy: urgent | standard | deep (optional; when set, applies bounded budgets and no-silent-downgrade semantics).' },
      { id: 'max_messages', label: 'max_messages', type: 'number', description: 'Optional cap on inserted messages across all spans (None/empty = unlimited). Useful to avoid huge contexts.' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'inserted', label: 'inserted', type: 'number', description: 'Number of messages inserted into context.messages.' },
      { id: 'skipped', label: 'skipped', type: 'number', description: 'Number of messages skipped (usually due to dedup).' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_kg_query',
    icon: '&#x1F50E;', // Magnifying glass
    label: 'KG Query',
    description: 'Query the AbstractMemory triple store (pattern filters + optional semantic query_text).',
    headerColor: '#8E44AD', // Purple - semantic memory
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.memory_kg_query,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'query_text', label: 'query_text', type: 'string', description: 'Optional semantic query. Requires embeddings to be configured in the host.' },
      { id: 'subject', label: 'subject', type: 'string', description: 'Optional subject filter (case-insensitive exact match).' },
      { id: 'predicate', label: 'predicate', type: 'string', description: 'Optional predicate filter (case-insensitive exact match).' },
      { id: 'object', label: 'object', type: 'string', description: 'Optional object filter (case-insensitive exact match).' },
      { id: 'since', label: 'since', type: 'string', description: 'Optional observed_at lower bound (ISO8601).' },
      { id: 'until', label: 'until', type: 'string', description: 'Optional observed_at upper bound (ISO8601).' },
      { id: 'active_at', label: 'active_at', type: 'string', description: 'Optional validity window selector (ISO8601). Filters assertions active at that time.' },
      { id: 'scope', label: 'scope', type: 'string', description: 'run | session | global | all (fan-out over run+session+global).' },
      { id: 'recall_level', label: 'recall_level', type: 'string', description: 'Recall effort policy: urgent | standard | deep (optional; when set, applies bounded budgets and no-silent-downgrade semantics).' },
      { id: 'owner_id', label: 'owner_id', type: 'string', description: 'Optional explicit owner id override (advanced; normally derived from scope).' },
      { id: 'min_score', label: 'min_score', type: 'number', description: 'Optional cosine similarity threshold (semantic query_text only). Range ~[-1..1]; start with 0.2–0.4.' },
      { id: 'max_input_tokens', label: 'max_input_tokens', type: 'number', description: 'Optional token budget for Active Memory packing (KG → prompt). If set, returns active_memory_text + packets.' },
      { id: 'model', label: 'model', type: 'model', description: 'Optional text model id used for token estimation (improves budgeting accuracy).' },
      { id: 'limit', label: 'limit', type: 'number', description: 'Max assertions to return (default 100).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'items', label: 'items', type: 'assertions', description: 'List of triple assertions (dicts).' },
      { id: 'count', label: 'count', type: 'number', description: 'Number of returned assertions.' },
      { id: 'ok', label: 'ok', type: 'boolean', description: 'True when query succeeded.' },
      { id: 'packets', label: 'packets', type: 'array', description: 'Packed Memory Packets (v0) for Active Memory injection (when max_input_tokens is set).' },
      { id: 'active_memory_text', label: 'active_memory_text', type: 'string', description: 'Token-budgeted Active Memory block (when max_input_tokens is set).' },
      { id: 'packed_count', label: 'packed_count', type: 'number', description: 'Number of packets included in active_memory_text.' },
      { id: 'dropped', label: 'dropped', type: 'number', description: 'Packets dropped due to the Active Memory token budget.' },
      { id: 'estimated_tokens', label: 'estimated_tokens', type: 'number', description: 'Estimated token count of active_memory_text.' },
      { id: 'raw', label: 'raw', type: 'object', description: 'Raw result object (debug).' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_kg_resolve',
    icon: '&#x1F50D;', // Left-pointing magnifying glass
    label: 'KG Resolve Entity',
    description: 'Resolve candidate ex:* entity ids by label (+ optional rdf:type filter), using bounded exact-match rules and optional semantic fallback.',
    headerColor: '#8E44AD', // Purple - semantic memory
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.memory_kg_resolve,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'label', label: 'label', type: 'string', description: 'Entity label text to resolve (case-insensitive; whitespace collapsed).' },
      { id: 'expected_type', label: 'expected_type', type: 'string', description: 'Optional rdf:type filter (e.g. schema:person, skos:concept).' },
      { id: 'scope', label: 'scope', type: 'string', description: 'run | session | global | all (fan-out over run+session+global).' },
      { id: 'recall_level', label: 'recall_level', type: 'string', description: 'Recall effort policy: urgent | standard | deep (optional; no silent downgrade).' },
      { id: 'max_candidates', label: 'max_candidates', type: 'number', description: 'Optional cap on returned candidates (default depends on recall_level; max 50).' },
      { id: 'min_score', label: 'min_score', type: 'number', description: 'Optional cosine similarity threshold for semantic fallback (when enabled).' },
      { id: 'include_semantic', label: 'include_semantic', type: 'boolean', description: 'Optional override to disable/enable semantic fallback (defaults depend on recall_level).' },
      { id: 'owner_id', label: 'owner_id', type: 'string', description: 'Optional explicit owner id override (advanced; normally derived from scope).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'candidates', label: 'candidates', type: 'array', description: 'Resolved candidates (bounded list): {id,label,types,scope,owner_id,score,evidence}.' },
      { id: 'count', label: 'count', type: 'number', description: 'Number of returned candidates.' },
      { id: 'ok', label: 'ok', type: 'boolean', description: 'True when the resolver executed successfully.' },
      { id: 'raw', label: 'raw', type: 'object', description: 'Raw result object (debug).' },
    ],
    category: 'memory',
  },
  {
    type: 'memact_compose',
    icon: '&#x1F9E9;', // Puzzle piece
    label: 'MemAct Compose',
    description: 'Map KG query results (packets/items) into MemAct CURRENT CONTEXT and render a MemAct system prompt for inspection.',
    headerColor: '#16A085', // Teal - memory composition
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'kg_result', label: 'kg_result', type: 'object', description: 'Connect memory_kg_query.raw (or the full node output).' },
      { id: 'stimulus', label: 'stimulus', type: 'string', description: 'Optional stimulus label for trace (defaults to query_text/task).' },
      { id: 'marker', label: 'marker', type: 'string', description: 'Prefix marker used to replace previous KG-composed context entries. Default: KG:' },
      { id: 'max_items', label: 'max_items', type: 'number', description: 'Optional cap on inserted packets (after packetization/packing).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'ok', label: 'ok', type: 'boolean', description: 'True when composition succeeded.' },
      { id: 'delta', label: 'delta', type: 'object', description: 'MemAct delta applied to Active Memory (current_context added/removed).' },
      { id: 'trace', label: 'trace', type: 'object', description: 'JSON-safe composition trace (selected packets, budgets, warnings).' },
      { id: 'active_memory', label: 'active_memory', type: 'object', description: 'Raw MemAct Active Memory object (run.vars._runtime.active_memory).' },
      { id: 'memact_blocks', label: 'memact_blocks', type: 'array', description: 'Rendered MemAct block list (for UI/debug).' },
      { id: 'memact_system_prompt', label: 'memact_system_prompt', type: 'string', description: 'Rendered MemAct system prompt (memory blueprints + blocks).' },
    ],
    category: 'memory',
  },
  {
    type: 'memory_kg_assert',
    icon: '&#x1F9E0;', // Brain
    label: 'KG Assert',
    description: 'Append triple assertions into AbstractMemory (provenance-first, no destructive updates).',
    headerColor: '#8E44AD', // Purple - semantic memory
    gatewayCapability: NODE_GATEWAY_CAPABILITIES.memory_kg_assert,
    inputs: [
      { id: 'exec-in', label: '', type: 'execution' },
      { id: 'assertions', label: 'assertions', type: 'assertions', description: 'List of {subject,predicate,object,...} assertion objects.' },
      { id: 'scope', label: 'scope', type: 'string', description: 'run | session | global. Determines the owner_id when not explicitly provided.' },
      { id: 'span_id', label: 'span_id', type: 'string', description: 'Optional provenance pointer to a runtime span/artifact id.' },
      { id: 'owner_id', label: 'owner_id', type: 'string', description: 'Optional explicit owner id override (advanced; normally derived from scope).' },
      {
        id: 'attributes_defaults',
        label: 'attributes_defaults',
        type: 'object',
        description: 'Optional attributes merged into each assertion.attributes (defaults only; assertion keys win).',
      },
      { id: 'allow_custom_predicates', label: 'allow_custom_predicates', type: 'boolean', description: 'If true, allow custom predicates under the ex:* namespace (advanced; default false).' },
    ],
    outputs: [
      { id: 'exec-out', label: '', type: 'execution' },
      { id: 'assertion_ids', label: 'assertion_ids', type: 'array', description: 'IDs assigned by the store (implementation-specific).' },
      { id: 'count', label: 'count', type: 'number', description: 'Number of asserted triples.' },
      { id: 'ok', label: 'ok', type: 'boolean', description: 'True when assertion succeeded.' },
    ],
    category: 'memory',
  },
];

// Math nodes - keep as a dedicated category for scanability.
const PALETTE_MATH_NODES: NodeTemplate[] = [
  ...MATH_NODES.map((n) => ({ ...n, category: 'math' })),
];

// Data/Utils nodes - pure utilities for manipulating values.
// Keep literals + variables as separate categories for palette scanability.
const PALETTE_DATA_NODES: NodeTemplate[] = [
  ...STRING_NODES.map((n) => ({ ...n, category: 'data' })),
  ...DATA_NODES.map((n) => ({ ...n, category: 'data' })),
];

const SCHEMA_NODES: NodeTemplate[] = [
  {
    type: 'edit_json_schema',
    icon: '&#x1F4CB;',
    label: 'Add Schema Fields',
    description:
      'Add fields to an incoming JSON Schema object. Existing schema fields are preserved; if the input is unavailable, outputs only the added fields.',
    headerColor: '#00FFFF',
    inputs: [
      {
        id: 'schema',
        label: 'schema',
        type: 'json_schema',
        description: 'Base JSON Schema object. Leave unconnected to output only the added fields.',
      },
    ],
    outputs: [
      {
        id: 'schema',
        label: 'schema',
        type: 'json_schema',
        description: 'JSON Schema with added fields.',
      },
    ],
    category: 'schema',
  },
];

const PALETTE_CORE_NODES: NodeTemplate[] = CORE_NODES.filter((n) => n.category !== 'media');
const MEDIA_NODES: NodeTemplate[] = CORE_NODES.filter((n) => n.category === 'media');

// All categories
export const NODE_CATEGORIES: Record<string, NodeCategory> = {
  events: {
    label: 'Events',
    icon: '&#x1F514;', // Bell - for events/triggers
    nodes: EVENT_NODES,
  },
  waits: {
    label: 'Waits',
    icon: '&#x23F8;', // Pause
    nodes: WAIT_NODES,
  },
  core: {
    label: 'Core',
    icon: '&#x26A1;', // Lightning
    nodes: PALETTE_CORE_NODES,
  },
  media: {
    label: 'Media',
    icon: '&#x1F3A8;', // Palette/media
    nodes: MEDIA_NODES,
  },
  entity: {
    label: 'Entity Mind',
    icon: '&#x1F9E0;', // Brain — the entity cognition lane
    nodes: ENTITY_NODES,
  },
  files: {
    label: 'Files',
    icon: '&#x1F4C1;', // Folder
    nodes: FILE_NODES,
  },
  mail: {
    label: 'Mail and publish',
    icon: '&#x2709;', // Envelope
    nodes: MAIL_NODES,
  },
  memory: {
    label: 'Memory',
    icon: '&#x1F9E0;', // Brain
    nodes: MEMORY_NODES,
  },
  control: {
    label: 'Control',
    icon: '&#x1F500;', // Shuffle
    nodes: CONTROL_NODES,
  },
  literals: {
    label: 'Literals',
    icon: '&#x270F;', // Pencil - constants/values
    nodes: LITERAL_NODES,
  },
  artifacts: {
    label: 'Artifacts',
    icon: '&#x1F4CE;', // Paperclip
    nodes: ARTIFACT_LITERAL_NODES,
  },
  schema: {
    label: 'Schema',
    icon: '&#x1F4CB;', // Clipboard
    nodes: SCHEMA_NODES,
  },
  variables: {
    label: 'Variables',
    icon: '&#x1F4E6;', // Package-ish
    nodes: VARIABLE_NODES,
  },
  math: {
    label: 'Math',
    icon: '&#x1F522;', // 123
    nodes: PALETTE_MATH_NODES,
  },
  data: {
    label: 'Transforms',
    icon: '&#x1F6E0;', // Hammer & wrench
    nodes: PALETTE_DATA_NODES,
  },
};

const ALL_NODE_TEMPLATES: NodeTemplate[] = Object.values(NODE_CATEGORIES).flatMap((cat) => cat.nodes);
// Keep the *first* template as the canonical “type → template” mapping.
// Some palette entries intentionally reuse the same `type` with different pin types/UX
// (e.g. `literal_json` vs `Assertion`), but load/normalization should stay stable.
const NODE_TEMPLATE_BY_TYPE: Map<NodeType, NodeTemplate> = (() => {
  const map = new Map<NodeType, NodeTemplate>();
  for (const t of ALL_NODE_TEMPLATES) {
    if (!map.has(t.type) && !t.preset) map.set(t.type, t);
  }
  return map;
})();

// Get all node templates flattened
export function getAllNodeTemplates(): NodeTemplate[] {
  return ALL_NODE_TEMPLATES;
}

// Get template by type
export function getNodeTemplate(type: NodeType): NodeTemplate | undefined {
  return NODE_TEMPLATE_BY_TYPE.get(type);
}

function artifactLiteralDefault(label: string): Record<string, JsonValue> | null {
  if (label === 'text_artifact') return { $artifact: '', content_type: 'text/plain', modality: 'text' };
  if (label === 'image_artifact') return { $artifact: '', content_type: 'image/png', modality: 'image' };
  if (label === 'voice_artifact') return { $artifact: '', content_type: 'audio/wav', modality: 'voice' };
  if (label === 'music_artifact') return { $artifact: '', content_type: 'audio/wav', modality: 'music' };
  if (label === 'video_artifact') return { $artifact: '', content_type: 'video/mp4', modality: 'video' };
  return null;
}

// Create default node data from template
export function createNodeData(template: NodeTemplate): FlowNodeData {
  const defaultCodeBodyBase = 'return _input';
  const defaultCodeBody = template.type === 'code'
    ? upsertPythonAvailableVariablesComments(defaultCodeBodyBase, template.inputs)
    : defaultCodeBodyBase;

  return {
    nodeType: template.type,
    label: template.label,
    icon: template.icon,
    headerColor: template.headerColor,
    inputs: [...template.inputs],
    outputs: [...template.outputs],
    // Default pin values for input-driven nodes.
    // max_iterations seed: AGENT_MAX_ITERATIONS_DEFAULT (operator 2026-11-08:
    // 50 everywhere). The workflow decides — an explicit pin is authoritative
    // design; the seed only applies when the author has not chosen.
    ...(template.type === 'agent' && { pinDefaults: { max_iterations: AGENT_MAX_ITERATIONS_DEFAULT } }),
    ...(template.type === 'decide' && { pinDefaults: { question_type: 'choice' } }),
    ...(template.type === 'loop_limit' && { pinDefaults: { max: 3 } }),
    ...(template.type === 'publish_event' && !(template.label in MAIL_PRESET_DEFAULTS) ? { pinDefaults: { channel: 'results', alert: false } } : {}),
    ...(MAIL_PRESET_DEFAULTS[template.label] ? { pinDefaults: { ...MAIL_PRESET_DEFAULTS[template.label] } } : {}),
    ...(template.type === 'model_residency' && {
      pinDefaults: {
        operation: 'load',
        task: 'text_generation',
      },
      effectConfig: {
        operation: 'load',
        task: 'text_generation',
      },
    }),
    // No `steps` default: the image backend knows its model's step count (a
    // distilled FLUX.2 klein wants 4, a base model 20–50); a pinned 20 ran every
    // klein image five times longer than needed (operator 2026-10-16 17:35).
    ...(template.type === 'generate_image' && {
      pinDefaults: {
        format: 'png',
      },
    }),
    ...((template.type === 'edit_image' || template.type === 'image_to_image') && {
      pinDefaults: {
        format: 'png',
      },
    }),
    ...(template.type === 'upscale_image' && {
      pinDefaults: {
        format: 'png',
        resolution: '2x',
        softness: 0.25,
      },
    }),
    ...((template.type === 'generate_video' || template.type === 'text_to_video' || template.type === 'image_to_video') && {
      pinDefaults: {
        format: 'mp4',
        width: 512,
        height: 512,
        frames: 41,
        fps: 24,
        steps: 20,
        guidance_scale: 5.0,
      },
    }),
    ...(template.type === 'generate_voice' && {
      pinDefaults: {
        format: 'wav',
        quality_preset: 'standard',
        speed: 1.0,
      },
    }),
    // generate_music: no format by default. The model writes its own (MiniMax-Music3 WAV, ElevenLabs Music
    // MP3); a node that names one asks for exactly that.
    ...(template.type === 'transcribe_audio' && {
      pinDefaults: {
        format: 'json',
        temperature: 0,
      },
    }),
    ...(template.type === 'listen_voice' && {
      pinDefaults: {
        max_duration_s: 30,
      },
    }),
    // Default code for code nodes
    ...(template.type === 'code' && {
      pinDefaults: {
        permissions: 'sandbox',
      },
      codeBody: defaultCodeBody,
      code: generatePythonTransformCode(template.inputs, defaultCodeBody),
      functionName: 'transform',
    }),
    // Default literal values
    ...(template.type === 'literal_string' && { literalValue: '' }),
    ...(template.type === 'literal_number' && { literalValue: 0 }),
    ...(template.type === 'literal_boolean' && { literalValue: false }),
    ...(template.type === 'literal_json' && { literalValue: {} }),
    ...(template.type === 'literal_json' &&
      template.outputs.some((p) => p.type === 'memory') && {
        literalValue: {
          use_session_attachments: true,
          use_span_memory: false,
          use_semantic_search: false,
          use_kg_memory: true,
          memory_query: '',
          memory_scope: 'session',
          recall_level: 'standard',
          max_span_messages: 24,
          kg_max_input_tokens: 1200,
          kg_limit: 80,
          kg_min_score: 0.35,
          kg_write_scope: 'session',
          kg_domain_focus: '',
          kg_max_out_tokens: 0,
        },
      }),
    ...(template.type === 'literal_json' &&
      (() => {
        const output = template.outputs.find((p) => artifactLiteralDefault(p.label));
        const value = output ? artifactLiteralDefault(output.label) : null;
        return value ? { literalValue: value } : {};
      })()),
    ...(template.type === 'json_schema' && {
      literalValue: {
        type: 'object',
        properties: { data: { type: 'string' } },
        required: ['data'],
      },
    }),
    ...(template.type === 'edit_json_schema' && { literalValue: {} }),
    ...(template.type === 'literal_array' && { literalValue: [] }),
    ...(template.type === 'tool_parameters' && { toolParametersConfig: { tool: '' } }),
    // A preset Break Object (Email fields, Break Email) comes with its fields chosen.
    ...(template.type === 'break_object' && { breakConfig: { selectedPaths: template.outputs.map((p) => p.id) } }),
    ...(template.type === 'concat' && { concatConfig: { separator: ' ' } }),
    ...(template.type === 'switch' && { switchConfig: { cases: [] } }),
    ...(template.type === 'on_event' && { eventConfig: { name: 'my_event', scope: 'session' } }),
    ...(template.type === 'on_schedule' && { eventConfig: { schedule: '15s', recurrent: true } }),
    ...(template.type === 'model_catalog' && { modelCatalogConfig: { allowedProviders: [], allowedModels: [], index: 0 } }),
    ...(template.type === 'provider_models' && { providerModelsConfig: { provider: '', capabilityRoute: 'output.text', allowedModels: [] } }),
    ...(template.type === 'emit_event' && { effectConfig: { name: 'my_event', scope: 'session', sessionId: '' } }),
  };
}

const CANONICAL_TEMPLATE_PIN_NODE_TYPES = new Set<string>([
  // Decision: a saved node gets the template's `provider` pin and the `question_type` enum
  // schema (its typed outputs are re-derived afterwards, utils/decisionPins.ts).
  'decide',
  'generate_image',
  'edit_image',
  'image_to_image',
  'upscale_image',
  'generate_video',
  'text_to_video',
  'image_to_video',
  'generate_voice',
  'generate_music',
  'transcribe_audio',
  'listen_voice',
]);

const RETIRED_TEMPLATE_INPUT_PIN_IDS: Record<string, Set<string>> = {
  generate_image: new Set(['size']),
  edit_image: new Set(['size', 'width', 'height']),
  image_to_image: new Set(['size', 'width', 'height']),
};

function upsertTemplatePins(templatePins: Pin[], pins: Pin[]): Pin[] {
  const next = [...pins];
  const templateById = new Map(templatePins.map((pin) => [pin.id, pin] as const));

  const mergeExisting = (pin: Pin, templatePin: Pin): Pin => {
    const hasOwnDescription = typeof pin.description === 'string' && pin.description.trim().length > 0;
    return {
      ...pin,
      label: templatePin.label,
      type: templatePin.type,
      description: hasOwnDescription ? pin.description : templatePin.description,
      ...(templatePin.schema && !pin.schema ? { schema: templatePin.schema } : {}),
    };
  };

  for (let i = 0; i < next.length; i += 1) {
    const templatePin = templateById.get(next[i].id);
    if (templatePin) next[i] = mergeExisting(next[i], templatePin);
  }

  for (let i = 0; i < templatePins.length; i += 1) {
    const templatePin = templatePins[i];
    if (next.some((pin) => pin.id === templatePin.id)) continue;

    let insertAt = next.length;
    for (let prev = i - 1; prev >= 0; prev -= 1) {
      const idx = next.findIndex((pin) => pin.id === templatePins[prev].id);
      if (idx >= 0) {
        insertAt = idx + 1;
        break;
      }
    }
    if (insertAt === next.length) {
      for (let later = i + 1; later < templatePins.length; later += 1) {
        const idx = next.findIndex((pin) => pin.id === templatePins[later].id);
        if (idx >= 0) {
          insertAt = idx;
          break;
        }
      }
    }
    next.splice(insertAt, 0, templatePin);
  }

  return next;
}

/**
 * Best-effort: merge template pin metadata into a node's pins.
 *
 * Why:
 * - Older saved flows may have `inputs/outputs` persisted without `description`.
 * - Media nodes are a stable capability surface; older saved flows should pick up
 *   newly supported controls like seed/guidance without recreating the node.
 * - We want tooltips to appear reliably even for legacy flows, without forcing migrations.
 *
 * Rules:
 * - Never overwrite an explicit pin.description already stored on the node.
 * - Only merge by pin id; dynamic pins remain untouched.
 */
export function mergePinDocsFromTemplate(
  templateData: FlowNodeData,
  nodeData: FlowNodeData
): FlowNodeData {
  const normalizeCodeNode = (data: FlowNodeData): FlowNodeData => {
    if (data.nodeType !== 'code') return data;
    // PURE code nodes exist: generator-built flows (co-scientist, deep-research,
    // meta-*) deliberately omit execution pins so the runtime compiler
    // classifies the node as pure/lazily-evaluated data flow. Appending the
    // template's exec pins here (a) rendered dead exec triangles the graph
    // never fills, and (b) — the real hazard — persisted them on the next
    // save, flipping the runtime classification to exec-unreachable so the
    // node silently never ran. Template pins are only backfilled for the
    // pin KIND the author used; execution pins are never invented.
    const existingInputs = Array.isArray(data.inputs) ? data.inputs : [];
    const existingOutputs = Array.isArray(data.outputs) ? data.outputs : [];
    const isPureCodeNode =
      !existingInputs.some((pin) => pin.type === 'execution') &&
      !existingOutputs.some((pin) => pin.type === 'execution');
    const templateInputsById = new Map(templateData.inputs.map((p) => [p.id, p] as const));
    const templateOutputsById = new Map(templateData.outputs.map((p) => [p.id, p] as const));
    // AUTHOR-SHAPED pin sets get no template backfill: a generator/host-built
    // code node that declares its own data pins (custom inputs like
    // `loop_state`, or LABELED result outputs like `report`/`branch`) chose
    // its surface deliberately — appending the template's `input`/`output`/
    // `success`/`execution` pins renders dead handles nobody wired and
    // persists them on the next save. Backfill only applies while the pin set
    // is still template-shaped (every existing id is a template id) — the
    // legacy-flow repair this merge exists for. `permissions` is exempt from
    // the shape test (every code node carries it).
    const authorShapedInputs = existingInputs.some(
      (pin) => pin.type !== 'execution' && pin.id !== 'permissions' && !templateInputsById.has(pin.id)
    );
    const authorShapedOutputs = existingOutputs.some(
      (pin) => pin.type !== 'execution' && !templateOutputsById.has(pin.id)
    );
    const seenInputs = new Set<string>();
    const inputs = existingInputs.map((pin) => {
      seenInputs.add(pin.id);
      const templatePin = templateInputsById.get(pin.id);
      return templatePin ? { ...pin, label: templatePin.label, type: templatePin.type, description: pin.description || templatePin.description } : pin;
    });
    for (const templatePin of templateData.inputs) {
      if (seenInputs.has(templatePin.id)) continue;
      if (isPureCodeNode && templatePin.type === 'execution') continue;
      if (authorShapedInputs && templatePin.type !== 'execution' && templatePin.id !== 'permissions') continue;
      inputs.push(templatePin);
    }
    const seen = new Set<string>();
    const outputs = existingOutputs.map((pin) => {
      seen.add(pin.id);
      const templatePin = templateOutputsById.get(pin.id);
      return templatePin ? { ...pin, label: templatePin.label, type: templatePin.type, description: pin.description || templatePin.description } : pin;
    });
    for (const templatePin of templateData.outputs) {
      if (seen.has(templatePin.id)) continue;
      if (isPureCodeNode && templatePin.type === 'execution') continue;
      if (authorShapedOutputs && templatePin.type !== 'execution') continue;
      outputs.push(templatePin);
    }
    const nextDefaults = { ...(data.pinDefaults || {}) };
    if (typeof nextDefaults.permissions !== 'string' || !nextDefaults.permissions.trim()) {
      nextDefaults.permissions = 'sandbox';
    }
    const codeBody = typeof data.codeBody === 'string' ? data.codeBody : null;
    return {
      ...data,
      inputs,
      outputs,
      pinDefaults: nextDefaults,
      ...(codeBody !== null ? { code: generatePythonTransformCode(inputs, codeBody) } : {}),
    };
  };

  const mergePins = (templatePins: Pin[], pins: Pin[]): Pin[] => {
    const byId = new Map(templatePins.map((p) => [p.id, p] as const));
    return pins.map((p) => {
      const t = byId.get(p.id);
      if (!t) return p;
      const hasOwn = typeof p.description === 'string' && p.description.trim().length > 0;
      if (hasOwn) return p;
      const templ = typeof t.description === 'string' && t.description.trim().length > 0 ? t.description : undefined;
      return templ ? { ...p, description: templ } : p;
    });
  };

  const upsertCanonicalTemplatePins = (data: FlowNodeData): FlowNodeData => {
    if (!CANONICAL_TEMPLATE_PIN_NODE_TYPES.has(data.nodeType)) return data;
    const retiredInputIds = RETIRED_TEMPLATE_INPUT_PIN_IDS[data.nodeType];
    const inputs = retiredInputIds
      ? (Array.isArray(data.inputs) ? data.inputs : []).filter((pin) => !retiredInputIds.has(pin.id))
      : Array.isArray(data.inputs)
        ? data.inputs
        : [];
    return {
      ...data,
      inputs: upsertTemplatePins(templateData.inputs, inputs),
      outputs: upsertTemplatePins(templateData.outputs, Array.isArray(data.outputs) ? data.outputs : []),
    };
  };

  const normalizeRetiredMediaDefaults = (data: FlowNodeData): FlowNodeData => {
    if (!(data.nodeType === 'generate_image' || data.nodeType === 'edit_image' || data.nodeType === 'image_to_image')) {
      return data;
    }
    const pinDefaults = { ...(data.pinDefaults || {}) };
    let changed = false;
    const hasExplicitImageRoute = (...keys: string[]): boolean =>
      keys.some((key) => typeof pinDefaults[key] === 'string' && String(pinDefaults[key]).trim().length > 0);
    if (pinDefaults.size !== undefined) {
      delete pinDefaults.size;
      changed = true;
    }
    if (pinDefaults.guidance_scale === 7.5) {
      delete pinDefaults.guidance_scale;
      changed = true;
    }
    if (data.nodeType === 'edit_image' || data.nodeType === 'image_to_image') {
      for (const key of ['width', 'height'] as const) {
        if (pinDefaults[key] !== undefined) {
          delete pinDefaults[key];
          changed = true;
        }
      }
    }
    if (
      data.nodeType === 'generate_image' &&
      pinDefaults.width === 512 &&
      pinDefaults.height === 512 &&
      !hasExplicitImageRoute('image_provider', 'imageProvider', 'provider', 'image_model', 'imageModel', 'model')
    ) {
      delete pinDefaults.width;
      delete pinDefaults.height;
      changed = true;
    }
    return changed ? { ...data, pinDefaults } : data;
  };

  const normalized = normalizeRetiredMediaDefaults(upsertCanonicalTemplatePins(normalizeCodeNode(nodeData)));

  return {
    ...normalized,
    inputs: mergePins(templateData.inputs, normalized.inputs),
    outputs: mergePins(templateData.outputs, normalized.outputs),
  };
}
