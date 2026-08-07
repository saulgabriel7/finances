import { LockKeyhole } from "lucide-react";
import { SignOutButton } from "@/components/layout/sign-out-button";

export default function RestrictedPage() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card p-8 text-center shadow-xl">
        <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><LockKeyhole /></div>
        <h1 className="mt-6 text-2xl font-semibold">Acesso por convite</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Esta área é reservada a pessoas convidadas. Se você acredita que deveria ter acesso, fale com quem enviou o convite.</p>
        <div className="mt-7">
          <SignOutButton showLabel variant="outline" label="Usar outra conta" className="w-full justify-center" />
        </div>
      </section>
    </main>
  );
}
