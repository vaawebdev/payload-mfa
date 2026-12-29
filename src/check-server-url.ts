export const checkServerUrl = (serverURL?: string): string => {
  if (!serverURL) throw new Error('mfa: set `serverURL`')
  if (!/^https?:$/.test(URL.parse(serverURL)?.protocol ?? '')) {
    throw new Error('mfa: `serverURL` must be a full address, such as https://example.com')
  }
  return serverURL
}
