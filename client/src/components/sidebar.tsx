import { Link, useLocation } from "wouter";
import { GraduationCap, Home, Building2, CheckSquare, Target, Calculator as CalculatorIcon, BarChart3, FolderOpen, User, X, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { createContext, useContext, useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

// Sidebar Context
interface SidebarContextType {
  isSidebarOpen: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isMobile = useIsMobile();

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);
  const closeSidebar = () => setIsSidebarOpen(false);

  // Close sidebar when switching to desktop
  useEffect(() => {
    if (!isMobile) {
      setIsSidebarOpen(false);
    }
  }, [isMobile]);

  return (
    <SidebarContext.Provider value={{ isSidebarOpen, toggleSidebar, closeSidebar }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (context === undefined) {
    // Provide defensive defaults instead of throwing
    return {
      isSidebarOpen: false,
      toggleSidebar: () => {},
      closeSidebar: () => {}
    };
  }
  return context;
}

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: Home,
  },
  {
    name: "Companies",
    href: "/companies",
    icon: Building2,
  },
  {
    name: "Applications",
    href: "/applications",
    icon: CheckSquare,
  },
  {
    name: "Goals",
    href: "/goals",
    icon: Target,
  },
  {
    name: "Income Calculator",
    href: "/calculator",
    icon: CalculatorIcon,
  },
  {
    name: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    name: "Achievements",
    href: "/achievements",
    icon: Trophy,
  },
  {
    name: "Resources",
    href: "/resources",
    icon: FolderOpen,
  },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { isSidebarOpen, closeSidebar } = useSidebar();
  const isMobile = useIsMobile();

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50" 
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            closeSidebar();
          }}
          data-testid="sidebar-overlay"
        />
      )}
      
      {/* Sidebar */}
      <aside 
        className={cn(
          "bg-card border-r border-border flex flex-col z-50",
          isMobile 
            ? "fixed left-0 top-0 h-full w-80 transform transition-transform duration-300 ease-in-out"
            : "w-64 relative",
          isMobile && !isSidebarOpen && "-translate-x-full"
        )} 
        data-testid="sidebar"
      >
        {/* Logo & Brand */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <GraduationCap className="text-primary-foreground text-xl" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold text-foreground">TeachTracker</h1>
                <p className="text-xs text-muted-foreground">Opportunity Manager</p>
              </div>
            </div>
            {/* Mobile Close Button */}
            {isMobile && (
              <Button
                variant="ghost"
                size="icon"
                onClick={closeSidebar}
                data-testid="sidebar-close"
                className="shrink-0 ml-2"
              >
                <X className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      
        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navigation.map((item) => {
              const isActive = location === item.href || (location === "/" && item.href === "/dashboard");
              const Icon = item.icon;
              
              return (
                <li key={item.name}>
                  <Link 
                    href={item.href}
                    className={cn("nav-link", isActive && "active")}
                    data-testid={`nav-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                    onClick={() => {
                      if (isMobile) {
                        closeSidebar();
                      }
                    }}
                  >
                    <Icon className="w-5 h-5 mr-3" />
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      
        {/* User Profile */}
        <UserProfile />
      </aside>
    </>
  );
}

function UserProfile() {
  const { data: user, isLoading } = useQuery<{
    id: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    profileImageUrl?: string;
  }>({ 
    queryKey: ['/api/auth/user']
  });

  if (isLoading) {
    return (
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-muted rounded-full animate-pulse" />
          <div className="flex-1 min-w-0">
            <div className="h-4 bg-muted rounded animate-pulse mb-1" />
            <div className="h-3 bg-muted rounded animate-pulse w-2/3" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <User className="text-primary-foreground text-sm" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate" data-testid="user-name">
              Guest User
            </p>
            <p className="text-xs text-muted-foreground">Not signed in</p>
          </div>
        </div>
      </div>
    );
  }

  const displayName = user.firstName && user.lastName 
    ? `${user.firstName} ${user.lastName}`
    : user.email || 'User';

  return (
    <div className="p-4 border-t border-border">
      <div className="flex items-center space-x-3">
        {user.profileImageUrl ? (
          <img 
            src={user.profileImageUrl} 
            alt="Profile" 
            className="w-8 h-8 rounded-full object-cover"
            data-testid="user-avatar"
          />
        ) : (
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <User className="text-primary-foreground text-sm" />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate" data-testid="user-name">
            {displayName}
          </p>
          <p className="text-xs text-muted-foreground">English Teacher</p>
        </div>
      </div>
    </div>
  );
}
