export function create_client(base: string) {
  let cookie = '';
  return {
    async call(method: string, path: string, body?: unknown) {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      const set_cookie = response.headers.get('set-cookie');
      if (set_cookie) cookie = set_cookie.split(';')[0]!;
      return { status: response.status, json: text ? JSON.parse(text) : null };
    },
  };
}
