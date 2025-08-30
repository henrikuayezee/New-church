import { withAuth } from 'next-auth/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const token = req.nextauth?.token;

    // Handle password change requirement
    if (token?.mustChangePassword && pathname !== '/password-change' && pathname !== '/api/auth/signout') {
      return NextResponse.redirect(new URL('/password-change', req.url));
    }

    // Admin routes require admin_panel permission
    if (pathname.startsWith('/dashboard/admin') && !hasPermission(token, 'admin_panel')) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    // User management requires super_admin role
    if (pathname.startsWith('/dashboard/users') && token?.role !== 'super_admin') {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    // Analytics requires view_analytics permission
    if (pathname.startsWith('/dashboard/analytics') && !hasPermission(token, 'view_analytics')) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    // Reports require generate_reports permission
    if (pathname.startsWith('/dashboard/reports') && !hasPermission(token, 'generate_reports')) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    // Members require manage_members permission  
    if (pathname.startsWith('/dashboard/members') && !hasPermission(token, 'manage_members')) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }

    // Attendance requires mark_attendance permission
    if (pathname.startsWith('/dashboard/attendance') && !hasPermission(token, 'mark_attendance')) {
      return NextResponse.redirect(new URL('/unauthorized', req.url));
    }
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Allow access to login and public pages
        if (req.nextUrl.pathname.startsWith('/login') || 
            req.nextUrl.pathname.startsWith('/api/auth')) {
          return true;
        }
        
        // Require authentication for protected routes
        return !!token;
      },
    },
  }
);

function hasPermission(token: any, permission: string): boolean {
  if (!token) return false;
  if (token.role === 'super_admin') return true;
  return token.permissions?.includes(permission) || token.permissions?.includes('all');
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api/auth (NextAuth.js API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     */
    '/((?!api/auth|_next/static|_next/image|favicon.ico|public).*)',
    '/dashboard/:path*',
    '/api/admin/:path*',
    '/api/users/:path*',
    '/password-change'
  ],
};