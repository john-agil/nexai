import { RxDashboard } from "react-icons/rx";

export interface SidebarSection {
  title: string;
  items: {
    path: string;
    label: string;
    icon: string | JSX.Element;
    subItems?: { path: string; label: string; icon?: JSX.Element }[];
  }[];
}

export const SidebarSuperAdminItems: SidebarSection[] = [
  {
    title: "Admin",
    items: [
      {
        path: "/super-admin-dashboard",
        label: "Dashboard",
        icon: <RxDashboard />,
      },
    ],
  },
];
