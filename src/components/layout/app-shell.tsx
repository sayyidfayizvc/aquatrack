
"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarTrigger,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarContent,
  SidebarInset,
  SidebarFooter,
  SidebarSeparator,
} from "@/components/ui/sidebar";
import { Droplets, LayoutDashboard, Users, FilePlus2, FileText, Warehouse, Landmark, CircleDollarSign, CreditCard, LogOut, ArchiveX, ShieldCheck, MessageCircle, Route, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { clearAllData } from "@/lib/storage";
import { Loader } from "@/components/ui/loader";

const navItems = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/entry", label: "Daily Entry", icon: FilePlus2 },
  { href: "/reports", label: "Reports", icon: FileText },
  { href: "/journey-summary", label: "Journey Summary", icon: Route },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/users", label: "Users", icon: UsersRound },
  { href: "/inventory", label: "Inventory", icon: Warehouse },
  { href: "/financials", label: "Financials", icon: Landmark },
  { href: "/credit", label: "Credit", icon: CircleDollarSign },
  { href: "/gpay", label: "GPay", icon: CreditCard },
  { href: "/audit", label: "Audit", icon: ShieldCheck },
  { href: "/whatsapp", label: "WhatsApp Bot", icon: MessageCircle },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { toast } = useToast();
  const [isResetDialogOpen, setIsResetDialogOpen] = React.useState(false);

  const publicPages = ['/signup', '/login'];
  const isPublicPage = publicPages.includes(pathname);

  React.useEffect(() => {
    if (!loading && !user && !isPublicPage) {
      router.push('/login');
    }
  }, [loading, user, isPublicPage, router]);

  // Handle initialization/loading state
  if (loading) {
    return (
        <div className="flex h-screen items-center justify-center">
            <Loader />
        </div>
    );
  }

  // For public pages, we don't render the shell.
  if (isPublicPage) {
    return <main>{children}</main>;
  }

  // If not a public page and no user, we don't render anything while waiting for redirect
  if (!user) {
    return null;
  }

  const handleResetData = async () => {
    try {
        await clearAllData();
        toast({
            title: "Data Cleared",
            description: "All application data has been successfully reset.",
        });
        window.location.href = '/';
    } catch (error) {
        toast({
            title: "Error",
            description: "Failed to clear data. Please try again.",
            variant: "destructive",
        });
    } finally {
        setIsResetDialogOpen(false);
    }
  };

  return (
    <>
      <SidebarProvider>
        <Sidebar>
          <SidebarContent>
            <SidebarHeader>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="shrink-0" asChild>
                  <Link href="/">
                    <Droplets className="size-5 text-primary" />
                  </Link>
                </Button>
                <h1 className="text-lg font-semibold tracking-tight text-primary">AquaTrack</h1>
              </div>
            </SidebarHeader>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.href}
                    className="justify-start"
                  >
                    <Link href={item.href}>
                      <item.icon className="size-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
            <SidebarFooter>
              <SidebarSeparator />
              <SidebarMenu>
                  <SidebarMenuItem>
                      <SidebarMenuButton onClick={logout} className="justify-start">
                          <LogOut className="size-4" />
                          <span>Logout</span>
                      </SidebarMenuButton>
                  </SidebarMenuItem>
                   <SidebarMenuItem>
                      <SidebarMenuButton onClick={() => setIsResetDialogOpen(true)} className="justify-start text-destructive hover:text-destructive hover:bg-destructive/10">
                          <ArchiveX className="size-4" />
                          <span>Reset Data</span>
                      </SidebarMenuButton>
                  </SidebarMenuItem>
              </SidebarMenu>
            </SidebarFooter>
          </SidebarContent>
        </Sidebar>
        <SidebarInset>
          <header className="sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
            <SidebarTrigger className="sm:hidden" />
          </header>
          <main className="flex-1 overflow-auto">
              {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
      <AlertDialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                      This action cannot be undone. This will permanently delete all your transactional data. Customers and salesman profiles will be kept.
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleResetData} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                      Yes, delete everything
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
