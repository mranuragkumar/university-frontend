// API Base URL - Update this with your deployed backend URL
const API_BASE_URL = 'http://localhost:3000/api';
// Pipedream Webhook URL - Update this with your Pipedream webhook URL
const PIPEDREAM_WEBHOOK_URL = 'https://your-pipedream-webhook-url.m.pipedream.net';

const UNIVERSITY_ID = '2';

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    loadUniversityData();
    setupForm();
    setupMobileMenu();
});

// Load university data
async function loadUniversityData() {
    try {
        const response = await fetch(`${API_BASE_URL}/university/${UNIVERSITY_ID}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Load overview
        document.getElementById('overview-text').textContent = data.overview;
        
        // Load courses
        loadCourses(data.courses);
        
        // Load placements
        loadPlacements(data.placements);
        
        // Load facilities
        loadFacilities(data.facilities);
        
        // Populate course dropdowns
        populateCourseDropdowns(data.courses);
    } catch (error) {
        console.error('Error loading university data:', error);
        document.getElementById('overview-text').textContent = 'Error loading data. Please refresh the page.';
    }
}

// Load courses
function loadCourses(courses) {
    const grid = document.getElementById('courses-grid');
    grid.innerHTML = courses.map(course => `
        <div class="course-card">
            <h3>${course.name}</h3>
            <p>Duration: ${course.duration}</p>
        </div>
    `).join('');
}

// Load placements
function loadPlacements(placements) {
    const content = document.getElementById('placements-content');
    content.innerHTML = `
        <div class="placement-stats">
            <div class="stat-card">
                <h3>${placements.averagePackage}</h3>
                <p>Average Package</p>
            </div>
            <div class="stat-card">
                <h3>${placements.highestPackage}</h3>
                <p>Highest Package</p>
            </div>
            <div class="stat-card">
                <h3>${placements.placementRate}</h3>
                <p>Placement Rate</p>
            </div>
        </div>
        <div class="recruiters">
            <h3>Top Recruiters</h3>
            <div class="recruiters-list">
                ${placements.topRecruiters.map(recruiter => `
                    <span class="recruiter-tag">${recruiter}</span>
                `).join('')}
            </div>
        </div>
    `;
}

// Load facilities
function loadFacilities(facilities) {
    const grid = document.getElementById('facilities-grid');
    grid.innerHTML = facilities.map(facility => `
        <div class="facility-item">
            <span>${facility}</span>
        </div>
    `).join('');
}

// Populate course dropdowns
function populateCourseDropdowns(courses) {
    const formCourse = document.getElementById('course');
    const modalCourse = document.getElementById('modalCourse');
    
    courses.forEach(course => {
        const option1 = new Option(course.name, course.id);
        const option2 = new Option(course.name, course.id);
        formCourse.add(option1);
        modalCourse.add(option2);
    });
}

// Setup form
function setupForm() {
    const form = document.getElementById('leadForm');
    form.addEventListener('submit', handleFormSubmit);
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const data = {
        fullName: formData.get('fullName'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        state: formData.get('state'),
        course: formData.get('course'),
        intakeYear: formData.get('intakeYear'),
        consent: formData.get('consent') === 'on',
        university: 'Global Excellence University',
        universityId: UNIVERSITY_ID,
        timestamp: new Date().toISOString()
    };
    
    // Validate phone number
    if (!/^[0-9]{10}$/.test(data.phone)) {
        showFormMessage('Please enter a valid 10-digit phone number', 'error');
        return;
    }
    
    // Validate email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
        showFormMessage('Please enter a valid email address', 'error');
        return;
    }
    
    const messageEl = document.getElementById('form-message');
    messageEl.style.display = 'none';
    
    try {
        const response = await fetch(PIPEDREAM_WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        if (response.ok) {
            showFormMessage('Thank you! Your form has been submitted successfully. We will contact you soon.', 'success');
            form.reset();
        } else {
            throw new Error('Submission failed');
        }
    } catch (error) {
        console.error('Error submitting form:', error);
        showFormMessage('There was an error submitting your form. Please try again later.', 'error');
    }
}

// Show form message
function showFormMessage(message, type) {
    const messageEl = document.getElementById('form-message');
    messageEl.textContent = message;
    messageEl.className = `form-message ${type}`;
    messageEl.style.display = 'block';
    
    // Scroll to message
    messageEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Modal functions
function openFeesModal() {
    const modal = document.getElementById('feesModal');
    modal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

function closeFeesModal() {
    const modal = document.getElementById('feesModal');
    modal.style.display = 'none';
    document.body.style.overflow = 'auto';
    document.getElementById('fees-result').innerHTML = '';
    document.getElementById('modalCourse').value = '';
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('feesModal');
    if (event.target === modal) {
        closeFeesModal();
    }
}

// Fetch fees
async function fetchFees() {
    const courseId = document.getElementById('modalCourse').value;
    const resultEl = document.getElementById('fees-result');
    
    if (!courseId) {
        resultEl.innerHTML = '';
        return;
    }
    
    resultEl.innerHTML = '<p>Loading...</p>';
    
    try {
        const response = await fetch(`${API_BASE_URL}/university/${UNIVERSITY_ID}/fees?course=${courseId}`);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.min && data.max) {
            resultEl.innerHTML = `
                <h3>Fee Range</h3>
                <p>₹${data.min.toLocaleString('en-IN')} – ₹${data.max.toLocaleString('en-IN')} per year</p>
            `;
        } else {
            resultEl.innerHTML = '<p>Fee information not available for this course.</p>';
        }
    } catch (error) {
        console.error('Error fetching fees:', error);
        resultEl.innerHTML = '<p>Error loading fee information. Please try again.</p>';
    }
}

// Download brochure
function downloadBrochure() {
    alert('Brochure download will be available soon. Please contact us for more information.');
}

// Mobile menu
function setupMobileMenu() {
    const toggle = document.getElementById('mobileMenuToggle');
    const nav = document.querySelector('.nav');
    
    if (toggle) {
        toggle.addEventListener('click', () => {
            nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
            nav.style.flexDirection = 'column';
            nav.style.position = 'absolute';
            nav.style.top = '100%';
            nav.style.left = '0';
            nav.style.right = '0';
            nav.style.background = 'white';
            nav.style.padding = '1rem';
            nav.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
        });
    }
}

