/**
 * The English URLs the app used before its routes were in Spanish, each with its replacement.
 * Invite links and emails already sent, bookmarks, and Supabase email templates pasted in a
 * dashboard still point at them. `next.config.ts` turns them into permanent redirects, which keep
 * the query string. Static segments go before the `:id` pattern that would also match them.
 */
const LEGACY_PATHS: readonly (readonly [source: string, destination: string])[] = [
  ["/about", "/acerca-de"],
  ["/donate", "/donar"],
  ["/login", "/iniciar-sesion"],
  ["/login/mfa", "/iniciar-sesion/verificacion"],
  ["/signup", "/crear-cuenta"],
  ["/forgot-password", "/recuperar-contrasena"],
  ["/reset-password", "/nueva-contrasena"],
  ["/auth/confirm", "/autenticacion/confirmar"],
  ["/invite/:token", "/invitacion/:token"],
  ["/organization-invite/:token", "/invitacion-organizacion/:token"],
  ["/account", "/mi-cuenta"],
  ["/admin/donations", "/administracion/donaciones"],
  ["/admin/donations/:id", "/administracion/donaciones/:id"],
  ["/admin/organizations", "/administracion/organizaciones"],
  ["/documents", "/documentos"],
  ["/documents/new", "/documentos/nuevo"],
  ["/documents/:id", "/documentos/:id"],
  ["/medications", "/medicacion"],
  ["/medications/new", "/medicacion/nuevo"],
  ["/medications/:id", "/medicacion/:id"],
  ["/studies", "/estudios"],
  ["/studies/analytes/:code", "/estudios/historial/:code"],
  ["/studies/results/new", "/estudios/resultados/nuevo"],
  ["/studies/results/:id/edit", "/estudios/resultados/:id/editar"],
  ["/organizations", "/organizaciones"],
  ["/organizations/new", "/organizaciones/nueva"],
  ["/organizations/:id", "/organizaciones/:id"],
  ["/pets/new", "/mascotas/nueva"],
  ["/pets/:id/edit", "/mascotas/:id/editar"],
  ["/pets/:id/activity", "/mascotas/:id/historial-de-cambios"],
];

export const LEGACY_REDIRECTS = LEGACY_PATHS.map(([source, destination]) => ({
  source,
  destination,
  permanent: true,
}));
