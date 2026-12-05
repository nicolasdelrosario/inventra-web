"use client";

import {
  BellIcon,
  Building2,
  ChevronsUpDownIcon,
  LogOutIcon,
  SparklesIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { TypographyMuted, TypographySmall } from "@/components/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Spinner } from "@/components/ui/spinner";
import { USER_ROLE_LABEL } from "@/core/constants";
import { Routes } from "@/core/routes";
import { useLogout } from "@/models/auth/queries";
import { MembershipsService } from "@/models/memberships/mvc/service";

type Member = Awaited<ReturnType<typeof MembershipsService.getById>>;

type Props = {
  member: Member;
  canSwitchCompany: boolean;
};

export function SidebarUser({ member, canSwitchCompany }: Props) {
  const { isMobile } = useSidebar();
  const { mutate: logout, isPending } = useLogout();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <AvatarImage
                  src={member.avatar ?? undefined}
                  alt={member.name}
                />
                <AvatarFallback className="rounded-lg">
                  {member.name?.[0]}
                  {member.paternalLastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <TypographySmall className="truncate">
                  {member.name} {member.paternalLastName}
                </TypographySmall>
                <TypographyMuted className="truncate text-xs">
                  {member.email}
                </TypographyMuted>
              </div>
              <ChevronsUpDownIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <AvatarImage
                    src={member.avatar ?? undefined}
                    alt={`${member.name} ${member.paternalLastName}`}
                  />
                  <AvatarFallback className="rounded-lg">
                    {member.name?.[0]}
                    {member.paternalLastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <TypographySmall className="truncate">
                    {member.name} {member.paternalLastName}
                  </TypographySmall>
                  <TypographyMuted className="truncate text-xs">
                    {member.email}
                  </TypographyMuted>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuGroup>
              <DropdownMenuItem>
                <SparklesIcon />
                {USER_ROLE_LABEL[member.role]}
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {canSwitchCompany && (
                <DropdownMenuItem asChild>
                  <a href={Routes.selectWorkspace.path}>
                    <Building2 />
                    Cambiar de empresa
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem asChild>
                <Link href={Routes.myAccount.path}>
                  <UserRoundIcon />
                  Mi cuenta
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/configuracion/notificaciones">
                  <BellIcon />
                  Notificaciones
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() =>
                logout(undefined, {
                  onError: () =>
                    toast.error(
                      "No se pudo cerrar la sesión. Inténtalo de nuevo."
                    ),
                })
              }
              disabled={isPending}
              className="cursor-pointer"
            >
              {isPending ? (
                <span className="flex items-center gap-2">
                  <Spinner />
                  Cerrando sesión…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <LogOutIcon />
                  Cerrar sesión
                </span>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
