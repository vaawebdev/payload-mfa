import { createLocalReq, type TypedUser } from 'payload'
import { beforeAll, expect, test, vi } from 'vitest'
import { SecurityField } from '../../src/components/security/security-field'
import { startCms, type Cms } from '../helpers/cms'
import { createPerson } from '../helpers/people'

vi.mock('../../src/exports/client.ts', () => ({
  ConfirmOnEdit: () => null,
  ResetSection: () => null,
  SecuritySection: () => null,
}))

let cms: Cms

beforeAll(async () => {
  cms = await startCms()
})

test('shows the sign-in methods only to the owner, not to the same ID elsewhere', async () => {
  const { id, email } = await createPerson(cms)
  const render = async (collection: string) => {
    const user = { id, email, collection, _sid: 'session' } as unknown as TypedUser
    const req = await createLocalReq({ user }, cms.payload)
    const props = { id, req, isRequired: true, isEveryChange: false }
    return JSON.stringify(await SecurityField(props as never))
  }
  expect(await render('admins')).toContain('recoveryCodesLeft')
  expect(await render('customers')).toBe('null')
})
