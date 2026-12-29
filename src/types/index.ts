/** Success envelope (docs/05-api-spec.md 5.1). */
export interface ApiResponse<T> {
  statusCode: number;
  success: true;
  message: string;
  data: T;
}

export interface ApiErrorDetail {
  field?: string;
  rule?: string;
  itemId?: string;
  message: string;
}

/** Error envelope (docs/05-api-spec.md 5.1). */
export interface ApiErrorBody {
  statusCode: number;
  success: false;
  message: string;
  errorCode: string;
  details?: ApiErrorDetail[];
  requestId?: string;
}

/** Public user shape returned by the API. Never holds tokens. */
export interface User {
  id: string;
  fullName: string;
  phoneMasked: string;
  role: string;
  status: string;
}

export interface LoginCredentials {
  phone: string;
  password: string;
  rememberMe?: boolean;
}

/** POST /auth/login/password: a full session, or an MFA step for staff (FR-033). */
export type LoginResult = { user: User } | { mfaRequired: true; mfaChallengeToken: string };
