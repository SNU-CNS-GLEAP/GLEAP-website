import { memberAuth } from "@/lib/member-auth";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(memberAuth);
export async function GET(request: Request) {
  return new URL(request.url).pathname === "/api/auth/get-session"
    ? handlers.GET(request) : new Response(null, { status: 404 });
}

export async function POST(request: Request) {
  const path = new URL(request.url).pathname;
  return ["/api/auth/sign-in/email", "/api/auth/sign-out", "/api/auth/get-session"].includes(path)
    ? handlers.POST(request) : new Response(null, { status: 404 });
}
