'use client';

import Link from 'next/link';
import { Heart, Github, Mail } from 'lucide-react';

interface FooterProps {
  className?: string;
}

export function Footer({ className }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={`border-t bg-background ${className}`}>
      <div className="container py-6">
        <div className="flex flex-col items-center justify-between space-y-4 md:flex-row md:space-y-0">
          {/* Left side - Copyright */}
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <span>© {currentYear} Church Attendance System.</span>
            <span className="hidden md:inline">Built with</span>
            <Heart className="h-4 w-4 fill-red-500 text-red-500 hidden md:inline" />
            <span className="hidden md:inline">for the church community.</span>
          </div>

          {/* Right side - Links */}
          <div className="flex items-center space-x-6">
            <Link
              href="/help"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Help
            </Link>
            <Link
              href="/privacy"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Terms
            </Link>
            <div className="flex items-center space-x-2">
              <Link
                href="mailto:support@church-attendance.com"
                className="text-muted-foreground hover:text-foreground transition-colors"
                title="Contact Support"
              >
                <Mail className="h-4 w-4" />
              </Link>
              <Link
                href="https://github.com/church-attendance"
                className="text-muted-foreground hover:text-foreground transition-colors"
                title="GitHub Repository"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Github className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile copyright */}
        <div className="mt-4 text-center text-xs text-muted-foreground md:hidden">
          Built with <Heart className="inline h-3 w-3 fill-red-500 text-red-500" /> for the church community
        </div>
      </div>
    </footer>
  );
}