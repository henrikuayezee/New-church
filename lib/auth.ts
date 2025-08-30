import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { User } from '@/types';
import { dbService } from '@/lib/db';

// Verify user credentials using the database service
async function verifyPassword(username: string, password: string): Promise<User | null> {
  try {
    const userRepository = dbService.getUserRepository();
    const user = await userRepository.verifyPassword(username, password);
    
    if (user) {
      // Update last login time
      await userRepository.updateLastLogin(username);
    }
    
    return user;
  } catch (error) {
    console.error('Password verification error:', error);
    return null;
  }
}

// Get user permissions based on role
function getUserPermissions(role: string): string[] {
  const permissions: Record<string, string[]> = {
    super_admin: ['all'],
    admin: [
      'view_dashboard',
      'mark_attendance', 
      'manage_members',
      'view_analytics',
      'generate_reports',
      'view_history',
      'admin_panel'
    ],
    staff: [
      'view_dashboard',
      'mark_attendance',
      'manage_members',
      'view_history'
    ],
    viewer: [
      'view_dashboard',
      'view_history'
    ],
  };

  return permissions[role] || [];
}

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        username: { 
          label: 'Username', 
          type: 'text',
          placeholder: 'Enter your username' 
        },
        password: { 
          label: 'Password', 
          type: 'password',
          placeholder: 'Enter your password'
        }
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          throw new Error('Please enter both username and password');
        }

        try {
          const user = await verifyPassword(
            credentials.username, 
            credentials.password
          );

          if (!user) {
            throw new Error('Invalid username or password');
          }

          if (!user.isActive) {
            throw new Error('Account is deactivated. Please contact administrator');
          }

          return {
            id: user.id,
            email: user.email,
            name: user.fullName,
            username: user.username,
            role: user.role,
            mustChangePassword: user.mustChangePassword,
            permissions: getUserPermissions(user.role),
          };
        } catch (error) {
          console.error('Authentication error:', error);
          throw error;
        }
      }
    })
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // Initial sign in
      if (user) {
        token.username = user.username;
        token.role = user.role;
        token.mustChangePassword = user.mustChangePassword;
        token.permissions = user.permissions;
      }

      // Handle session updates
      if (trigger === 'update' && session) {
        token.mustChangePassword = session.mustChangePassword ?? token.mustChangePassword;
      }

      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.sub!;
        session.user.username = token.username as string;
        session.user.role = token.role as string;
        session.user.mustChangePassword = token.mustChangePassword as boolean;
        session.user.permissions = token.permissions as string[];
      }
      
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Allows relative callback URLs
      if (url.startsWith('/')) return `${baseUrl}${url}`;
      // Allows callback URLs on the same origin
      else if (new URL(url).origin === baseUrl) return url;
      return baseUrl;
    }
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60, // 8 hours
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: process.env.NODE_ENV === 'development',
};