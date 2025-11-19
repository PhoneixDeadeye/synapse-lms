# Quick Setup & Test Guide

## 🚀 Quick Start (5 minutes)

### Step 1: Install Backend Dependencies
```powershell
cd backend
npm install
```

### Step 2: Configure Backend Environment
```powershell
# Copy example env file
Copy-Item .env.example .env

# Edit .env file and add:
# - Your MongoDB URI (local or Atlas)
# - Your Gemini API key from https://makersuite.google.com/app/apikey
# - Change JWT_SECRET to something random
```

### Step 3: Start Backend Server
```powershell
# In backend folder
npm run dev
```
✅ Should see: "✓ MongoDB connected" and "✓ Server running on port 5000"

### Step 4: Install Frontend Dependencies (New Terminal)
```powershell
cd frontend
npm install
```

### Step 5: Start Frontend Server
```powershell
# In frontend folder
npm run dev
```
✅ Should see: "Ready on http://localhost:3000"

---

## 🧪 Manual Testing Checklist

### Test 1: Admin Registration & Course Generation
1. Open http://localhost:3000
2. Click "Sign Up"
3. Enter details with Role = "Admin"
4. Should redirect to `/admin`
5. Enter topic: "Introduction to Python"
6. Click "Generate Course with AI"
7. Wait 15-30 seconds
8. ✅ Course appears in list
9. Click "Publish"

### Test 2: Candidate Registration & Enrollment
1. Open incognito/new browser
2. Go to http://localhost:3000
3. Register with Role = "Candidate"
4. Should redirect to `/courses`
5. ✅ See published Python course
6. Click "Enroll"
7. Should redirect to `/learn/:id`
8. ✅ See course modules on left sidebar

### Test 3: Learning Flow
1. Click first lesson
2. Read content
3. Click "Mark as Complete"
4. ✅ Next stage unlocks
5. Click quiz stage
6. Select answers
7. Submit quiz
8. ✅ See score and explanations
9. If passed (≥70%), next stage unlocks
10. Click assignment stage
11. Write answer
12. Submit
13. ✅ See AI evaluation with score, feedback, strengths, improvements

### Test 4: Admin Analytics
1. Switch to admin browser
2. Click "View Analytics" on course
3. ✅ See enrolled students
4. ✅ See completion progress
5. ✅ See individual student stats

---

## 🔍 Verification Commands

### Check MongoDB Connection
```powershell
# In backend folder
node -e "require('dotenv').config(); const mongoose = require('mongoose'); mongoose.connect(process.env.MONGODB_URI).then(() => {console.log('✅ MongoDB OK'); process.exit(0)}).catch(e => {console.log('❌ MongoDB Error:', e.message); process.exit(1)})"
```

### Check Gemini API Key
```powershell
# In backend folder
node -e "require('dotenv').config(); console.log(process.env.GEMINI_API_KEY ? '✅ API Key Set' : '❌ API Key Missing')"
```

### Test Backend Health
```powershell
curl http://localhost:5000
```
✅ Should return JSON with API info

---

## 🐛 Common Issues & Solutions

### Issue: "MongoDB connection error"
**Solution:**
- Ensure MongoDB is running: `mongod` (if local)
- Or use MongoDB Atlas connection string
- Check MONGODB_URI in .env

### Issue: "GEMINI_API_KEY not configured"
**Solution:**
- Get API key from https://makersuite.google.com/app/apikey
- Add to backend/.env: `GEMINI_API_KEY=your_key_here`

### Issue: "Failed to generate course"
**Solution:**
- Check internet connection
- Verify API key is valid
- Check backend console for detailed error
- Try a different topic (avoid restricted content)

### Issue: "Invalid or expired token"
**Solution:**
- Logout and login again
- Clear browser localStorage
- Check JWT_SECRET matches in .env

### Issue: Frontend can't connect to backend
**Solution:**
- Ensure backend is running on port 5000
- Check CORS is enabled in backend/server.js
- Clear browser cache

---

## ✅ Success Indicators

### Backend is Working When:
- ✅ Console shows "✓ MongoDB connected"
- ✅ Console shows "✓ Server running on port 5000"
- ✅ No error messages in terminal
- ✅ `curl http://localhost:5000` returns JSON

### Frontend is Working When:
- ✅ Console shows "Ready on http://localhost:3000"
- ✅ Browser shows login page with gradient background
- ✅ No console errors in browser DevTools
- ✅ Forms are interactive

### Full System is Working When:
- ✅ Can register admin and candidate users
- ✅ Admin can generate courses (15-30s)
- ✅ Candidate can enroll in courses
- ✅ Can complete lessons, quizzes, assignments
- ✅ Progress bars update in real-time
- ✅ Quiz results show immediately
- ✅ Assignment gets AI evaluation
- ✅ Analytics shows student progress

---

## 📊 Expected Behavior

### Course Generation Time
- **Average:** 20-30 seconds
- **Depends on:** Gemini API response time, topic complexity
- **UI:** Shows "Generating..." button with disabled state

### Quiz Grading
- **Time:** Instant (< 1 second)
- **Passing:** 70% or higher
- **Retry:** Allowed if failed

### Assignment Grading
- **Time:** 5-10 seconds (AI evaluation)
- **Passing:** 70% or higher
- **Feedback:** Score, feedback paragraph, strengths array, improvements array
- **Fallback:** If AI fails, returns 75% with generic message

### Progress Tracking
- **Updates:** Real-time after each action
- **Calculation:** (Completed Stages / Total Stages) × 100
- **Completion:** All stages completed = 100%

---

## 🎯 Next Steps After Testing

1. ✅ Customize course topics
2. ✅ Add more test users
3. ✅ Generate multiple courses
4. ✅ Test with different difficulty levels
5. ✅ Review generated content quality
6. ✅ Test assignment evaluation with various answers
7. ✅ Monitor MongoDB collections (users, courses, progresses)

---

## 📝 MongoDB Collections

After testing, check MongoDB:

### `users` collection
```javascript
{
  _id: ObjectId,
  name: "John Doe",
  email: "john@example.com",
  password: "hashed_password",
  role: "admin" | "candidate",
  enrolledCourses: [ObjectId],
  createdAt: ISODate
}
```

### `courses` collection
```javascript
{
  _id: ObjectId,
  title: "Introduction to Python",
  description: "...",
  modules: [...],
  createdBy: ObjectId,
  isPublished: true,
  difficulty: "beginner",
  createdAt: ISODate
}
```

### `progresses` collection
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  courseId: ObjectId,
  modules: [...],
  overallProgress: 45,
  completed: false,
  enrolledAt: ISODate
}
```

---

**Happy Testing! 🎉**
