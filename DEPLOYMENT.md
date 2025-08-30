# Church Attendance Management System - Deployment Guide

## Prerequisites

Before deploying, ensure you have:

1. **Vercel Account**: Sign up at [vercel.com](https://vercel.com)
2. **Google Cloud Project**: Set up for Google Sheets API
3. **GitHub Repository**: Your code should be in a Git repository
4. **Environment Variables**: Prepare all required values

## Step 1: Prepare Google Sheets API

### 1.1 Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Create a new project or select existing one
3. Enable Google Sheets API
4. Create a Service Account
5. Download the service account JSON key file

### 1.2 Set Up Google Sheets
1. Create a new Google Sheet for your church data
2. Share the sheet with your service account email
3. Note the Spreadsheet ID from the URL

## Step 2: Deploy to Vercel

### 2.1 Connect Repository
1. Go to [vercel.com](https://vercel.com/dashboard)
2. Click "New Project"
3. Import your GitHub repository
4. Select "Next.js" as framework (auto-detected)

### 2.2 Configure Environment Variables
In Vercel dashboard, go to Settings → Environment Variables and add:

#### Required Variables:
```
NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>
NEXTAUTH_URL=https://your-domain.vercel.app
GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour private key here\n-----END PRIVATE KEY-----"
GOOGLE_SHEETS_CLIENT_EMAIL=service-account@project.iam.gserviceaccount.com
GOOGLE_SHEETS_CLIENT_ID=your-client-id
SPREADSHEET_ID=your-spreadsheet-id
```

#### Optional Variables:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SITE_NAME=Church Attendance Management
```

### 2.3 Deploy
1. Click "Deploy" 
2. Wait for build to complete
3. Your app will be available at `https://your-project.vercel.app`

## Step 3: Configure Custom Domain (Optional)

### 3.1 Add Domain in Vercel
1. Go to Project Settings → Domains
2. Add your custom domain
3. Follow DNS configuration instructions

### 3.2 Update Environment Variables
Update `NEXTAUTH_URL` to your custom domain:
```
NEXTAUTH_URL=https://your-custom-domain.com
```

## Step 4: Initial Setup

### 4.1 Admin User Setup
1. Visit your deployed application
2. Use the demo credentials initially:
   - Username: `admin`
   - Password: `admin123`
3. **IMPORTANT**: Change the default password immediately

### 4.2 Configure Members
1. Add your church members through the Members page
2. Set up groups if needed
3. Configure user roles and permissions

### 4.3 Test Core Features
- [ ] Login/logout functionality
- [ ] Member management
- [ ] Attendance marking
- [ ] Report generation
- [ ] Data export

## Step 5: Production Optimizations

### 5.1 Enable Analytics (Optional)
Add Google Analytics or other tracking:
```
GOOGLE_ANALYTICS_ID=G-XXXXXXXXXX
```

### 5.2 Set Up Error Tracking (Optional)
Configure Sentry or similar service:
```
SENTRY_DSN=your-sentry-dsn
```

### 5.3 Configure Email (Optional)
For automated reports and notifications:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
```

## Step 6: Security Checklist

- [ ] Changed default admin password
- [ ] Generated strong NEXTAUTH_SECRET
- [ ] Limited Google Sheets permissions
- [ ] Configured proper user roles
- [ ] Enabled HTTPS (automatic with Vercel)
- [ ] Set up backup procedures for Google Sheets

## Step 7: Monitoring and Maintenance

### 7.1 Regular Backups
- Export Google Sheets data regularly
- Consider automated backup scripts

### 7.2 Monitor Performance
- Use Vercel Analytics
- Monitor Google Sheets API usage
- Check application logs

### 7.3 Updates
- Keep dependencies updated
- Monitor for security advisories
- Test updates in staging environment

## Troubleshooting

### Common Issues:

**Build Failures:**
- Check Node.js version compatibility
- Verify all dependencies are in package.json
- Review build logs for specific errors

**Authentication Issues:**
- Verify NEXTAUTH_SECRET is set
- Check NEXTAUTH_URL matches deployment URL
- Ensure Google Sheets permissions are correct

**Google Sheets API Errors:**
- Verify service account has access to sheet
- Check API quotas and limits
- Validate JSON key format in environment variables

**Performance Issues:**
- Enable caching headers
- Monitor API response times
- Consider implementing additional caching layers

## Support

For technical support:
1. Check application logs in Vercel dashboard
2. Review browser console for client-side errors
3. Test API endpoints individually
4. Verify all environment variables are set correctly

## Rollback Procedure

If issues occur after deployment:
1. In Vercel dashboard, go to Deployments
2. Find the last working deployment
3. Click "Promote to Production"
4. Verify functionality

## Scaling Considerations

As your church grows:
- Monitor Google Sheets API limits
- Consider migrating to a dedicated database
- Implement user session management
- Set up automated backups
- Consider CDN for static assets

---

**Security Note:** Never commit `.env` files or expose sensitive credentials. Always use environment variables for configuration in production.