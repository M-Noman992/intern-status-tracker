// js/dashboard.js

// Aaj ki date nikalne ke liye
const today = new Date().toISOString().split('T')[0];

async function loadDashboard(date) {
    const missingTbody = document.getElementById('missing-interns-table');
    const submittedTbody = document.getElementById('submitted-interns-table');
    
    // REQUIREMENT: Display Loading Messages
    missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-primary py-3"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading missing records...</td></tr>';
    if(submittedTbody) {
        submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-primary py-3"><i class="fa-solid fa-spinner fa-spin me-2"></i>Loading submitted records...</td></tr>';
    }

    try {
        const response = await fetch(`${API_BASE_URL}/dashboard/summary?date=${date}`);
        if (!response.ok) throw new Error("Failed to load dashboard data");
        
        const summary = await response.json();

        // Update Top Cards (Naye backend keys ke mutabiq)
        document.getElementById('dash-total').innerText = summary.total_active || 0;
        document.getElementById('dash-submitted').innerText = summary.submitted_today || 0;
        document.getElementById('dash-missing').innerText = summary.missing_today || 0;
        document.getElementById('dash-avg').innerText = `${summary.average_progress || 0}%`;

        // 1. Missing Interns Table
        missingTbody.innerHTML = '';
        if (!summary.missing_candidates || summary.missing_candidates.length === 0) {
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

        // 2. Submitted Candidates Table (Sorted by Completion Percentage)
        if(submittedTbody) {
            submittedTbody.innerHTML = '';
            if (!summary.submitted_statuses || summary.submitted_statuses.length === 0) {
                submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">No submissions yet for today.</td></tr>';
            } else {
                // Sorting logic: Highest percentage sab se upar aayegi
                const sortedStatuses = summary.submitted_statuses.sort((a, b) => b.completion_percentage - a.completion_percentage);
                
                sortedStatuses.forEach(stat => {
                    let pColor = stat.completion_percentage >= 80 ? 'bg-success' : stat.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
                    // Lambay text ko chota karna taake design kharab na ho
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
        missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-danger py-3">Failed to load data. API might be offline.</td></tr>';
        if(submittedTbody) submittedTbody.innerHTML = '<tr><td colspan="3" class="text-center text-danger py-3">Failed to load data.</td></tr>';
    }
}

// Jab page pehli dafa khule toh Dashboard aaj ki date ke mutabiq load ho jaye
document.addEventListener("DOMContentLoaded", () => {
    loadDashboard(today);
});