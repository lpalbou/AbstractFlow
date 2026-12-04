import { describe, expect, it } from 'vitest';
import { createNodeData, getNodeTemplate } from './nodes';
import { isMultilineText, oneLinePreview } from '../utils/multilineText';
import { optionalFlagFromValue, optionalFlagValue } from '../utils/optionalFlag';

describe('a new Generate Music node', () => {
  it('names no output format: the backend writes its own (MiniMax-Music3 WAV, ElevenLabs Music MP3)', () => {
    const template = getNodeTemplate('generate_music');
    expect(template).toBeDefined();
    const data = createNodeData(template!);
    expect((data.pinDefaults || {}) as Record<string, unknown>).not.toHaveProperty('format');
    expect(data.inputs.some((pin) => pin.id === 'format')).toBe(true);
  });

  it('pins no backend or model of its own: the gateway default applies until the author picks one', () => {
    const data = createNodeData(getNodeTemplate('generate_music')!);
    const defaults = (data.pinDefaults || {}) as Record<string, unknown>;
    expect(defaults).not.toHaveProperty('music_provider');
    expect(defaults).not.toHaveProperty('music_model');
  });
});

describe('Generate Music inputs', () => {
  // The keys AbstractRuntime's compiler reads from a generate_music node, with their types
  // (visualflow_compiler/visual/executor.py `_GENERATE_MUSIC_*_KEYS`); it refuses any other key at
  // compile time. Every request field a music backend reads by name is an input of its own; `extra`
  // carries only a backend's own options the node has no input for.
  const COMPILED: Record<string, string> = {
    prompt: 'string',
    music_provider: 'provider_music',
    music_model: 'model',
    format: 'string',
    lyrics: 'string',
    text_planner_mode: 'string',
    vocal_language: 'string',
    negative_prompt: 'string',
    keyscale: 'string',
    timesignature: 'string',
    duration_s: 'number',
    bpm: 'number',
    seed: 'number',
    sample_rate: 'number',
    num_inference_steps: 'number',
    guidance_scale: 'number',
    fade_out_s: 'number',
    instrumental: 'boolean',
    enhance_prompt: 'boolean',
    structure_prompt: 'boolean',
    auto_lyrics: 'boolean',
    planning: 'boolean',
    allow_early_end: 'boolean',
    structure_fill: 'boolean',
    silence_after_song_end: 'boolean',
    composition_plan: 'object',
    positive_styles: 'array',
    negative_styles: 'array',
    extra: 'object',
  };

  it('are exactly the keys the runtime compiles, each with its type', () => {
    const template = getNodeTemplate('generate_music')!;
    const inputs = Object.fromEntries(template.inputs.filter((pin) => pin.type !== 'execution').map((pin) => [pin.id, pin.type]));
    expect(inputs).toEqual(COMPILED);
  });

  it('name no backend in what they say (the gateway lists the backends)', () => {
    for (const pin of getNodeTemplate('generate_music')!.inputs) {
      if (pin.id === 'music_provider' || pin.id === 'music_model' || pin.id === 'format') continue;
      expect(pin.description || '').not.toMatch(/minimax|elevenlabs|ace-?step|stable-audio/i);
    }
  });
});

describe('optional true/false settings', () => {
  it('keep unset apart from false (unset sends nothing: the model default applies)', () => {
    expect(optionalFlagValue(undefined)).toBe('');
    expect(optionalFlagValue(false)).toBe('false');
    expect(optionalFlagValue(true)).toBe('true');
    expect(optionalFlagFromValue('')).toBeUndefined();
    expect(optionalFlagFromValue('false')).toBe(false);
    expect(optionalFlagFromValue('true')).toBe(true);
  });
});

describe('lyrics of several lines on the node', () => {
  it('are recognised and previewed with their breaks visible (edited in Properties)', () => {
    const lyrics = '[verse]\nCity lights\n[chorus]\nHold on';
    expect(isMultilineText(lyrics)).toBe(true);
    expect(isMultilineText('one line')).toBe(false);
    expect(oneLinePreview(lyrics)).toBe('[verse] ⏎ City lights ⏎ [chorus] ⏎ Hold on');
  });
});

describe('whole-number inputs', () => {
  it('are the ones the runtime compiles as whole numbers, and a decimal is refused there', async () => {
    const { isWholeNumberPin, numberFieldValue } = await import('../utils/wholeNumberPins');
    const whole = getNodeTemplate('generate_music')!
      .inputs.filter((pin) => isWholeNumberPin('generate_music', pin.id))
      .map((pin) => pin.id)
      .sort();
    expect(whole).toEqual(['num_inference_steps', 'sample_rate', 'seed']);
    expect(isWholeNumberPin('generate_music', 'duration_s')).toBe(false);
    expect(numberFieldValue('7', true)).toBe(7);
    expect(numberFieldValue('7.5', true)).toBeNull();
    expect(numberFieldValue('7.5', false)).toBe(7.5);
    expect(numberFieldValue('', true)).toBeUndefined();
    // A large seed keeps every digit it can as a JSON number.
    expect(numberFieldValue('4294967295', true)).toBe(4294967295);
  });
});
