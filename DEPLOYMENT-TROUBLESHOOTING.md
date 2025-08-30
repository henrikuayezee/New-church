# 🚨 Deployment Troubleshooting Guide

## ❌ Current Issue: "Couldn't find any `pages` or `app` directory"

This error typically occurs when:
1. The repository structure isn't preserved during GitHub push
2. Vercel is looking in the wrong directory
3. The project root is misconfigured

## 🔧 **SOLUTION STEPS**

### Step 1: Verify Local Structure
Ensure your local directory has this structure:
```
church-attendance-nextjs/
├── app/                    # ← This must exist!
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── api/
│   └── dashboard/
├── components/
├── lib/
├── package.json
├── next.config.ts
└── vercel.json
```

### Step 2: Check GitHub Repository
1. Go to your GitHub repository: `https://github.com/henrikuayezee/new-church-attendance`
2. Verify the `app/` directory is visible in the root
3. Check that `package.json` and `next.config.ts` are in the root

### Step 3: Fix Repository Structure (if needed)

If files are missing or in wrong location:

**Option A: Re-push everything**
```bash
# In your project directory
cd "C:\Users\henry\Desktop\church-attendance-nextjs"

# Remove any existing git
rm -rf .git

# Initialize fresh repository
git init
git add .
git commit -m "Fix: Complete project structure for deployment"

# Push to GitHub (replace with your repository URL)
git remote add origin https://github.com/henrikuayezee/new-church-attendance.git
git branch -M main
git push -u origin main --force
```

**Option B: Check specific files**
```bash
# Ensure these key files are committed
git add app/
git add package.json
git add next.config.ts
git add vercel.json
git add components/
git add lib/
git commit -m "Ensure all required files are included"
git push
```

### Step 4: Redeploy on Vercel

1. Go to [Vercel Dashboard](https://vercel.com/dashboard)
2. Find your project
3. Click "Settings" → "General"  
4. Verify "Framework Preset" is set to "Next.js"
5. Check "Root Directory" is set to `./` (project root)
6. Go to "Deployments" tab
7. Click "Redeploy" on the latest deployment

### Step 5: Alternative Deployment Method

If issues persist, try manual deployment:

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy from local directory
cd "C:\Users\henry\Desktop\church-attendance-nextjs"
vercel

# Follow prompts:
# - Link to existing project? Yes
# - Which scope? (your account)
# - Link to existing project "new-church-attendance"? Yes
# - In which directory is your code located? ./
```

## 🔍 **DEBUGGING CHECKLIST**

### ✅ Repository Structure Check:
- [ ] `app/` directory exists in repository root
- [ ] `package.json` exists in repository root  
- [ ] `next.config.ts` exists in repository root
- [ ] `components/` directory exists
- [ ] `lib/` directory exists
- [ ] All files properly committed to git

### ✅ Vercel Configuration Check:
- [ ] Framework preset: Next.js
- [ ] Root directory: `./` 
- [ ] Build command: `npm run build`
- [ ] Install command: `npm install`
- [ ] Environment variables configured

### ✅ Common File Issues:
- [ ] No `.next/` folder in repository (should be in .gitignore)
- [ ] No `node_modules/` in repository (should be in .gitignore)
- [ ] `app/layout.tsx` exists (required for App Router)
- [ ] `app/page.tsx` exists (required for App Router)

## 🚀 **QUICK FIX COMMANDS**

```bash
# Verify local structure
ls -la app/
ls -la package.json
ls -la next.config.ts

# Test build locally
npm install
npm run build

# Check git status
git status
git log --oneline -5

# Force sync with GitHub
git add --all
git commit -m "Complete project structure"
git push origin main --force
```

## 📱 **Expected Working Structure**

After fixing, your GitHub repository should look like:

```
https://github.com/henrikuayezee/new-church-attendance
├── app/
│   ├── layout.tsx ✅
│   ├── page.tsx ✅
│   ├── globals.css ✅
│   ├── api/ ✅
│   │   ├── auth/
│   │   ├── members/
│   │   ├── attendance/
│   │   └── ...
│   └── dashboard/ ✅
├── components/ ✅
├── lib/ ✅
├── package.json ✅
├── next.config.ts ✅
├── vercel.json ✅
└── README.md
```

## 🆘 **If Still Failing**

1. **Delete the Vercel project** and create a new one
2. **Create a new GitHub repository** with the correct structure
3. **Use Vercel CLI** for deployment instead of GitHub integration
4. **Contact Vercel support** if the issue persists

---

**💡 Most likely solution**: Re-push your entire project structure to GitHub ensuring the `app/` directory is in the repository root.