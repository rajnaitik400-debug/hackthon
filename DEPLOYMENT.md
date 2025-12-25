# 🚀 Deployment Guide for EduRural STEM

## Quick Deployment Options

## 1. Deploy on Vercel (Recommended - 3 minutes)

### Easiest Method:

1. **Zip your project:**
   ```bash
   # Windows: Right-click MVP folder → Send to → Compressed folder
   # Or use: tar -czf edurural-stem.zip MVP/
   ```

2. **Go to https://vercel.com**
   - Sign up with GitHub/Google/Email
   - Click "New Project"
   - Click "Upload" tab
   - Drag and drop the MVP folder
   - Click "Deploy"
   - Done! ✅

3. **Your app is live at:**
   ```
   https://edurural-stem-<random>.vercel.app
   ```

4. **Configure Custom Domain:**
   - Go to project → Settings → Domains
   - Add your custom domain (optional)

---

## 2. Deploy on Netlify (3 minutes)

### Steps:

1. **Go to https://app.netlify.com**
2. **Click "Add new site" → "Deploy manually"**
3. **Drag the MVP folder** into the drop zone
4. **Wait for deployment** (usually 30 seconds)
5. **Your URL:** `https://<random-name>.netlify.app`

### With GitHub (Automatic updates):
1. Push code to GitHub
2. Connect repo to Netlify
3. Auto-deploy on every push

---

## 3. Deploy on Firebase Hosting

### Setup:

```bash
# Install Firebase CLI
npm install -g firebase-tools

# Login
firebase login

# Initialize in your MVP folder
cd MVP
firebase init hosting

# When asked:
# - Public directory: . (current)
# - Single-page app: Yes
# - Overwrite index.html: No

# Deploy
firebase deploy
```

Your app will be at: `https://<project-id>.firebaseapp.com`

---

## 4. Deploy on GitHub Pages (Free!)

### Steps:

1. **Create GitHub repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/username/edurural-stem.git
   git push -u origin main
   ```

2. **Enable Pages:**
   - Go to repo → Settings → Pages
   - Source: Main branch
   - Save

3. **Your app at:** `https://username.github.io/edurural-stem`

---

## 5. Deploy on Your Server (Apache/Nginx)

### Using cPanel:
1. Zip MVP folder
2. Upload to public_html via File Manager
3. Extract zip
4. Visit: `https://yourdomain.com/MVP`

### Using SSH:
```bash
# Connect to server
ssh user@yourdomain.com

# Navigate to web directory
cd public_html

# Upload files (use SCP or git clone)
git clone https://github.com/username/edurural-stem.git

# Make sure .htaccess for routing
# (already included for SPA)
```

---

## Production Checklist

- [ ] Update app name in `public/manifest.json`
- [ ] Change colors if needed in `css/style.css`
- [ ] Update Firebase credentials if using real backend
- [ ] Add real lesson content to `data/lessons.json`
- [ ] Add real quiz questions to `data/quiz.json`
- [ ] Test offline mode thoroughly
- [ ] Test on real mobile devices
- [ ] Set up HTTPS (required for PWA - all platforms do this)
- [ ] Test installation on mobile
- [ ] Monitor performance (Lighthouse)

---

## Performance Optimization

### Lighthouse Score Check:

1. Deploy to Vercel/Netlify
2. Open in Chrome
3. Open DevTools (F12)
4. Go to Lighthouse tab
5. Run audit
6. Fix red items

### Performance Tips:

```css
/* Already optimized, but if you add:*/
/* - Compress images */
/* - Minimize CSS/JS */
/* - Use lazy loading */
/* - Cache bust on updates */
```

---

## Enable HTTPS

### On Vercel: Automatic ✅
### On Netlify: Automatic ✅
### On Firebase: Automatic ✅
### On Custom Server:
- Use Let's Encrypt (free)
- Or buy SSL certificate
- Configure in server settings

---

## Setup Email (Optional)

If you want to send notifications to students:

### Using Firebase:
```javascript
// In firebase.js, add:
const messaging = firebase.messaging();
messaging.onMessage(message => {
    console.log('New notification:', message);
});
```

### Using SendGrid/MailChimp:
- Get API key
- Add email logic to backend
- Send on quiz completion

---

## Environment Variables

### For Production Firebase:
Create `.env` file:
```
REACT_APP_FIREBASE_API_KEY=xxx
REACT_APP_FIREBASE_PROJECT_ID=xxx
```

(Or add to `firebase.js` directly for this MVP)

---

## Monitoring & Analytics

### Add Google Analytics (Optional):

Add to `index.html` in `<head>`:
```html
<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=GA_MEASUREMENT_ID"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'GA_MEASUREMENT_ID');
</script>
```

Replace `GA_MEASUREMENT_ID` with your ID from Google Analytics.

---

## Debugging Production Issues

### Check Service Worker:
```javascript
// Add to console
navigator.serviceWorker.getRegistrations().then(regs => console.log(regs));
```

### Monitor Errors:
```javascript
// Add to js/firebase.js
window.addEventListener('error', (e) => {
    console.error('Error:', e.message);
    // Send to backend
});
```

### Check Performance:
```javascript
// In console:
performance.getEntriesByType('navigation')[0].loadEventEnd -
performance.getEntriesByType('navigation')[0].fetchStart
```

---

## Update Deployment

### On Vercel:
Push to GitHub → Auto-deploys

### On Netlify:
Push to GitHub → Auto-deploys

### On Firebase:
```bash
firebase deploy
```

### On Server:
```bash
git push origin main
# SSH into server
git pull
```

---

## Domain Setup (Custom Domain)

### On Vercel:
1. Project Settings → Domains
2. Add domain
3. Follow DNS instructions from Vercel
4. Done! (SSL automatic)

### On Netlify:
1. Settings → Domain Management
2. Add domain
3. Follow DNS instructions
4. Done!

### On Custom Server:
1. Update DNS A record to server IP
2. Wait 24-48 hours for propagation
3. Configure SSL certificate
4. Done!

---

## Backup & Recovery

### GitHub Backup:
```bash
git push origin main  # Always push code
```

### Firebase Backup:
- Firebase Console → Storage → Backup
- Enable backups for Firestore

### Database Backup:
Regular exports of user data (monthly)

---

## Support & Help

**Deployment Issues?**
- Check platform documentation
- Look at deployment logs
- Search for error message
- Check DevTools console

**Performance Issues?**
- Run Lighthouse audit
- Check Network tab
- Check Service Worker caching
- Optimize images

**User Issues?**
- Check browser console
- Verify offline mode works
- Check IndexedDB data
- Clear cache and reload

---

## Cost Estimation

| Platform | Cost | Notes |
|----------|------|-------|
| Vercel | Free | Includes 100GB bandwidth/month |
| Netlify | Free | Includes 100GB bandwidth/month |
| Firebase | Free tier | Pay per usage after |
| GitHub Pages | Free | Static hosting only |
| Custom Server | $5+/month | Full control |

---

## Recommended Setup

For best experience:
1. **Hosting:** Vercel or Netlify (free, fast)
2. **Database:** Firebase (optional, free tier)
3. **Domain:** Custom domain with Vercel
4. **SSL:** Automatic on all platforms
5. **Analytics:** Google Analytics (free)
6. **Backups:** GitHub (free, auto)

---

## Example: Deploy to Vercel in 5 Steps

```bash
# 1. Create GitHub account if needed

# 2. Create GitHub repo
git init
git add .
git commit -m "Initial commit"
git push origin main

# 3. Go to https://vercel.com
# Sign up with GitHub

# 4. Click "New Project" → Select repo → Deploy

# 5. Your app is live! ✅
```

---

**You're ready to go live! 🚀**

For questions, check the platform's documentation or ask in their support community.

Last Updated: December 2025
