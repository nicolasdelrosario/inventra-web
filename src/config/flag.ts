import { CommandIcon, FileSpreadsheetIcon } from "lucide-react";

export type FlagConfig = typeof flagConfig;

export const flagConfig = {
  featureFlags: [
    {
      label: "Filtros avanzados",
      value: "advancedFilters" as const,
      icon: FileSpreadsheetIcon,
      tooltipTitle: "Filtros avanzados",
      tooltipDescription:
        "Filtros avanzados estilo Airtable para filtrar filas.",
    },
    {
      label: "Filtros por comandos",
      value: "commandFilters" as const,
      icon: CommandIcon,
      tooltipTitle: "Filtros con comandos",
      tooltipDescription:
        "Paleta de comandos estilo Linear para filtrar filas.",
    },
  ],
};
