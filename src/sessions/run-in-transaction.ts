import { commitTransaction, initTransaction, killTransaction, type PayloadRequest } from 'payload'

export const runInTransaction = async <Output>(
  req: PayloadRequest,
  task: () => Promise<Output>,
): Promise<Output> => {
  const isOwner = await initTransaction(req)
  try {
    const output = await task()
    if (isOwner) await commitTransaction(req)
    return output
  } catch (error) {
    if (isOwner) await killTransaction(req)
    throw error
  }
}
