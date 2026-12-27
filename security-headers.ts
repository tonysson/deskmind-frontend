// 8.4 : les en-têtes de sécurité des ÉCRANS. Ils partent avec la page, et c'est le navigateur qui les fait respecter.
// Une seule liste : « npm run preview » la lit aujourd'hui, l'hébergement la lira au déploiement (8.5).

// La CSP : ce que la page a le droit de charger, d'exécuter et de contacter. Tout le reste est bloqué.
// 'self' = notre propre adresse, et elle seule.
const contentSecurityPolicy = {
  "default-src": "'none'", // tout est interdit, sauf ce qui est ouvert ci-dessous
  "script-src": "'self'", // nos fichiers .js ; jamais un script écrit DANS la page
  "style-src": "'self'",
  "font-src": "'self'",
  "img-src": "'self'", // une image vers un autre site pourrait emporter des données dans son adresse
  "connect-src": "'self'", // fetch : seulement notre /api
  "form-action": "'self'",
  "base-uri": "'none'", // sinon, une balise <base> injectée détournerait toutes nos adresses relatives
  "frame-ancestors": "'none'", // personne n'affiche DeskMind dans un cadre, pour piéger un clic sur « Approuver »
};

export const securityHeaders = {
  "Content-Security-Policy": Object.entries(contentSecurityPolicy)
    .map(([directive, sources]) => `${directive} ${sources}`)
    .join("; "),
  "X-Content-Type-Options": "nosniff", // un fichier texte reste du texte : le navigateur ne devine pas « c'est un script »
  "Referrer-Policy": "same-origin", // un lien externe ne révèle pas le numéro du ticket qu'on lisait
  "Permissions-Policy": "camera=(), geolocation=(), microphone=()", // DeskMind n'en a pas besoin : un script injecté non plus
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains", // toujours en HTTPS ; ignoré sur http://localhost
};