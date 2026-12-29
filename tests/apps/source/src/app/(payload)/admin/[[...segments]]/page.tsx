import config from '@payload-config'
import { RootPage, generatePageMetadata } from '@payloadcms/next/views'
import { importMap } from '../importMap.js'
type Args = {
  params: Promise<{ segments: string[] }>
  searchParams: Promise<{ [key: string]: string | string[] }>
}
export const generateMetadata = (a: Args) => generatePageMetadata({ config, ...a })
export default function Page(a: Args) {
  return RootPage({ config, importMap, ...a })
}
