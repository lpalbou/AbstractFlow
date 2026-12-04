import { useQuery } from '@tanstack/react-query';
import { gatewayJson, gatewayPath } from '../utils/gatewayClient';
import {
  musicCatalogRefusal,
  musicModelOptions,
  musicProviderOptions,
  type MusicCatalogEndpoints,
  type MusicCatalogOption,
} from '../utils/musicCatalog';

export interface MusicCatalogState {
  options: MusicCatalogOption[];
  loading: boolean;
  /** The gateway's sentence when it refused the listing ('' otherwise). */
  refusal: string;
}

// One cache for every music picker: the drawer, each node and the Run dialog share the answers.
const STALE_MS = 60_000;

/** The music backends the gateway registers (`GET /audio/music/providers`). */
export function useMusicProviders(endpoints: MusicCatalogEndpoints, enabled: boolean): MusicCatalogState {
  const query = useQuery({
    queryKey: ['music-catalog', 'providers', endpoints.providers, endpoints.task],
    enabled: enabled && Boolean(endpoints.providers),
    staleTime: STALE_MS,
    retry: false,
    queryFn: async () =>
      musicProviderOptions(
        await gatewayJson<unknown>(gatewayPath(endpoints.providers, {}, { task: endpoints.task }), { timeoutMs: 15_000 })
      ),
  });
  return { options: query.data || [], loading: query.isLoading && query.fetchStatus !== 'idle', refusal: musicCatalogRefusal(query.error) };
}

/**
 * The models of the backend the gateway resolves `provider` to (`GET /audio/music/models?provider=`).
 * Asked with the name the flow carries, as given; nothing is asked without one.
 */
export function useMusicModels(endpoints: MusicCatalogEndpoints, provider: string, enabled: boolean): MusicCatalogState {
  const name = provider.trim();
  const query = useQuery({
    queryKey: ['music-catalog', 'models', endpoints.models, endpoints.task, name],
    enabled: enabled && Boolean(endpoints.models) && Boolean(name),
    staleTime: STALE_MS,
    // A provider the gateway refuses (400) is refused again on a retry: say it at once.
    retry: false,
    queryFn: async () =>
      musicModelOptions(
        await gatewayJson<unknown>(gatewayPath(endpoints.models, {}, { task: endpoints.task, provider: name }), { timeoutMs: 30_000 })
      ),
  });
  return { options: query.data || [], loading: query.isLoading && query.fetchStatus !== 'idle', refusal: musicCatalogRefusal(query.error) };
}
