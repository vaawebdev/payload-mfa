import type { Payload } from 'payload'

export const checkTransactions = async ({ db }: Payload): Promise<void> => {
  const transactionId = await db.beginTransaction()
  if (!transactionId) {
    throw new Error('mfa: the database needs transactions, see "Install" in the README')
  }
  await db.rollbackTransaction(transactionId)
}
