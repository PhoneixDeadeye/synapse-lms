# 🎓 AI-Powered Course Builder & Learning Platform

## Challenge Statement Solution

A next-generation online learning platform where **admins can generate entire courses using AI** and **learners (candidates) can complete them through interactive, stage-wise modules**. Built with the MERN stack and Gemini AI.

---

## 🌟 Features

### Admin Side (Course Creators)
✅ **AI-Powered Course Generation** - Enter a topic, get a complete course structure
- Auto-generated modules with stage-wise content
- Automatic quiz creation (MCQs with explanations)
- Auto-generated assignments
- Lesson content with examples

✅ **Course Management**
- Edit, reorder, add, or remove stages
- Set progression rules (sequential unlocking)
- Publish/unpublish courses
- Delete courses

✅ **Analytics Dashboard**
- View candidate progress
- Track enrollment and completion rates
- Monitor individual student performance
- Average scores and progress metrics

### Candidate Side (Learners)
✅ **Course Discovery & Enrollment**
- Browse all published courses
- One-click enrollment
- See course difficulty and duration

✅ **Interactive Learning Experience**
- Stage-wise content consumption (text, lessons, quizzes)
- Sequential progression (unlock next after completing current)
- Visual progress tracking

✅ **Auto-Evaluation System**
- MCQ quizzes with instant grading
- AI-powered assignment evaluation
- Pass/fail logic (70% passing grade)
- Detailed feedback on submissions

✅ **Completion & Certification**
- Overall progress tracking
- Completion score calculation
- Achievement badge/certificate on completion

---

## 🚀 Technology Stack

### Backend
- **Node.js** + **Express.js** - REST API server
- **MongoDB** + **Mongoose** - Database & ODM
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Gemini AI API** - Course generation & evaluation

### Frontend
- **React** (Next.js 14+) - UI framework
- **Tailwind CSS** - Styling
- **App Router** - Navigation

---

## 📋 Prerequisites

- **Node.js** 18+ and npm
- **MongoDB** (local or Atlas)
- **Gemini API Key** ([Get it here](https://makersuite.google.com/app/apikey))

---

## 🔧 Installation & Setup

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd JobsUPI
```

### 2. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add:
# - Your MongoDB connection string
# - Your Gemini API key
# - Change JWT secret

# Start backend server
npm run dev
```

Backend will run on `http://localhost:5000`

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start frontend dev server
npm run dev
```

Frontend will run on `http://localhost:3000`

### 4. Environment Variables

**Single `.env` file in root directory:**
```env
# Backend Configuration
MONGODB_URI=mongodb+srv://elearner:elearner@jobsupi.9vtbuni.mongodb.net/?appName=Jobsupi
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET=your-super-secret-jwt-key-change-this
PORT=5000

# Frontend Configuration
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

> **Note**: Both backend and frontend use the same `.env` file from the project root.

---

## 📖 How to Use

### As Admin

1. **Register** with role "Admin"
2. Navigate to Admin Dashboard
3. **Generate a Course**:
   - Enter topic (e.g., "Introduction to Python")
   - Select difficulty
   - Click "Generate Course with AI"
   - Wait 15-30 seconds for AI to create course
4. **Publish** the course
5. **View Analytics** to track student progress

### As Candidate (Student)

1. **Register** with role "Candidate"
2. Browse available courses
3. **Enroll** in a course
4. **Learn Stage by Stage**:
   - Read lesson content
   - Complete quizzes (must pass 70%)
   - Submit assignments (AI evaluation)
   - Progress unlocks next stages
5. **Complete Course** and receive badge

---

## 🎯 Key Features in Detail

### AI Course Generation

The system uses **Gemini 2.0 Flash** to generate:
- **Course Title** and Description
- **3-4 Modules** with logical progression
- **3-5 Stages per Module**:
  - Lessons with 200-400 words of content
  - Quizzes with 4-6 MCQs (4 options each)
  - Assignments with clear instructions
- **Explanations** for quiz answers
- **Auto-evaluation criteria**

### Progression System

- ✅ Must complete Stage 1 before accessing Stage 2
- ✅ Must complete Module 1 before Module 2
- ✅ Quizzes require 70% to pass
- ✅ Assignments evaluated by AI (70% passing)
- ✅ Progress saved in real-time

### Auto-Evaluation

**MCQ Quizzes:**
- Instant grading
- Show correct/incorrect answers
- Explanations for each question
- Retry option if failed

**Assignments:**
- Submitted to Gemini AI for evaluation
- Receives score, feedback, strengths, and improvements
- Must score 70% to proceed

---

## 📁 Project Structure

```
JobsUPI/
├── backend/
│   ├── server.js               # Express server entry point
│   ├── models/
│   │   ├── User.js            # User schema (admin/candidate)
│   │   ├── Course.js          # Course schema
│   │   └── Progress.js        # Learning progress tracking
│   ├── routes/
│   │   ├── auth.js            # Authentication endpoints
│   │   ├── admin.js           # Admin course management
│   │   ├── courses.js         # Student course endpoints
│   │   └── progress.js        # Progress tracking & submissions
│   ├── middleware/
│   │   └── auth.js            # JWT authentication middleware
│   ├── utils/
│   │   └── aiService.js       # Gemini AI integration
│   ├── package.json
│   └── .env.example

├── frontend/
│   ├── app/
│   │   ├── page.jsx           # Login/Register
│   │   ├── admin/
│   │   │   └── page.jsx       # Admin dashboard
│   │   ├── courses/
│   │   │   └── page.jsx       # Course catalog
│   │   └── learn/
│   │       └── [id]/
│   │           └── page.jsx   # Learning interface
│   ├── lib/
│   │   └── api.js             # API client functions
│   ├── package.json
│   └── tailwind.config.ts

└── README.md
```

---

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Admin
- `POST /api/admin/generate-course` - Generate course with AI
- `GET /api/admin/courses` - Get all admin's courses
- `PUT /api/admin/courses/:id` - Update course
- `DELETE /api/admin/courses/:id` - Delete course
- `PATCH /api/admin/courses/:id/publish` - Publish/unpublish
- `GET /api/admin/courses/:id/analytics` - Get analytics

### Courses (Candidate)
- `GET /api/courses` - Get all published courses
- `GET /api/courses/:id` - Get course details
- `POST /api/courses/:id/enroll` - Enroll in course

### Progress
- `GET /api/progress/:courseId` - Get progress
- `POST /api/progress/:courseId/complete-stage` - Complete lesson
- `POST /api/progress/:courseId/submit-quiz` - Submit quiz
- `POST /api/progress/:courseId/submit-assignment` - Submit assignment

---

## 🎨 Optional Features Implemented

✅ **AI Evaluation of Long-Form Answers** - Assignments evaluated by Gemini  
✅ **Gamified Learning** - Progress bars, completion badges  
✅ **Adaptive Difficulty** - Beginner/Intermediate/Advanced levels  
✅ **Auto-Evaluation** - Both MCQ and assignment grading

---

## 🧪 Testing the Application

### Test Scenario 1: Admin Flow
1. Register as admin
2. Generate course on "Web Development"
3. Publish course
4. View analytics (should show 0 enrolled)

### Test Scenario 2: Candidate Flow
1. Register as candidate
2. Enroll in published course
3. Complete first lesson
4. Take quiz (try to pass and fail)
5. Submit assignment
6. Complete entire course

---

## 🐛 Troubleshooting

### "MongoDB connection error"
- Ensure MongoDB is running
- Check MONGODB_URI in `.env`

### "GEMINI_API_KEY not configured"
- Add valid Gemini API key to backend `.env`
- Get key from https://makersuite.google.com/app/apikey

### "Failed to generate course"
- Check API key is valid
- Check internet connection
- View backend console for detailed error

---

## 📄 License

MIT

---

**Built with ❤️ for the AI-Powered Course Builder Challenge**
