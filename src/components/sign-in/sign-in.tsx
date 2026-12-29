'use client'

import { formatAdminURL } from 'payload/shared'
import { useState } from 'react'
import type { MfaStepOutput } from '../../types.ts'
import '../mfa.css'
import { SecondStep } from '../second-step/second-step.tsx'
import { FirstStep } from './first-step.tsx'

export type SignInProps = {
  redirectTo: string
}

export const SignIn = ({ redirectTo }: SignInProps) => {
  const [step, setStep] = useState<MfaStepOutput | null>(null)
  const openCms = () =>
    new Promise<void>(() => {
      window.location.assign(
        formatAdminURL({ adminRoute: redirectTo as `/${string}`, includeBasePath: true }),
      )
    })

  if (!step) return <FirstStep onStep={setStep} onSignedIn={openCms} />

  return (
    <SecondStep
      step={step}
      verifyPath="/login/verify"
      onPassed={openCms}
      onCancel={() => setStep(null)}
      cancelLabel="Back to sign in"
    />
  )
}
