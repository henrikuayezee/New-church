'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Settings,
  Download,
  Filter,
  MoreHorizontal
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataIntegrityIssue, DataIntegrityReport } from '@/lib/data-integrity/integrity-checker';
import { exportToCSV } from '@/lib/export/export-utils';

export default function DataIntegrityPage() {
  const { data: session } = useSession();
  const [report, setReport] = useState<DataIntegrityReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [fixingIssues, setFixingIssues] = useState<Set<string>>(new Set());

  // Check if user has admin permissions
  const hasAdminPermissions = session?.user?.permissions?.includes('all') || 
                            session?.user?.permissions?.includes('admin');

  const runIntegrityCheck = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/data-integrity/check?severityFilter=${severityFilter}&typeFilter=${typeFilter}`
      );
      const result = await response.json();
      
      if (result.success) {
        setReport(result.data);
      } else {
        console.error('Integrity check failed:', result.error);
      }
    } catch (error) {
      console.error('Error running integrity check:', error);
    } finally {
      setLoading(false);
    }
  };

  const fixIssue = async (issueId: string, action: 'auto_fix' | 'manual_fix' | 'ignore', parameters?: any) => {
    if (!hasAdminPermissions) return;

    setFixingIssues(prev => new Set(prev).add(issueId));

    try {
      const response = await fetch('/api/data-integrity/fix', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          issueId,
          action,
          parameters,
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        // Refresh the integrity check
        await runIntegrityCheck();
      } else {
        console.error('Fix failed:', result.error);
      }
    } catch (error) {
      console.error('Error fixing issue:', error);
    } finally {
      setFixingIssues(prev => {
        const newSet = new Set(prev);
        newSet.delete(issueId);
        return newSet;
      });
    }
  };

  const exportReport = () => {
    if (!report) return;

    const exportData = report.issues.map(issue => ({
      'Issue ID': issue.id,
      'Type': issue.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()),
      'Severity': issue.severity.toUpperCase(),
      'Description': issue.description,
      'Affected Records': issue.affectedRecords.join(', '),
      'Suggested Action': issue.suggestedAction,
      'Auto Fixable': issue.autoFixable ? 'Yes' : 'No',
    }));

    exportToCSV(exportData, `data-integrity-report-${new Date().toISOString().split('T')[0]}`);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'default';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="h-4 w-4" />;
      case 'high': return <AlertTriangle className="h-4 w-4" />;
      case 'medium': return <AlertCircle className="h-4 w-4" />;
      case 'low': return <CheckCircle2 className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  useEffect(() => {
    runIntegrityCheck();
  }, []);

  useEffect(() => {
    runIntegrityCheck();
  }, [severityFilter, typeFilter]);

  if (!hasAdminPermissions) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Integrity</h1>
          <p className="text-muted-foreground">
            Monitor and maintain data quality
          </p>
        </div>
        
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You need administrator permissions to access data integrity tools.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Data Integrity</h1>
          <p className="text-muted-foreground">
            Monitor and maintain data quality across the attendance system
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            onClick={exportReport}
            variant="outline"
            size="sm"
            disabled={!report || report.issues.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
          <Button
            onClick={runIntegrityCheck}
            disabled={loading}
            size="sm"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Run Check
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      {report && (
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Critical Issues</CardTitle>
              <XCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-destructive">{report.summary.critical}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">High Priority</CardTitle>
              <AlertTriangle className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-500">{report.summary.high}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Medium Priority</CardTitle>
              <AlertCircle className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-500">{report.summary.medium}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Low Priority</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-500">{report.summary.low}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Integrity Report</CardTitle>
              <CardDescription>
                {report ? (
                  <>Last checked: {new Date(report.lastChecked).toLocaleString()}</>
                ) : (
                  'Run a check to see data integrity status'
                )}
              </CardDescription>
            </div>
            
            <div className="flex items-center gap-2">
              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severities</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Issue Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="duplicate_record">Duplicates</SelectItem>
                  <SelectItem value="orphaned_record">Orphaned</SelectItem>
                  <SelectItem value="invalid_date">Invalid Dates</SelectItem>
                  <SelectItem value="missing_member">Missing Members</SelectItem>
                  <SelectItem value="status_inconsistency">Status Issues</SelectItem>
                  <SelectItem value="session_mismatch">Session Mismatch</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          {loading && (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-6 w-6 animate-spin mr-2" />
              <span>Running integrity check...</span>
            </div>
          )}

          {report && !loading && (
            <Tabs defaultValue="issues" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="issues">Issues ({report.issues.length})</TabsTrigger>
                <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
              </TabsList>
              
              <TabsContent value="issues" className="space-y-4">
                {report.issues.length === 0 ? (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertTitle>No Issues Found</AlertTitle>
                    <AlertDescription>
                      Your data integrity is excellent! No issues were detected.
                    </AlertDescription>
                  </Alert>
                ) : (
                  <div className="space-y-3">
                    {report.issues.map((issue) => (
                      <Card key={issue.id} className="border-l-4 border-l-gray-200">
                        <CardContent className="pt-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                {getSeverityIcon(issue.severity)}
                                <Badge variant={getSeverityColor(issue.severity) as any}>
                                  {issue.severity.toUpperCase()}
                                </Badge>
                                <Badge variant="outline">
                                  {issue.type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                </Badge>
                                {issue.autoFixable && (
                                  <Badge variant="secondary">Auto-fixable</Badge>
                                )}
                              </div>
                              
                              <p className="text-sm font-medium mb-1">{issue.description}</p>
                              <p className="text-xs text-muted-foreground mb-2">
                                Suggested: {issue.suggestedAction}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                Affected records: {issue.affectedRecords.length}
                              </p>
                            </div>
                            
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  disabled={fixingIssues.has(issue.id)}
                                >
                                  {fixingIssues.has(issue.id) ? (
                                    <RefreshCw className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <MoreHorizontal className="h-4 w-4" />
                                  )}
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {issue.autoFixable && (
                                  <DropdownMenuItem
                                    onClick={() => fixIssue(issue.id, 'auto_fix')}
                                    disabled={fixingIssues.has(issue.id)}
                                  >
                                    <Settings className="h-4 w-4 mr-2" />
                                    Auto Fix
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => fixIssue(issue.id, 'ignore')}
                                  disabled={fixingIssues.has(issue.id)}
                                >
                                  <CheckCircle2 className="h-4 w-4 mr-2" />
                                  Mark as Ignored
                                </DropdownMenuItem>
                                {issue.type === 'status_inconsistency' && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => fixIssue(issue.id, 'manual_fix', { newStatus: 'present' })}
                                      disabled={fixingIssues.has(issue.id)}
                                    >
                                      Set as Present
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => fixIssue(issue.id, 'manual_fix', { newStatus: 'absent' })}
                                      disabled={fixingIssues.has(issue.id)}
                                    >
                                      Set as Absent
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => fixIssue(issue.id, 'manual_fix', { newStatus: 'excused' })}
                                      disabled={fixingIssues.has(issue.id)}
                                    >
                                      Set as Excused
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {issue.type === 'orphaned_record' && (
                                  <DropdownMenuItem
                                    onClick={() => fixIssue(issue.id, 'manual_fix', { action: 'remove' })}
                                    disabled={fixingIssues.has(issue.id)}
                                    className="text-destructive"
                                  >
                                    Remove Record
                                  </DropdownMenuItem>
                                )}
                                {issue.type === 'missing_member' && (
                                  <DropdownMenuItem
                                    onClick={() => fixIssue(issue.id, 'manual_fix', { action: 'deactivate' })}
                                    disabled={fixingIssues.has(issue.id)}
                                  >
                                    Deactivate Member
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="recommendations" className="space-y-4">
                {report.recommendations.map((recommendation, index) => (
                  <Alert key={index}>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{recommendation}</AlertDescription>
                  </Alert>
                ))}
              </TabsContent>
            </Tabs>
          )}

          {!report && !loading && (
            <div className="text-center py-8">
              <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Report Available</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Run an integrity check to identify and fix data issues
              </p>
              <Button onClick={runIntegrityCheck}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Run Integrity Check
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      {report && (
        <Card>
          <CardHeader>
            <CardTitle>System Health Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="text-sm font-medium mb-2">Total Records Checked</h4>
                <p className="text-2xl font-bold">{report.totalRecords.toLocaleString()}</p>
              </div>
              <div>
                <h4 className="text-sm font-medium mb-2">Issues Found</h4>
                <p className="text-2xl font-bold">
                  {report.issues.length.toLocaleString()}
                  <span className="text-sm text-muted-foreground ml-2">
                    ({report.issues.length === 0 ? '100' : Math.round(((report.totalRecords - report.issues.length) / report.totalRecords) * 100)}% clean)
                  </span>
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}