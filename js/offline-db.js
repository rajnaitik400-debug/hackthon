// IndexedDB Offline Storage Management

const DB_NAME = 'EduRuralDB';
const DB_VERSION = 1;

// Store names
const STORES = {
    users: 'users',
    lessons: 'lessons',
    quiz: 'quiz',
    progress: 'progress',
    quizScores: 'quizScores',
    cache: 'cache'
};

let indexedDB_instance = null;

/**
 * Initialize IndexedDB database
 */
async function openIndexedDB() {
    return new Promise((resolve, reject) => {
        if (indexedDB_instance) {
            resolve(indexedDB_instance);
            return;
        }

        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onerror = () => {
            console.error('IndexedDB error:', request.error);
            reject(request.error);
        };

        request.onsuccess = () => {
            indexedDB_instance = request.result;
            resolve(indexedDB_instance);
        };

        request.onupgradeneeded = (event) => {
            const db = event.target.result;

            // Users store
            if (!db.objectStoreNames.contains(STORES.users)) {
                const userStore = db.createObjectStore(STORES.users, { keyPath: 'uid' });
                userStore.createIndex('email', 'email', { unique: true });
                userStore.createIndex('role', 'role', { unique: false });
            }

            // Lessons store
            if (!db.objectStoreNames.contains(STORES.lessons)) {
                const lessonStore = db.createObjectStore(STORES.lessons, { keyPath: 'id' });
                lessonStore.createIndex('subject', 'subject', { unique: false });
                lessonStore.createIndex('completed', 'completed', { unique: false });
            }

            // Quiz store
            if (!db.objectStoreNames.contains(STORES.quiz)) {
                const quizStore = db.createObjectStore(STORES.quiz, { keyPath: 'id' });
                quizStore.createIndex('subject', 'subject', { unique: false });
            }

            // Progress store
            if (!db.objectStoreNames.contains(STORES.progress)) {
                const progressStore = db.createObjectStore(STORES.progress, { keyPath: 'userId' });
                progressStore.createIndex('lastUpdated', 'lastUpdated', { unique: false });
            }

            // Quiz Scores store
            if (!db.objectStoreNames.contains(STORES.quizScores)) {
                const scoresStore = db.createObjectStore(STORES.quizScores, { keyPath: 'id', autoIncrement: true });
                scoresStore.createIndex('userId', 'userId', { unique: false });
                scoresStore.createIndex('quizId', 'quizId', { unique: false });
                scoresStore.createIndex('timestamp', 'timestamp', { unique: false });
            }

            // Cache store
            if (!db.objectStoreNames.contains(STORES.cache)) {
                db.createObjectStore(STORES.cache, { keyPath: 'url' });
            }

            console.log('IndexedDB stores initialized');
        };
    });
}

/**
 * Save lesson to IndexedDB
 */
async function saveLesson(lesson) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.lessons], 'readwrite');
        const store = transaction.objectStore(STORES.lessons);
        store.put(lesson);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

/**
 * Get lesson by ID
 */
async function getLesson(lessonId) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.lessons], 'readonly');
        const store = transaction.objectStore(STORES.lessons);
        const request = store.get(lessonId);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Get all lessons by subject
 */
async function getLessonsBySubject(subject) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.lessons], 'readonly');
        const store = transaction.objectStore(STORES.lessons);
        const index = store.index('subject');
        const request = index.getAll(subject);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Get all lessons
 */
async function getAllLessons() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.lessons], 'readonly');
        const store = transaction.objectStore(STORES.lessons);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Mark lesson as completed
 */
async function markLessonComplete(lessonId, userId) {
    const lesson = await getLesson(lessonId);
    if (lesson) {
        lesson.completed = true;
        lesson.completedAt = new Date().toISOString();
        await saveLesson(lesson);
    }
    
    // Update progress
    const progress = await getProgress(userId) || { userId };
    progress.lessonsCompleted = (progress.lessonsCompleted || 0) + 1;
    progress.lastUpdated = new Date().toISOString();
    await updateProgress(userId, progress);
}

/**
 * Save quiz data
 */
async function saveQuiz(quiz) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quiz], 'readwrite');
        const store = transaction.objectStore(STORES.quiz);
        store.put(quiz);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

/**
 * Get quiz by ID
 */
async function getQuiz(quizId) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quiz], 'readonly');
        const store = transaction.objectStore(STORES.quiz);
        const request = store.get(quizId);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Get all quizzes
 */
async function getAllQuizzes() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quiz], 'readonly');
        const store = transaction.objectStore(STORES.quiz);
        const request = store.getAll();

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Save quiz score
 */
async function saveQuizScore(userId, quizId, score, answers, timeTaken) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quizScores], 'readwrite');
        const store = transaction.objectStore(STORES.quizScores);

        const scoreRecord = {
            userId,
            quizId,
            score,
            answers,
            timeTaken,
            timestamp: new Date().toISOString(),
            synced: false
        };

        const request = store.add(scoreRecord);
        request.onsuccess = () => {
            // Update progress
            const progress = getProgress(userId).then(p => {
                p = p || { userId };
                p.quizzesPassed = (p.quizzesPassed || 0) + 1;
                p.totalScore = ((p.totalScore || 0) + score) / (p.quizzesPassed + 1);
                p.lastUpdated = new Date().toISOString();
                return updateProgress(userId, p);
            });
            resolve(request.result);
        };
        request.onerror = () => reject(request.error);
    });
}

/**
 * Get quiz scores for user
 */
async function getUserQuizScores(userId) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quizScores], 'readonly');
        const store = transaction.objectStore(STORES.quizScores);
        const index = store.index('userId');
        const request = index.getAll(userId);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Get unsynced quiz scores
 */
async function getUnsyncedScores() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quizScores], 'readonly');
        const store = transaction.objectStore(STORES.quizScores);
        const request = store.getAll();

        request.onsuccess = () => {
            const unsynced = request.result.filter(score => !score.synced);
            resolve(unsynced);
        };
        request.onerror = () => reject(request.error);
    });
}

/**
 * Mark score as synced
 */
async function markScoreSynced(scoreId) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.quizScores], 'readwrite');
        const store = transaction.objectStore(STORES.quizScores);
        const request = store.get(scoreId);

        request.onsuccess = () => {
            const score = request.result;
            if (score) {
                score.synced = true;
                store.put(score);
            }
        };

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

/**
 * Get or create progress record
 */
async function getProgress(userId) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.progress], 'readonly');
        const store = transaction.objectStore(STORES.progress);
        const request = store.get(userId);

        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

/**
 * Update user progress
 */
async function updateProgress(userId, progressData) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.progress], 'readwrite');
        const store = transaction.objectStore(STORES.progress);

        const progress = {
            userId,
            ...progressData,
            lastUpdated: new Date().toISOString()
        };

        store.put(progress);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

/**
 * Cache data (for Service Worker)
 */
async function cacheData(url, data) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.cache], 'readwrite');
        const store = transaction.objectStore(STORES.cache);

        const cacheRecord = {
            url,
            data,
            timestamp: new Date().toISOString()
        };

        store.put(cacheRecord);

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

/**
 * Get cached data
 */
async function getCachedData(url) {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction([STORES.cache], 'readonly');
        const store = transaction.objectStore(STORES.cache);
        const request = store.get(url);

        request.onsuccess = () => {
            const record = request.result;
            resolve(record ? record.data : null);
        };
        request.onerror = () => reject(request.error);
    });
}

/**
 * Clear all data from IndexedDB
 */
async function clearAllData() {
    const db = await openIndexedDB();
    return new Promise((resolve, reject) => {
        const transaction = db.transaction(Object.values(STORES), 'readwrite');

        Object.values(STORES).forEach(storeName => {
            const store = transaction.objectStore(storeName);
            store.clear();
        });

        transaction.oncomplete = () => resolve(true);
        transaction.onerror = () => reject(transaction.error);
    });
}

// Initialize on page load
window.addEventListener('load', () => {
    openIndexedDB().then(() => {
        console.log('IndexedDB initialized');
    }).catch(err => {
        console.error('Failed to initialize IndexedDB:', err);
    });
});
