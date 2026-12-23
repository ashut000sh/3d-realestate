// Everyone with an account, for the admin dashboard (GET /api/admin/users). Owner: M1.
// Sellers can get the "Verified seller" badge here, after the team has seen their papers.
import { useState } from "react";
import { ROLES } from "@realestate/shared";
import Avatar from "../../components/Avatar.jsx";
import Badge from "../../components/Badge.jsx";
import Button from "../../components/Button.jsx";
import EmptyState from "../../components/EmptyState.jsx";
import { RowsSkeleton } from "../../components/Loader.jsx";
import LoadState from "../../components/LoadState.jsx";
import PageHeader from "../../components/PageHeader.jsx";
import Table from "../../components/Table.jsx";
import Tabs, { tabPanel } from "../../components/Tabs.jsx";
import { useAuth } from "../../hooks/useAuth.jsx";
import { useLoad } from "../../hooks/useLoad.js";
import { usePageTitle } from "../../hooks/usePageTitle.js";
import { useToast } from "../../hooks/useToast.jsx";
import { getUsers } from "../../services/admin.service.js";
import { momentDay } from "../../utils/dates.js";
import VerifySellerDialog from "./VerifySellerDialog.jsx";

const TABS = [
  { value: "all", label: "Everyone" },
  { value: ROLES.BUYER, label: "Buyers" },
  { value: ROLES.SELLER, label: "Sellers" },
  { value: ROLES.ADMIN, label: "Admins" },
];
const ROLE_LABEL = {
  [ROLES.BUYER]: "Buyer",
  [ROLES.SELLER]: "Seller",
  [ROLES.ADMIN]: "Admin",
};

function SellerCheck({ person, onChange }) {
  if (person.role !== ROLES.SELLER) return <span className="text-muted">Not needed</span>;
  const { sellerVerifiedAt: since, sellerVerifiedBy: by } = person;
  return (
    <div className="flex flex-col items-start gap-2 max-md:items-end">
      {since && (
        <span>
          <Badge tone="success">Verified seller</Badge>
          <span className="mt-1 block text-muted">
            {momentDay(since)}
            {by && `, ${by}`}
          </span>
        </span>
      )}
      <Button size="sm" variant="secondary" onClick={onChange}>
        {since ? "Remove the badge" : "Verify seller"}
      </Button>
    </div>
  );
}

export default function People({ tab, onTab }) {
  usePageTitle("People");
  const { user } = useAuth();
  const toast = useToast();
  const role = TABS.some((item) => item.value === tab) ? tab : "all";
  const people = useLoad(() => getUsers(role === "all" ? undefined : role), role);
  const [checking, setChecking] = useState(null); // the seller in the dialog

  function handleChecked({ userId, sellerVerified, sellerVerifiedAt }) {
    const sellerVerifiedBy = sellerVerified ? user.fullName : null;
    people.setData((list) =>
      list.map((p) => (p.id === userId ? { ...p, sellerVerifiedAt, sellerVerifiedBy } : p)),
    );
    toast(
      sellerVerified
        ? `${checking.fullName} is now a verified seller.`
        : `${checking.fullName} no longer has the badge.`,
    );
    setChecking(null);
  }

  const columns = [
    {
      label: "Name",
      main: true,
      cell: (person) => (
        <span className="flex items-center gap-3">
          <Avatar name={person.fullName} size="sm" className="md:max-xl:hidden" />
          <span className="min-w-0">
            <span className="block">{person.fullName}</span>
            <span className="block text-sm font-normal wrap-anywhere text-muted">
              {person.email}
            </span>
            {!person.isVerified && (
              <Badge tone="warning" className="mt-1">
                Email not confirmed
              </Badge>
            )}
          </span>
        </span>
      ),
    },
    { label: "Account", cell: (person) => ROLE_LABEL[person.role] ?? person.role },
    {
      label: "Phone",
      cell: (person) => person.phone ?? <span className="text-muted">Not given</span>,
    },
    {
      label: "Joined",
      cell: (person) => <span className="whitespace-nowrap">{momentDay(person.createdAt)}</span>,
    },
    {
      label: "Seller check",
      cell: (person) => <SellerCheck person={person} onChange={() => setChecking(person)} />,
    },
  ];

  return (
    <>
      <PageHeader title="People" text="Everyone with an account on Aawas." />
      <Tabs id="people" label="Kind of account" value={role} onChange={onTab} items={TABS} />
      <div {...tabPanel("people", role)} className="mt-8">
        <LoadState
          of={people}
          errorTitle="The list of people could not be loaded"
          waiting={<RowsSkeleton rows={6} />}
          empty={<EmptyState icon="users" title="Nobody has this kind of account yet" />}
        >
          {(items) => (
            <div className="card overflow-hidden p-0">
              <Table caption="People" columns={columns} rows={items} />
            </div>
          )}
        </LoadState>
      </div>
      {checking && (
        <VerifySellerDialog
          person={checking}
          onClose={() => setChecking(null)}
          onDone={handleChecked}
        />
      )}
    </>
  );
}
