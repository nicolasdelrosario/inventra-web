"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type TableProps = React.ComponentProps<"table"> & {
  scrollLabel?: string;
};

function Table({ className, scrollLabel, ...props }: TableProps) {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const helpId = React.useId();
  const [overflows, setOverflows] = React.useState(false);

  React.useEffect(() => {
    const viewport = viewportRef.current;
    if (!scrollLabel || !viewport) return;

    const observer = new ResizeObserver(() => {
      setOverflows(viewport.scrollWidth > viewport.clientWidth);
    });
    observer.observe(viewport);
    if (viewport.firstElementChild) observer.observe(viewport.firstElementChild);
    return () => observer.disconnect();
  }, [scrollLabel]);

  const showScrollHelp = Boolean(scrollLabel && overflows);

  return (
    <>
      {showScrollHelp && (
        <p id={helpId} className="border-b bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
          Desplázate hacia los lados o usa las flechas.
        </p>
      )}
      <div
        ref={viewportRef}
        data-slot="table-container"
        className="relative w-full overflow-x-auto"
        role={showScrollHelp ? "region" : undefined}
        tabIndex={showScrollHelp ? 0 : undefined}
        aria-label={showScrollHelp ? scrollLabel : undefined}
        aria-describedby={showScrollHelp ? helpId : undefined}
      >
        <table
          data-slot="table"
          className={cn("w-full caption-bottom text-sm", className)}
          {...props}
        />
      </div>
    </>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn("[&_tr]:border-b", className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn("[&_tr:last-child]:border-0", className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(
        "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
        className
      )}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        "border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
        className
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        "h-10 px-2 text-left align-middle font-medium whitespace-nowrap text-foreground [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        "p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0",
        className
      )}
      {...props}
    />
  );
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn("mt-4 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
};
