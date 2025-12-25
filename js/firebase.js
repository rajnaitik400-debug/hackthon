// Firebase Configuration
// Replace with your own Firebase project credentials

const firebaseConfig = {
    apiKey: "AIzaSyDemo1234567890demo1234567890demo12",
    authDomain: "edurural-stem.firebaseapp.com",
    projectId: "edurural-stem",
    storageBucket: "edurural-stem.appspot.com",
    messagingSenderId: "123456789012",
    appId: "1:123456789012:web:abcdef1234567890abcdef",
    measurementId: "G-ABCDEFGHIJ"
};

// This is a placeholder. For production:
// 1. Create a Firebase project at firebase.google.com
// 2. Get your config from Firebase Console > Project Settings
// 3. Replace these values
// 4. Never commit real credentials to version control

// Initialize Firebase (will be called by auth.js)
let db = null;
let auth = null;

async function initializeFirebase() {
    try {
        // Firebase would normally be loaded from CDN:
        // <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js"></script>
        // <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js"></script>
        // <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js"></script>
        
        console.log('Firebase initialization requires CDN script tags in HTML');
        console.log('Add these to your HTML <head>:');
        console.log(`
        <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-app.js"></script>
        <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js"></script>
        <script src="https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js"></script>
        `);
        
        // For demo purposes without Firebase SDK:
        // Initialize local-only mode
        console.log('Running in offline-first demo mode');
        return true;
    } catch (error) {
        console.error('Firebase initialization error:', error);
        return false;
    }
}

// Mock functions for demo (replace with real Firebase calls in production)
async function signUpUser(email, password, role) {
    try {
        // In production: const result = await auth.createUserWithEmailAndPassword(email, password);
        // Save role to Firestore
        
        const user = {
            uid: 'demo_' + Date.now(),
            email: email,
            role: role,
            displayName: email.split('@')[0],
            createdAt: new Date().toISOString()
        };
        
        // Save to IndexedDB
        await saveUserToIndexedDB(user);
        
        console.log('User created (demo):', user);
        return user;
    } catch (error) {
        console.error('Sign up error:', error);
        throw error;
    }
}

async function loginUser(email, password) {
    try {
        // In production: const result = await auth.signInWithEmailAndPassword(email, password);
        
        const user = {
            uid: 'demo_user_' + email.replace(/[^a-z0-9]/g, '_'),
            email: email,
            role: email.includes('teacher') ? 'teacher' : 'student',
            displayName: email.split('@')[0]
        };
        
        // For demo: accept demo credentials
        if (email === 'demo@student.com' && password === 'demo123') {
            user.role = 'student';
        } else if (email === 'demo@teacher.com' && password === 'demo123') {
            user.role = 'teacher';
        }
        
        localStorage.setItem('currentUser', JSON.stringify(user));
        await saveUserToIndexedDB(user);
        
        console.log('User logged in:', user);
        return user;
    } catch (error) {
        console.error('Login error:', error);
        throw error;
    }
}

async function logoutUser() {
    try {
        // In production: await auth.signOut();
        localStorage.removeItem('currentUser');
        return true;
    } catch (error) {
        console.error('Logout error:', error);
        throw error;
    }
}

async function getCurrentUser() {
    try {
        const userJSON = localStorage.getItem('currentUser');
        if (userJSON) {
            return JSON.parse(userJSON);
        }
        // In production: return auth.currentUser;
        return null;
    } catch (error) {
        console.error('Get current user error:', error);
        return null;
    }
}

async function getStudentList() {
    try {
        // In production: 
        // const querySnapshot = await db.collection('users').where('role', '==', 'student').get();
        // return querySnapshot.docs.map(doc => doc.data());
        
        const students = await getStudentsFromIndexedDB();
        return students;
    } catch (error) {
        console.error('Get student list error:', error);
        return [];
    }
}

async function updateUserProgress(userId, progressData) {
    try {
        // In production:
        // await db.collection('users').doc(userId).update({
        //     progress: progressData,
        //     lastUpdated: new Date()
        // });
        
        await updateProgressInIndexedDB(userId, progressData);
        return true;
    } catch (error) {
        console.error('Update progress error:', error);
        throw error;
    }
}

async function saveUserToIndexedDB(user) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['users'], 'readwrite');
        const store = transaction.objectStore('users');
        store.put(user);
        
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

async function getStudentsFromIndexedDB() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['users'], 'readonly');
        const store = transaction.objectStore('users');
        const request = store.getAll();
        
        request.onsuccess = () => {
            const students = request.result.filter(u => u.role === 'student');
            resolve(students);
        };
        request.onerror = () => reject(request.error);
    });
}

async function updateProgressInIndexedDB(userId, progressData) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(['progress'], 'readwrite');
        const store = transaction.objectStore('progress');
        
        const progress = {
            userId: userId,
            ...progressData,
            updatedAt: new Date().toISOString()
        };
        
        store.put(progress);
        
        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

// Initialize Firebase on page load
window.addEventListener('load', initializeFirebase);
