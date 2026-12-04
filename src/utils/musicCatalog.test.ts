import { describe, expect, it } from 'vitest';
import providersCatalog from './__fixtures__/music_providers_catalog.json';
import modelsCatalog from './__fixtures__/music_models_catalog.json';
import { GatewayHttpError } from './gatewayClient';
import {
  formatDownloadSize,
  musicCatalogEndpoints,
  musicCatalogRefusal,
  musicModelOptions,
  musicModelRunNotice,
  musicOptionsWithCurrent,
  musicProviderOptions,
} from './musicCatalog';

// music_providers_catalog.json: GET /api/gateway/audio/music/providers from AbstractGateway 0.27.0 (candidate)
// with AbstractMusic 0.2.2 on a Mac where only MiniMax-Music3 runs (the plugins' large capability blocks
// trimmed). music_models_catalog.json: GET /audio/music/models?provider=minimax-music3 in the shape of
// AbstractGateway a3849311 (music_catalog.music_model_items, as it answers on this machine): every declared model, each item with `downloaded`
// (true / false / null), `usable`, `remote` and `download_size_bytes`, in the gateway's order.

describe('music providers, as the gateway lists them', () => {
  it('offers every registered backend under the name the gateway gives it, in its order', () => {
    expect(musicProviderOptions(providersCatalog).map((option) => option.value)).toEqual([
      'minimax-music3',
      'acemusic',
      'acestep',
      'elevenlabs-music',
      'stable-audio-3',
      'stable-audio',
      'diffusers',
    ]);
  });

  it('labels a backend that cannot run here and gives the plugin reason', () => {
    const byValue = Object.fromEntries(musicProviderOptions(providersCatalog).map((option) => [option.value, option]));
    expect(byValue['minimax-music3']).toEqual({ value: 'minimax-music3', label: 'minimax-music3' });
    expect(byValue['elevenlabs-music']).toEqual({
      value: 'elevenlabs-music',
      label: 'elevenlabs-music (not usable here)',
      reason: 'no API key configured',
    });
    expect(byValue.acestep.reason).toBe('runtime dependencies are not installed');
    // No reason from the gateway: the label says it, nothing is made up.
    expect(byValue.diffusers).toEqual({ value: 'diffusers', label: 'diffusers (not usable here)' });
  });

  it('shows a backend a future plugin registers with no editor change', () => {
    const payload = structuredClone(providersCatalog) as { items: Record<string, unknown>[] };
    payload.items.push({ id: 'tune-forge', label: 'tune-forge', backend_id: 'acme:tune-forge', usable: true, registered: true });
    expect(musicProviderOptions(payload).map((option) => option.value)).toContain('tune-forge');
  });

  it('never takes a models catalog for a providers catalog (labels stay the backend names)', () => {
    expect(musicProviderOptions(modelsCatalog)).toEqual([]);
  });
});

describe('music models of the provider asked', () => {
  const ID_4BIT = 'AbstractFramework/minimax-music3-4bit';
  const ID_8BIT = 'AbstractFramework/minimax-music3-8bit';
  const ID_FULL = 'MiniMaxAI/MiniMax-Music3';
  const command = (id: string) => `abstractcore models download minimax-music3 ${id}`;
  const items = () => structuredClone(modelsCatalog) as { items: Record<string, unknown>[] };

  it('1. lists every declared model in the gateway order; a model not downloaded says so with its size, on its own line', () => {
    const options = musicModelOptions(modelsCatalog);
    expect(options.map((o) => [o.value, o.label, o.state])).toEqual([
      [ID_4BIT, ID_4BIT, 'Not downloaded · 9.6 GB'],
      [ID_8BIT, ID_8BIT, undefined],
      [ID_FULL, ID_FULL, 'Not downloaded · 28.6 GB'],
    ]);
    expect(options[0].reason).toBe(
      `Download: gateway console › Multimodal › Music (set it as the music output, then Download), or on the gateway's machine: ${command(ID_4BIT)}`
    );
  });

  it('1. says "Not downloaded" with no size when the gateway gives none', () => {
    const payload = items();
    payload.items = [{ ...payload.items[0], download_size_bytes: null }];
    expect(musicModelOptions(payload)[0].state).toBe('Not downloaded');
  });

  it('2. keeps a not-downloaded model as chosen and says before the run that it is refused, and how to download it', () => {
    const options = musicModelOptions(modelsCatalog);
    expect(musicOptionsWithCurrent(options, ID_4BIT).filter((o) => o.value === ID_4BIT)).toHaveLength(1);
    const notice = musicModelRunNotice(options, ID_4BIT);
    expect(notice).toContain(`${ID_4BIT} is not downloaded (9.6 GB): a run with it is refused`);
    // UI first (the console's Multimodal tab, Music row, which also sets the default music model), then the command.
    expect(notice).toContain('in the gateway console, Multimodal tab, Outputs › Music: Configure (or Edit)');
    expect(notice).toContain("this sets it as the gateway's music output, its default music model");
    expect(notice).toContain(`without changing the default, run on the gateway's machine: ${command(ID_4BIT)}`);
    expect(notice.indexOf('Multimodal')).toBeLessThan(notice.indexOf(command(ID_4BIT)));
    // The Models tab does not list a music plugin's models: never named.
    expect(notice).not.toMatch(/Models tab/);
    expect(musicModelRunNotice(options, ID_8BIT)).toBe('');
    expect(musicModelRunNotice(options, '')).toBe('');
  });

  it('3. shows no download state for a remote backend (downloaded: null)', () => {
    const payload = items();
    const remote = {
      id: 'elevenlabs/music_v1',
      model_id: 'elevenlabs/music_v1',
      label: 'elevenlabs/music_v1',
      provider: 'elevenlabs-music',
      backend_id: 'abstractmusic:elevenlabs-music',
      downloaded: null,
      remote: true,
      download_size_bytes: null,
    };
    payload.items = [{ ...remote, usable: true }];
    expect(musicModelOptions(payload)).toEqual([{ value: 'elevenlabs/music_v1', label: 'elevenlabs/music_v1' }]);
    // usable: false, downloaded: null: it cannot run here, and nothing is claimed about a download.
    payload.items = [{ ...remote, usable: false }];
    const [option] = musicModelOptions(payload);
    expect(option.state).toBe('Cannot run here');
    expect(`${option.state} ${option.reason || ''} ${option.runNotice}`).not.toMatch(/download|backend/i);
  });

  it('4. usable: false with downloaded: true says the weights are here but it cannot run here', () => {
    const payload = items();
    payload.items = [{ ...payload.items[1], usable: false }];
    const [option] = musicModelOptions(payload);
    expect(option.label).toBe(ID_8BIT);
    expect(option.state).toBe('Downloaded · cannot run here');
    expect(option.reason).toBeUndefined();
    expect(musicModelRunNotice([option], ID_8BIT)).toBe(`The gateway lists ${ID_8BIT} as not able to run here now.`);
  });

  it('says no cause the item does not give (an ACE-Step model listed for a task it does not do)', () => {
    // GET /audio/music/models?provider=acestep&task=text_to_audio: the model cannot run for that task; the
    // item says only `usable: false`.
    const [option] = musicModelOptions({
      catalog: { contract: 'gateway_catalog_v1', version: 1, kind: 'models', scope: 'music', task: 'text_to_audio' },
      items: [
        {
          id: 'ACE-Step/acestep-v15-xl-turbo-diffusers',
          model_id: 'ACE-Step/acestep-v15-xl-turbo-diffusers',
          label: 'ACE-Step/acestep-v15-xl-turbo-diffusers',
          provider: 'acestep',
          backend_id: 'abstractmusic:acestep',
          downloaded: true,
          usable: false,
          remote: false,
          download_size_bytes: null,
        },
      ],
    });
    expect(option.state).toBe('Downloaded · cannot run here');
    const said = `${option.state} ${option.reason || ''} ${option.runNotice}`;
    expect(said).not.toMatch(/backend|engine|install|provider list|task/i);
  });

  it('5. renders a 0.26.x gateway answer (no downloaded / usable / size) as before, claiming no state', () => {
    const payload = items();
    payload.items = payload.items.map(({ downloaded: _d, usable: _u, remote: _r, download_size_bytes: _s, ...rest }) => rest);
    expect(musicModelOptions(payload)).toEqual([
      { value: ID_4BIT, label: ID_4BIT },
      { value: ID_8BIT, label: ID_8BIT },
      { value: ID_FULL, label: ID_FULL },
    ]);
    expect(musicModelRunNotice(musicModelOptions(payload), ID_4BIT)).toBe('');
  });

  it('keeps a value the flow carries that the gateway does not list, as given', () => {
    const options = musicOptionsWithCurrent(musicModelOptions(modelsCatalog), 'Someone/minimax-music3-custom');
    expect(options[options.length - 1]).toEqual({ value: 'Someone/minimax-music3-custom', label: 'Someone/minimax-music3-custom' });
    expect(musicOptionsWithCurrent(options, ID_8BIT)).toHaveLength(options.length);
  });

  it('reads sizes as people do', () => {
    expect(formatDownloadSize(9_600_000_000)).toBe('9.6 GB');
    expect(formatDownloadSize(28_600_000_000)).toBe('28.6 GB');
    expect(formatDownloadSize(640_000_000)).toBe('640 MB');
    expect(formatDownloadSize(null)).toBe('');
  });
});

describe('the gateway refusing a name', () => {
  it('is said in its own words', () => {
    const detail =
      "music: Unknown music backend selector: 'minimax-music4' (named by the request). 'minimax-music4' is not a " +
      'registered music backend. Registered music backends: abstractmusic:minimax-music3 (short names: minimax-music3).';
    expect(musicCatalogRefusal(new GatewayHttpError(`HTTP 400 Bad Request: ${detail}`, 400, { detail }))).toContain(detail);
    expect(musicCatalogRefusal(null)).toBe('');
  });
});

describe('music catalog endpoints', () => {
  it('come from the gateway discovery contract, with its task', () => {
    const endpoints = musicCatalogEndpoints({
      common: { discovery: { audio_music_providers: 'api/gateway/audio/music/providers', audio_music_models: 'api/gateway/audio/music/models' } },
      flow_editor: { media: { generated_music: { direct_endpoint: { provider_models_task: 'text_to_music' } } } },
    } as never);
    expect(endpoints).toEqual({
      providers: 'api/gateway/audio/music/providers',
      models: 'api/gateway/audio/music/models',
      task: 'text_to_music',
    });
  });

  it('are empty when the gateway advertises none (the pickers ask nothing)', () => {
    expect(musicCatalogEndpoints(null)).toEqual({ providers: '', models: '', task: 'text_to_music' });
  });
});
