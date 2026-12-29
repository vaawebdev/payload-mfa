import { Logo } from '@payloadcms/next/rsc'
import { RenderServerComponent } from '@payloadcms/ui/elements/RenderServerComponent'
import { redirect } from 'next/navigation.js'
import type { AdminViewServerProps } from 'payload'
import { getSafeRedirect } from 'payload/shared'
import { SignIn } from '../../exports/client.ts'

export const SignInView = ({ initPageResult, params, searchParams }: AdminViewServerProps) => {
  const { locale, permissions, req } = initPageResult
  const { i18n, payload, user } = req
  const { admin, routes } = payload.config
  const redirectTo = getSafeRedirect({
    fallbackTo: routes.admin,
    redirectTo: searchParams?.redirect ?? '',
  })
  if (user) redirect(redirectTo)

  const serverProps = { i18n, locale, params, payload, permissions, searchParams, user: undefined }
  const { importMap } = payload
  const { email, password } = admin.autoLogin || {}

  return (
    <>
      <div className="login__brand">
        <Logo {...serverProps} />
      </div>
      {RenderServerComponent({ Component: admin.components.beforeLogin, importMap, serverProps })}
      <SignIn redirectTo={redirectTo} prefill={{ email, password }} />
      {RenderServerComponent({ Component: admin.components.afterLogin, importMap, serverProps })}
    </>
  )
}
