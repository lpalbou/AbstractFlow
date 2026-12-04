import { describe, expect, it } from 'vitest';
import {
  modelOptionsFromGatewayCatalog,
  providerOptionsFromGatewayCatalog,
} from './gatewayCatalog';

// Music pickers read only what the gateway lists (GET /audio/music/providers and /audio/music/models,
// gateway_catalog_v1). `acme:tune-forge` stands for a backend a future plugin registers: no editor
// code names it, so a fixed list anywhere on these paths fails these tests.
const MM_BACKEND = 'abstractmusic:minimax-music3';
const MM_8BIT = 'AbstractFramework/minimax-music3-8bit';
const MM_4BIT = 'AbstractFramework/minimax-music3-4bit';

const providersPayload = {
  catalog: { contract: 'gateway_catalog_v1', version: 1, kind: 'providers', scope: 'music' },
  providers: ['minimax-music3'],
  items: [
    { id: 'minimax-music3', label: 'minimax-music3', provider: 'minimax-music3', backend_id: MM_BACKEND, usable: true, registered: true, models: [MM_8BIT] },
    { id: 'tune-forge', label: 'tune-forge', provider: 'tune-forge', backend_id: 'acme:tune-forge', usable: false, registered: true },
  ],
};

const modelsPayload = {
  catalog: { contract: 'gateway_catalog_v1', version: 1, kind: 'models', scope: 'music', provider: MM_BACKEND },
  models_by_provider: { 'minimax-music3': [MM_8BIT, MM_4BIT] },
  items: [
    { id: MM_8BIT, label: MM_8BIT, provider: 'minimax-music3', provider_id: 'minimax-music3', backend_id: MM_BACKEND },
    { id: MM_4BIT, label: MM_4BIT, provider: 'minimax-music3', provider_id: 'minimax-music3', backend_id: MM_BACKEND },
  ],
};

describe('music providers and models from the gateway catalog', () => {
  it('offers every backend the gateway lists, saying which cannot run here', () => {
    const options = providerOptionsFromGatewayCatalog(providersPayload, ['providers']);
    expect(options.map((option) => option.value)).toEqual(['minimax-music3', 'tune-forge']);
    expect(options.map((option) => option.label)).toEqual(['minimax-music3', 'tune-forge (not usable here)']);
  });

  it('takes the models the gateway listed for the provider asked, as they are (no client-side re-filter)', () => {
    // GET /audio/music/models?provider=abstractmusic:minimax-music3: the gateway resolved the name and answered
    // that backend's models; the items say `minimax-music3`, and nothing here compares the two spellings.
    const options = modelOptionsFromGatewayCatalog(modelsPayload, '', ['models'], ['models_by_provider']);
    expect(options.map((option) => option.value)).toEqual([MM_8BIT, MM_4BIT]);
    expect(options.map((option) => option.provider)).toEqual(['minimax-music3', 'minimax-music3']);
  });
});
