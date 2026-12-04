/** Messages en français pour les erreurs de Supabase Auth (connexion, inscription). */
export function friendlyAuthError(error: { message: string; code?: string | undefined }): string {
  switch (error.code) {
    case "invalid_credentials":
      return "E-mail ou mot de passe incorrect.";
    case "user_already_exists":
    case "email_exists":
      return "Un compte existe déjà avec cet e-mail. Connectez-vous.";
    case "weak_password":
      return "Mot de passe trop faible : 8 caractères minimum.";
    case "email_not_confirmed":
      return "Adresse e-mail non confirmée. Vérifiez votre boîte de réception.";
    case "signup_disabled":
      return "Les inscriptions sont fermées pour le moment.";
    case "email_address_invalid":
      return "Adresse e-mail invalide.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Trop de tentatives, réessayez dans quelques minutes.";
  }
  const message = error.message;
  if (/invalid login credentials/i.test(message)) return "E-mail ou mot de passe incorrect.";
  if (/already registered/i.test(message))
    return "Un compte existe déjà avec cet e-mail. Connectez-vous.";
  if (/email not confirmed/i.test(message))
    return "Adresse e-mail non confirmée. Vérifiez votre boîte de réception.";
  if (/rate limit|too many/i.test(message)) return "Trop de tentatives, réessayez dans un instant.";
  if (/failed to fetch|network/i.test(message))
    return "Connexion impossible, vérifiez votre réseau.";
  return message || "Une erreur est survenue, réessayez.";
}
