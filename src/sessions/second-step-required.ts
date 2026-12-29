import { APIError } from 'payload'

export type SignInUser = {
  id: number | string
  email: string
  hash?: string | null
}

export class SecondStepRequired extends APIError {
  readonly #user: SignInUser

  constructor(user: SignInUser) {
    super('Use the admin sign-in page to finish the second step.', 403, null, true)
    this.name = 'SecondStepRequired'
    this.#user = user
  }

  get user(): SignInUser {
    return this.#user
  }
}
