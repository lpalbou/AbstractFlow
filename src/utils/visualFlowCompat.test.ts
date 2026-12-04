import { describe, expect, it } from 'vitest';
import type { VisualNode } from '../types/flow';
import { normalizeLegacyMusicCompatVisualFlow } from './visualFlowCompat';

describe('a legacy Generate Music facade node', () => {
  it('becomes a generate_music node carrying only keys the runtime reads', () => {
    const legacy = {
      id: 'song',
      type: 'llm_call',
      position: { x: 0, y: 0 },
      data: {
        nodeType: 'generate_music',
        label: 'Generate Music',
        inputs: [],
        outputs: [],
        effectConfig: {
          provider: 'lmstudio',
          model: 'qwen3',
          output: { backend: 'minimax-music3', model: 'AbstractFramework/minimax-music3-8bit', lyrics: '[verse]\nla', seed: 7 },
        },
      },
    } as unknown as VisualNode;
    const { nodes } = normalizeLegacyMusicCompatVisualFlow([legacy], []);
    expect(nodes[0].type).toBe('generate_music');
    expect(nodes[0].data.effectConfig).toEqual({
      music_provider: 'minimax-music3',
      music_model: 'AbstractFramework/minimax-music3-8bit',
      lyrics: '[verse]\nla',
      seed: 7,
    });
  });
});
