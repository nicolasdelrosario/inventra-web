import { createQuery } from "react-query-kit";

import { getApiErrorMessage } from "@/lib/api-error";
import { api } from "@/lib/eden";

export type ProductCustomFieldDefinition = { id: string; name: string; fieldType: "text" | "number" | "date" | "boolean" };

export const useProductCustomFieldDefinitions = createQuery({
  queryKey: ["product-custom-field-definitions"],
  fetcher: async () => {
    const response = await api.v1["product-custom-fields"].get();
    if (response.error) throw new Error(getApiErrorMessage(response.error, "Error al obtener campos personalizados"));
    return response.data as ProductCustomFieldDefinition[];
  },
});
