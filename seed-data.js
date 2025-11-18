// Seed data script to create sample job descriptions
const Database = require('better-sqlite3');
const path = require('path');
const os = require('os');

// Get the database path - same as Electron's userData
const userDataPath = path.join(os.homedir(), 'AppData', 'Roaming', 'quick-screening');
const dbPath = path.join(userDataPath, 'quickscreening.db');

console.log('Database path:', dbPath);

const db = new Database(dbPath);

const jobDescriptions = [
  {
    title: 'Senior Full Stack Developer',
    department: 'Engineering',
    location: 'Remote',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    description: `We are seeking a Senior Full Stack Developer to join our growing engineering team. 

**Responsibilities:**
- Design and develop scalable web applications using React, Node.js, and TypeScript
- Build RESTful APIs and microservices architecture
- Work with PostgreSQL and MongoDB databases
- Implement CI/CD pipelines using Docker and Kubernetes
- Collaborate with product managers and designers
- Mentor junior developers and conduct code reviews
- Optimize application performance and security

**Required Skills:**
- 5+ years of experience in full stack development
- Expert knowledge of JavaScript, TypeScript, React, and Node.js
- Strong experience with SQL and NoSQL databases
- Experience with AWS, Docker, and Kubernetes
- Knowledge of REST APIs and GraphQL
- Git version control and agile methodologies
- Strong problem-solving and communication skills

**Nice to have:**
- Experience with Next.js or other SSR frameworks
- Knowledge of Python or Go
- Experience with microservices architecture
- Understanding of DevOps practices`,
    salary: '$120,000 - $160,000',
    status: 'active',
    requiredSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS', 'Git', 'REST'],
  },
  {
    title: 'Frontend Developer (React)',
    department: 'Engineering',
    location: 'New York, NY',
    employmentType: 'Full-time',
    experienceLevel: 'Mid-level',
    description: `Join our team as a Frontend Developer and help build beautiful, responsive web applications.

**Responsibilities:**
- Develop user-facing features using React and TypeScript
- Build reusable components and front-end libraries
- Optimize applications for maximum speed and scalability
- Collaborate with UX/UI designers to implement pixel-perfect designs
- Ensure cross-browser compatibility
- Write clean, maintainable code with proper documentation
- Participate in code reviews and team meetings

**Required Skills:**
- 3+ years of experience with React and modern JavaScript
- Strong proficiency in HTML5, CSS3, and responsive design
- Experience with state management (Redux, Context API)
- Knowledge of RESTful APIs and async programming
- Familiarity with Git and version control
- Understanding of web performance optimization
- Strong attention to detail and design

**Nice to have:**
- Experience with React Native
- Knowledge of testing frameworks (Jest, React Testing Library)
- Familiarity with design systems
- Experience with GraphQL`,
    salary: '$90,000 - $120,000',
    status: 'active',
    requiredSkills: ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Redux', 'Git', 'REST'],
  },
  {
    title: 'DevOps Engineer',
    department: 'Infrastructure',
    location: 'San Francisco, CA',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    description: `We're looking for an experienced DevOps Engineer to help scale our infrastructure.

**Responsibilities:**
- Design and maintain CI/CD pipelines
- Manage cloud infrastructure on AWS/Azure/GCP
- Implement infrastructure as code using Terraform
- Configure and optimize Kubernetes clusters
- Monitor system performance and troubleshoot issues
- Implement security best practices
- Automate deployment processes
- Collaborate with development teams

**Required Skills:**
- 4+ years of experience in DevOps or Site Reliability Engineering
- Strong knowledge of AWS, Azure, or GCP
- Experience with Docker and Kubernetes
- Proficiency in scripting (Python, Bash, or Go)
- Experience with CI/CD tools (Jenkins, GitLab CI, GitHub Actions)
- Knowledge of Infrastructure as Code (Terraform, CloudFormation)
- Understanding of networking and security
- Experience with monitoring tools (Prometheus, Grafana, ELK)

**Nice to have:**
- AWS/Azure/GCP certifications
- Experience with service mesh (Istio, Linkerd)
- Knowledge of database administration
- Experience with configuration management (Ansible, Chef)`,
    salary: '$130,000 - $170,000',
    status: 'active',
    requiredSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'Python', 'CI/CD', 'Git', 'Linux'],
  },
  {
    title: 'Backend Developer (Python)',
    department: 'Engineering',
    location: 'Austin, TX',
    employmentType: 'Full-time',
    experienceLevel: 'Mid-level',
    description: `Join our backend team to build robust and scalable server-side applications.

**Responsibilities:**
- Develop RESTful APIs using Python and Django/Flask
- Design and optimize database schemas
- Implement authentication and authorization systems
- Write unit and integration tests
- Optimize application performance and query efficiency
- Integrate with third-party services and APIs
- Participate in architectural decisions
- Document APIs and technical specifications

**Required Skills:**
- 3+ years of experience with Python development
- Strong knowledge of Django or Flask frameworks
- Experience with PostgreSQL or MySQL
- Understanding of REST API design principles
- Knowledge of authentication methods (JWT, OAuth)
- Experience with Git and code collaboration
- Understanding of software design patterns
- Strong debugging and problem-solving skills

**Nice to have:**
- Experience with FastAPI or other async frameworks
- Knowledge of Redis or other caching solutions
- Experience with message queues (RabbitMQ, Kafka)
- Familiarity with GraphQL`,
    salary: '$95,000 - $125,000',
    status: 'active',
    requiredSkills: ['Python', 'Django', 'PostgreSQL', 'REST', 'Git', 'SQL', 'API'],
  },
  {
    title: 'Mobile Developer (React Native)',
    department: 'Engineering',
    location: 'Remote',
    employmentType: 'Full-time',
    experienceLevel: 'Mid-level',
    description: `We're seeking a Mobile Developer to build cross-platform mobile applications.

**Responsibilities:**
- Develop mobile applications using React Native
- Build reusable components and libraries
- Integrate with native modules when needed
- Implement push notifications and deep linking
- Optimize app performance and bundle size
- Work with REST APIs and GraphQL
- Submit apps to App Store and Play Store
- Debug and fix issues across iOS and Android

**Required Skills:**
- 3+ years of experience with React Native
- Strong knowledge of JavaScript/TypeScript
- Experience with iOS and Android development
- Understanding of mobile UI/UX best practices
- Knowledge of state management (Redux, MobX)
- Experience with native modules and third-party libraries
- Familiarity with App Store and Play Store submission
- Strong debugging skills

**Nice to have:**
- Native iOS (Swift) or Android (Kotlin) experience
- Experience with Expo
- Knowledge of mobile testing frameworks
- Experience with CodePush or OTA updates`,
    salary: '$100,000 - $135,000',
    status: 'active',
    requiredSkills: ['React Native', 'JavaScript', 'TypeScript', 'React', 'Redux', 'Git', 'REST'],
  },
  {
    title: 'Data Engineer',
    department: 'Data',
    location: 'Seattle, WA',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    description: `Join our data team to build and maintain our data infrastructure and pipelines.

**Responsibilities:**
- Design and build data pipelines and ETL processes
- Develop and maintain data warehouses
- Optimize data storage and retrieval
- Implement data quality checks and monitoring
- Work with big data technologies (Spark, Hadoop)
- Collaborate with data scientists and analysts
- Ensure data security and compliance
- Document data models and processes

**Required Skills:**
- 4+ years of experience in data engineering
- Strong knowledge of SQL and database design
- Experience with Python or Scala
- Knowledge of data warehousing (Snowflake, Redshift, BigQuery)
- Experience with ETL tools and frameworks
- Understanding of data modeling and schema design
- Experience with cloud platforms (AWS, GCP, Azure)
- Strong problem-solving and analytical skills

**Nice to have:**
- Experience with Apache Spark or Flink
- Knowledge of streaming technologies (Kafka, Kinesis)
- Experience with dbt or other data transformation tools
- Familiarity with machine learning pipelines`,
    salary: '$125,000 - $165,000',
    status: 'active',
    requiredSkills: ['Python', 'SQL', 'AWS', 'Spark', 'ETL', 'Snowflake', 'PostgreSQL'],
  },
  {
    title: 'Product Manager',
    department: 'Product',
    location: 'Boston, MA',
    employmentType: 'Full-time',
    experienceLevel: 'Senior',
    description: `We're looking for a Senior Product Manager to lead our product development efforts.

**Responsibilities:**
- Define product vision and roadmap
- Gather and prioritize product requirements
- Work closely with engineering, design, and stakeholders
- Conduct user research and analyze metrics
- Write detailed product specifications
- Lead sprint planning and prioritization
- Monitor product performance and iterate
- Present product updates to leadership

**Required Skills:**
- 5+ years of product management experience
- Strong understanding of agile methodologies
- Experience with product analytics tools
- Excellent communication and presentation skills
- Data-driven decision making
- Strong prioritization and time management
- Experience with B2B or SaaS products
- Technical background or strong technical aptitude

**Nice to have:**
- MBA or equivalent experience
- Experience with design tools (Figma, Sketch)
- Knowledge of SQL or data analysis
- Experience in the recruitment or HR tech industry`,
    salary: '$130,000 - $170,000',
    status: 'active',
    requiredSkills: ['Product Management', 'Agile', 'Analytics', 'Communication', 'Roadmap'],
  },
  {
    title: 'UX/UI Designer',
    department: 'Design',
    location: 'Remote',
    employmentType: 'Full-time',
    experienceLevel: 'Mid-level',
    description: `Join our design team to create beautiful and intuitive user experiences.

**Responsibilities:**
- Design user interfaces for web and mobile applications
- Create wireframes, prototypes, and high-fidelity mockups
- Conduct user research and usability testing
- Develop and maintain design systems
- Collaborate with product managers and developers
- Present designs and gather feedback
- Ensure designs are accessible and responsive
- Stay updated with design trends and best practices

**Required Skills:**
- 3+ years of UX/UI design experience
- Expert knowledge of Figma or Sketch
- Strong portfolio demonstrating design process
- Understanding of user-centered design principles
- Experience with prototyping and user testing
- Knowledge of responsive and mobile design
- Strong visual design skills
- Excellent communication and collaboration

**Nice to have:**
- Experience with design systems
- Knowledge of HTML/CSS
- Experience with animation and micro-interactions
- Familiarity with accessibility standards (WCAG)`,
    salary: '$85,000 - $115,000',
    status: 'active',
    requiredSkills: ['Figma', 'UI Design', 'UX Design', 'Prototyping', 'User Research'],
  },
];

// Insert job descriptions
const insertStmt = db.prepare(`
  INSERT INTO job_descriptions (
    title, department, location, employment_type, experience_level,
    description, salary, status, required_skills, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const now = Date.now();
let insertedCount = 0;

jobDescriptions.forEach((jd) => {
  try {
    insertStmt.run(
      jd.title,
      jd.department,
      jd.location,
      jd.employmentType,
      jd.experienceLevel,
      jd.description,
      jd.salary,
      jd.status,
      JSON.stringify(jd.requiredSkills),
      now,
      now
    );
    insertedCount++;
    console.log(`✓ Created: ${jd.title}`);
  } catch (error) {
    console.error(`✗ Failed to create ${jd.title}:`, error.message);
  }
});

console.log(`\n✅ Successfully created ${insertedCount} job descriptions!`);

db.close();
