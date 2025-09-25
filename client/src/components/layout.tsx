import Sidebar, { SidebarProvider } from "./sidebar";
import Header from "./header";
import { useIsMobile } from "@/hooks/use-mobile";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <SidebarProvider>
      <LayoutContent>{children}</LayoutContent>
    </SidebarProvider>
  );
}

function LayoutContent({ children }: LayoutProps) {
  const isMobile = useIsMobile();
  
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className={`flex-1 overflow-hidden transition-all duration-300 ${isMobile ? 'ml-0' : ''}`}>
        <Header />
        <div className="p-4 md:p-6 overflow-y-auto h-full bg-background">
          {children}
        </div>
      </main>
    </div>
  );
}
