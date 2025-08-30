import React from 'react';
import { Document, Page, Text, View, StyleSheet, Font, Image } from '@react-pdf/renderer';
import { AttendanceStats, MemberEngagementMetrics, GroupAnalytics, AttendanceTrend, GeneratedReport } from '@/types';

// Define styles for PDF
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    backgroundColor: '#FFFFFF',
    padding: 30,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  logo: {
    width: 60,
    height: 60,
  },
  section: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    paddingBottom: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    color: '#4B5563',
    fontWeight: 'medium',
  },
  value: {
    fontSize: 11,
    color: '#1F2937',
    fontWeight: 'bold',
  },
  table: {
    display: 'table',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderColor: '#E5E7EB',
  },
  tableRow: {
    margin: 'auto',
    flexDirection: 'row',
  },
  tableColHeader: {
    width: '20%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    padding: 8,
  },
  tableCol: {
    width: '20%',
    borderStyle: 'solid',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderColor: '#E5E7EB',
    padding: 8,
  },
  tableCellHeader: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#374151',
    textAlign: 'center',
  },
  tableCell: {
    fontSize: 9,
    color: '#1F2937',
    textAlign: 'center',
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  summaryCard: {
    backgroundColor: '#F9FAFB',
    padding: 15,
    borderRadius: 8,
    width: '23%',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryCardTitle: {
    fontSize: 9,
    color: '#6B7280',
    fontWeight: 'medium',
    marginBottom: 4,
  },
  summaryCardValue: {
    fontSize: 18,
    color: '#1F2937',
    fontWeight: 'bold',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingTop: 10,
  },
  pageNumber: {
    position: 'absolute',
    fontSize: 8,
    bottom: 30,
    left: 0,
    right: 0,
    textAlign: 'center',
    color: '#6B7280',
  },
});

interface AttendanceSummaryReportProps {
  report: GeneratedReport;
}

export const AttendanceSummaryReport: React.FC<AttendanceSummaryReportProps> = ({ report }) => {
  const { data, parameters, generatedDate, generatedBy } = report;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatPercentage = (value: number) => `${Math.round(value)}%`;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Attendance Summary Report</Text>
            <Text style={styles.subtitle}>
              {formatDate(parameters.dateRange.startDate)} - {formatDate(parameters.dateRange.endDate)}
            </Text>
          </View>
          <View>
            <Text style={[styles.subtitle, { textAlign: 'right' }]}>
              Generated on {formatDate(generatedDate)}
            </Text>
            <Text style={[styles.subtitle, { textAlign: 'right' }]}>
              By {generatedBy}
            </Text>
          </View>
        </View>

        {/* Summary Statistics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary Statistics</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Total Members</Text>
              <Text style={styles.summaryCardValue}>{data.summary.totalMembers}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Total Present</Text>
              <Text style={styles.summaryCardValue}>{data.summary.totalPresent}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Attendance Rate</Text>
              <Text style={styles.summaryCardValue}>{formatPercentage(data.summary.attendanceRate)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Sessions</Text>
              <Text style={styles.summaryCardValue}>{data.trends.length}</Text>
            </View>
          </View>
        </View>

        {/* Group Performance */}
        {data.summary.byGroup && data.summary.byGroup.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Group Performance</Text>
            <View style={styles.table}>
              <View style={styles.tableRow}>
                <View style={styles.tableColHeader}>
                  <Text style={styles.tableCellHeader}>Group</Text>
                </View>
                <View style={styles.tableColHeader}>
                  <Text style={styles.tableCellHeader}>Members</Text>
                </View>
                <View style={styles.tableColHeader}>
                  <Text style={styles.tableCellHeader}>Present</Text>
                </View>
                <View style={styles.tableColHeader}>
                  <Text style={styles.tableCellHeader}>Absent</Text>
                </View>
                <View style={styles.tableColHeader}>
                  <Text style={styles.tableCellHeader}>Rate</Text>
                </View>
              </View>
              {data.summary.byGroup.map((group, index) => (
                <View style={styles.tableRow} key={index}>
                  <View style={styles.tableCol}>
                    <Text style={styles.tableCell}>{group.groupName}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text style={styles.tableCell}>{group.totalMembers}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text style={styles.tableCell}>{group.present}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text style={styles.tableCell}>{group.absent}</Text>
                  </View>
                  <View style={styles.tableCol}>
                    <Text style={styles.tableCell}>{formatPercentage(group.attendanceRate)}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Recent Trends */}
        {data.trends && data.trends.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Attendance Trends</Text>
            <View style={styles.table}>
              <View style={styles.tableRow}>
                <View style={[styles.tableColHeader, { width: '25%' }]}>
                  <Text style={styles.tableCellHeader}>Date</Text>
                </View>
                <View style={[styles.tableColHeader, { width: '25%' }]}>
                  <Text style={styles.tableCellHeader}>Session</Text>
                </View>
                <View style={[styles.tableColHeader, { width: '20%' }]}>
                  <Text style={styles.tableCellHeader}>Present</Text>
                </View>
                <View style={[styles.tableColHeader, { width: '15%' }]}>
                  <Text style={styles.tableCellHeader}>Total</Text>
                </View>
                <View style={[styles.tableColHeader, { width: '15%' }]}>
                  <Text style={styles.tableCellHeader}>Rate</Text>
                </View>
              </View>
              {data.trends.slice(0, 10).map((trend, index) => (
                <View style={styles.tableRow} key={index}>
                  <View style={[styles.tableCol, { width: '25%' }]}>
                    <Text style={styles.tableCell}>{formatDate(trend.date)}</Text>
                  </View>
                  <View style={[styles.tableCol, { width: '25%' }]}>
                    <Text style={styles.tableCell}>{trend.sessionName}</Text>
                  </View>
                  <View style={[styles.tableCol, { width: '20%' }]}>
                    <Text style={styles.tableCell}>{trend.presentCount}</Text>
                  </View>
                  <View style={[styles.tableCol, { width: '15%' }]}>
                    <Text style={styles.tableCell}>{trend.totalAttendees}</Text>
                  </View>
                  <View style={[styles.tableCol, { width: '15%' }]}>
                    <Text style={styles.tableCell}>{formatPercentage(trend.attendanceRate)}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Footer */}
        <Text style={styles.footer}>
          Generated by Church Attendance Management System • Confidential Report
        </Text>
        
        <Text 
          style={styles.pageNumber} 
          render={({ pageNumber, totalPages }) => (
            `Page ${pageNumber} of ${totalPages}`
          )} 
          fixed 
        />
      </Page>
    </Document>
  );
};

interface MemberEngagementReportProps {
  report: GeneratedReport;
}

export const MemberEngagementReport: React.FC<MemberEngagementReportProps> = ({ report }) => {
  const { data, parameters, generatedDate, generatedBy } = report;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getEngagementLabel = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Member Engagement Report</Text>
            <Text style={styles.subtitle}>
              {formatDate(parameters.dateRange.startDate)} - {formatDate(parameters.dateRange.endDate)}
            </Text>
          </View>
          <View>
            <Text style={[styles.subtitle, { textAlign: 'right' }]}>
              Generated on {formatDate(generatedDate)}
            </Text>
            <Text style={[styles.subtitle, { textAlign: 'right' }]}>
              By {generatedBy}
            </Text>
          </View>
        </View>

        {/* Engagement Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Engagement Overview</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Total Members</Text>
              <Text style={styles.summaryCardValue}>{data.memberEngagement.length}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Highly Engaged</Text>
              <Text style={styles.summaryCardValue}>
                {data.memberEngagement.filter(m => m.status === 'highly_engaged').length}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>At Risk</Text>
              <Text style={styles.summaryCardValue}>
                {data.memberEngagement.filter(m => m.status === 'at_risk').length}
              </Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardTitle}>Inactive</Text>
              <Text style={styles.summaryCardValue}>
                {data.memberEngagement.filter(m => m.status === 'inactive').length}
              </Text>
            </View>
          </View>
        </View>

        {/* Top Performers */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Top Engaged Members</Text>
          <View style={styles.table}>
            <View style={styles.tableRow}>
              <View style={[styles.tableColHeader, { width: '30%' }]}>
                <Text style={styles.tableCellHeader}>Member</Text>
              </View>
              <View style={[styles.tableColHeader, { width: '20%' }]}>
                <Text style={styles.tableCellHeader}>Group</Text>
              </View>
              <View style={[styles.tableColHeader, { width: '15%' }]}>
                <Text style={styles.tableCellHeader}>Attendance</Text>
              </View>
              <View style={[styles.tableColHeader, { width: '15%' }]}>
                <Text style={styles.tableCellHeader}>Score</Text>
              </View>
              <View style={[styles.tableColHeader, { width: '20%' }]}>
                <Text style={styles.tableCellHeader}>Status</Text>
              </View>
            </View>
            {data.memberEngagement.slice(0, 15).map((member, index) => (
              <View style={styles.tableRow} key={index}>
                <View style={[styles.tableCol, { width: '30%' }]}>
                  <Text style={styles.tableCell}>{member.memberName}</Text>
                </View>
                <View style={[styles.tableCol, { width: '20%' }]}>
                  <Text style={styles.tableCell}>{member.group}</Text>
                </View>
                <View style={[styles.tableCol, { width: '15%' }]}>
                  <Text style={styles.tableCell}>{member.attendanceRate}%</Text>
                </View>
                <View style={[styles.tableCol, { width: '15%' }]}>
                  <Text style={styles.tableCell}>{member.engagementScore}</Text>
                </View>
                <View style={[styles.tableCol, { width: '20%' }]}>
                  <Text style={styles.tableCell}>{getEngagementLabel(member.status)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          Generated by Church Attendance Management System • Confidential Report
        </Text>
        
        <Text 
          style={styles.pageNumber} 
          render={({ pageNumber, totalPages }) => (
            `Page ${pageNumber} of ${totalPages}`
          )} 
          fixed 
        />
      </Page>
    </Document>
  );
};

export { styles };