// Une personne, montrée par son e-mail. null = elle n'a plus accès à DeskMind : on ne connaît plus son adresse.
// <wbr /> : si l'adresse est trop longue pour la ligne, on coupe d'abord avant le « @ ».
export function PersonEmail({ email }: { email: string | null }) {
  if (!email) return "un compte supprimé";
  const at = email.lastIndexOf("@");
  return (
    <>
      {email.slice(0, at)}
      <wbr />
      {email.slice(at)}
    </>
  );
}