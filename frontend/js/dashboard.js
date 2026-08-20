// frontend/js/dashboard.js
// NO GLOBAL VARIABLES - Zero Chance of Clash!

async function loadDashboard(dateStr) {
    if (!dateStr) dateStr = new Date().toISOString().split('T')[0];

    const missingTbody = document.getElementById('missing-interns-table');
    const submittedTbody = document.getElementById('submitted-interns-table');
    
    // 1. Loading Message Dikhana
    if (missingTbody) missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-primary py-3"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading missing records...</td></tr>';
    if (submittedTbody) submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-primary py-3"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading submitted records...</td></tr>';

    try {
        // 2. Calling the Backend Summary API
        const response = await fetch(`${API_BASE_URL}/dashboard/summary?date=${dateStr}`);
        if (!response.ok) throw new Error("Failed to load dashboard data");
        
        const summary = await response.json();

        // 3. Update Top Cards
        const dashTotal = document.getElementById('dash-total');
        const dashSubmitted = document.getElementById('dash-submitted');
        const dashMissing = document.getElementById('dash-missing');
        const dashAvg = document.getElementById('dash-avg');

        if (dashTotal) dashTotal.innerText = summary.total_active || 0;
        if (dashSubmitted) dashSubmitted.innerText = summary.submitted_today || 0;
        if (dashMissing) dashMissing.innerText = summary.missing_today || 0;
        if (dashAvg) dashAvg.innerText = `${summary.average_progress || 0}%`;

        // 4. Missing Interns Table (FIXED LOGIC)
        if (missingTbody) {
            missingTbody.innerHTML = '';
            if (summary.total_active === 0) {
                missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3"><i class="fa-solid fa-user-xmark me-2"></i>No active candidates registered yet.</td></tr>';
            } else if (!summary.missing_candidates || summary.missing_candidates.length === 0) {
                missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-success fw-bold py-3"><i class="fa-solid fa-check-circle me-2"></i>All active interns submitted today!</td></tr>';
            } else {
                summary.missing_candidates.forEach(cand => {
                    missingTbody.innerHTML += `
                        <tr>
                            <td class="fw-bold text-secondary">#${cand.id}</td>
                            <td class="fw-bold">${cand.full_name}</td>
                            <td><span class="badge bg-danger bg-opacity-10 text-danger border border-danger">${cand.training_track}</span></td>
                        </tr>
                    `;
                });
            }
        }

        // 5. Submitted Candidates Table (FIXED LOGIC)
        if (submittedTbody) {
            submittedTbody.innerHTML = '';
            if (summary.total_active === 0) {
                submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3"><i class="fa-solid fa-user-xmark me-2"></i>No active candidates registered yet.</td></tr>';
            } else if (!summary.submitted_statuses || summary.submitted_statuses.length === 0) {
                submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">No submissions yet for today.</td></tr>';
            } else {
                const sortedStatuses = summary.submitted_statuses.sort((a, b) => b.completion_percentage - a.completion_percentage);
                
                sortedStatuses.forEach(stat => {
                    let pColor = stat.completion_percentage >= 80 ? 'bg-success' : stat.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
                    let shortWork = stat.work_completed.length > 35 ? stat.work_completed.substring(0, 35) + '...' : stat.work_completed;
                    
                    submittedTbody.innerHTML += `
                        <tr>
                            <td class="fw-bold small">${stat.candidate_name}<br><span class="text-muted" style="font-size:10px;">${stat.track}</span></td>
                            <td class="small text-muted">${shortWork}</td>
                            <td>
                                <div class="d-flex align-items-center">
                                    <span class="me-2 small fw-bold">${stat.completion_percentage}%</span>
                                    <div class="progress flex-grow-1" style="height: 5px;">
                                        <div class="progress-bar ${pColor}" style="width: ${stat.completion_percentage}%"></div>
                                    </div>
                                </div>
                            </td>
                        </tr>
                    `;
                });
            }
        }

    } catch (error) {
        console.error("Dashboard Load Error:", error);
        if (missingTbody) missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-danger py-3">Failed to load data. API might be offline.</td></tr>';
        if (submittedTbody) submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-danger py-3">Failed to load data.</td></tr>';
    }
}

document.addEventListener("DOMContentLoaded", () => {
    // Local variable banaya hai, ab yeh kisi file se clash nahi karega
    const dashboardDate = new Date().toISOString().split('T')[0];
    loadDashboard(dashboardDate);
    loadWeeklyChart();
});
let myChart = null;

async function loadWeeklyChart() {
    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/weekly-progress`);
        if (!response.ok) throw new Error("Failed to load chart data");
        
        const data = await response.json();
        const labels = data.map(item => item.date);
        const values = data.map(item => item.average_progress);

        const ctx = document.getElementById('weeklyProgressChart').getContext('2d');
        
        // Agar pehle se chart bana hai toh usay destroy kar ke naya banayein
        if (myChart) {
            myChart.destroy();
        }

        myChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Average Progress (%)',
                    data: values,
                    borderColor: '#4e73df',
                    backgroundColor: 'rgba(78, 115, 223, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.3, // Curve line ke liye
                    pointBackgroundColor: '#4e73df',
                    pointRadius: 5
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 100,
                        ticks: {
                            callback: function(value) { return value + '%'; }
                        }
                    }
                }
            }
        });
    } catch (error) {
        console.error("Chart Load Error:", error);
    }
}