'use client';

import { useState } from 'react';
import { Header } from './header';
import { Sidebar } from './sidebar';
import { Footer } from './footer';
import { cn } from '@/lib/utils';

interface DashboardLayoutProps {
  children: React.ReactNode;
  user?: {
    name: string;
    role: string;
    email: string;
  } | null;
  userPermissions?: string[];
  className?: string;
}

export function DashboardLayout({ 
  children, 
  user, 
  userPermissions = [],
  className 
}: DashboardLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <div className="hidden md:flex">
        <Sidebar
          isOpen={sidebarOpen}
          onToggle={toggleSidebar}
          userPermissions={userPermissions}
        />
      </div>

      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-50 transform transition-transform duration-300 ease-in-out md:hidden',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <Sidebar
          isOpen={true}
          onToggle={() => setSidebarOpen(false)}
          userPermissions={userPermissions}
          className="w-64"
        />
      </div>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header 
          onMenuToggle={toggleSidebar} 
          user={user}
        />
        
        <main className={cn('flex-1 overflow-auto', className)}>
          <div className="container py-6">
            {children}
          </div>
        </main>
        
        <Footer />
      </div>
    </div>
  );
}