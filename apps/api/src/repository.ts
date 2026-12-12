import { networkSources } from '@isorail/data';
import {
  buildNetworkMap,
  summarizeNetwork,
  type NetworkMap,
  type NetworkSourceInput,
  type NetworkSummary,
} from '@isorail/shared';

/**
 * Where network data comes from. Today it is bundled static data; swap in a
 * database-backed implementation (e.g. Drizzle + Postgres) without touching routes.
 */
export interface NetworkRepository {
  list(): Promise<NetworkSummary[]>;
  getMap(networkId: string): Promise<NetworkMap | undefined>;
}

export function createStaticRepository(sources: NetworkSourceInput[] = networkSources): NetworkRepository {
  // Built once per server instance; the data only changes on redeploy.
  let maps: Map<string, NetworkMap> | undefined;
  const load = () => {
    maps ??= new Map(sources.map((source) => [source.network.id, buildNetworkMap(source)]));
    return maps;
  };

  return {
    async list() {
      return [...load().values()].map(summarizeNetwork);
    },
    async getMap(networkId) {
      return load().get(networkId);
    },
  };
}
