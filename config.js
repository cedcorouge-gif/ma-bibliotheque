/* Connexion à la base en ligne (Supabase).
   Ces deux valeurs ne sont PAS secrètes : la protection vient du code d'accès (compte lecteurs@ma-bibliotheque.app). */
window.BIBLIO_CONFIG = {
  url: 'https://efrszraxjbjzaaqkgukv.supabase.co',
  key: 'sb_publishable_Bl2w0bhuz8qQWFpKaraAlw_MjB6khS_',
  email: 'lecteurs@ma-bibliotheque.app',
  /* facultatif : clé Google (API « Books ») si Google Livres refuse les demandes ; laisser vide sinon */
  googleKey: ''
};
