import { keyOf } from '@anhedral/bucket/schema';

import { privateFiles } from './schema';

export function privateFileKey(userId: string, filename: string) {
  return keyOf(privateFiles.content, { ownerId: encodeURIComponent(userId), filename });
}
