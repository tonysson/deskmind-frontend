import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { LoginScreen } from "../features/auth/LoginScreen";

// ?error=… est écrit par le backend quand une connexion échoue. Une valeur illisible est ignorée.
const loginSearchSchema = z.object({ error: z.string().optional().catch(undefined) });

export const Route = createFileRoute("/login")({
  validateSearch: loginSearchSchema,
  component: LoginRoute,
});

function LoginRoute() {
  return <LoginScreen error={Route.useSearch().error} />;
}