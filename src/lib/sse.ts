// Lit une réponse HTTP en Server-Sent Events et produit les événements un par un.
// Format reçu : "data: <json>\n\n" (une ligne vide sépare deux événements).
export async function* readSseEvents<T>(response: Response): AsyncGenerator<T> {
  if (!response.body) throw new Error("Réponse sans corps : streaming impossible");

  // Octets → texte. TextDecoderStream gère les caractères (é, emoji…) coupés entre deux paquets.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) return;
      buffer += value;

      // Un paquet réseau peut contenir 0, 1 ou plusieurs événements, ou un morceau d'événement.
      let end = buffer.indexOf("\n\n");
      while (end !== -1) {
        const block = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        const data = block
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trimStart())
          .join("\n");
        if (data) yield JSON.parse(data) as T;
        end = buffer.indexOf("\n\n");
      }
    }
  } finally {
    reader.releaseLock();
  }
}