import { Shell } from "@/components/shell";
import { verifySession } from "@/lib/dal";
import { ProfileForm } from "@/models/account/components/profile-form";
import { AccountService } from "@/models/account/mvc/service";

export default async function Page() {
  const session = await verifySession();
  const profile = await AccountService.getProfile(session.userId);

  return (
    <Shell className="min-w-0 px-4 pt-8 sm:px-6 sm:pt-10">
      <header className="col-span-1 border-b pb-7">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Mi cuenta</h1>
        <p className="text-muted-foreground">Actualiza tu nombre y apellidos.</p>
      </header>
      <section className="col-span-1">
        <ProfileForm profile={profile} />
      </section>
    </Shell>
  );
}
