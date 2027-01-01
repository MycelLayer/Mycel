export interface Revision {
  readonly doc_id: string
  readonly revision_id: string
}

export interface VerificationReport extends Revision {
  readonly integrity?: 'match' | 'mismatch' | 'missing-evidence'
  readonly signature?: 'valid' | 'invalid' | 'missing-evidence'
  readonly signing_key_ids?: readonly string[]
}

export type CheckStatus = 'passed' | 'failed' | 'incomplete'

export interface VerificationStatus extends Revision {
  readonly integrity: CheckStatus
  readonly signature: CheckStatus
  readonly signing_key_ids: readonly string[]
}

/**
 * Map reported outcomes to independent display states for the selected revision.
 * A missing or stale report supplies neither results nor keys. Missing evidence
 * leaves only the affected check incomplete. Key IDs are reported metadata,
 * not a verdict, trust decision or identification of a historical author.
 */
export function verificationStatus(
  selected: Revision,
  report?: VerificationReport | null,
): VerificationStatus {
  const { doc_id, revision_id } = selected
  const current = report && report.doc_id === doc_id && report.revision_id === revision_id
    ? report : undefined
  const integrity = current?.integrity
  const signature = current?.signature
  return {
    doc_id,
    revision_id,
    integrity: integrity === 'match' ? 'passed' : integrity === 'mismatch' ? 'failed' : 'incomplete',
    signature: signature === 'valid' ? 'passed' : signature === 'invalid' ? 'failed' : 'incomplete',
    signing_key_ids: [...(current?.signing_key_ids ?? [])],
  }
}
