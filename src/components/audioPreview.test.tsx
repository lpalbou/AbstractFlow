// Audio previews play in the kit waveform player (ui-kit 0.7.0 AfAudioPlayer),
// never a bare <audio controls>: the artifact player and the Run modal's
// generated-audio card.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ArtifactPlayer } from './ArtifactPlayer';
import { audioFileExtension, GeneratedAudioCard, generatedAudioIdentity } from './RunFlowModal';

function expectKitPlayer(html: string, src: string) {
  expect(html).toContain('class="af-audio');
  expect(html).toContain('role="slider"');
  expect(html).toContain('data-action="play-audio"');
  expect(html).toMatch(new RegExp(`<audio[^>]*src="${src}"`));
  expect(html).not.toMatch(/<audio[^>]*controls/);
}

describe('audio previews use the kit waveform player', () => {
  it('ArtifactPlayer audio kind', () => {
    const html = renderToStaticMarkup(
      createElement(ArtifactPlayer, { src: 'blob:http://x/a', kind: 'audio', label: 'speech.wav' })
    );
    expectKitPlayer(html, 'blob:http://x/a');
    expect(html).toContain('artifact-player-audio');
    expect(html).toContain('aria-label="Play Audio speech.wav"');
  });

  it('Run modal generated audio card', () => {
    const html = renderToStaticMarkup(
      createElement(GeneratedAudioCard, {
        preview: { artifactId: 'art1', src: 'blob:http://x/b', contentType: 'audio/wav' } as any,
        compact: true,
      })
    );
    expectKitPlayer(html, 'blob:http://x/b');
    expect(html).toContain('run-generated-audio-player');
  });
});

describe('generated music keeps its own audio type', () => {
  it('names no guessed type for an artifact that states none (an MP3 is not relabelled WAV)', async () => {
    const { readFileSync } = await import('node:fs');
    const source = readFileSync(new URL('./RunFlowModal.tsx', import.meta.url), 'utf8');
    const card = source.slice(source.indexOf('export function GeneratedAudioCard('));
    const call = card.slice(card.indexOf('useArtifactObjectUrl('), card.indexOf(');', card.indexOf('useArtifactObjectUrl(')));
    expect(call).toContain('preview.contentType');
    expect(call).not.toMatch(/audio\/wav|audio\/mpeg/);
  });
});

describe('a finished Generate Music step says what produced the song', () => {
  // AbstractRuntime's generate_music node output: what ran, never the names the request asked for.
  const nodeOutput = {
    music_artifact: { $artifact: 'art9', content_type: 'audio/wav' },
    music_provider: 'minimax-music3',
    backend_id: 'abstractmusic:minimax-music3',
    model: 'AbstractFramework/minimax-music3-8bit',
    model_id_source: 'backend default',
    meta: { backend_id: 'abstractmusic:minimax-music3', model: 'AbstractFramework/minimax-music3-8bit', model_id_source: 'backend default' },
  };

  it('reads the backend and how the model was chosen from the run', () => {
    expect(generatedAudioIdentity(nodeOutput)).toEqual({ backendId: 'abstractmusic:minimax-music3', modelIdSource: 'backend default' });
    expect(generatedAudioIdentity({ meta: { backend_id: 'abstractmusic:minimax-music3' } })).toEqual({ backendId: 'abstractmusic:minimax-music3' });
    expect(generatedAudioIdentity({ music_provider: 'minimax-music3' })).toEqual({});
  });

  it('shows them on the card', () => {
    const html = renderToStaticMarkup(
      createElement(GeneratedAudioCard, {
        preview: {
          artifactId: 'art9',
          src: 'blob:http://x/s',
          contentType: 'audio/wav',
          model: 'AbstractFramework/minimax-music3-8bit',
          backendId: 'abstractmusic:minimax-music3',
          modelIdSource: 'backend default',
        } as any,
      })
    );
    expect(html).toContain('abstractmusic:minimax-music3');
    expect(html).toContain('AbstractFramework/minimax-music3-8bit (backend default)');
    expect(html).toContain('download="art9.wav"');
  });

  it('saves an MP3 as .mp3 and a WAV as .wav, whatever the node asked', () => {
    expect(audioFileExtension('audio/mpeg', undefined)).toBe('mp3');
    expect(audioFileExtension('audio/wav; codecs=1', 'mp3')).toBe('wav');
    expect(audioFileExtension(undefined, 'flac')).toBe('flac');
    expect(audioFileExtension(undefined, undefined)).toBe('');
  });
});
