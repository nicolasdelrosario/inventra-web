"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/eden";
import { useProductCustomFieldDefinitions } from "@/models/custom-fields/queries";

const types = ["text", "number", "date", "boolean"] as const;

export function CustomFieldDefinitions() {
  const { data = [] } = useProductCustomFieldDefinitions();
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [type, setType] = useState<(typeof types)[number]>("text");
  const [names, setNames] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  async function refresh() {
    await client.invalidateQueries({ queryKey: ["product-custom-field-definitions"] });
  }

  async function create() {
    setError("");
    const result = await api.v1["product-custom-fields"].post({ name, type, entity: "product" });
    if (result.error) return setError("No se pudo crear el campo");
    setName("");
    await refresh();
  }

  async function remove(id: string) {
    setError("");
    const result = await api.v1["product-custom-fields"]({ id }).delete();
    if (result.error) return setError("No se puede eliminar un campo que ya tiene valores");
    await refresh();
  }

  async function rename(field: (typeof data)[number]) {
    setError("");
    const result = await api.v1["product-custom-fields"]({ id: field.id }).patch({ name: names[field.id] ?? field.name, type: field.fieldType });
    if (result.error) return setError("No se pudo actualizar el campo");
    await refresh();
  }

  return (
    <section className="space-y-2 rounded-md border p-3">
      <p className="text-sm font-medium">Campos personalizados</p>
      <div className="flex gap-2">
        <Input aria-label="Nombre del campo" value={name} onChange={(event) => setName(event.target.value)} />
        <select aria-label="Tipo de campo" className="rounded-md border bg-background px-2" value={type} onChange={(event) => setType(event.target.value as typeof type)}>
          {types.map((fieldType) => <option key={fieldType} value={fieldType}>{fieldType}</option>)}
        </select>
        <Button type="button" onClick={() => void create()} disabled={!name.trim()}>Agregar</Button>
      </div>
      {data.map((field) => <div key={field.id} className="flex items-center gap-2 text-sm"><Input aria-label={`Nombre de ${field.name}`} value={names[field.id] ?? field.name} onChange={(event) => setNames((current) => ({ ...current, [field.id]: event.target.value }))} /><span>{field.fieldType}</span><Button type="button" variant="outline" onClick={() => void rename(field)}>Guardar</Button><Button type="button" variant="ghost" onClick={() => void remove(field.id)}>Eliminar</Button></div>)}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
