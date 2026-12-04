import { matchRequestUrl } from 'msw';
import type { SetupWorker } from 'msw/browser';

/** Resolves with the first request the worker handles that matches `method` and `url` */
export function spyOnMockRequest(worker: SetupWorker, method: string, url: string) {
  return new Promise<Request>(resolve => {
    worker.events.on('request:match', ({ request }) => {
      const matchesMethod = request.method.toLowerCase() === method.toLowerCase();
      const matchesUrl = matchRequestUrl(new URL(request.url), url).matches;

      if (matchesUrl && matchesMethod) {
        resolve(request);
      }
    });
  });
}
