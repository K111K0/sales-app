import React from 'react';
import { NavItem, SectionId } from '../types';
import { 
  Home, ShoppingBag, Box, Info, BookOpen, Shield, Target,
  Workflow, Users, Network, BarChart2, FileText, Download, PackageCheck, ShieldCheck, TableIcon, Activity, Sliders
} from 'lucide-react';

interface NavBarProps {
  activeSection: SectionId;
  onNavigate: (id: SectionId) => void;
  onInstallSalesApp?: () => void;
  canInstallSalesApp?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: SectionId.DASHBOARD, label: 'Dashboard', icon: Home },
  { id: SectionId.PERFORMANCE, label: 'Performance', icon: BarChart2 },
  { id: SectionId.ORDER_FULFILLMENT, label: 'Order Fulfillment', icon: PackageCheck },
  { id: SectionId.NEW_KPI_SCHEME, label: 'KPI Scheme', icon: ShieldCheck },
  { id: SectionId.CONTROL_CENTER, label: 'Control Center', icon: Sliders },
  { id: SectionId.CUSTOMER_ASSIGNMENTS, label: 'Customer Assign', icon: Users },
  { id: SectionId.TARGETS, label: 'Targets', icon: Target },
  { id: SectionId.USERS_ACTIVITY, label: 'Users Activity', icon: Activity },
  { id: SectionId.ROLES_PERMISSIONS, label: 'Roles & Permissions', icon: Shield },
  { id: SectionId.BNPL_VAULT, label: 'Installments', icon: ShoppingBag },
  { id: SectionId.ORDERS_TABLE, label: 'Orders', icon: TableIcon },
  // { id: SectionId.OFFERINGS, label: 'Offerings', icon: ShoppingBag },
  { id: SectionId.PRODUCTSCATALOG, label: 'Products Catalog', icon: Box },
  { id: SectionId.QUOTATION_GENERATOR, label: 'Quotations', icon: FileText },
  { id: SectionId.ABOUT, label: 'About', icon: Info },
  { id: SectionId.INTRO, label: 'Intro', icon: BookOpen },
  // { id: SectionId.POLICIES, label: 'Policies', icon: Shield },
  // { id: SectionId.WORKFLOW, label: 'Workflow', icon: Workflow },
  // { id: SectionId.SALES_TEAM, label: 'Sales Team', icon: Users },
  // { id: SectionId.ORG_CHART, label: 'Org Chart', icon: Network },
];

const NavBar: React.FC<NavBarProps> = ({
  activeSection,
  onNavigate,
}) => {
  return (
    <nav className="bg-gray-100 border border-border-glass sticky top-4 mx-4 mt-4 rounded-2xl z-50 p-2 shadow-lg mb-6">

        <div className="flex justify-between no-scrollbar gap-2 overflow-x-auto">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors whitespace-nowrap
                  ${isActive ? 'bg-gray-900 text-on-accent  shadow-brand-500/30' : '  bg-gray-200 text-gray-900 hover:bg-gray-500'}
                `}
              >
                {item.label}
              </button>
            );
          })}
        </div>
    </nav>
  );
};
export default NavBar;


