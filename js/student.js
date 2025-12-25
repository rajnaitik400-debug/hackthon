// Student Module - Handles student-side functionality

let currentUser = null;

/**
 * Initialize student dashboard
 */
async function initStudentDashboard() {
    try {
        if (!requireAuth('student')) return;

        currentUser = JSON.parse(localStorage.getItem('currentUser'));
        if (!currentUser) {
            throw new Error('User not found');
        }
        
        // Update student name
        const studentNameEl = document.getElementById('studentName');
        if (studentNameEl) {
            studentNameEl.textContent = currentUser.displayName || currentUser.email;
        }

        // Load student statistics
        await loadStudentStats();

        // Load subjects
        await loadSubjects();

        // Load recent activity
        await loadRecentActivity();
    } catch (error) {
        console.error('Error initializing dashboard:', error);
        alert('Error loading dashboard. Please try again.');
    }
}

/**
 * Load student statistics
 */
async function loadStudentStats() {
    try {
        if (!currentUser || !currentUser.uid) {
            console.warn('No user ID available for stats');
            const lessonsEl = document.getElementById('lessonsCompleted');
            const quizzesEl = document.getElementById('quizzesPassed');
            const scoreEl = document.getElementById('totalScore');
            
            if (lessonsEl) lessonsEl.textContent = '0';
            if (quizzesEl) quizzesEl.textContent = '0';
            if (scoreEl) scoreEl.textContent = '0%';
            return;
        }
        
        const progress = await getProgress(currentUser.uid);
        
        const lessonsEl = document.getElementById('lessonsCompleted');
        const quizzesEl = document.getElementById('quizzesPassed');
        const scoreEl = document.getElementById('totalScore');
        
        if (progress) {
            if (lessonsEl) lessonsEl.textContent = progress.lessonsCompleted || 0;
            if (quizzesEl) quizzesEl.textContent = progress.quizzesPassed || 0;
            if (scoreEl) scoreEl.textContent = Math.round(progress.totalScore || 0) + '%';
        } else {
            // Initialize default stats if no progress found
            if (lessonsEl) lessonsEl.textContent = '0';
            if (quizzesEl) quizzesEl.textContent = '0';
            if (scoreEl) scoreEl.textContent = '0%';
        }
    } catch (error) {
        console.error('Error loading stats:', error);
        // Set default values on error
        const lessonsEl = document.getElementById('lessonsCompleted');
        const quizzesEl = document.getElementById('quizzesPassed');
        const scoreEl = document.getElementById('totalScore');
        
        if (lessonsEl) lessonsEl.textContent = '0';
        if (quizzesEl) quizzesEl.textContent = '0';
        if (scoreEl) scoreEl.textContent = '0%';
    }
}

/**
 * Load subjects on dashboard
 */
async function loadSubjects() {
    try {
        const subjectsGrid = document.getElementById('subjectsGrid');
        if (!subjectsGrid) return;

        // Load lessons from database
        let lessons = await getAllLessons();
        
        if (!lessons || lessons.length === 0) {
            // Load from data file if IndexedDB is empty
            try {
                const response = await fetch('./data/lessons.json');
                lessons = await response.json();
                // Save to IndexedDB for offline access
                for (const lesson of lessons) {
                    await saveLesson(lesson);
                }
            } catch (err) {
                console.warn('Could not load lessons from file:', err);
                lessons = [];
            }
        }

        const subjects = {};

        lessons.forEach(lesson => {
            if (!subjects[lesson.subject]) {
                subjects[lesson.subject] = {
                    name: lesson.subject,
                    lessons: [],
                    icon: getSubjectIcon(lesson.subject)
                };
            }
            subjects[lesson.subject].lessons.push(lesson);
        });

        // Render subject cards
        if (Object.keys(subjects).length === 0) {
            subjectsGrid.innerHTML = '<p class="empty-state">No subjects available yet</p>';
            return;
        }

        subjectsGrid.innerHTML = Object.values(subjects).map(subject => `
            <div class="subject-card" onclick="goToSubject('${subject.name}')">
                <div class="icon">${subject.icon}</div>
                <h3>${subject.name}</h3>
                <p>${subject.lessons.length} lessons</p>
                <div class="progress">
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${calculateProgress(subject.lessons)}%"></div>
                    </div>
                    <small>${calculateProgress(subject.lessons)}% complete</small>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading subjects:', error);
        const subjectsGrid = document.getElementById('subjectsGrid');
        if (subjectsGrid) {
            subjectsGrid.innerHTML = '<p class="empty-state">Error loading subjects. Please refresh the page.</p>';
        }
    }
}

/**
 * Get icon for subject
 */
function getSubjectIcon(subject) {
    const icons = {
        'Math': '🔢',
        'Science': '🔬',
        'English': '📚',
        'History': '🏛️',
        'Technology': '💻'
    };
    return icons[subject] || '📖';
}

/**
 * Calculate progress percentage for lessons
 */
function calculateProgress(lessons) {
    if (lessons.length === 0) return 0;
    const completed = lessons.filter(l => l.completed).length;
    return Math.round((completed / lessons.length) * 100);
}

/**
 * Navigate to subject page
 */
function goToSubject(subjectName) {
    localStorage.setItem('selectedSubject', subjectName);
    window.location.href = './subjects.html';
}

/**
 * Load recent activity
 */
async function loadRecentActivity() {
    try {
        const activityList = document.getElementById('activityList');
        if (!activityList) return;

        if (!currentUser || !currentUser.uid) {
            activityList.innerHTML = '<p class="empty-state">No recent activity yet. Start learning!</p>';
            return;
        }

        const scores = await getUserQuizScores(currentUser.uid);
        const lessons = await getAllLessons();

        if ((!scores || scores.length === 0) && (!lessons || lessons.every(l => !l.completed))) {
            activityList.innerHTML = '<p class="empty-state">No recent activity yet. Start learning!</p>';
            return;
        }

        const activities = [];

        // Add quiz completion activities
        if (scores && scores.length > 0) {
            scores.slice(-5).forEach(score => {
                activities.push({
                    type: 'quiz',
                    text: `Quiz completed: ${score.quizId} - ${score.score}%`,
                    date: new Date(score.timestamp).toLocaleDateString()
                });
            });
        }

        // Add lesson completion activities
        if (lessons && lessons.length > 0) {
            lessons.filter(l => l.completed).slice(-5).forEach(lesson => {
                activities.push({
                    type: 'lesson',
                    text: `Lesson completed: ${lesson.title}`,
                    date: new Date(lesson.completedAt).toLocaleDateString()
                });
            });
        }

        // Sort by date (newest first)
        activities.sort((a, b) => new Date(b.date) - new Date(a.date));

        if (activities.length === 0) {
            activityList.innerHTML = '<p class="empty-state">No recent activity yet. Start learning!</p>';
            return;
        }

        activityList.innerHTML = activities.slice(0, 5).map(activity => `
            <div class="activity-item">
                <div class="activity-text">
                    <p>${activity.type === 'quiz' ? '📝' : '📖'} ${activity.text}</p>
                </div>
                <div class="activity-time">${activity.date}</div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading activity:', error);
        const activityList = document.getElementById('activityList');
        if (activityList) {
            activityList.innerHTML = '<p class="empty-state">Unable to load activity</p>';
        }
    }
}

/**
 * Initialize subjects page
 */
async function initSubjectsPage() {
    if (!requireAuth('student')) return;

    const subjectName = localStorage.getItem('selectedSubject');
    if (!subjectName) {
        window.location.href = './student-dashboard.html';
        return;
    }

    try {
        const lessons = await getLessonsBySubject(subjectName);
        const subjectsList = document.getElementById('subjectsList');

        if (lessons.length === 0) {
            subjectsList.innerHTML = '<p class="empty-state">No lessons available yet</p>';
            return;
        }

        subjectsList.innerHTML = lessons.map(lesson => `
            <div class="subject-card" onclick="openLesson('${lesson.id}')">
                <div class="icon">${getSubjectIcon(subjectName)}</div>
                <h3>${lesson.title}</h3>
                <p>${lesson.description}</p>
                <small>${lesson.duration}</small>
                ${lesson.completed ? '<p style="color: var(--success-color); margin-top: 0.5rem;">✓ Completed</p>' : ''}
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading lessons:', error);
    }
}

/**
 * Open lesson page
 */
function openLesson(lessonId) {
    localStorage.setItem('selectedLesson', lessonId);
    window.location.href = './lesson.html';
}

/**
 * Initialize lesson page
 */
async function initLessonPage() {
    if (!requireAuth('student')) return;

    const lessonId = localStorage.getItem('selectedLesson');
    if (!lessonId) {
        window.location.href = './subjects.html';
        return;
    }

    try {
        const lesson = await getLesson(lessonId);
        if (!lesson) {
            alert('Lesson not found');
            return;
        }

        // Update page content
        document.getElementById('lessonTitle').textContent = lesson.title;
        document.getElementById('lessonHeading').textContent = lesson.title;
        document.getElementById('lessonSubject').textContent = lesson.subject + ' • ' + lesson.duration;
        document.getElementById('lessonContent').innerHTML = lesson.content;

        // Setup mark complete button
        const markCompleteBtn = document.getElementById('markCompleteBtn');
        const startQuizBtn = document.getElementById('startQuizBtn');

        if (lesson.completed) {
            markCompleteBtn.textContent = '✓ Already Completed';
            markCompleteBtn.disabled = true;
            startQuizBtn.style.display = 'inline-block';
        } else {
            markCompleteBtn.addEventListener('click', async () => {
                await markLessonComplete(lessonId, currentUser.uid);
                document.getElementById('completionMessage').style.display = 'block';
                markCompleteBtn.textContent = '✓ Marked Complete';
                markCompleteBtn.disabled = true;
                startQuizBtn.style.display = 'inline-block';
                
                setTimeout(() => {
                    startQuizBtn.style.display = 'inline-block';
                }, 1000);
            });
        }

        // Setup start quiz button
        if (startQuizBtn) {
            startQuizBtn.addEventListener('click', () => {
                localStorage.setItem('selectedQuizLessonId', lessonId);
                window.location.href = './quiz.html';
            });
        }
    } catch (error) {
        console.error('Error loading lesson:', error);
    }
}

/**
 * Initialize quiz page
 */
async function initQuizPage() {
    if (!requireAuth('student')) return;

    const lessonId = localStorage.getItem('selectedQuizLessonId');
    
    try {
        // Load all quizzes and find matching one
        const allQuizzes = await getAllQuizzes();
        const quiz = allQuizzes.find(q => q.lessonId === lessonId);

        if (!quiz) {
            alert('Quiz not found for this lesson');
            window.location.href = './subjects.html';
            return;
        }

        // Initialize quiz state
        const quizState = {
            quizId: quiz.id,
            currentQuestion: 0,
            answers: [],
            startTime: Date.now(),
            completed: false,
            questions: quiz.questions
        };

        localStorage.setItem('quizState', JSON.stringify(quizState));

        // Display first question
        displayQuestion(quizState);
    } catch (error) {
        console.error('Error loading quiz:', error);
    }
}

/**
 * Display quiz question
 */
function displayQuestion(quizState) {
    const { currentQuestion, questions } = quizState;
    const question = questions[currentQuestion];

    // Update progress bar
    const progress = ((currentQuestion + 1) / questions.length) * 100;
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressText').textContent = `Question ${currentQuestion + 1} of ${questions.length}`;

    // Display question
    document.getElementById('questionNumber').textContent = `Question ${currentQuestion + 1}`;
    document.getElementById('questionText').textContent = question.question;

    // Display options
    const optionsList = document.getElementById('optionsList');
    optionsList.innerHTML = question.options.map((option, index) => `
        <button class="option-btn" data-index="${index}" onclick="selectOption(${index})">
            ${option}
        </button>
    `).join('');

    // Setup navigation buttons
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');

    if (currentQuestion > 0) {
        prevBtn.style.display = 'block';
        prevBtn.onclick = () => previousQuestion(quizState);
    } else {
        prevBtn.style.display = 'none';
    }

    if (currentQuestion === questions.length - 1) {
        nextBtn.textContent = 'Submit Quiz';
    } else {
        nextBtn.textContent = 'Next →';
    }

    nextBtn.onclick = () => nextQuestion(quizState);

    // Restore previous answer if exists
    const savedAnswer = quizState.answers[currentQuestion];
    if (savedAnswer !== undefined) {
        const buttons = document.querySelectorAll('.option-btn');
        buttons[savedAnswer].classList.add('selected');
    }
}

/**
 * Select quiz option
 */
function selectOption(index) {
    const quizState = JSON.parse(localStorage.getItem('quizState'));
    quizState.answers[quizState.currentQuestion] = index;
    localStorage.setItem('quizState', JSON.stringify(quizState));

    // Visual feedback
    const buttons = document.querySelectorAll('.option-btn');
    buttons.forEach(btn => btn.classList.remove('selected'));
    buttons[index].classList.add('selected');
}

/**
 * Next question
 */
async function nextQuestion(quizState) {
    if (quizState.answers[quizState.currentQuestion] === undefined) {
        alert('Please select an answer');
        return;
    }

    if (quizState.currentQuestion < quizState.questions.length - 1) {
        quizState.currentQuestion++;
        localStorage.setItem('quizState', JSON.stringify(quizState));
        displayQuestion(quizState);
    } else {
        // Submit quiz
        await submitQuiz(quizState);
    }
}

/**
 * Previous question
 */
function previousQuestion(quizState) {
    if (quizState.currentQuestion > 0) {
        quizState.currentQuestion--;
        localStorage.setItem('quizState', JSON.stringify(quizState));
        displayQuestion(quizState);
    }
}

/**
 * Submit quiz
 */
async function submitQuiz(quizState) {
    try {
        // Calculate score
        let correctCount = 0;
        quizState.questions.forEach((question, index) => {
            if (quizState.answers[index] === question.correctAnswer) {
                correctCount++;
            }
        });

        const score = Math.round((correctCount / quizState.questions.length) * 100);
        const timeTaken = Math.round((Date.now() - quizState.startTime) / 1000);

        // Save score to IndexedDB
        await saveQuizScore(
            currentUser.uid,
            quizState.quizId,
            score,
            quizState.answers,
            timeTaken
        );

        // Display results
        displayQuizResults(score, correctCount, timeTaken, quizState.questions.length);
    } catch (error) {
        console.error('Error submitting quiz:', error);
        alert('Error saving quiz score: ' + error.message);
    }
}

/**
 * Display quiz results
 */
function displayQuizResults(score, correctCount, timeTaken, totalQuestions) {
    // Hide question card
    document.getElementById('questionCard').style.display = 'none';

    // Show results
    const resultsScreen = document.getElementById('resultsScreen');
    resultsScreen.style.display = 'block';

    document.getElementById('scoreValue').textContent = score + '%';
    document.getElementById('correctCount').textContent = correctCount;
    document.getElementById('timeTaken').textContent = formatTime(timeTaken);

    // Setup retry button
    document.getElementById('retryBtn').addEventListener('click', () => {
        localStorage.removeItem('quizState');
        location.reload();
    });
}

/**
 * Format time in seconds to readable format
 */
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (minutes > 0) {
        return `${minutes}m ${secs}s`;
    }
    return `${secs}s`;
}

// Initialize based on current page
window.addEventListener('load', () => {
    const path = window.location.pathname;

    if (path.includes('student-dashboard')) {
        initStudentDashboard();
    } else if (path.includes('subjects')) {
        initSubjectsPage();
    } else if (path.includes('lesson')) {
        initLessonPage();
    } else if (path.includes('quiz')) {
        initQuizPage();
    }
});
