import type { Certificate } from "@/lib/mock/types"
import { nowIso, read, requireCurrentUser, ServiceError, simulateLatency, write } from "./client"

/**
 * Certificates issued by the Hora de Codar school. The registry is mocked in
 * `db.certificates`; in production `fetchFromSchool` would call the school's
 * platform API with the student's account (same e-mail / SSO) and the
 * validation code would be checked against the issuer.
 */

const byIssueDate = (a: Certificate, b: Certificate) => +new Date(b.issuedAt) - +new Date(a.issuedAt)
export const normalizeCertificateCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "")

/** Certificates shown on a profile (public). */
export async function listProfileCertificates(userId: string): Promise<Certificate[]> {
  await simulateLatency(150, 350)
  return read()
    .certificates.filter((c) => c.userId === userId && c.imported)
    .sort(byIssueDate)
}

/** Queries the school for certificates of the signed-in student not yet on the profile. */
export async function fetchFromSchool(): Promise<Certificate[]> {
  await simulateLatency(900, 1500)
  const user = requireCurrentUser()
  return read()
    .certificates.filter((c) => c.userId === user.id && !c.imported)
    .sort(byIssueDate)
}

export async function importCertificates(ids: string[]): Promise<number> {
  await simulateLatency(400, 800)
  const user = requireCurrentUser()
  if (ids.length === 0) throw new ServiceError("Selecione pelo menos um certificado.")
  let count = 0
  write((draft) => {
    for (const id of ids) {
      const cert = draft.certificates.find((c) => c.id === id && c.userId === user.id)
      if (!cert || cert.imported) continue
      cert.imported = true
      cert.importedAt = nowIso()
      count++
    }
  })
  return count
}

/** Imports a certificate by its validation code (must belong to the student). */
export async function importByCode(rawCode: string): Promise<Certificate> {
  await simulateLatency(500, 900)
  const user = requireCurrentUser()
  const code = normalizeCertificateCode(rawCode)
  if (!code) throw new ServiceError("Digite o código de validação do certificado.")
  let imported!: Certificate
  write((draft) => {
    const cert = draft.certificates.find((c) => c.code === code)
    if (!cert) throw new ServiceError("Não encontramos um certificado do Hora de Codar com este código.")
    if (cert.userId !== user.id) throw new ServiceError("Este certificado foi emitido para outra pessoa.")
    if (cert.imported) throw new ServiceError("Este certificado já está no seu perfil.")
    cert.imported = true
    cert.importedAt = nowIso()
    imported = { ...cert }
  })
  return imported
}

/** Hides a certificate from the profile (it can be imported again later). */
export async function removeFromProfile(id: string) {
  await simulateLatency()
  const user = requireCurrentUser()
  write((draft) => {
    const cert = draft.certificates.find((c) => c.id === id && c.userId === user.id)
    if (!cert) throw new ServiceError("Certificado não encontrado.")
    cert.imported = false
    cert.importedAt = null
  })
}
