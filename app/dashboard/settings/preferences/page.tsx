'use client';

import { useState } from 'react';
import { useUserPreferences } from '@/hooks/use-user-preferences';
import { preferenceCategories, UserPreferences } from '@/lib/preferences/user-preferences';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { 
  Save, 
  RotateCcw, 
  Download, 
  Upload, 
  Palette,
  LayoutDashboard,
  CheckSquare,
  FileText,
  Bell,
  Shield,
  Loader2
} from 'lucide-react';

const iconMap = {
  Palette,
  LayoutDashboard,
  CheckSquare,
  FileText,
  Bell,
  Shield,
};

export default function PreferencesPage() {
  const {
    preferences,
    loading,
    error,
    updatePreferences,
    resetPreferences,
    exportPreferences,
    importPreferences,
  } = useUserPreferences();
  
  const [saving, setSaving] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Preferences are auto-saved via the hook, this is just for user feedback
      await new Promise(resolve => setTimeout(resolve, 500)); // Simulate save
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!resetConfirm) {
      setResetConfirm(true);
      setTimeout(() => setResetConfirm(false), 3000);
      return;
    }
    
    await resetPreferences();
    setResetConfirm(false);
  };

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      importPreferences(file);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>Loading preferences...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Preferences</h1>
          <p className="text-muted-foreground">
            Customize your experience and application settings
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button onClick={exportPreferences} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          
          <label className="cursor-pointer">
            <Button variant="outline" size="sm" asChild>
              <span>
                <Upload className="h-4 w-4 mr-2" />
                Import
              </span>
            </Button>
            <input
              type="file"
              accept=".json"
              onChange={handleFileImport}
              className="hidden"
            />
          </label>
          
          <Button
            onClick={handleReset}
            variant={resetConfirm ? "destructive" : "outline"}
            size="sm"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            {resetConfirm ? 'Confirm Reset' : 'Reset'}
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="ui" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          {preferenceCategories.map((category) => {
            const Icon = iconMap[category.icon as keyof typeof iconMap];
            return (
              <TabsTrigger key={category.id} value={category.id} className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{category.title}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {/* UI Preferences */}
        <TabsContent value="ui">
          <Card>
            <CardHeader>
              <CardTitle>User Interface</CardTitle>
              <CardDescription>
                Customize the appearance and behavior of the interface
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="theme">Theme</Label>
                  <Select
                    value={preferences.ui.theme}
                    onValueChange={(value) => updatePreferences({
                      ui: { ...preferences.ui, theme: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="light">Light</SelectItem>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="system">System</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="density">Interface Density</Label>
                  <Select
                    value={preferences.ui.density}
                    onValueChange={(value) => updatePreferences({
                      ui: { ...preferences.ui, density: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="compact">Compact</SelectItem>
                      <SelectItem value="comfortable">Comfortable</SelectItem>
                      <SelectItem value="spacious">Spacious</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Select
                    value={preferences.ui.dateFormat}
                    onValueChange={(value) => updatePreferences({
                      ui: { ...preferences.ui, dateFormat: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                      <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                      <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timeFormat">Time Format</Label>
                  <Select
                    value={preferences.ui.timeFormat}
                    onValueChange={(value) => updatePreferences({
                      ui: { ...preferences.ui, timeFormat: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="12h">12 Hour</SelectItem>
                      <SelectItem value="24h">24 Hour</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="sidebarCollapsed"
                  checked={preferences.ui.sidebarCollapsed}
                  onCheckedChange={(checked) => updatePreferences({
                    ui: { ...preferences.ui, sidebarCollapsed: checked }
                  })}
                />
                <Label htmlFor="sidebarCollapsed">Collapse sidebar by default</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Dashboard Preferences */}
        <TabsContent value="dashboard">
          <Card>
            <CardHeader>
              <CardTitle>Dashboard</CardTitle>
              <CardDescription>
                Configure dashboard layout and default settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="defaultView">Default View</Label>
                  <Select
                    value={preferences.dashboard.defaultView}
                    onValueChange={(value) => updatePreferences({
                      dashboard: { ...preferences.dashboard, defaultView: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="overview">Overview</SelectItem>
                      <SelectItem value="attendance">Attendance</SelectItem>
                      <SelectItem value="analytics">Analytics</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="refreshInterval">Auto Refresh</Label>
                  <Select
                    value={preferences.dashboard.refreshInterval}
                    onValueChange={(value) => updatePreferences({
                      dashboard: { ...preferences.dashboard, refreshInterval: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="off">Off</SelectItem>
                      <SelectItem value="30s">30 seconds</SelectItem>
                      <SelectItem value="1m">1 minute</SelectItem>
                      <SelectItem value="5m">5 minutes</SelectItem>
                      <SelectItem value="15m">15 minutes</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="defaultDateRange">Default Date Range</Label>
                  <Select
                    value={preferences.dashboard.defaultDateRange}
                    onValueChange={(value) => updatePreferences({
                      dashboard: { ...preferences.dashboard, defaultDateRange: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="week">This Week</SelectItem>
                      <SelectItem value="month">This Month</SelectItem>
                      <SelectItem value="quarter">This Quarter</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="showQuickActions"
                    checked={preferences.dashboard.showQuickActions}
                    onCheckedChange={(checked) => updatePreferences({
                      dashboard: { ...preferences.dashboard, showQuickActions: checked }
                    })}
                  />
                  <Label htmlFor="showQuickActions">Show quick action buttons</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="chartsEnabled"
                    checked={preferences.dashboard.chartsEnabled}
                    onCheckedChange={(checked) => updatePreferences({
                      dashboard: { ...preferences.dashboard, chartsEnabled: checked }
                    })}
                  />
                  <Label htmlFor="chartsEnabled">Enable charts and visualizations</Label>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Attendance Preferences */}
        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle>Attendance</CardTitle>
              <CardDescription>
                Set defaults for attendance marking and tracking
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="defaultStatus">Default Status</Label>
                  <Select
                    value={preferences.attendance.defaultStatus}
                    onValueChange={(value) => updatePreferences({
                      attendance: { ...preferences.attendance, defaultStatus: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="present">Present</SelectItem>
                      <SelectItem value="absent">Absent</SelectItem>
                      <SelectItem value="excused">Excused</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="showMemberPhotos"
                    checked={preferences.attendance.showMemberPhotos}
                    onCheckedChange={(checked) => updatePreferences({
                      attendance: { ...preferences.attendance, showMemberPhotos: checked }
                    })}
                  />
                  <Label htmlFor="showMemberPhotos">Show member photos</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="autoSave"
                    checked={preferences.attendance.autoSave}
                    onCheckedChange={(checked) => updatePreferences({
                      attendance: { ...preferences.attendance, autoSave: checked }
                    })}
                  />
                  <Label htmlFor="autoSave">Auto-save attendance changes</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="confirmBeforeSubmit"
                    checked={preferences.attendance.confirmBeforeSubmit}
                    onCheckedChange={(checked) => updatePreferences({
                      attendance: { ...preferences.attendance, confirmBeforeSubmit: checked }
                    })}
                  />
                  <Label htmlFor="confirmBeforeSubmit">Confirm before submitting attendance</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="soundEnabled"
                    checked={preferences.attendance.soundEnabled}
                    onCheckedChange={(checked) => updatePreferences({
                      attendance: { ...preferences.attendance, soundEnabled: checked }
                    })}
                  />
                  <Label htmlFor="soundEnabled">Enable sound feedback</Label>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Reports Preferences */}
        <TabsContent value="reports">
          <Card>
            <CardHeader>
              <CardTitle>Reports</CardTitle>
              <CardDescription>
                Configure report generation and export settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="defaultFormat">Default Export Format</Label>
                  <Select
                    value={preferences.reports.defaultFormat}
                    onValueChange={(value) => updatePreferences({
                      reports: { ...preferences.reports, defaultFormat: value as any }
                    })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pdf">PDF</SelectItem>
                      <SelectItem value="excel">Excel</SelectItem>
                      <SelectItem value="csv">CSV</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {preferences.reports.emailReports && (
                  <div className="space-y-2">
                    <Label htmlFor="emailAddress">Email Address</Label>
                    <Input
                      id="emailAddress"
                      type="email"
                      value={preferences.reports.emailAddress || ''}
                      onChange={(e) => updatePreferences({
                        reports: { ...preferences.reports, emailAddress: e.target.value }
                      })}
                      placeholder="your.email@example.com"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="includeCharts"
                    checked={preferences.reports.includeCharts}
                    onCheckedChange={(checked) => updatePreferences({
                      reports: { ...preferences.reports, includeCharts: checked }
                    })}
                  />
                  <Label htmlFor="includeCharts">Include charts in reports</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="includeDetails"
                    checked={preferences.reports.includeDetails}
                    onCheckedChange={(checked) => updatePreferences({
                      reports: { ...preferences.reports, includeDetails: checked }
                    })}
                  />
                  <Label htmlFor="includeDetails">Include detailed data</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="autoDownload"
                    checked={preferences.reports.autoDownload}
                    onCheckedChange={(checked) => updatePreferences({
                      reports: { ...preferences.reports, autoDownload: checked }
                    })}
                  />
                  <Label htmlFor="autoDownload">Auto-download generated reports</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="emailReports"
                    checked={preferences.reports.emailReports}
                    onCheckedChange={(checked) => updatePreferences({
                      reports: { ...preferences.reports, emailReports: checked }
                    })}
                  />
                  <Label htmlFor="emailReports">Email reports automatically</Label>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Preferences */}
        <TabsContent value="notifications">
          <Card>
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>
                Manage notification preferences and delivery methods
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="notificationsEnabled"
                    checked={preferences.notifications.enabled}
                    onCheckedChange={(checked) => updatePreferences({
                      notifications: { ...preferences.notifications, enabled: checked }
                    })}
                  />
                  <Label htmlFor="notificationsEnabled">Enable notifications</Label>
                </div>

                {preferences.notifications.enabled && (
                  <>
                    <div className="ml-6 space-y-3 border-l border-border pl-4">
                      <div className="flex items-center space-x-2">
                        <Switch
                          id="notificationSound"
                          checked={preferences.notifications.sound}
                          onCheckedChange={(checked) => updatePreferences({
                            notifications: { ...preferences.notifications, sound: checked }
                          })}
                        />
                        <Label htmlFor="notificationSound">Sound notifications</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="desktopNotifications"
                          checked={preferences.notifications.desktop}
                          onCheckedChange={(checked) => updatePreferences({
                            notifications: { ...preferences.notifications, desktop: checked }
                          })}
                        />
                        <Label htmlFor="desktopNotifications">Desktop notifications</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="emailNotifications"
                          checked={preferences.notifications.email}
                          onCheckedChange={(checked) => updatePreferences({
                            notifications: { ...preferences.notifications, email: checked }
                          })}
                        />
                        <Label htmlFor="emailNotifications">Email notifications</Label>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <h4 className="text-sm font-medium">Notification Types</h4>
                      <div className="ml-4 space-y-3">
                        <div className="flex items-center space-x-2">
                          <Switch
                            id="attendanceReminders"
                            checked={preferences.notifications.types.attendanceReminders}
                            onCheckedChange={(checked) => updatePreferences({
                              notifications: {
                                ...preferences.notifications,
                                types: { ...preferences.notifications.types, attendanceReminders: checked }
                              }
                            })}
                          />
                          <Label htmlFor="attendanceReminders">Attendance reminders</Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id="reportGeneration"
                            checked={preferences.notifications.types.reportGeneration}
                            onCheckedChange={(checked) => updatePreferences({
                              notifications: {
                                ...preferences.notifications,
                                types: { ...preferences.notifications.types, reportGeneration: checked }
                              }
                            })}
                          />
                          <Label htmlFor="reportGeneration">Report generation completion</Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id="dataIssues"
                            checked={preferences.notifications.types.dataIssues}
                            onCheckedChange={(checked) => updatePreferences({
                              notifications: {
                                ...preferences.notifications,
                                types: { ...preferences.notifications.types, dataIssues: checked }
                              }
                            })}
                          />
                          <Label htmlFor="dataIssues">Data integrity issues</Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id="systemUpdates"
                            checked={preferences.notifications.types.systemUpdates}
                            onCheckedChange={(checked) => updatePreferences({
                              notifications: {
                                ...preferences.notifications,
                                types: { ...preferences.notifications.types, systemUpdates: checked }
                              }
                            })}
                          />
                          <Label htmlFor="systemUpdates">System updates</Label>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Privacy Preferences */}
        <TabsContent value="privacy">
          <Card>
            <CardHeader>
              <CardTitle>Privacy</CardTitle>
              <CardDescription>
                Control data sharing and privacy settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="analyticsEnabled"
                    checked={preferences.privacy.analyticsEnabled}
                    onCheckedChange={(checked) => updatePreferences({
                      privacy: { ...preferences.privacy, analyticsEnabled: checked }
                    })}
                  />
                  <Label htmlFor="analyticsEnabled">Enable usage analytics</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="crashReporting"
                    checked={preferences.privacy.crashReporting}
                    onCheckedChange={(checked) => updatePreferences({
                      privacy: { ...preferences.privacy, crashReporting: checked }
                    })}
                  />
                  <Label htmlFor="crashReporting">Send crash reports</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="shareUsageData"
                    checked={preferences.privacy.shareUsageData}
                    onCheckedChange={(checked) => updatePreferences({
                      privacy: { ...preferences.privacy, shareUsageData: checked }
                    })}
                  />
                  <Label htmlFor="shareUsageData">Share anonymous usage data</Label>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}