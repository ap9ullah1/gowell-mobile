/** Field name → message already translated for the current language. */
export type FieldErrors = Record<string, string>;

/** The signed-out steps. Each one is a screen; this list is the only place they are named. */
export type AuthRoutes = {
  Welcome: undefined;
  Login: undefined;
  Signup: undefined;
  Verify: undefined;
  Forgot: undefined;
  Reset: undefined;
};
