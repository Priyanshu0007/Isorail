import type { NetworkSourceInput } from '@isorail/shared';

import { delhiDmrc } from './networks/delhi-dmrc';

/** Every network the app knows about. Add a city by adding a file to ./networks. */
export const networkSources: NetworkSourceInput[] = [delhiDmrc];

export { delhiDmrc };
