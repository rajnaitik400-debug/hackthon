# 🚀 EduRural STEM - Quick Start Guide

## Getting Started in 2 Minutes

### Step 1: Start Local Server

```bash
# Using Python 3 (recommended for Windows)
python -m http.server 8000

# Or Node.js
npx http-server
```

### Step 2: Open in Browser

```
http://localhost:8000
```

### Step 3: Test with Demo Accounts

**Student Demo:**
- Email: `demo@student.com`
- Password: `demo123`

**Teacher Demo:**
- Email: `demo@teacher.com`
- Password: `demo123`

## 📋 What's Included

✅ **8 HTML Pages** - All pages ready to use
✅ **6 JavaScript Modules** - Fully functional
✅ **Comprehensive CSS** - Mobile-first responsive
✅ **Sample Data** - 4 lessons + 3 quizzes
✅ **Service Worker** - Complete offline support
✅ **IndexedDB Setup** - Offline storage configured
✅ **PWA Manifest** - Ready to install

## 🎮 Try These Features

### As Student:
1. Login with demo account
2. Browse subjects (Math, Science)
3. View lessons with content
4. Mark lessons as complete
5. Take a 5-question quiz
6. See your progress dashboard
7. Toggle language (English ↔ Hindi)

### As Teacher:
1. Login with demo account
2. View all students
3. See average performance
4. Identify weak students (< 50%)
5. Search and filter
6. Export data (CSV)

### Offline Testing:
1. Open DevTools (F12)
2. Go to Application → Service Workers
3. Check "Offline" checkbox
4. App continues working!
5. Uncheck to sync

## 📁 Key Files

| File | Purpose |
|------|---------|
| `index.html` | Landing page |
| `login.html` | Login/signup |
| `student-dashboard.html` | Student main page |
| `quiz.html` | Quiz interface |
| `teacher-dashboard.html` | Teacher analytics |
| `css/style.css` | All styling |
| `js/offline-db.js` | Local storage |
| `public/sw.js` | Service Worker |
| `public/manifest.json` | PWA config |

## 🔧 Customization

### Change App Name
Edit `public/manifest.json`:
```json
{
  "name": "Your App Name",
  "short_name": "Short Name"
}
```

### Add New Lesson
Edit `data/lessons.json` and add:
```json
{
  "id": "lesson-123",
  "subject": "Subject",
  "title": "Lesson Title",
  "content": "<h3>Content</h3><p>Text here</p>"
}
```

### Customize Colors
Edit `css/style.css` line 1-20:
```css
--primary-color: #4CAF50;  /* Change to your color */
```

## ✅ Testing Checklist

- [ ] App loads at localhost:8000
- [ ] Login works with demo account
- [ ] Student dashboard shows subjects
- [ ] Can open and read lessons
- [ ] Quiz questions display correctly
- [ ] Quiz saves score
- [ ] Teacher dashboard shows students
- [ ] Offline mode works (turn on in DevTools)
- [ ] Language toggle works (English ↔ Hindi)
- [ ] Status shows Online/Offline correctly

## 🐛 Common Issues

**App not loading?**
- Make sure server is running
- Check URL: http://localhost:8000
- Clear browser cache (Ctrl+Shift+Del)

**Login doesn't work?**
- Check that offline-db.js loaded (DevTools)
- Verify IndexedDB is enabled
- Check browser console for errors

**Offline mode not working?**
- Service Worker must be registered (check DevTools)
- Page must be visited once online first
- Check Application → Service Workers tab

## 📱 Install as PWA

On Android:
1. Open Chrome on phone
2. Go to localhost (with port forwarding)
3. Tap menu → "Install app"
4. App on home screen!

On Desktop:
1. Click install button in address bar
2. Or use menu → "Install EduRural STEM"

## 🎯 Next Steps

1. **Test all features** - Use checklists above
2. **Customize content** - Add your lessons
3. **Connect Firebase** - Optional, for real data
4. **Deploy online** - Use Vercel/Netlify
5. **Promote to students** - Share the link
6. **Collect feedback** - Improve based on usage

## 💡 Pro Tips

- Use DevTools to inspect data in IndexedDB
- Check Service Worker registration status
- Monitor Network tab to see offline behavior
- Use Console to debug JavaScript
- Test on actual mobile device for best experience

## 📞 Help

If something doesn't work:
1. Open browser console (F12 → Console)
2. Look for red error messages
3. Check DevTools → Application for stored data
4. Verify all JS files are loaded
5. Try clearing cache and reloading

## 🎉 You're Ready!

Your PWA is ready to use. Students can:
- Learn offline
- Access from any device
- Install as app
- Sync data when online
- Track progress

**Happy learning! 📚**

---
*Version: 1.0.0 MVP*
*Last Updated: December 2025*
