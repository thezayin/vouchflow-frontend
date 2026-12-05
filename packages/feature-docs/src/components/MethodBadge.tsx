import { HttpMethod } from '@vouchflow/core-domain';
import { BadgeTone, StatusBadge } from '@vouchflow/core-ui';

const METHOD_TONE: Record<HttpMethod, BadgeTone> = {
  GET: 'ok',
  POST: 'warn',
  PUT: 'warn',
  PATCH: 'warn',
  DELETE: 'err',
};

export function MethodBadge({ method }: { method: HttpMethod }) {
  return <StatusBadge tone={METHOD_TONE[method]}>{method}</StatusBadge>;
}
