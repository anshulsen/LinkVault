export function validateHttpUrl(value) {
  const input = typeof value === 'string' ? value.trim() : '';
  if (!input || /\s/.test(input)) {
    return { valid: false, error: 'Enter a valid HTTP or HTTPS link.' };
  }

  const authorityMatch = input.match(/^[a-z][a-z\d+.-]*:\/\/([^/?#]*)/i);
  const authority = authorityMatch?.[1] || '';
  if (authority.includes('@')) {
    return { valid: false, error: 'Links containing a username or password cannot be saved.' };
  }
  if (authority.endsWith(':') || /%(?![0-9a-f]{2})/i.test(input)) {
    return { valid: false, error: 'Enter a valid HTTP or HTTPS link.' };
  }

  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    return { valid: false, error: 'Enter a valid HTTP or HTTPS link.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, error: 'Only HTTP and HTTPS links can be saved.' };
  }
  if (!parsed.hostname) {
    return { valid: false, error: 'Enter a link with a valid website host.' };
  }

  const rawHost = authority.startsWith('[')
    ? authority.slice(0, authority.indexOf(']') + 1)
    : authority.replace(/:\d*$/, '');
  if ([...rawHost].some((character) => character.codePointAt(0) > 127)
      || !hasValidHostSyntax(rawHost, parsed.hostname)) {
    return { valid: false, error: 'Use a website address with a standard hostname.' };
  }

  return { valid: true, url: input, error: null };
}

function hasValidHostSyntax(rawHost, parsedHost) {
  if (rawHost.startsWith('[')) {
    return rawHost.endsWith(']') && parsedHost.startsWith('[') && parsedHost.endsWith(']');
  }

  const hostname = rawHost.endsWith('.') ? rawHost.slice(0, -1) : rawHost;
  if (!hostname || hostname.length > 253) return false;
  return hostname.split('.').every((label) =>
    label.length > 0
      && label.length <= 63
      && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(label)
  );
}

export function resolveSaveUrl(customUrl, activeUrl) {
  const customInput = typeof customUrl === 'string' ? customUrl.trim() : '';
  if (customInput) {
    const result = validateHttpUrl(customInput);
    return result.valid
      ? { ...result, source: 'custom' }
      : { ...result, source: null };
  }

  const activeResult = validateHttpUrl(activeUrl);
  if (activeResult.valid) return { ...activeResult, source: 'active' };

  return {
    valid: false,
    url: null,
    source: null,
    error: 'No web page is available. Paste a valid HTTP or HTTPS link instead.',
  };
}
