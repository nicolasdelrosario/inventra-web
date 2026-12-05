"use client";

import {
  DeleteSelectionDialog,
  type DeleteSelectionDialogControls,
} from "@/components/data-table/delete-selection-dialog";
import { MembershipSelectionChangedError } from "@/models/memberships/errors";
import type { MembershipsService } from "@/models/memberships/mvc/service";
import { useDeleteMembers } from "@/models/memberships/queries";

type Member = Awaited<ReturnType<typeof MembershipsService.getAll>>["data"][number];
type Props = DeleteSelectionDialogControls & { members: Member[] };

export function DeleteMembersDialog({ members, ...props }: Props) {
  const mutation = useDeleteMembers();
  const single = members.length === 1;

  return (
    <DeleteSelectionDialog
      {...props}
      ids={members.map(({ id }) => id)}
      label={single ? "membresía" : "membresías"}
      impact="Cada persona perderá el acceso a esta empresa. Se conservarán su cuenta y sus demás membresías."
      reviewSelection={mutation.error instanceof MembershipSelectionChangedError}
      successMessage={single ? "Membresía eliminada" : "Membresías eliminadas"}
      mutation={mutation}
    />
  );
}
