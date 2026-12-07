export function create_client(base: string) {
  let cookie = '';

  async function send(method: string, path: string, body?: unknown) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const set_cookie = response.headers.get('set-cookie');
    if (set_cookie) cookie = set_cookie.split(';')[0]!;
    return response;
  }

  return {
    async call(method: string, path: string, body?: unknown) {
      const response = await send(method, path, body);
      const text = await response.text();
      return { status: response.status, json: text ? JSON.parse(text) : null };
    },
    async raw(method: string, path: string) {
      const response = await send(method, path);
      return { status: response.status, type: response.headers.get('content-type'), bytes: Buffer.from(await response.arrayBuffer()) };
    },
  };
}
