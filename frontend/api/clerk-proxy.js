import { proxyClerkRequest } from '../src/server/clerkProxy.js';

export default {
  fetch(request) {
    return proxyClerkRequest(request);
  },
};
