import { describe, expect, it } from 'vitest';
import type { Edge, Node } from 'reactflow';
import type { FlowNodeData } from '../types/flow';
import { createNodeData, getNodeTemplate } from '../types/nodes';
import { getNodePinDisclosure, hasNonDefaultConfiguredPinValue } from './nodePinDisclosure';
import { fromVisualFlow, toVisualFlow } from './serialization';
import { validateConnection } from './validation';

function nodeData(type: FlowNodeData['nodeType']): FlowNodeData {
  const template = getNodeTemplate(type);
  if (!template) throw new Error(`missing template: ${type}`);
  return structuredClone(createNodeData(template));
}

function disclosure(
  data: FlowNodeData,
  options: {
    input?: string[];
    output?: string[];
    expanded?: boolean;
    thinkingSupport?: { supported?: boolean | null };
  } = {}
) {
  return getNodePinDisclosure({
    data,
    inputs: data.inputs,
    outputs: data.outputs,
    connectedInputPinIds: new Set(options.input || []),
    connectedOutputPinIds: new Set(options.output || []),
    expanded: Boolean(options.expanded),
    thinkingSupport: options.thinkingSupport,
  });
}

function ids(pins: { id: string }[]): string[] {
  return pins.map((pin) => pin.id);
}

describe('node pin disclosure policy', () => {
  it('compacts image generation to primary authoring pins and artifact output', () => {
    const data = nodeData('generate_image');
    const result = disclosure(data);

    expect(ids(result.inputPins)).toEqual(['exec-in', 'prompt']);
    expect(ids(result.outputPins)).toEqual(['exec-out', 'image_artifact']);
    expect(result.hiddenCount).toBeGreaterThan(0);
    expect(result.expandable).toBe(true);
  });

  it('compacts image upscale to source and result artifact pins', () => {
    const data = nodeData('upscale_image');
    const result = disclosure(data);

    expect(data.pinDefaults?.resolution).toBe('2x');
    expect(data.pinDefaults?.softness).toBe(0.25);
    expect(ids(result.inputPins)).toEqual(['exec-in', 'image_artifact']);
    expect(ids(result.outputPins)).toEqual(['exec-out', 'image_artifact']);
    expect(result.hiddenCount).toBeGreaterThan(1);
    expect(result.expandable).toBe(true);
  });

  it('shows connected advanced pins while collapsed', () => {
    const data = nodeData('generate_image');
    const result = disclosure(data, { input: ['width'], output: ['meta'] });

    expect(ids(result.inputPins)).toContain('width');
    expect(ids(result.outputPins)).toContain('meta');
  });

  it('does not treat materialized template defaults as authored values', () => {
    const data = nodeData('generate_image');

    // The image node pins no step count (the model's own default applies); its
    // materialized default is the format.
    expect(data.pinDefaults?.steps).toBeUndefined();
    expect(data.pinDefaults?.format).toBe('png');
    expect(hasNonDefaultConfiguredPinValue(data, 'format')).toBe(false);
    expect(ids(disclosure(data).inputPins)).not.toContain('format');
    expect(ids(disclosure(data).inputPins)).not.toContain('steps');
  });

  it('keeps non-default configured values visible while collapsed', () => {
    const data = nodeData('generate_image');
    data.pinDefaults = { ...(data.pinDefaults || {}), steps: 28 };

    expect(hasNonDefaultConfiguredPinValue(data, 'steps')).toBe(true);
    expect(ids(disclosure(data).inputPins)).toContain('steps');
  });

  it('compacts music generation to the prompt and the song (every request field is advanced)', () => {
    const data = nodeData('generate_music');
    const result = disclosure(data);
    expect(ids(result.inputPins)).toEqual(['exec-in', 'prompt']);
    expect(ids(result.outputPins)).toEqual(['exec-out', 'music_artifact']);
    for (const pinId of ['allow_early_end', 'fade_out_s', 'structure_fill', 'silence_after_song_end', 'lyrics']) {
      expect(ids(disclosure(data, { expanded: true }).inputPins)).toContain(pinId);
    }
  });

  it('shows a music format a saved flow carries on the compact node (no music format is a default)', () => {
    // A node saved with 0.14.2 carries `format: wav` and sends it: a backend that writes MP3 only
    // refuses it, so the compact node must show the pin the author has to clear.
    const data = nodeData('generate_music');
    expect(ids(disclosure(data).inputPins)).not.toContain('format');
    data.pinDefaults = { ...(data.pinDefaults || {}), format: 'wav' };
    expect(hasNonDefaultConfiguredPinValue(data, 'format')).toBe(true);
    expect(ids(disclosure(data).inputPins)).toContain('format');
  });

  it('hides unset LLM routing and diagnostics but keeps primary prompt/system', () => {
    const data = nodeData('llm_call');
    const result = disclosure(data);

    expect(ids(result.inputPins)).toEqual(['exec-in', 'system', 'prompt']);
    expect(ids(result.inputPins)).not.toContain('provider');
    expect(ids(result.inputPins)).not.toContain('model');
    expect(ids(result.outputPins)).toEqual(['exec-out', 'response']);
  });

  it('keeps configured LLM response schema visible while collapsed', () => {
    const data = nodeData('llm_call');
    data.pinDefaults = {
      ...(data.pinDefaults || {}),
      resp_schema: { type: 'object', properties: { answer: { type: 'string' } }, required: ['answer'] },
    };
    const result = disclosure(data);

    expect(ids(result.inputPins)).toContain('resp_schema');
    expect(ids(result.outputPins)).toEqual(['exec-out', 'response', 'data']);
  });

  it('shows structured data output when the response schema input is connected', () => {
    const data = nodeData('llm_call');
    const result = disclosure(data, { input: ['resp_schema'] });

    expect(ids(result.inputPins)).toContain('resp_schema');
    expect(ids(result.outputPins)).toEqual(['exec-out', 'response', 'data']);
  });

  it('keeps Agent structured data output visible when a response schema is configured', () => {
    const data = nodeData('agent');
    data.pinDefaults = {
      ...(data.pinDefaults || {}),
      resp_schema: { type: 'object', properties: { choice: { type: 'string' } }, required: ['choice'] },
    };
    const result = disclosure(data);

    expect(ids(result.outputPins)).toEqual(['exec-out', 'response', 'data']);
  });

  it('keeps Agent tools visible as a primary pin', () => {
    const data = nodeData('agent');
    const result = disclosure(data);

    expect(ids(result.inputPins)).toEqual(['exec-in', 'system', 'prompt', 'tools']);
  });

  it('folds max_output_tokens away until authored, then keeps it visible (0113)', () => {
    for (const type of ['llm_call', 'agent'] as const) {
      const data = nodeData(type);
      expect(ids(disclosure(data).inputPins)).not.toContain('max_output_tokens');

      data.pinDefaults = { ...(data.pinDefaults || {}), max_output_tokens: 2048 };
      expect(ids(disclosure(data).inputPins)).toContain('max_output_tokens');
    }
  });

  it('folds wait_event until/details as advanced pins (0113)', () => {
    const data = nodeData('wait_event');
    const collapsed = disclosure(data);
    expect(ids(collapsed.inputPins)).toEqual(['exec-in', 'event_key']);
    expect(ids(collapsed.inputPins)).not.toContain('until');
    expect(ids(collapsed.inputPins)).not.toContain('details');

    const connected = disclosure(data, { input: ['until'] });
    expect(ids(connected.inputPins)).toContain('until');

    const expanded = disclosure(data, { expanded: true });
    expect(ids(expanded.inputPins)).toContain('until');
    expect(ids(expanded.inputPins)).toContain('details');
  });

  it('keeps explicit LLM provider and model overrides visible', () => {
    const data = nodeData('llm_call');
    data.effectConfig = { provider: 'lmstudio', model: 'qwen/qwen3.6-35b-a3b' };
    const result = disclosure(data);

    expect(ids(result.inputPins)).toContain('provider');
    expect(ids(result.inputPins)).toContain('model');
  });

  it('suppresses thinking when the capability card does not say the model reasons', () => {
    const data = nodeData('llm_call');
    data.effectConfig = { provider: 'lmstudio', model: 'qwen/qwen3.6-35b-a3b' };
    // A name that USED to be matched by a text pattern: without served facts, no reasoning pin.
    expect(ids(disclosure(data, { expanded: true }).inputPins)).not.toContain('thinking');
    expect(ids(disclosure(data, { expanded: true, thinkingSupport: { supported: false } }).inputPins)).not.toContain('thinking');
  });

  it('shows thinking when the capability card says the model reasons, whatever its name', () => {
    const data = nodeData('llm_call');
    data.effectConfig = { provider: 'lmstudio', model: 'gemma-4-e4b-it' };
    const result = disclosure(data, { expanded: true, thinkingSupport: { supported: true } });

    expect(ids(result.inputPins)).toContain('thinking');
  });

  it('does not collapse nodes with only one optional pin', () => {
    const data = nodeData('answer_user');
    const result = disclosure(data);

    expect(ids(result.inputPins)).toEqual(['exec-in', 'message', 'level']);
    expect(result.hiddenCount).toBe(0);
    expect(result.expandable).toBe(false);
  });

  it('compacts generated video defaults without treating them as authored values', () => {
    const data = nodeData('generate_video');
    const result = disclosure(data);

    expect(ids(result.inputPins)).toEqual(['exec-in', 'prompt']);
    expect(ids(result.outputPins)).toEqual(['exec-out', 'video_artifact']);
    expect(result.hiddenCount).toBeGreaterThan(1);
  });

  it('surfaces plural media outputs when batch generation is configured', () => {
    const data = nodeData('generate_image');
    data.pinDefaults = {
      ...(data.pinDefaults || {}),
      count: 2,
      seeds: [101, 102],
    };
    const result = disclosure(data);

    expect(ids(result.inputPins)).toContain('count');
    expect(ids(result.inputPins)).toContain('seeds');
    expect(ids(result.outputPins)).toContain('image_artifacts');
  });

  it('leaves unlisted small transform nodes unchanged', () => {
    const data = nodeData('add');
    const result = disclosure(data);

    expect(ids(result.inputPins)).toEqual(ids(data.inputs));
    expect(ids(result.outputPins)).toEqual(ids(data.outputs));
    expect(result.hiddenCount).toBe(0);
  });

  it('exposes string predicate utility pins', () => {
    const empty = nodeData('is_empty_string');
    expect(empty.inputs).toEqual([{ id: 'text', label: 'value', type: 'any', description: 'A text or a list (an object too): empty text, no items, or nothing is empty.' }]);
    expect(empty.outputs).toEqual([{ id: 'result', label: 'result', type: 'boolean' }]);
    expect(ids(disclosure(empty).inputPins)).toEqual(['text']);

    const contains = nodeData('contains');
    expect(ids(contains.inputs)).toEqual(['text', 'pattern']);
    expect(contains.outputs).toEqual([{ id: 'result', label: 'result', type: 'boolean' }]);
    expect(ids(disclosure(contains).inputPins)).toEqual(['text', 'pattern']);
  });

  it('keeps serialized input and output arrays unchanged when pins are compacted', () => {
    const data = nodeData('generate_image');
    const result = disclosure(data);
    const nodes: Node<FlowNodeData>[] = [
      {
        id: 'image_1',
        type: 'custom',
        position: { x: 10, y: 20 },
        data,
      },
    ];
    const edges: Edge[] = [];

    expect(ids(result.inputPins)).not.toEqual(ids(data.inputs));
    expect(ids(result.outputPins)).not.toEqual(ids(data.outputs));

    const visualFlow = toVisualFlow('pin_disclosure_flow', 'Pin Disclosure Flow', nodes, edges);
    expect(ids(visualFlow.nodes[0].data.inputs)).toEqual(ids(data.inputs));
    expect(ids(visualFlow.nodes[0].data.outputs)).toEqual(ids(data.outputs));
    expect(visualFlow.nodes[0].data.pinDefaults).toEqual(data.pinDefaults);
  });

  it('round-trips enum response schemas stored in pinDefaults', () => {
    const data = nodeData('llm_call');
    data.pinDefaults = {
      ...(data.pinDefaults || {}),
      resp_schema: {
        type: 'object',
        properties: {
          choice: {
            type: 'string',
            enum: ['approve', 'reject'],
          },
        },
        required: ['choice'],
      },
    };
    const nodes: Node<FlowNodeData>[] = [
      {
        id: 'llm_1',
        type: 'custom',
        position: { x: 10, y: 20 },
        data,
      },
    ];
    const visualFlow = toVisualFlow('enum_schema_flow', 'Enum Schema Flow', nodes, []);
    const roundTrip = fromVisualFlow(visualFlow);

    expect(visualFlow.nodes[0].data.pinDefaults?.resp_schema).toEqual(data.pinDefaults.resp_schema);
    expect(roundTrip.nodes[0].data.pinDefaults?.resp_schema).toEqual(data.pinDefaults.resp_schema);
  });

  it('wires structured LLM data directly into Break Object while response stays text', () => {
    const llmData = nodeData('llm_call');
    llmData.pinDefaults = {
      ...(llmData.pinDefaults || {}),
      resp_schema: {
        type: 'object',
        properties: {
          choice: { type: 'string', enum: ['summarize', 'classify'] },
          confidence: { type: 'number' },
        },
        required: ['choice'],
      },
    };
    const breakData = nodeData('break_object');
    const nodes: Node<FlowNodeData>[] = [
      { id: 'llm_1', type: 'custom', position: { x: 0, y: 0 }, data: llmData },
      { id: 'break_1', type: 'custom', position: { x: 320, y: 0 }, data: breakData },
    ];

    expect(
      validateConnection(nodes, [], {
        source: 'llm_1',
        sourceHandle: 'data',
        target: 'break_1',
        targetHandle: 'object',
      })
    ).toBe(true);
    expect(
      validateConnection(nodes, [], {
        source: 'llm_1',
        sourceHandle: 'response',
        target: 'break_1',
        targetHandle: 'object',
      })
    ).toBe(false);
  });
});
