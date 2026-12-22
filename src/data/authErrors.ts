export function authErrorMessage(error: unknown): string {
  const code = typeof error === "object" && error && "code" in error
    ? String((error as { code?: unknown }).code)
    : "";

  const messages: Record<string, string> = {
    "auth/invalid-credential": "That email or password is not correct.",
    "auth/user-not-found": "That email or password is not correct.",
    "auth/wrong-password": "That email or password is not correct.",
    "auth/email-already-in-use": "An account already uses that email. Try signing in.",
    "auth/weak-password": "Choose a stronger password with at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a little and try again.",
    "auth/network-request-failed": "Connection failed. Check your internet and try again.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/unauthorized-domain": "This website address is not approved for sign-in in Firebase yet.",
    "auth/popup-blocked": "Allow sign-in pop-ups for this website, then try again.",
    "auth/popup-closed-by-user": "Google sign-in was closed before it finished.",
    "auth/account-exists-with-different-credential": "An account already uses this email. Sign in with its existing method first.",
  };

  return messages[code] ?? "Your account request could not be completed. Please try again.";
}
