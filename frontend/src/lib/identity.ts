/**
 * Anonymous, device-scoped patient identity.
 *
 * Oculupi's hosted demo does not collect names, emails, or accounts. Each browser
 * mints a random local identifier the first time it runs a screening, stores it in
 * localStorage, and uses it as the subject of an unsigned bearer token. The backend
 * auto-provisions a PATIENT record for that subject.
 *
 * When CLERK_PEM_PUBLIC_KEY is configured on the backend, unsigned tokens are
 * rejected and a real Clerk RS256 token must be supplied instead.
 */

const LOCAL_PATIENT_KEY = "oculupi_local_patient_id";
const FALLBACK_ID = "PT-8942";

export function getLocalPatientId(): string {
  if (typeof window === "undefined") return FALLBACK_ID;
  try {
    let id = localStorage.getItem(LOCAL_PATIENT_KEY);
    if (!id) {
      const randomSuffix = crypto.randomUUID().replace(/[^a-zA-Z0-9]/g, "").slice(0, 4).toUpperCase();
      id = `PT-${randomSuffix}`;
      localStorage.setItem(LOCAL_PATIENT_KEY, id);
    }
    return id;
  } catch {
    return FALLBACK_ID;
  }
}

export function getLocalPatientEmail(): string {
  return `${getLocalPatientId().toLowerCase()}@anonymous.oculupi.health`;
}

export function getLocalPatientName(): string {
  return `Patient ${getLocalPatientId()}`;
}

function base64Url(input: string): string {
  return btoa(input).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/**
 * Builds an unsigned (alg: none) bearer token whose `sub` is the local patient id.
 * This is NOT a security boundary and is not claimed to be one: it scopes an
 * anonymous demo session to one device. The backend only accepts it when
 * ALLOW_UNSIGNED_TOKENS is enabled and no Clerk public key is configured.
 */
export function getLocalAuthToken(): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "none", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      sub: getLocalPatientId(),
      email: getLocalPatientEmail(),
      name: getLocalPatientName(),
      iat: now,
      exp: now + 60 * 60 * 12,
    })
  );
  return `${header}.${payload}.`;
}
