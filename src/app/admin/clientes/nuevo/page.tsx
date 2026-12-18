import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { createClientAccount } from "@/app/admin/actions";
import { ClientFields } from "@/components/panel/client-fields";
import { SubmitButton } from "@/components/panel/buttons";
import { Field, Flash, PageTitle, inputCls } from "@/components/panel/ui";

export default async function NuevoCliente({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  return (
    <>
      <Link href="/admin/clientes" className="flex items-center gap-1 text-sm font-semibold text-ink-soft"><ArrowLeft className="h-4 w-4" /> Clientes</Link>
      <PageTitle title="Nuevo cliente" />
      <Flash sp={sp} />
      <form action={createClientAccount} className="card grid gap-3 p-4 sm:grid-cols-2">
        <ClientFields />
        <div className="sm:col-span-2">
          <Field label="Contraseña de acceso (opcional)" hint="Si la pones, el cliente podrá entrar a su portal con su correo y esta contraseña. Mínimo 8 caracteres.">
            <input name="password" type="text" minLength={8} autoComplete="off" className={inputCls} />
          </Field>
        </div>
        <div className="sm:col-span-2"><SubmitButton className="w-full">Crear cliente</SubmitButton></div>
      </form>
    </>
  );
}
