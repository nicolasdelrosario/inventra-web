"use client";

import { TanStackDevtools } from "@tanstack/react-devtools";
import { formDevtoolsPlugin } from "@tanstack/react-form-devtools";
import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";

export function TanstackDevtoolsProvider() {
  if (process.env.NODE_ENV === "production") return null;

  return (
    <TanStackDevtools
      plugins={[
        formDevtoolsPlugin(),
        {
          id: "tanstack-query",
          name: "TanStack Query",
          render: <ReactQueryDevtoolsPanel />,
        },
      ]}
    />
  );
}
