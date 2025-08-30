import { Metadata } from 'next';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  CheckSquare, 
  Calendar, 
  TrendingUp,
  Clock,
  UserCheck 
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Dashboard | Church Attendance System',
  description: 'Church attendance management dashboard',
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect('/login');
  }

  // Mock data for the dashboard
  const stats = {
    totalMembers: 245,
    todayAttendance: 0,
    thisWeekAttendance: 187,
    avgAttendance: 82,
  };

  const recentActivity = [
    {
      action: 'New member registered',
      name: 'Sarah Johnson',
      time: '2 hours ago',
      type: 'member',
    },
    {
      action: 'Attendance marked',
      name: 'Sunday Service - Main',
      time: '3 days ago',
      type: 'attendance',
    },
    {
      action: 'Report generated',
      name: 'Monthly Attendance Report',
      time: '5 days ago', 
      type: 'report',
    },
  ];

  return (
    <DashboardLayout
      user={{
        name: session.user.name || session.user.username,
        role: session.user.role,
        email: session.user.email || '',
      }}
      userPermissions={session.user.permissions}
    >
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Welcome back, {session.user.name || session.user.username}!
            </h1>
            <p className="text-muted-foreground">
              Here's what's happening with your church attendance today.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary">{session.user.role.replace('_', ' ').toUpperCase()}</Badge>
            {session.user.mustChangePassword && (
              <Badge variant="destructive">Password Change Required</Badge>
            )}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Members</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.totalMembers}</div>
              <p className="text-xs text-muted-foreground">
                +12 from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Attendance</CardTitle>
              <CheckSquare className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.todayAttendance}</div>
              <p className="text-xs text-muted-foreground">
                No service scheduled today
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.thisWeekAttendance}</div>
              <p className="text-xs text-muted-foreground">
                +5% from last week
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Average Attendance</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.avgAttendance}%</div>
              <p className="text-xs text-muted-foreground">
                +2% from last month
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="col-span-2">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>
                Latest updates and changes in your system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivity.map((activity, index) => (
                  <div key={index} className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      {activity.type === 'member' && (
                        <UserCheck className="h-5 w-5 text-blue-500" />
                      )}
                      {activity.type === 'attendance' && (
                        <CheckSquare className="h-5 w-5 text-green-500" />
                      )}
                      {activity.type === 'report' && (
                        <TrendingUp className="h-5 w-5 text-purple-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {activity.action}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {activity.name}
                      </p>
                    </div>
                    <div className="flex items-center text-xs text-muted-foreground">
                      <Clock className="mr-1 h-3 w-3" />
                      {activity.time}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <button className="w-full text-left p-3 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors">
                <div className="font-medium">Mark Attendance</div>
                <div className="text-sm text-muted-foreground">Record today's attendance</div>
              </button>
              <button className="w-full text-left p-3 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors">
                <div className="font-medium">Add New Member</div>
                <div className="text-sm text-muted-foreground">Register a new member</div>
              </button>
              <button className="w-full text-left p-3 rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors">
                <div className="font-medium">Generate Report</div>
                <div className="text-sm text-muted-foreground">Create attendance reports</div>
              </button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}