// Keep submissions in the existing private inbox during the hosting migration.
const inbox = 'https://whitelightai.pages.dev'
const origin = 'https://whitelightai.vercel.app'

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  const path = new URL(request.url, origin).pathname
  if (!/^\/api\/(join|ideas)$/.test(path)) return response.status(404).end()
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return response.status(405).end()
  }
  const wantsJSON = request.headers.accept?.includes('application/json')
  const fail = (status, message) => wantsJSON
    ? response.status(status).json({ message })
    : response.status(status).type('text/plain').send(message)
  if (request.headers.origin !== origin) return fail(403, 'Please send this form from White Light AI.')
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers['content-type'] || '')) {
    return fail(415, 'Unsupported format.')
  }
  try {
    const data = typeof request.body === 'string'
      ? request.body
      : new URLSearchParams(request.body ?? {}).toString()
    if (Buffer.byteLength(data) > 32768) return fail(413, 'Please shorten the submission.')
    const result = await fetch(inbox + path, {
      method: 'POST',
      headers: {
        Origin: inbox,
        Accept: wantsJSON ? 'application/json' : 'text/plain',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: data,
      redirect: 'error',
      signal: AbortSignal.timeout(8000)
    })
    response.setHeader('Content-Type', result.headers.get('Content-Type') || 'text/plain')
    return response.status(result.status).send(await result.text())
  } catch {
    return fail(503, 'The inbox is temporarily unavailable. Please try again later.')
  }
}
