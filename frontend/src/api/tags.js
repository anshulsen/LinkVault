import { apiRequest } from './client.js';

export function listTags() {
  return apiRequest('/api/tags');
}
