// Teacher Module - Handles teacher-side functionality

/**
 * Initialize teacher dashboard
 */
async function initTeacherDashboard() {
    if (!requireAuth('teacher')) return;

    currentUser = JSON.parse(localStorage.getItem('currentUser'));

    // Load statistics
    await loadTeacherStats();

    // Load students
    await loadStudentsList();

    // Load weak students
    await loadWeakStudents();

    // Setup search and filter
    setupStudentFilters();
}

/**
 * Load teacher statistics
 */
async function loadTeacherStats() {
    try {
        const db = await openIndexedDB();
        
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(['users', 'progress'], 'readonly');
            
            // Get all students
            const userStore = transaction.objectStore('users');
            const studentIndex = userStore.index('role');
            const studentsRequest = studentIndex.getAll('student');

            studentsRequest.onsuccess = async () => {
                const students = studentsRequest.result;
                document.getElementById('totalStudents').textContent = students.length;

                // Calculate average performance
                const progressStore = transaction.objectStore('progress');
                let totalScore = 0;
                let count = 0;

                students.forEach(student => {
                    const progressRequest = progressStore.get(student.uid);
                    progressRequest.onsuccess = () => {
                        const progress = progressRequest.result;
                        if (progress && progress.totalScore) {
                            totalScore += progress.totalScore;
                            count++;
                        }
                    };
                });

                // Update after all queries complete
                setTimeout(() => {
                    const avgPerformance = count > 0 ? Math.round(totalScore / count) : 0;
                    document.getElementById('avgPerformance').textContent = avgPerformance + '%';
                    document.getElementById('activeToday').textContent = students.length;
                }, 100);

                resolve(students);
            };

            studentsRequest.onerror = () => reject(studentsRequest.error);
        });
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

/**
 * Load students list
 */
async function loadStudentsList() {
    try {
        const students = await getAllStudents();
        displayStudentsList(students);
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

/**
 * Get all students
 */
async function getAllStudents() {
    try {
        const db = await openIndexedDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(['users', 'progress'], 'readonly');
            const userStore = transaction.objectStore('users');
            const index = userStore.index('role');
            const request = index.getAll('student');

            request.onsuccess = async () => {
                const students = request.result;
                
                // Enrich with progress data
                const progressStore = transaction.objectStore('progress');
                const enrichedStudents = await Promise.all(students.map(student => {
                    return new Promise((resolve) => {
                        const progressRequest = progressStore.get(student.uid);
                        progressRequest.onsuccess = () => {
                            const progress = progressRequest.result || {
                                lessonsCompleted: 0,
                                quizzesPassed: 0,
                                totalScore: 0
                            };
                            resolve({
                                ...student,
                                ...progress
                            });
                        };
                    });
                }));

                resolve(enrichedStudents);
            };

            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error('Error getting all students:', error);
        return [];
    }
}

/**
 * Display students list
 */
function displayStudentsList(students) {
    const studentsList = document.getElementById('studentsList');
    
    if (students.length === 0) {
        studentsList.innerHTML = '<p class="empty-state">No students yet</p>';
        return;
    }

    studentsList.innerHTML = students.map(student => {
        const score = student.totalScore || 0;
        const scoreColor = score >= 70 ? 'var(--success-color)' : score >= 50 ? 'var(--warning-color)' : 'var(--danger-color)';
        
        return `
            <div class="student-card">
                <div class="student-info">
                    <div class="student-name">${student.displayName || student.email.split('@')[0]}</div>
                    <div class="student-email">${student.email}</div>
                </div>
                <div class="student-score-bar">
                    <div class="student-score-label">${score}% Score</div>
                    <div class="score-bar">
                        <div class="fill" style="width: ${score}%; background: ${scoreColor};"></div>
                    </div>
                </div>
                <div class="student-badges">
                    <span class="badge" style="background: #e8f5e9; color: #2e7d32;">
                        📖 ${student.lessonsCompleted || 0}
                    </span>
                    <span class="badge" style="background: #e3f2fd; color: #1565c0;">
                        ✓ ${student.quizzesPassed || 0}
                    </span>
                </div>
            </div>
        `;
    }).join('');

    // Store for filtering
    window.allStudents = students;
}

/**
 * Load weak students (those scoring below 50%)
 */
async function loadWeakStudents() {
    try {
        const students = await getAllStudents();
        const weakStudents = students.filter(s => (s.totalScore || 0) < 50);

        const weakStudentsList = document.getElementById('weakStudentsList');

        if (weakStudents.length === 0) {
            weakStudentsList.innerHTML = '<p class="empty-state">All students are performing well! 🎉</p>';
            return;
        }

        weakStudentsList.innerHTML = weakStudents.map(student => `
            <div class="weak-student-item">
                <div class="weak-student-name">${student.displayName || student.email}</div>
                <div class="weak-student-detail">
                    Score: ${student.totalScore || 0}% | Lessons: ${student.lessonsCompleted || 0} | Quizzes: ${student.quizzesPassed || 0}
                </div>
                <p style="font-size: 0.85rem; color: var(--warning-color); margin-top: 0.5rem;">
                    ⚠️ Needs additional support and practice
                </p>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading weak students:', error);
    }
}

/**
 * Setup student search and filter
 */
function setupStudentFilters() {
    const searchBox = document.getElementById('searchBox');
    const sortFilter = document.getElementById('sortFilter');

    if (searchBox) {
        searchBox.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            filterStudents(query, sortFilter.value);
        });
    }

    if (sortFilter) {
        sortFilter.addEventListener('change', (e) => {
            const query = searchBox.value.toLowerCase();
            filterStudents(query, e.target.value);
        });
    }
}

/**
 * Filter and sort students
 */
function filterStudents(query, sortBy) {
    let filtered = window.allStudents || [];

    // Search filter
    if (query) {
        filtered = filtered.filter(s =>
            s.displayName?.toLowerCase().includes(query) ||
            s.email?.toLowerCase().includes(query)
        );
    }

    // Sort
    switch (sortBy) {
        case 'name':
            filtered.sort((a, b) =>
                (a.displayName || a.email).localeCompare(b.displayName || b.email)
            );
            break;
        case 'score':
            filtered.sort((a, b) => (a.totalScore || 0) - (b.totalScore || 0));
            break;
        case 'progress':
            filtered.sort((a, b) =>
                (b.lessonsCompleted || 0) - (a.lessonsCompleted || 0)
            );
            break;
    }

    displayStudentsList(filtered);
}

/**
 * Get student details
 */
async function getStudentDetails(studentId) {
    try {
        const db = await openIndexedDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(['users', 'progress', 'quizScores'], 'readonly');

            // Get user
            const userStore = transaction.objectStore('users');
            const userRequest = userStore.get(studentId);

            userRequest.onsuccess = () => {
                const user = userRequest.result;

                // Get progress
                const progressStore = transaction.objectStore('progress');
                const progressRequest = progressStore.get(studentId);

                progressRequest.onsuccess = () => {
                    const progress = progressRequest.result;

                    // Get quiz scores
                    const scoresStore = transaction.objectStore('quizScores');
                    const scoresIndex = scoresStore.index('userId');
                    const scoresRequest = scoresIndex.getAll(studentId);

                    scoresRequest.onsuccess = () => {
                        resolve({
                            user,
                            progress,
                            scores: scoresRequest.result
                        });
                    };
                };
            };

            userRequest.onerror = () => reject(userRequest.error);
        });
    } catch (error) {
        console.error('Error getting student details:', error);
        return null;
    }
}

/**
 * Export student data
 */
async function exportStudentData() {
    try {
        const students = await getAllStudents();
        
        const csv = [
            ['Name', 'Email', 'Score', 'Lessons Completed', 'Quizzes Passed', 'Status'],
            ...students.map(s => [
                s.displayName || s.email,
                s.email,
                s.totalScore || 0,
                s.lessonsCompleted || 0,
                s.quizzesPassed || 0,
                (s.totalScore || 0) < 50 ? 'Needs Help' : 'Good'
            ])
        ].map(row => row.join(',')).join('\n');

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'student_data.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error('Error exporting data:', error);
        alert('Failed to export data');
    }
}

/**
 * Generate attendance report
 */
async function generateReport() {
    try {
        const students = await getAllStudents();
        const totalStudents = students.length;
        const avgScore = students.length > 0
            ? Math.round(students.reduce((sum, s) => sum + (s.totalScore || 0), 0) / totalStudents)
            : 0;
        const weakStudents = students.filter(s => (s.totalScore || 0) < 50).length;

        const report = {
            generatedAt: new Date().toISOString(),
            totalStudents,
            averageScore: avgScore,
            weakStudentsCount: weakStudents,
            topPerformers: students
                .sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
                .slice(0, 5)
                .map(s => ({
                    name: s.displayName || s.email,
                    score: s.totalScore
                }))
        };

        console.log('Class Report:', report);
        alert('Report generated! Check console for details.');
        return report;
    } catch (error) {
        console.error('Error generating report:', error);
    }
}

// Initialize on page load
window.addEventListener('load', () => {
    if (window.location.pathname.includes('teacher-dashboard')) {
        initTeacherDashboard();
    }
});

// Make functions globally accessible
window.exportStudentData = exportStudentData;
window.generateReport = generateReport;
