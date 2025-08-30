'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';
import {
  ArrowLeft,
  FileText,
  Download,
  Calendar,
  Users,
  BarChart3,
  Target,
  Plus,
  Clock,
  Settings,
} from 'lucide-react';

const REPORT_TEMPLATES = [
  {
    id: 'attendance_summary',
    name: 'Attendance Summary',
    description: 'Overall attendance statistics and trends for a specified period',
    icon: BarChart3,
    estimatedTime: '2-3 minutes',
    features: ['Attendance rates', 'Member participation', 'Trend analysis', 'Group breakdowns']
  },
  {
    id: 'member_engagement',
    name: 'Member Engagement Report',
    description: 'Detailed analysis of individual member engagement and participation',
    icon: Target,
    estimatedTime: '3-5 minutes',
    features: ['Engagement scores', 'Attendance streaks', 'At-risk members', 'Top performers']
  },
  {
    id: 'group_comparison',
    name: 'Group Performance',
    description: 'Comparative analysis of attendance and engagement across groups',
    icon: Users,
    estimatedTime: '2-4 minutes',
    features: ['Group rankings', 'Performance metrics', 'Growth trends', 'Recommendations']
  },
  {
    id: 'growth_analysis',
    name: 'Growth Analysis',
    description: 'Member growth, retention, and recruitment trends over time',
    icon: Calendar,
    estimatedTime: '4-6 minutes',
    features: ['Growth rates', 'New member tracking', 'Retention analysis', 'Projections']
  }
];

const RECENT_REPORTS = [
  {
    id: '1',
    name: 'Monthly Attendance Summary - November 2024',
    type: 'attendance_summary',
    generatedDate: '2024-11-30T10:30:00Z',
    generatedBy: 'Pastor Smith',
    size: '2.3 MB',
    format: 'PDF'
  },
  {
    id: '2', 
    name: 'Youth Group Engagement Analysis',
    type: 'member_engagement',
    generatedDate: '2024-11-28T14:15:00Z',
    generatedBy: 'Ministry Leader',
    size: '1.8 MB',
    format: 'Excel'
  },
  {
    id: '3',
    name: 'Q4 Group Performance Review',
    type: 'group_comparison', 
    generatedDate: '2024-11-25T09:00:00Z',
    generatedBy: 'Admin',
    size: '3.1 MB',
    format: 'PDF'
  }
];

export default function ReportsPage() {
  const { data: session } = useSession();
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [reportParams, setReportParams] = useState({
    name: '',
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    groups: '',
    format: 'pdf',
    includeCharts: true,
    includeDetails: true,
    notes: ''
  });
  const [generating, setGenerating] = useState(false);

  const hasReportsPermissions = session?.user?.permissions?.includes('all') ||
                               session?.user?.permissions?.includes('generate_reports') ||
                               session?.user?.permissions?.includes('view_analytics');

  const handleGenerateReport = async () => {
    if (!selectedTemplate) {
      toast({
        title: 'Template Required',
        description: 'Please select a report template first',
        variant: 'destructive',
      });
      return;
    }

    if (!reportParams.name.trim()) {
      toast({
        title: 'Name Required',
        description: 'Please enter a name for your report',
        variant: 'destructive',
      });
      return;
    }

    setGenerating(true);
    
    try {
      const requestData = {
        type: selectedTemplate,
        name: reportParams.name.trim(),
        parameters: {
          dateRange: {
            startDate: reportParams.startDate,
            endDate: reportParams.endDate,
          },
          groups: reportParams.groups ? reportParams.groups.split(',').map(g => g.trim()).filter(Boolean) : [],
          includeCharts: reportParams.includeCharts,
          includeDetails: reportParams.includeDetails,
        },
        format: reportParams.format,
      };

      const response = await fetch('/api/reports/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'Report Generated Successfully',
          description: 'Your report has been generated and is ready for download',
        });

        // Trigger download based on format
        if (reportParams.format === 'csv') {
          await downloadCSVReport(result.data);
        } else if (reportParams.format === 'excel') {
          await downloadExcelReport(result.data);
        } else {
          await downloadPDFReport(result.data);
        }
        
        // Reset form
        setSelectedTemplate('');
        setReportParams({
          name: '',
          startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          endDate: new Date().toISOString().split('T')[0],
          groups: '',
          format: 'pdf',
          includeCharts: true,
          includeDetails: true,
          notes: ''
        });
      } else {
        throw new Error(result.error || 'Failed to generate report');
      }
    } catch (error) {
      console.error('Generate report error:', error);
      toast({
        title: 'Generation Failed',
        description: 'Failed to generate the report. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setGenerating(false);
    }
  };

  const downloadCSVReport = async (report: any) => {
    // Import export utils dynamically
    const { exportAttendanceReportToCSV } = await import('@/lib/export/export-utils');
    
    // Convert report data to CSV format based on type
    if (selectedTemplate === 'attendance_summary') {
      const csvData = [
        { Metric: 'Total Members', Value: report.data.summary.totalMembers },
        { Metric: 'Total Present', Value: report.data.summary.totalPresent },
        { Metric: 'Attendance Rate', Value: `${Math.round(report.data.summary.attendanceRate)}%` },
        ...report.data.trends.map((trend: any) => ({
          Date: trend.date,
          'Session Name': trend.sessionName,
          'Present Count': trend.presentCount,
          'Attendance Rate': `${trend.attendanceRate}%`,
        }))
      ];
      
      const { exportToCSV } = await import('@/lib/export/export-utils');
      exportToCSV(csvData, report.name.replace(/[^a-z0-9]/gi, '_'));
    }
  };

  const downloadExcelReport = async (report: any) => {
    const { exportAttendanceReportToExcel } = await import('@/lib/export/export-utils');
    exportAttendanceReportToExcel(report);
  };

  const downloadPDFReport = async (report: any) => {
    // For PDF, we would use react-pdf/renderer
    // For now, show a message that PDF generation is coming soon
    toast({
      title: 'PDF Generation',
      description: 'PDF generation will be available in the next update. Report data has been generated successfully.',
    });
  };

  const getTemplateIcon = (iconComponent: any) => {
    const Icon = iconComponent;
    return <Icon className="h-5 w-5" />;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!hasReportsPermissions) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to generate reports.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/analytics">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Analytics
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Generate Reports</h1>
            <p className="text-muted-foreground">
              Create comprehensive reports for attendance and engagement analysis
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Report Templates */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Select Report Template</CardTitle>
              <CardDescription>
                Choose from pre-built report templates or create a custom report
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {REPORT_TEMPLATES.map((template) => (
                  <Card 
                    key={template.id}
                    className={`cursor-pointer transition-colors ${
                      selectedTemplate === template.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'hover:bg-muted/50'
                    }`}
                    onClick={() => setSelectedTemplate(template.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className={`p-2 rounded ${
                          selectedTemplate === template.id 
                            ? 'bg-blue-100' 
                            : 'bg-gray-100'
                        }`}>
                          {getTemplateIcon(template.icon)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold">{template.name}</h3>
                          <p className="text-sm text-muted-foreground mb-2">
                            {template.description}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                            <Clock className="h-3 w-3" />
                            {template.estimatedTime}
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {template.features.slice(0, 2).map((feature) => (
                              <Badge key={feature} variant="secondary" className="text-xs">
                                {feature}
                              </Badge>
                            ))}
                            {template.features.length > 2 && (
                              <Badge variant="outline" className="text-xs">
                                +{template.features.length - 2} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Report Configuration */}
          {selectedTemplate && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  Report Configuration
                </CardTitle>
                <CardDescription>
                  Customize your report parameters and settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Report Name</label>
                  <Input
                    placeholder="Enter a name for this report"
                    value={reportParams.name}
                    onChange={(e) => setReportParams(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Start Date</label>
                    <Input
                      type="date"
                      value={reportParams.startDate}
                      onChange={(e) => setReportParams(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-2 block">End Date</label>
                    <Input
                      type="date"
                      value={reportParams.endDate}
                      onChange={(e) => setReportParams(prev => ({ ...prev, endDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Filter by Groups (optional)</label>
                  <Input
                    placeholder="Enter group names separated by commas"
                    value={reportParams.groups}
                    onChange={(e) => setReportParams(prev => ({ ...prev, groups: e.target.value }))}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Output Format</label>
                    <Select 
                      value={reportParams.format} 
                      onValueChange={(value) => setReportParams(prev => ({ ...prev, format: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pdf">PDF Document</SelectItem>
                        <SelectItem value="excel">Excel Spreadsheet</SelectItem>
                        <SelectItem value="csv">CSV Data File</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Options</label>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="includeCharts"
                          checked={reportParams.includeCharts}
                          onChange={(e) => setReportParams(prev => ({ ...prev, includeCharts: e.target.checked }))}
                        />
                        <label htmlFor="includeCharts" className="text-sm">Include Charts</label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="includeDetails"
                          checked={reportParams.includeDetails}
                          onChange={(e) => setReportParams(prev => ({ ...prev, includeDetails: e.target.checked }))}
                        />
                        <label htmlFor="includeDetails" className="text-sm">Include Detailed Data</label>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Additional Notes (optional)</label>
                  <Textarea
                    placeholder="Add any specific requirements or notes for this report"
                    value={reportParams.notes}
                    onChange={(e) => setReportParams(prev => ({ ...prev, notes: e.target.value }))}
                    className="min-h-[80px]"
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button 
                    onClick={handleGenerateReport}
                    disabled={generating}
                    className="flex-1"
                  >
                    {generating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Generating Report...
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4 mr-2" />
                        Generate Report
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline"
                    onClick={() => setSelectedTemplate('')}
                    disabled={generating}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Recent Reports */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Recent Reports</CardTitle>
            <CardDescription>
              Previously generated reports ready for download
            </CardDescription>
          </CardHeader>
          <CardContent>
            {RECENT_REPORTS.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">No reports generated yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {RECENT_REPORTS.map((report) => (
                  <Card key={report.id} className="hover:bg-muted/50 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm mb-1">{report.name}</h4>
                          <div className="text-xs text-muted-foreground space-y-1">
                            <div>Generated: {formatDate(report.generatedDate)}</div>
                            <div>By: {report.generatedBy}</div>
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {report.format}
                              </Badge>
                              <span>{report.size}</span>
                            </div>
                          </div>
                        </div>
                        <Button size="sm" variant="outline">
                          <Download className="h-3 w-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common report generation shortcuts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button variant="outline" className="justify-start h-auto py-4" disabled>
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium">This Month</span>
                </div>
                <span className="text-xs text-muted-foreground">Attendance summary</span>
              </div>
            </Button>
            
            <Button variant="outline" className="justify-start h-auto py-4" disabled>
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-2 mb-1">
                  <Target className="h-4 w-4" />
                  <span className="font-medium">At-Risk Members</span>
                </div>
                <span className="text-xs text-muted-foreground">Engagement analysis</span>
              </div>
            </Button>
            
            <Button variant="outline" className="justify-start h-auto py-4" disabled>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4 w-4" />
                <div className="flex flex-col items-start">
                  <span className="font-medium">Annual Summary</span>
                  <span className="text-xs text-muted-foreground">Year-end report</span>
                </div>
              </div>
            </Button>
            
            <Button variant="outline" className="justify-start h-auto py-4" disabled>
              <div className="flex flex-col items-start">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="h-4 w-4" />
                  <span className="font-medium">Group Rankings</span>
                </div>
                <span className="text-xs text-muted-foreground">Performance comparison</span>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}