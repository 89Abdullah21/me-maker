import { auth } from "@/lib/auth";
import { missingSettings } from "@/lib/setup";

function handle(req: Request) {
  const missing = missingSettings();
  if (missing.length) return Response.json({ message: `This site isn’t set up yet. Missing: ${missing.join(", ")}.` }, { status: 503 });
  return auth().handler(req);
}

export { handle as GET, handle as POST };
