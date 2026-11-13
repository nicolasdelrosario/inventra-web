"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Separator } from "@/components/ui/separator";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { Routes } from "@/core/routes";
import {
  NAVIGATION_CONFIG,
  NavigationItem,
} from "@/lib/rbac/navigation/navigation-config";
import { filterNavigationByRole } from "@/lib/rbac/navigation/navigation-utils";
import { MembershipsService } from "@/models/memberships/mvc/service";

function isItemActive(item: NavigationItem, pathname: string): boolean {
  if (pathname === item.href) return true;

  if (item.href === Routes.dashboard.path) {
    return pathname === Routes.dashboard.path;
  }

  if (item.children?.length) {
    return item.children.some((c) => pathname.startsWith(c.href));
  }

  return pathname.startsWith(item.href);
}

type Member = Awaited<ReturnType<typeof MembershipsService.getById>>;

type Props = {
  member: Member;
};

export function SidebarMain({ member }: Props) {
  const pathname = usePathname();
  const items = filterNavigationByRole(NAVIGATION_CONFIG, member.role);
  const activeGroup = items.find(
    (item) => item.children?.length && isItemActive(item, pathname)
  );
  const [openItemId, setOpenItemId] = useState<string | null>(
    activeGroup?.id ?? null
  );

  return (
    <SidebarGroup className="px-3 py-4">
      <SidebarGroupLabel className="text-xs font-medium">
        Plataforma
      </SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => {
          const active = isItemActive(item, pathname);
          return (
            <div key={item.id}>
              <Collapsible
                asChild
                open={openItemId === item.id}
                onOpenChange={(open) => setOpenItemId(open ? item.id : null)}
              >
                <SidebarMenuItem>
                  {item.children?.length ? (
                    <>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          tooltip={item.label}
                          isActive={active}
                          className="min-h-10 data-[active=true]:font-semibold [&>svg:last-child]:transition-transform [&>svg:last-child]:duration-200 [&>svg:last-child]:ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:[&>svg:last-child]:transition-none [&[data-state=open]>svg:last-child]:rotate-90"
                        >
                          <item.icon />
                          <span>{item.label}</span>
                          {item.badge && (
                            <Badge
                              variant="secondary"
                              className="ml-auto px-1.5 text-xs"
                            >
                              {item.badge}
                            </Badge>
                          )}
                          <ChevronRightIcon className="ml-auto" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-[sidebar-submenu-close_140ms_ease-in_forwards] data-[state=open]:animate-[sidebar-submenu-open_220ms_cubic-bezier(0.16,1,0.3,1)] motion-reduce:!animate-none">
                        <SidebarMenuSub>
                          {item.children.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.id}>
                              <SidebarMenuSubButton
                                asChild
                                isActive={pathname.startsWith(subItem.href)}
                              >
                                <Link
                                  href={subItem.href}
                                  className="flex w-full items-center"
                                >
                                  <span>{subItem.label}</span>

                                  {subItem.badge && (
                                    <Badge
                                      variant="secondary"
                                      className="ml-auto px-1.5 text-xs"
                                    >
                                      {subItem.badge}
                                    </Badge>
                                  )}
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </>
                  ) : (
                    <SidebarMenuButton
                      asChild
                      tooltip={item.label}
                      isActive={active}
                      className="min-h-10 data-[active=true]:font-semibold"
                    >
                      <Link href={item.href}>
                        <item.icon />
                        <span>{item.label}</span>
                        {item.badge && (
                          <Badge
                            variant="secondary"
                            className="ml-auto px-1.5 text-xs"
                          >
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              </Collapsible>
              {item.dividerAfter && <Separator className="my-1" />}
            </div>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
