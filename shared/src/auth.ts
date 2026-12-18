// Responses of the admin auth routes (see docs/api.md#auth-routes). Never any token or hash.

export interface AuthOwner {
  id: number;
  name: string;
}

/** Body of a successful login, refresh or GET /admin/auth/me. */
export interface AuthResult {
  owner: AuthOwner;
}
