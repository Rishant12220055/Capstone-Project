# Quick Screening - AI-Powered Recruitment Platform

[![Electron](https://img.shields.io/badge/Electron-28.1.0-47848F?logo=electron)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18.2.0-61DAFB?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![SQLite](https://img.shields.io/badge/SQLite-3-003B57?logo=sqlite)](https://www.sqlite.org/)

An intelligent desktop application built with Electron that streamlines the recruitment process using AI-powered resume analysis, automated candidate screening, and smart interview scheduling.

## 🌟 Features

### For Recruiters
- **📋 Job Description Management**: Create, edit, and manage job postings with detailed requirements
- **🤖 AI-Powered Candidate Screening**: Automatic resume analysis with intelligent scoring algorithms
- **📊 Smart Candidate Ranking**: Multi-factor scoring based on skills (50%), experience (30%), and education (20%)
- **🎯 Batch & Manual Interview Scheduling**: Schedule interviews for multiple candidates or individually
- **💼 Offer Management**: Extend, track, and manage job offers with status tracking
- **📈 Analytics Dashboard**: View recruitment metrics and candidate pipeline

### For Candidates
- **📝 Multi-Application Support**: Apply to multiple job openings simultaneously
- **📄 Smart CV Upload**: Automatic skill extraction and parsing from PDF/DOCX resumes
- **🔍 Intelligent Job Matching**: Auto-shortlisting based on resume analysis (70%+ skill match)
- **✨ Application Tracking**: Track all applications, interview schedules, and offer status
- **🎓 Profile Management**: Manage education, experience, skills, and projects
- **🔔 Real-time Updates**: Get notified about interview schedules and offer decisions

### AI & Automation
- **🧠 Keyword Matching**: Fuzzy matching with 100+ skill synonyms (e.g., JavaScript ↔ JS, React ↔ ReactJS)
- **📊 Multi-Factor Scoring**: Intelligent scoring considering skills, experience, and education
- **⚡ Auto-Shortlisting**: Candidates automatically shortlisted when score ≥ 70% or skill match ≥ 70%
- **🎤 Speech-to-Text**: Voice interview recording and transcription
- **💡 AI Insights**: Optional OpenRouter API integration for enhanced candidate analysis

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ (Download from [nodejs.org](https://nodejs.org/))
- Windows 10/11
- 4GB RAM minimum
- 500MB free disk space

### Setup Instructions

1. **Clone or extract the project**
   ```powershell
   cd "C:\Users\Rishant\OneDrive\Desktop\capstone final"
   ```
### Prerequisites
- **Node.js** 18.x or higher
- **npm** 9.x or higher
- Windows 10/11 (or macOS/Linux with minor adjustments)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/quick-screening.git
   cd quick-screening
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build the application**
   ```bash
   npm run build
   ```

4. **Start the application**
   ```bash
   npm start
   ```

### Quick Setup Script (Windows)
For Windows users, we provide an automated setup script:

```powershell
.\install.ps1
```

This will:
- Install all npm dependencies
- Build the application
- Seed the database with sample data
- Launch the application

## 📦 Tech Stack

### Frontend
- **React 18.2** - UI framework
- **TypeScript** - Type-safe development
- **React Router** - Navigation and routing
- **Custom CSS** - Responsive design with modern UI components

### Backend (Main Process)
- **Electron 28.1** - Desktop application framework
- **better-sqlite3** - Fast, embedded SQL database
- **pdf-parse** - PDF resume parsing
- **mammoth** - DOCX document parsing

### AI & Analysis
- **OpenRouter API** (Optional) - AI-powered interview questions and insights
- **Custom Scoring Algorithm** - Multi-factor candidate evaluation
- **Fuzzy Matching** - Intelligent skill synonym recognition

## 🏗️ Project Structure

```
quick-screening/
├── src/
│   ├── main/                    # Electron main process
│   │   ├── main.ts             # Application entry point
│   │   ├── preload.ts          # Secure IPC bridge
│   │   └── services/
│   │       ├── database.service.ts       # SQLite database operations
│   │       ├── file-storage.service.ts   # File management
│   │       ├── interview.service.ts      # Interview generation
│   │       ├── openrouter.service.ts     # AI integration
│   │       ├── resume-parser.service.ts  # CV parsing
│   │       ├── scoring.service.ts        # Candidate scoring
│   │       └── speech-to-text.service.ts # Voice processing
│   │
│   └── renderer/               # React frontend
│       ├── App.tsx             # Main app component
│       ├── main.tsx            # Renderer entry point
│       ├── components/
│       │   ├── ErrorBoundary.tsx
│       │   └── Layout.tsx
│       ├── pages/
│       │   ├── Login.tsx       # Authentication
│       │   ├── Dashboard.tsx   # Recruiter dashboard
│       │   ├── Candidates.tsx  # Candidate list
│       │   ├── CandidateDetail.tsx      # Candidate profile
│       │   ├── JobDescriptions.tsx      # Job listings
│       │   ├── JobDescriptionDetail.tsx # Job details
│       │   ├── Interviews.tsx  # Interview management
│       │   ├── Settings.tsx    # Application settings
│       │   └── candidate/      # Candidate portal
│       │       ├── CandidateDashboard.tsx
│       │       ├── JobListings.tsx
│       │       ├── JobDetail.tsx
│       │       ├── CVUpload.tsx
│       │       ├── MyApplication.tsx
│       │       └── JobDetail.tsx
│       └── styles/
│           └── global.css
│
├── assets/                     # Application assets
├── dist/                       # Compiled output
├── forge.config.js            # Electron Forge configuration
├── tsconfig.json              # TypeScript configuration
├── vite.config.ts             # Vite build configuration
├── package.json               # Dependencies and scripts
└── README.md                  # This file
```

## 🔑 Default Login Credentials

The application comes with pre-seeded user accounts:

### Recruiter Account
- **Username**: `admin`
- **Password**: `admin123`
- **Role**: Recruiter (full access)

### Candidate Account
- **Username**: `ketan`
- **Password**: `ketan123`
- **Role**: Candidate (candidate portal access)

## 📚 Core Workflows

### Recruiter Workflow

1. **Login** → Use admin credentials
2. **Create Job Description** → Add new job openings with requirements
3. **Review Applications** → View candidates who applied
4. **Analyze Resumes** → System auto-scores based on job requirements
5. **Schedule Interviews** → Bulk or manual scheduling with date/time
6. **Conduct Interviews** → Use AI-generated questions
7. **Extend Offers** → Send offers to selected candidates
8. **Track Pipeline** → Monitor all stages on dashboard

### Candidate Workflow

1. **Login** → Use candidate credentials
2. **Upload CV** → System extracts skills, education, experience
3. **Browse Jobs** → Filter by type, department, location
4. **Apply to Multiple Jobs** → Submit applications to different roles
5. **Auto-Shortlisting** → System evaluates fit automatically
6. **Track Applications** → View status, scores, and interview schedules
7. **Accept/Decline Offers** → Manage job offers (can accept only one)

## 🚀 Development

### Running in Development Mode

```bash
# Terminal 1 - Start Vite dev server
npm run dev

# Terminal 2 - In another terminal, start Electron
npm start
```

### Building for Production

```bash
# Build renderer and main process
npm run build

# Package as executable
npm run package

# Create distributable (installer)
npm run make
```

## ⚙️ Configuration

### Database
The application uses SQLite with automatic schema migrations. Database file location:
```
Windows: %APPDATA%/quick-screening/quickscreening.db
macOS: ~/Library/Application Support/quick-screening/quickscreening.db
Linux: ~/.config/quick-screening/quickscreening.db
```

### OpenRouter API (Optional)
To enable AI-powered features, set your OpenRouter API key in Settings:

1. Go to Settings
2. Enter your OpenRouter API key
3. Restart the application

Without an API key, the system uses a comprehensive built-in question bank.

## 🧪 Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build the application
npm run build

# Build renderer only (faster iteration)
npm run build:renderer

# Start the application
npm start

# Package the application
npm run package

# Create distributable
npm run make

# Lint TypeScript files
npm run lint

# Check TypeScript types
npm run typecheck
```

### Development Workflow

1. **Start dev server**: `npm run dev` (watches for changes)
2. **Make changes** to `src/renderer/` or `src/main/`
3. **Hot reload** happens automatically for renderer
4. **Rebuild** with `npm run build` for main process changes
5. **Restart** with `npm start`

## 🔍 Scoring Algorithm

The intelligent scoring system evaluates candidates across multiple dimensions:

### Skill Matching (50% weight)
- **Exact Match**: Direct skill matches (e.g., React, Python)
- **Fuzzy Match**: Synonym recognition (JavaScript ↔ JS, Node.js ↔ NodeJS)
- **Required Skills**: 80% of score from required skills
- **Preferred Skills**: 20% of score from nice-to-have skills

### Experience Match (30% weight)
- Years of experience vs. job requirements
- Role relevance and progression
- Industry alignment

### Education Match (20% weight)
- Degree level (Bachelor's, Master's, PhD)
- Field of study relevance
- Institution recognition

### Auto-Shortlisting Criteria
Candidates are automatically shortlisted if:
- **(Skill Score ≥ 70% AND Overall Score ≥ 60%)** OR
- **Overall Score ≥ 75%**

## 📄 Resume Parsing

The system intelligently extracts information from PDF and DOCX resumes:

### Extracted Data
- **Skills**: 100+ technical skills with variations
- **Experience**: Job titles, companies, durations, descriptions
- **Education**: Degrees, institutions, years, fields of study
- **Projects**: Project titles, descriptions, technologies
- **Contact**: Email, phone, location

### Supported Formats
- PDF (.pdf)
- Microsoft Word (.docx, .doc)

### Skill Recognition
Recognizes 100+ skills including:
- **Languages**: JavaScript, Python, Java, C++, Go, Rust, etc.
- **Frameworks**: React, Angular, Vue, Django, Flask, Spring, etc.
- **Databases**: PostgreSQL, MongoDB, MySQL, Redis, etc.
- **Cloud**: AWS, Azure, GCP
- **Tools**: Docker, Kubernetes, Git, Jenkins, etc.

## 🚀 Building for Production

### Create Distributable

```bash
# Package for current platform
npm run package

# Create installer/DMG/AppImage
npm run make
```

This creates platform-specific distributables in the `out/` directory.

### Supported Platforms
- Windows (EXE, MSI)
- macOS (DMG, ZIP)
- Linux (AppImage, DEB, RPM)

## 🐛 Troubleshooting

### Database Issues
**Problem**: "Database locked" or migration errors

**Solution**:
```powershell
# Windows
$dbPath = Join-Path $env:APPDATA 'quick-screening\quickscreening.db'
Remove-Item -Force $dbPath
npm start
```

### Build Errors
**Problem**: TypeScript compilation errors

**Solution**:
```bash
npm run typecheck
npm run build
```

### OpenRouter API Errors
**Problem**: "User not found" or API errors

**Solution**: This is normal if you haven't configured an API key. The app falls back to built-in questions.

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- Use TypeScript for all new code
- Follow existing code formatting
- Add comments for complex logic
- Update documentation as needed

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Electron** - Cross-platform desktop framework
- **React** - UI library
- **OpenRouter** - AI API integration
- **better-sqlite3** - Fast SQLite database
- **pdf-parse** & **mammoth** - Document parsing

## 📧 Support

For issues, questions, or suggestions:
- Create an issue on GitHub
- Email: support@quickscreening.com
- Documentation: [Wiki](https://github.com/yourusername/quick-screening/wiki)

## 🗺️ Roadmap

- [ ] Email notifications for candidates
- [ ] Video interview integration
- [ ] Advanced analytics and reporting
- [ ] Multi-language support
- [ ] Mobile companion app
- [ ] Integration with job boards (LinkedIn, Indeed)
- [ ] Automated reference checks
- [ ] Salary negotiation tracking
- [ ] Team collaboration features
- [ ] Custom interview question templates

---

**Built with ❤️ using Electron, React, and TypeScript**

- [ ] Add a new candidate
- [ ] Upload a resume (PDF/DOCX)
- [ ] Create a job description
- [ ] Analyze resume against JD
- [ ] View skill gap analysis
- [ ] Check candidate scoring
- [ ] Filter and sort candidates
- [ ] Export candidate report (Phase 4)

### Sample Test Data

Test resumes are available in `/test-data/resumes/` (to be created)

## 📊 Scoring Algorithm

### Resume Score Calculation

```
Overall Score = (Skill Match × 0.5) + (Experience Match × 0.3) + (Education Match × 0.2)
```

**Skill Score (0-100)**:
- Required Skills: 80% weight
- Preferred Skills: 20% weight

**Experience Score (0-100)**:
- Years of experience vs. required years
- Relevance of past roles

**Education Score (0-100)**:
- Degree level match
- Field relevance

## 🔐 Security Considerations

- Local file encryption using crypto-js
- No sensitive data in logs
- Camera/microphone permissions requested explicitly (Phase 2)
- Optional cloud sync (disabled by default)

## 🐛 Troubleshooting

### Common Issues

**1. App won't start**
```powershell
# Clear node modules and reinstall
rm -r node_modules
rm package-lock.json
npm install
```

**2. Database errors**
```powershell
# Delete and reinitialize database
rm %APPDATA%/quick-screening/quickscreening.db
```

**3. Resume parsing fails**
- Ensure resume is in PDF or DOCX format
- File size should be < 10MB
- Check file is not password-protected

## 📈 Roadmap

### Phase 1 (Current - MVP) ✅
- Resume Intelligence
- JD Alignment & Skill Gap
- Recruiter Dashboard

### Phase 2 (Next)
- Adaptive Interview Module
- Speech-to-Text Integration
- Technical Scoring

### Phase 3
- Behavioral Analysis
- Facial Expression Monitoring
- Confidence Scoring

### Phase 4
- AI Summary Assistant
- PDF Report Generation
- Cloud Sync & ATS Integration

## 👥 Target Users

- HR Departments (Enterprise & Mid-size)
- Recruitment Agencies
- Campus Placement Teams
- Hiring Managers

## 📝 Success Metrics

- **Screening Time**: 70% reduction target
- **Ranking Accuracy**: >85% correlation with recruiter feedback
- **User Satisfaction**: >4.5/5 rating
- **Behavioral Score Accuracy**: >80% correlation

## 📄 License

MIT License - See LICENSE file for details

## 🤝 Contributing

This is a capstone project. For questions or contributions, please contact the development team.

## 📞 Support

For issues or questions:
- Check the troubleshooting section
- Review the documentation
- Contact: [Your contact information]

---

**Version**: 1.0.0 (MVP - Phase 1)  
**Last Updated**: November 10, 2025  
**Platform**: Windows Desktop (Electron)
