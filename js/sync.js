// Data Sync Module - Handles syncing offline data with Firebase/backend

/**
 * Initialize sync system
 */
function initSync() {
    // Listen for online/offline events
    window.addEventListener('online', handleOnlineEvent);
    window.addEventListener('offline', handleOfflineEvent);

    // Initial sync if online
    if (navigator.onLine) {
        syncAllData();
    }

    // Periodic sync every 5 minutes if online
    setInterval(() => {
        if (navigator.onLine) {
            syncAllData();
        }
    }, 5 * 60 * 1000);
}

/**
 * Handle device coming online
 */
async function handleOnlineEvent() {
    console.log('Device is online');
    updateStatusIndicator();
    showSyncNotification('Syncing data...');
    await syncAllData();
}

/**
 * Handle device going offline
 */
function handleOfflineEvent() {
    console.log('Device is offline');
    updateStatusIndicator();
    showSyncNotification('You are offline. Changes will sync when online.', 'warning');
}

/**
 * Sync all offline data
 */
async function syncAllData() {
    try {
        console.log('Starting data sync...');

        // Sync quiz scores
        await syncQuizScores();

        // Sync lesson progress
        await syncLessonProgress();

        // Sync user progress
        await syncUserProgress();

        showSyncNotification('✓ Data synced successfully', 'success');
        console.log('Data sync completed');
    } catch (error) {
        console.error('Sync error:', error);
        showSyncNotification('Failed to sync data', 'error');
    }
}

/**
 * Sync unsynced quiz scores
 */
async function syncQuizScores() {
    try {
        const unsyncedScores = await getUnsyncedScores();

        if (unsyncedScores.length === 0) {
            console.log('No quiz scores to sync');
            return;
        }

        console.log('Syncing quiz scores:', unsyncedScores.length);

        // In production: Send to Firebase
        // await Promise.all(unsyncedScores.map(score => 
        //     firebase.firestore().collection('quizScores').add(score)
        // ));

        // For demo: Just mark as synced
        await Promise.all(unsyncedScores.map(score =>
            markScoreSynced(score.id)
        ));

        console.log('Quiz scores synced');
    } catch (error) {
        console.error('Quiz scores sync error:', error);
        throw error;
    }
}

/**
 * Sync lesson progress
 */
async function syncLessonProgress() {
    try {
        const lessons = await getAllLessons();
        const completedLessons = lessons.filter(l => l.completed && !l.synced);

        if (completedLessons.length === 0) {
            console.log('No lesson progress to sync');
            return;
        }

        console.log('Syncing lesson progress:', completedLessons.length);

        // In production: Send to Firebase
        // await Promise.all(completedLessons.map(lesson =>
        //     firebase.firestore().collection('lessons').doc(lesson.id).update({
        //         completed: true,
        //         completedAt: lesson.completedAt,
        //         synced: true
        //     })
        // ));

        // For demo: Just mark as synced
        const db = await openIndexedDB();
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(['lessons'], 'readwrite');
            const store = transaction.objectStore('lessons');

            completedLessons.forEach(lesson => {
                lesson.synced = true;
                store.put(lesson);
            });

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });

        console.log('Lesson progress synced');
    } catch (error) {
        console.error('Lesson progress sync error:', error);
        throw error;
    }
}

/**
 * Sync user progress
 */
async function syncUserProgress() {
    try {
        const currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) return;

        const progress = await getProgress(currentUser.uid);
        if (!progress || progress.synced) {
            console.log('No user progress to sync');
            return;
        }

        console.log('Syncing user progress');

        // In production: Send to Firebase
        // await firebase.firestore().collection('users').doc(currentUser.uid).update({
        //     progress: progress,
        //     lastSyncedAt: new Date()
        // });

        // For demo: Mark as synced
        progress.synced = true;
        progress.lastSyncedAt = new Date().toISOString();
        await updateProgress(currentUser.uid, progress);

        console.log('User progress synced');
    } catch (error) {
        console.error('User progress sync error:', error);
        throw error;
    }
}

/**
 * Show sync notification
 */
function showSyncNotification(message, type = 'info') {
    // Check if notification element exists
    let notification = document.getElementById('syncNotification');

    if (!notification) {
        notification = document.createElement('div');
        notification.id = 'syncNotification';
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1001;
            max-width: 300px;
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(notification);

        // Add animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from {
                    transform: translateX(400px);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }
            @keyframes slideOut {
                from {
                    transform: translateX(0);
                    opacity: 1;
                }
                to {
                    transform: translateX(400px);
                    opacity: 0;
                }
            }
        `;
        document.head.appendChild(style);
    }

    // Set color based on type
    const colors = {
        info: '#2196F3',
        success: '#4CAF50',
        warning: '#FF9800',
        error: '#F44336'
    };

    notification.textContent = message;
    notification.style.borderLeft = `4px solid ${colors[type] || colors.info}`;
    notification.style.color = colors[type] || colors.info;
    notification.style.display = 'block';

    // Auto hide after 3 seconds
    if (type !== 'warning') {
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                notification.style.display = 'none';
                notification.style.animation = 'slideIn 0.3s ease';
            }, 300);
        }, 3000);
    }
}

/**
 * Request background sync
 */
async function requestBackgroundSync() {
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
        try {
            const registration = await navigator.serviceWorker.ready;
            await registration.sync.register('sync-data');
            console.log('Background sync registered');
        } catch (error) {
            console.error('Background sync registration failed:', error);
        }
    }
}

/**
 * Clear offline data after confirming sync
 */
async function clearOfflineData() {
    if (!confirm('This will clear all cached data. Continue?')) {
        return;
    }

    try {
        await clearAllData();
        localStorage.clear();
        sessionStorage.clear();
        showSyncNotification('✓ Data cleared', 'success');
        window.location.href = './index.html';
    } catch (error) {
        console.error('Error clearing data:', error);
        showSyncNotification('Failed to clear data', 'error');
    }
}

/**
 * Get sync status
 */
async function getSyncStatus() {
    try {
        const unsyncedScores = await getUnsyncedScores();
        const lessons = await getAllLessons();
        const completedLessons = lessons.filter(l => l.completed && !l.synced);

        return {
            unsyncedScoresCount: unsyncedScores.length,
            unsyncedLessonsCount: completedLessons.length,
            totalUnsyncedItems: unsyncedScores.length + completedLessons.length,
            isOnline: navigator.onLine
        };
    } catch (error) {
        console.error('Error getting sync status:', error);
        return null;
    }
}

/**
 * Display sync status
 */
async function displaySyncStatus() {
    const status = await getSyncStatus();

    if (!status) {
        console.log('Could not retrieve sync status');
        return;
    }

    const message = status.isOnline
        ? `✓ Online | ${status.totalUnsyncedItems} items pending sync`
        : `⚠️ Offline | ${status.totalUnsyncedItems} items will sync when online`;

    console.log('Sync Status:', status);
    showSyncNotification(message, status.isOnline ? 'success' : 'warning');
}

/**
 * Handle Service Worker messages
 */
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (event) => {
        const { type, message } = event.data;

        switch (type) {
            case 'SYNC_START':
                showSyncNotification(message, 'info');
                break;
            case 'SYNC_COMPLETE':
                showSyncNotification(message, 'success');
                break;
            case 'SYNC_ERROR':
                showSyncNotification(message, 'error');
                break;
        }
    });
}

// Initialize sync on page load
window.addEventListener('load', () => {
    initSync();
    requestBackgroundSync();
});

// Make sync functions globally accessible
window.syncAllData = syncAllData;
window.getSyncStatus = getSyncStatus;
window.displaySyncStatus = displaySyncStatus;
window.clearOfflineData = clearOfflineData;
