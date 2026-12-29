import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const readLastCode = async (app: string) => {
  const mails = await readFile(`tests/apps/${app}/mails.log`, 'utf8')
  return (
    mails
      .match(/^code \S+$/gm)
      ?.at(-1)
      ?.slice('code '.length) ?? ''
  )
}

test('signs in with an emailed code, adds a passkey, signs in with it and deletes a user', async ({
  page,
  context,
}, { config }) => {
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  const devtools = await context.newCDPSession(page)
  await devtools.send('WebAuthn.enable')
  const { authenticatorId } = await devtools.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2',
      transport: 'internal',
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  })

  await page.goto('/admin/login', { waitUntil: 'networkidle' })
  await expect(page.locator('form')).toHaveAttribute('method', 'post')
  await expect(page.locator('input[name=email]')).toHaveValue('admin@example.test')
  await page.locator('input[name=password]').fill('first-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  const codeField = page.locator('input[autocomplete="one-time-code"]')
  await codeField.waitFor()
  await codeField.fill(await readLastCode(String(config.metadata.app)))
  await page.waitForURL('**/admin')

  await page.goto('/admin/account', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Add a passkey' }).click()
  await expect(page.getByText('Save your recovery codes')).toBeVisible()

  const recoveryCode = await page
    .getByTestId('mfa-recovery-codes')
    .locator('li')
    .first()
    .innerText()

  await devtools.send('WebAuthn.setAutomaticPresenceSimulation', {
    authenticatorId,
    enabled: false,
  })
  await context.clearCookies()
  await page.goto('/admin/login', { waitUntil: 'networkidle' })
  await page.locator('input[name=email]').fill('admin@example.test')
  await page.locator('input[name=password]').fill('first-password')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByTestId('mfa-step-passkey').click()
  await expect(page.getByText('Waiting for your passkey…')).toBeVisible()
  await page.getByTestId('mfa-step-use-recovery').click()
  await page.locator('input[name=code]').fill(recoveryCode)
  await page.getByTestId('mfa-step-submit').click()
  await page.waitForURL('**/admin')

  await devtools.send('WebAuthn.setAutomaticPresenceSimulation', { authenticatorId, enabled: true })
  await context.clearCookies()
  await page.goto('/admin/login')
  await page.waitForURL('**/admin')

  await page.goto('/admin/collections/admins/2', { waitUntil: 'networkidle' })
  await page.locator('.doc-controls__popup button').click()
  await page.locator('#action-delete').click()
  await page.locator('[id^="delete-"] #confirm-action').click()
  await page.waitForURL('**/admin/collections/admins')
  await expect(page.getByText('former@example.test', { exact: true })).toBeHidden()
  expect(errors).toEqual([])
})
