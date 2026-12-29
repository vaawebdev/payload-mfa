import { useConfig } from '@payloadcms/ui'

export const useApiRoute = (): string => useConfig().config.routes.api
