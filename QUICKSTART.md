# 🚀 Quick Start Guide - Quick Screening

## Installation & Setup (5 minutes)

### Step 1: Install Node.js
1. Download Node.js from https://nodejs.org/ (LTS version recommended)
2. Run the installer and follow the prompts
3. Verify installation:
   ```powershell
   node --version
   npm --version
   ```

### Step 2: Install Dependencies
Open PowerShell in the project directory and run:

```powershell
npm install
```

This will install all required packages (~2-3 minutes).

### Step 3: First Run

**Option A: Development Mode (Recommended for testing)**

Open TWO PowerShell windows:

Window 1:
```powershell
npm run dev:renderer
```

Window 2 (after first window shows "ready"):
```powershell
npm run dev:main
```

**Option B: Production Build**

```powershell
npm run build
npm start
```

## 📖 First Use Tutorial

### 1. Create Your First Job Description

1. Click **"Job Descriptions"** in the sidebar
2. Click **"➕ Create Job Description"** button
3. Fill in:
   - Title: e.g., "Senior Frontend Developer"
   - Description: Role overview
   - Required Skills: JavaScript, React, TypeScript
   - Experience Required: "3+ years"
   - Education: "Bachelor's degree in CS"
4. Click **"Save"**

### 2. Add a Candidate

1. Click **"Candidates"** in the sidebar
2. Click **"➕ Add Candidate"**
3. Enter:
   - Name: John Doe
   - Email: john.doe@example.com
   - Phone: (555) 123-4567
   - Applied Position: Senior Frontend Developer
4. Click **"Add Candidate"**

### 3. Upload & Analyze Resume

1. Click on the candidate name to open details
2. Click **"Upload Resume"**
3. Select a PDF or DOCX file
4. Wait for parsing (5-10 seconds)
5. Click **"Analyze Against JD"** to see:
   - Resume Score
   - Skill Match
   - Experience Match
   - Skill Gap Analysis

### 4. View Dashboard

1. Click **"Dashboard"** in the sidebar
2. See:
   - Total candidates
   - Active jobs
   - Recent candidates with scores
   - Quick actions

## 🎯 Key Features to Try

### Resume Intelligence
- ✅ Upload resumes in PDF or DOCX format
- ✅ Auto-extract skills, experience, education
- ✅ Get relevance score (0-100)

### Skill Gap Analysis
- ✅ Compare candidate skills vs job requirements
- ✅ Identify missing skills
- ✅ Get upskilling recommendations

### Candidate Ranking
- ✅ Sort by overall score
- ✅ Filter by status
- ✅ View detailed breakdowns

## 📁 Sample Data

### Sample Resume Content (for testing)

Create a Word document or PDF with this content:

```
JOHN DOE
Email: john.doe@example.com | Phone: (555) 123-4567

EXPERIENCE
Senior Frontend Developer
Tech Corp Inc. | 2020 - Present
- Developed React applications using TypeScript
- Implemented state management with Redux
- Built responsive UIs with Tailwind CSS
- Conducted code reviews and mentored junior developers

Frontend Developer
StartupXYZ | 2018 - 2020
- Created SPAs using React and JavaScript
- Integrated REST APIs
- Worked in Agile/Scrum environment

EDUCATION
Bachelor of Science in Computer Science
State University | 2018

SKILLS
JavaScript, TypeScript, React, Redux, HTML, CSS, Tailwind CSS, 
Git, REST API, Agile, Node.js, Express, MongoDB

PROJECTS
E-Commerce Platform
- Built full-stack application using MERN stack
- Implemented authentication and payment processing
```

## ⚙️ Settings Configuration

1. Go to **Settings** page
2. Configure:
   - **Data Retention**: How long to keep interview recordings
   - **Cloud Sync**: Enable/disable (Phase 4 feature)
   - **Privacy**: Encryption settings

## 🐛 Troubleshooting Quick Fixes

### Issue: "Cannot find module 'electron'"
**Fix:**
```powershell
npm install
```

### Issue: "Port 3000 is already in use"
**Fix:**
```powershell
# Kill the process using port 3000
npx kill-port 3000
```

### Issue: Resume upload fails
**Fix:**
- Check file format (PDF or DOCX only)
- Ensure file size < 10MB
- Make sure file is not password-protected

### Issue: Database errors
**Fix:**
```powershell
# Delete database and restart
Remove-Item "$env:APPDATA\quick-screening\quickscreening.db"
```

## 📊 Understanding Scores

### Resume Score (0-100)
- **80-100**: Excellent match
- **60-79**: Good match
- **40-59**: Partial match
- **0-39**: Poor match

### Skill Match Score
- Calculated from required skills match
- Weighted: 80% required, 20% preferred

### Overall Score
Formula: `(Skills × 0.5) + (Experience × 0.3) + (Education × 0.2)`

## 🎬 Next Steps

After completing Phase 1:

### Phase 2 Features (Coming Soon)
- [ ] Video interview interface
- [ ] Real-time question generation
- [ ] Speech-to-text transcription
- [ ] Technical scoring

### Phase 3 Features
- [ ] Facial expression analysis
- [ ] Eye contact tracking
- [ ] Confidence scoring
- [ ] Communication clarity metrics

### Phase 4 Features
- [ ] AI-powered hiring recommendations
- [ ] PDF report generation
- [ ] Cloud backup
- [ ] ATS integration

## 💡 Tips for Best Results

1. **Job Descriptions**: Be specific with required skills
2. **Skill Matching**: Use industry-standard skill names
3. **Resume Quality**: Encourage structured resumes with clear sections
4. **Regular Updates**: Keep JD requirements current
5. **Scoring**: Use scores as guidance, not absolute decision makers

## 📞 Need Help?

- Review the full README.md for detailed information
- Check the troubleshooting section above
- Verify all dependencies are installed correctly

## 🎉 Success Checklist

- [ ] Node.js installed
- [ ] Dependencies installed (`npm install`)
- [ ] Application starts without errors
- [ ] Created a job description
- [ ] Added a candidate
- [ ] Uploaded a resume
- [ ] Analyzed resume against JD
- [ ] Viewed skill gap analysis
- [ ] Checked dashboard statistics

---

**Congratulations!** You're ready to use Quick Screening for automated candidate evaluation.

For detailed documentation, see [README.md](README.md)
