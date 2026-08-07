import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  let next = searchParams.get("next") ?? "/dashboard";
  if (!next.startsWith("/")) next = "/dashboard";

  if (!code) return NextResponse.redirect(`${origin}/login?erro=callback`);
  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?erro=oauth`);

  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return NextResponse.redirect(`${origin}/login?erro=email`);

  const { data: allowed } = await supabase
    .from("usuarios_autorizados")
    .select("email")
    .eq("email", user.email.toLowerCase())
    .maybeSingle();

  if (!allowed) return NextResponse.redirect(`${origin}/restrito`);

  const { data: profile } = await supabase
    .from("perfis")
    .select("onboarding_concluido")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profile) {
    const { error: profileError } = await supabase.from("perfis").upsert(
      {
        user_id: user.id,
        nome: user.user_metadata?.full_name || user.email.split("@")[0],
        onboarding_concluido: false,
      },
      { onConflict: "user_id", ignoreDuplicates: true },
    );
    if (profileError) return NextResponse.redirect(`${origin}/login?erro=perfil`);
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";
  const targetOrigin = isLocal ? origin : forwardedHost ? `https://${forwardedHost}` : origin;
  return NextResponse.redirect(`${targetOrigin}${profile?.onboarding_concluido ? next : "/onboarding"}`);
}
