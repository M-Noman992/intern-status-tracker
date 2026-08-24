// Safe variable declaration to avoid JS crashes
if (typeof window.API_BASE_URL === 'undefined') {
    window.API_BASE_URL = 'http://localhost:8000/api';
}

function getDashLocalDateStr() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

var dashTodayStr = getDashLocalDateStr();
var myDailyChart = null;
var lastKnownStatuses = {}; 
var isFirstLoad = true;
var currentTotalActivities = 0; // 

document.addEventListener("DOMContentLoaded", () => {
    const dashboardDateInput = document.getElementById('dashboard-date-picker');
    
    if (dashboardDateInput) {
        dashboardDateInput.max = dashTodayStr;
        dashboardDateInput.value = dashTodayStr;
    }
    
    loadDashboard(dashTodayStr);
    
    // Page load 
    checkNewNotifications(); 
    setInterval(checkNewNotifications, 10000);

    const notifDropdown = document.getElementById('notificationDropdown');
    if(notifDropdown) {
        notifDropdown.addEventListener('show.bs.dropdown', () => {
            const dot = document.getElementById('notif-dot');
            if(dot) dot.style.setProperty('display', 'none', 'important');
            
          
            localStorage.setItem('notif_seen_' + dashTodayStr, currentTotalActivities);
        });
    }
});

function refreshDashboard() {
    const dateStr = document.getElementById('dashboard-date-picker').value;
    loadDashboard(dateStr);
}

async function loadDashboard(dateStr) {
    if (!dateStr) dateStr = dashTodayStr;

    const missingTbody = document.getElementById('missing-interns-table');
    const submittedTbody = document.getElementById('submitted-interns-table');
    const fullStatusTbody = document.getElementById('dashboard-full-status-table');
    
    if (missingTbody) missingTbody.innerHTML = '<tr><td colspan="3" class="text-center py-4"><div class="spinner-border text-danger spinner-border-sm me-2"></div><span class="text-muted small">Loading records...</span></td></tr>';
    if (submittedTbody) submittedTbody.innerHTML = '<tr><td colspan="2" class="text-center py-4"><div class="spinner-border text-success spinner-border-sm me-2"></div><span class="text-muted small">Loading records...</span></td></tr>';
    if (fullStatusTbody) fullStatusTbody.innerHTML = '<tr><td colspan="8" class="text-center py-5"><div class="spinner-border text-primary me-2"></div><span class="text-muted">Fetching today\'s submissions...</span></td></tr>';

    try {
        const response = await fetch(`${window.API_BASE_URL}/dashboard/summary?date=${dateStr}`);
        if (!response.ok) throw new Error("Failed to load dashboard data");
        
        const summary = await response.json();

        document.getElementById('dash-total').innerText = summary.total_active || 0;
        document.getElementById('dash-submitted').innerText = summary.submitted_today || 0;
        document.getElementById('dash-missing').innerText = summary.missing_today || 0;
        document.getElementById('dash-avg').innerText = `${summary.average_progress || 0}%`;

        // 1. Missing Candidates
        if (missingTbody) {
            missingTbody.innerHTML = '';
            if (summary.total_active === 0) {
                missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-3">No active candidates.</td></tr>';
            } else if (!summary.missing_candidates || summary.missing_candidates.length === 0) {
                missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-success fw-bold py-3"><i class="fa-solid fa-check-circle me-2"></i>All submitted!</td></tr>';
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
        
        let statusesByPercentage = [];
        let statusesByRecentTime = [];
        
        if (summary.submitted_statuses && summary.submitted_statuses.length > 0) {
            // Sort by Highest Progress
            statusesByPercentage = [...summary.submitted_statuses].sort((a, b) => {
                return b.completion_percentage - a.completion_percentage;
            });
            
            // Sort by Most Recent Activity
            statusesByRecentTime = [...summary.submitted_statuses].sort((a, b) => {
                return new Date(b.updated_at) - new Date(a.updated_at);
            });
        }

        // 2. Submitted Display (Sorted by Percentage)
        if (submittedTbody) {
            submittedTbody.innerHTML = '';
            if (summary.total_active === 0) {
                submittedTbody.innerHTML = '<tr><td colspan="2" class="text-center text-muted py-3">No active candidates.</td></tr>';
            } else if (statusesByPercentage.length === 0) {
                submittedTbody.innerHTML = '<tr><td colspan="2" class="text-center text-muted py-3">No submissions yet.</td></tr>';
            } else {
                statusesByPercentage.forEach(stat => {
                    let pColor = stat.completion_percentage >= 80 ? 'bg-success' : stat.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
                    submittedTbody.innerHTML += `
                        <tr>
                            <td class="fw-bold small">${stat.candidate_name}<br><span class="text-muted" style="font-size:10px;">${stat.track}</span></td>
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

        // 3. Full Status Table (Sorted by Most Recent)
        if (fullStatusTbody) {
            fullStatusTbody.innerHTML = '';
            if (summary.total_active === 0) {
                fullStatusTbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-5"><i class="fa-solid fa-users-slash fs-1 text-light mb-2"></i><br>No active candidates in the system.</td></tr>';
            } else if (statusesByRecentTime.length === 0) {
                fullStatusTbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-5"><i class="fa-regular fa-folder-open fs-1 text-light mb-2"></i><br>No full submissions available for this date.</td></tr>';
            } else {
                statusesByRecentTime.forEach(stat => {
                    let pColor = stat.completion_percentage >= 80 ? 'bg-success' : stat.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
                    let blockerDisplay = (stat.blockers && stat.blockers !== "None" && stat.blockers !== "") ? `<span class="text-danger fw-semibold">${stat.blockers}</span>` : `<span class="text-muted">None</span>`;
                    
                    let shortWork = stat.work_completed ? (stat.work_completed.length > 25 ? stat.work_completed.substring(0, 25) + '...' : stat.work_completed) : '';
                    let shortTopics = stat.topics_learned ? (stat.topics_learned.length > 20 ? stat.topics_learned.substring(0, 20) + '...' : stat.topics_learned) : '';
                    let shortPlan = stat.next_day_plan ? (stat.next_day_plan.length > 20 ? stat.next_day_plan.substring(0, 20) + '...' : stat.next_day_plan) : '';

                    const safeWork = (stat.work_completed || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    const safeTopics = (stat.topics_learned || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    const safeBlockers = (stat.blockers || "None").replace(/'/g, "\\'").replace(/"/g, "&quot;");
                    const safePlan = (stat.next_day_plan || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");

                    fullStatusTbody.innerHTML += `
                        <tr>
                            <td class="fw-bold text-dark text-nowrap">${dateStr}</td>
                            <td class="fw-bold text-primary">${stat.candidate_name}<br><span class="text-secondary small">${stat.track}</span></td>
                            <td><span class="badge ${pColor}">${stat.completion_percentage}%</span></td>
                            <td class="small text-muted" style="max-width: 150px;">${shortWork}</td>
                            <td class="small" style="max-width: 120px;">${shortTopics}</td>
                            <td class="small">${blockerDisplay}</td>
                            <td class="small text-muted" style="max-width: 120px;">${shortPlan}</td>
                            <td>
                                <button class="btn btn-sm btn-outline-info rounded-circle" onclick="openViewStatusModal('${stat.candidate_name}', '${dateStr}', ${stat.completion_percentage}, '${safeWork}', '${safeTopics}', '${safeBlockers}', '${safePlan}')" title="View Full Details"><i class="fa-solid fa-eye"></i></button>
                            </td>
                        </tr>
                    `;
                });
            }
        }

        renderDailyChart(statusesByPercentage);

    } catch (error) {
        console.error("Dashboard Load Error:", error);
        if (missingTbody) missingTbody.innerHTML = '<tr><td colspan="3" class="text-center text-danger py-3">Server connection failed.</td></tr>';
        if (submittedTbody) submittedTbody.innerHTML = '<tr><td colspan="2" class="text-center text-danger py-3">Server connection failed.</td></tr>';
        if (fullStatusTbody) fullStatusTbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger py-3">Server connection failed.</td></tr>';
    }
}

function renderDailyChart(statuses) {
    const ctx = document.getElementById('dailyProgressChart');
    const noDataMsg = document.getElementById('chart-no-data-msg');

    if (myDailyChart) {
        myDailyChart.destroy();
    }

    if (!statuses || statuses.length === 0) {
        ctx.style.display = 'none';
        noDataMsg.style.display = 'block';
        return;
    } else {
        ctx.style.display = 'block';
        noDataMsg.style.display = 'none';
    }

    const labels = statuses.map(s => s.candidate_name);
    const dataVals = statuses.map(s => s.completion_percentage);
    
    const chartColors = ['#4e73df', '#1cc88a', '#36b9cc', '#f6c23e', '#e74a3b', '#858796', '#20c997', '#fd7e14', '#6610f2', '#6f42c1'];
    const bgColors = dataVals.map((val, index) => chartColors[index % chartColors.length]);

    myDailyChart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Progress (%)',
                data: dataVals,
                backgroundColor: bgColors,
                borderRadius: 4,
                barThickness: 40
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100,
                    ticks: { callback: function(value) { return value + '%'; } }
                }
            }
        }
    });
}

// REAL-TIME NOTIFICATION SYSTEM (WITH MEMORY FIX)
async function checkNewNotifications() {
    try {
        const response = await fetch(`${window.API_BASE_URL}/dashboard/summary?date=${dashTodayStr}`);
        if (!response.ok) return;
        const summary = await response.json();
        
        if (!summary.submitted_statuses) return;

        let newActivity = false;
        
        // Count total activities (Submissions + Edits)
        let tempTotal = summary.submitted_statuses.length;
        
        summary.submitted_statuses.forEach(stat => {
            tempTotal += (stat.intern_edit_count || 0);
            
            if (isFirstLoad) {
                lastKnownStatuses[stat.id] = stat.intern_edit_count || 0;
            } else {
                if (!(stat.id in lastKnownStatuses)) {
                    showToast('New Submission', `${stat.candidate_name} submitted a report.`);
                    addNotificationItem(`${stat.candidate_name} submitted a report.`);
                    lastKnownStatuses[stat.id] = stat.intern_edit_count || 0;
                    newActivity = true;
                } else if ((stat.intern_edit_count || 0) > lastKnownStatuses[stat.id]) {
                    showToast('Report Edited', `${stat.candidate_name} edited their report.`);
                    addNotificationItem(`${stat.candidate_name} edited their report.`);
                    lastKnownStatuses[stat.id] = stat.intern_edit_count || 0;
                    newActivity = true;
                }
            }
        });

        currentTotalActivities = tempTotal;

        if (isFirstLoad) {
            isFirstLoad = false;
            
            // Check memory from localStorage
            let seenActivities = parseInt(localStorage.getItem('notif_seen_' + dashTodayStr)) || 0;
            
            // Only show red dot if there are MORE activities than what Admin saw last time
            if (currentTotalActivities > seenActivities) {
                const dot = document.getElementById('notif-dot');
                if (dot) dot.style.setProperty('display', 'block', 'important');
            }
            
            // Populate list silently
            summary.submitted_statuses.forEach(stat => {
                addNotificationItem(`${stat.candidate_name} submitted a report.`, false);
                if((stat.intern_edit_count || 0) > 0) {
                    addNotificationItem(`${stat.candidate_name} edited their report.`, false);
                }
            });
        }

        if (newActivity) {
            const dot = document.getElementById('notif-dot');
            if (dot) dot.style.setProperty('display', 'block', 'important');
            
            const currentDatePicker = document.getElementById('dashboard-date-picker');
            if (currentDatePicker && currentDatePicker.value === dashTodayStr) {
                refreshDashboard(); 
            }
        }
    } catch (error) {
        console.error("Polling error:", error);
    }
}

function showToast(title, message) {
    const toastContainer = document.getElementById('toast-container');
    if(!toastContainer) return;

    const toastId = 'toast' + Date.now();
    const toastHTML = `
        <div id="${toastId}" class="toast align-items-center text-bg-primary border-0 mb-2 shadow-lg" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
                <div class="toast-body fw-bold">
                    <i class="fa-solid fa-bell fa-shake me-2 text-warning"></i> ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
        </div>
    `;
    toastContainer.insertAdjacentHTML('beforeend', toastHTML);
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { delay: 6000 });
    toast.show();
    
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

function addNotificationItem(text) {
    const notifList = document.getElementById('notif-list');
    const noNotifMsg = document.getElementById('no-notif-msg');
    if(!notifList) return;

    if (noNotifMsg) noNotifMsg.style.display = 'none';

    const timeStr = new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', hour12: true});
    const li = document.createElement('li');
    li.innerHTML = `<span class="dropdown-item py-2 border-bottom small text-wrap"><i class="fa-solid fa-circle-info text-primary me-2"></i>${text} <br><small class="text-muted ms-4">${timeStr}</small></span>`;
    
    notifList.insertBefore(li, notifList.children[2]);
}