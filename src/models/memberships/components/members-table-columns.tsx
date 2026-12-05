"use client";

import type { ColumnDef } from "@tanstack/react-table";
import {
  CalendarIcon,
  Ellipsis,
  Mail,
  ShieldIcon,
  Text,
  UserIcon,
} from "lucide-react";
import * as React from "react";

import IfAllowed from "@/components/common/if-allowed";
import { DataTableColumnHeader } from "@/components/data-table/data-table-column-header";
import { TypographyMuted, TypographySmall } from "@/components/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { USER_ROLE_LABEL, UserRole } from "@/core/constants";
import { formatDate } from "@/lib/format";
import { Permission } from "@/lib/rbac/permissions";
import { MembershipsService } from "@/models/memberships/mvc/service";
import type { DataTableRowAction } from "@/types/data-table";

type Members = Awaited<ReturnType<typeof MembershipsService.getAll>>;
type Member = Members["data"][number];

type Props = {
  setRowAction: React.Dispatch<
    React.SetStateAction<DataTableRowAction<Member> | null>
  >;
};

export function getMembersTableColumns({
  setRowAction,
}: Props): ColumnDef<Member>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label="Seleccionar todas las filas de esta página"
          disabled={table.getRowModel().rows.length === 0}
          className="translate-y-0.5"
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label="Seleccionar fila"
          className="translate-y-0.5"
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
        />
      ),
      enableHiding: false,
      enableSorting: false,
      size: 40,
    },
    {
      id: "name",
      accessorFn: (row) =>
        `${row.name} ${row.paternalLastName} ${row.maternalLastName}`,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Nombre" />
      ),
      cell: ({ row }) => {
        const { name, paternalLastName, maternalLastName, avatar, email } =
          row.original;
        const fullName = `${name} ${paternalLastName} ${maternalLastName}`;
        const initials = `${name[0]}${paternalLastName[0]}`.toUpperCase();

        return (
          <div className="flex items-center gap-3">
            <Avatar className="size-8">
              <AvatarImage src={avatar ?? undefined} alt={fullName} />
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <TypographySmall className="leading-none">
                {fullName}
              </TypographySmall>
              <TypographyMuted className="text-xs">{email}</TypographyMuted>
            </div>
          </div>
        );
      },
      meta: {
        label: "Nombre",
        icon: Text,
      },
      enableColumnFilter: true,
    },
    {
      id: "email",
      accessorKey: "email",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Email" />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-sm">
          <Mail className="size-3.5 text-muted-foreground" />
          {row.getValue("email")}
        </div>
      ),
      meta: {
        label: "Email",
        placeholder: "Buscar por email...",
        variant: "text",
        icon: Mail,
      },
      enableColumnFilter: true,
    },
    {
      id: "isActive",
      accessorKey: "isActive",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Estado" />
      ),
      cell: ({ row }) => {
        const isActive = row.getValue<boolean>("isActive");
        return (
          <Badge variant={isActive ? "default" : "secondary"}>
            <UserIcon className="mr-1 size-3" />
            {isActive ? "Activo" : "Inactivo"}
          </Badge>
        );
      },
      meta: {
        label: "Estado",
        variant: "select",
        options: [
          { label: "Activo", value: "true" },
          { label: "Inactivo", value: "false" },
        ],
        icon: UserIcon,
      },
      enableColumnFilter: true,
    },
    {
      id: "role",
      accessorKey: "role",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Rol" />
      ),
      cell: ({ row }) => {
        const role = row.getValue<UserRole>("role");

        return (
          <Badge variant="outline">
            <ShieldIcon className="mr-1 size-3" />
            {USER_ROLE_LABEL[role]}
          </Badge>
        );
      },
      meta: {
        label: "Rol",
        variant: "multiSelect",
        options: [
          { label: "Administrador", value: "admin" },
          { label: "Gerente", value: "manager" },
          { label: "Empleado", value: "clerk" },
          { label: "Visualizador", value: "viewer" },
        ],
        icon: ShieldIcon,
      },
      enableColumnFilter: true,
    },
    {
      id: "joinedAt",
      accessorKey: "joinedAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Miembro desde" />
      ),
      cell: ({ cell }) => formatDate(cell.getValue<Date>()),
      meta: {
        label: "Miembro desde",
        variant: "dateRange",
        icon: CalendarIcon,
      },
      enableColumnFilter: true,
    },
    {
      id: "createdAt",
      accessorKey: "createdAt",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} label="Fecha de registro" />
      ),
      cell: ({ cell }) => formatDate(cell.getValue<Date>()),
      meta: {
        label: "Fecha de registro",
        variant: "dateRange",
        icon: CalendarIcon,
      },
      enableColumnFilter: true,
    },
    {
      id: "actions",
      cell: function Cell({ row }) {
        return (
          <IfAllowed anyOf={[Permission.UPDATE_USER, Permission.DELETE_USER]}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  aria-label={`Acciones para ${row.original.email}`}
                  variant="ghost"
                  className="flex size-8 p-0 data-[state=open]:bg-muted"
                >
                  <Ellipsis className="size-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <IfAllowed permission={Permission.UPDATE_USER}>
                  <DropdownMenuItem onSelect={() => setRowAction({ row, variant: "update" })}>
                    Editar
                  </DropdownMenuItem>
                </IfAllowed>
                <IfAllowed allOf={[Permission.UPDATE_USER, Permission.DELETE_USER]}>
                  <DropdownMenuSeparator />
                </IfAllowed>
                <IfAllowed permission={Permission.DELETE_USER}>
                  <DropdownMenuItem
                    onSelect={() => setRowAction({ row, variant: "delete" })}
                    className="text-destructive focus:text-destructive"
                  >
                    Quitar de la empresa
                  </DropdownMenuItem>
                </IfAllowed>
              </DropdownMenuContent>
            </DropdownMenu>
          </IfAllowed>
        );
      },
      size: 40,
    },
  ];
}
