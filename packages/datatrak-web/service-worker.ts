/// <reference lib="webworker" />
import { createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope & typeof globalThis;

precacheAndRoute(self.__WB_MANIFEST);

// precacheAndRoute only answers a navigation to `/` (as `/index.html`). Navigations to any other
// client-side route would otherwise go to the network and get whatever index.html the server
// has now, while `/` gets the one this worker precached. That made an update look like it
// applied or not depending on which page the user reloaded from, and stopped deep routes loading
// offline. Serve every navigation from this worker's own precached shell.
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')));

// Handle skip waiting message
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
