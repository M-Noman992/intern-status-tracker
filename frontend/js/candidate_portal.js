const API_BASE_URL = 'http://localhost:8000/api';

function getLocalDateStr() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}
const todayStr = getLocalDateStr();

let currentCandidatePage = 0;
const candPageSize = 10;
let loggedInCandidate = null;

// Check Login Session
const token = localStorage.getItem('candidate_token');
const candData = localStorage.getItem('candidate_info');

if (!token || !candData) {
    window.location.href = 'login.html';
} else {
    loggedInCandidate = JSON.parse(candData);
}

function logoutCandidate() {
    localStorage.removeItem('candidate_token');
    localStorage.removeItem('candidate_info');
    window.location.href = 'login.html';
}

document.addEventListener("DOMContentLoaded", () => {
    if (loggedInCandidate) {
        document.getElementById('portal-candidate-name').innerText = loggedInCandidate.full_name;
        document.getElementById('cand-profile-display').value = `${loggedInCandidate.full_name} (${loggedInCandidate.training_track})`;
    }

    const dateInput = document.getElementById('cand-status-date');
    if (dateInput) {
        dateInput.value = todayStr;
        dateInput.min = todayStr;
        dateInput.max = todayStr;
    }

    const filterFrom = document.getElementById('cand-filter-from');
    const filterTo = document.getElementById('cand-filter-to');
    if (filterFrom) filterFrom.max = todayStr;
    if (filterTo) filterTo.max = todayStr;

    // Load everything on startup
    loadCandidateSummary();
    loadCandidateStatuses();
});

// NAYA FUNCTION: 4 Cards ka data load karne ke liye
async function loadCandidateSummary() {
    if (!loggedInCandidate) return;
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/${loggedInCandidate.id}/summary`);
        if (response.ok) {
            const data = await response.json();
            document.getElementById('cand-summary-total').innerText = data.total_submitted;
            document.getElementById('cand-summary-today').innerText = data.submitted_today;
            document.getElementById('cand-summary-rate').innerText = `${data.submission_rate}%`;
            document.getElementById('cand-summary-progress').innerText = `${data.current_progress}%`;
        }
    } catch (error) {
        console.error("Failed to load candidate summary:", error);
    }
}

function resetCandidateFilters() {
    document.getElementById('cand-filter-from').value = '';
    document.getElementById('cand-filter-to').value = '';
    currentCandidatePage = 0;
    loadCandidateStatuses();
}

function changeCandidatePage(direction) {
    currentCandidatePage += direction;
    loadCandidateStatuses();
}

async function loadCandidateStatuses() {
    if (!loggedInCandidate) return;

    const fromDate = document.getElementById('cand-filter-from').value;
    const toDate = document.getElementById('cand-filter-to').value;

    const skip = currentCandidatePage * candPageSize;
    let url = `${API_BASE_URL}/statuses/?candidate_id=${loggedInCandidate.id}&skip=${skip}&limit=${candPageSize}`;
    
    if (fromDate) url += `&date_from=${fromDate}`;
    if (toDate) url += `&date_to=${toDate}`;

    try {
        const response = await fetch(url);
        const statuses = await response.json();
        
        const tbody = document.getElementById('candidate-statuses-table-body');
        tbody.innerHTML = '';

        if (statuses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">No status history found.</td></tr>';
        }

        let hasSubmittedToday = false;

        statuses.forEach(st => {
            if (st.status_date === todayStr) {
                hasSubmittedToday = true;
            }

            let pColor = st.completion_percentage >= 80 ? 'bg-success' : st.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
            let blockerDisplay = (st.blockers && st.blockers.trim() !== "" && st.blockers !== "None")
                ? `<span class="text-danger fw-semibold">${st.blockers}</span>`
                : `<span class="text-muted">None</span>`;

            const safeWork = (st.work_completed || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            const safeTopics = (st.topics_learned || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            const safeBlockers = (st.blockers || "None").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            const safePlan = (st.next_day_plan || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");

            let shortWork = st.work_completed.length > 25 ? st.work_completed.substring(0, 25) + '...' : st.work_completed;
            let shortTopics = st.topics_learned.length > 20 ? st.topics_learned.substring(0, 20) + '...' : st.topics_learned;
            let shortPlan = st.next_day_plan.length > 20 ? st.next_day_plan.substring(0, 20) + '...' : st.next_day_plan;

            let editButton = "";
            if (st.status_date === todayStr) {
                if (st.intern_edit_count >= 1) {
                    editButton = `<button class="btn btn-sm btn-secondary rounded-circle me-1" disabled title="Already Edited Once"><i class="fa-solid fa-pen-slash"></i></button>`;
                } else {
                    editButton = `<button class="btn btn-sm btn-outline-primary rounded-circle me-1" onclick="openEditCandidateStatusModal(${st.id}, '${st.status_date}', '${safeWork}', '${safeTopics}', ${st.completion_percentage}, '${safeBlockers}', '${safePlan}')" title="Edit Today's Status"><i class="fa-solid fa-pen"></i></button>`;
                }
            }

            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold">${st.status_date}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            <span class="me-2 small fw-bold">${st.completion_percentage}%</span>
                            <div class="progress flex-grow-1" style="height: 5px; width: 60px;">
                                <div class="progress-bar ${pColor}" style="width: ${st.completion_percentage}%"></div>
                            </div>
                        </div>
                    </td>
                    <td class="small" style="max-width:150px;">${shortWork}</td>
                    <td class="small" style="max-width:120px;">${shortTopics}</td>
                    <td class="small">${blockerDisplay}</td>
                    <td class="small" style="max-width:120px;">${shortPlan}</td>
                    <td class="text-nowrap">
                        <button class="btn btn-sm btn-outline-info rounded-circle me-1" onclick="openViewCandidateStatusModal('${st.status_date}', ${st.completion_percentage}, '${safeWork}', '${safeTopics}', '${safeBlockers}', '${safePlan}')" title="View Full Report"><i class="fa-solid fa-eye"></i></button>
                        ${editButton}
                    </td>
                </tr>
            `;
        });

        const submitBtn = document.getElementById('submit-report-btn');
        if (submitBtn) {
            if (hasSubmittedToday) {
                submitBtn.disabled = true;
                submitBtn.innerText = "Today's Report Already Submitted";
                submitBtn.classList.remove('btn-success-gradient');
                submitBtn.classList.add('btn-secondary');
            } else {
                submitBtn.disabled = false;
                submitBtn.innerText = "Submit Today's Report";
                submitBtn.classList.remove('btn-secondary');
                submitBtn.classList.add('btn-success-gradient');
            }
        }

        document.getElementById('cand-page-indicator').innerText = `Page ${currentCandidatePage + 1}`;
        document.getElementById('cand-prev-btn').disabled = currentCandidatePage === 0;
        document.getElementById('cand-next-btn').disabled = statuses.length < candPageSize;

    } catch (error) {
        console.error("Error loading candidate statuses:", error);
    }
}

// 1. Submit Status Form
document.getElementById('candidate-status-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!loggedInCandidate) return;

    const statusData = {
        candidate_id: loggedInCandidate.id,
        status_date: todayStr,
        work_completed: document.getElementById('cand-status-work').value,
        topics_learned: document.getElementById('cand-status-topics').value,
        completion_percentage: parseInt(document.getElementById('cand-status-percent').value),
        blockers: document.getElementById('cand-status-blockers').value || null,
        next_day_plan: document.getElementById('cand-status-nextplan').value,
        intern_edit_count: 0
    };

    try {
        const response = await fetch(`${API_BASE_URL}/statuses/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(statusData)
        });
        if (response.ok) {
            alert("✅ Daily Status successfully submitted!");
            document.getElementById('candidate-status-form').reset();
            document.getElementById('cand-status-date').value = todayStr;
            document.getElementById('cand-profile-display').value = `${loggedInCandidate.full_name} (${loggedInCandidate.training_track})`;
            
            // Reload table & cards
            loadCandidateStatuses();
            loadCandidateSummary();
        } else {
            const errData = await response.json();
            alert(`❌ Error: ${errData.detail}`);
        }
    } catch (error) { console.error(error); }
});

// View Modal
function openViewCandidateStatusModal(date, percent, work, topics, blockers, plan) {
    document.getElementById('cview-date').innerText = date;
    const pBadge = document.getElementById('cview-percent');
    pBadge.innerText = percent + "%";
    pBadge.className = percent >= 80 ? 'badge bg-success' : percent >= 50 ? 'badge bg-warning' : 'badge bg-danger';
    
    document.getElementById('cview-work').innerText = work;
    document.getElementById('cview-topics').innerText = topics;
    document.getElementById('cview-blockers').innerText = blockers;
    document.getElementById('cview-plan').innerText = plan;
    
    new bootstrap.Modal(document.getElementById('viewCandidateStatusModal')).show();
}

// Edit Modal
function openEditCandidateStatusModal(id, date, work, topics, percent, blockers, plan) {
    document.getElementById('cedit-status-id').value = id;
    document.getElementById('cedit-status-date').value = date;
    document.getElementById('cedit-status-work').value = work;
    document.getElementById('cedit-status-topics').value = topics;
    document.getElementById('cedit-status-percent').value = percent;
    document.getElementById('cedit-status-blockers').value = (blockers === "None" || blockers === "") ? "" : blockers;
    document.getElementById('cedit-status-nextplan').value = plan;
   
    new bootstrap.Modal(document.getElementById('editCandidateStatusModal')).show();
}

// Edit Submit
document.getElementById('edit-candidate-status-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('cedit-status-id').value;
    const statusData = {
        candidate_id: loggedInCandidate.id,
        status_date: document.getElementById('cedit-status-date').value,
        work_completed: document.getElementById('cedit-status-work').value,
        topics_learned: document.getElementById('cedit-status-topics').value,
        completion_percentage: parseInt(document.getElementById('cedit-status-percent').value),
        blockers: document.getElementById('cedit-status-blockers').value || null,
        next_day_plan: document.getElementById('cedit-status-nextplan').value,
        intern_edit_count: 1
    };

    try {
        const response = await fetch(`${API_BASE_URL}/statuses/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(statusData)
        });
        if (response.ok) {
            alert("✅ Status updated successfully! You cannot edit this again.");
            bootstrap.Modal.getInstance(document.getElementById('editCandidateStatusModal')).hide();
            
            // Reload table & cards
            loadCandidateStatuses();
            loadCandidateSummary();
        }
    } catch (error) { console.error(error); }
});

// CSV Export
function exportCandidateCSV() {
    if (!loggedInCandidate) return;
    const fromDate = document.getElementById('cand-filter-from').value;
    const toDate = document.getElementById('cand-filter-to').value;

    let url = `${API_BASE_URL}/statuses/export/csv?candidate_id=${loggedInCandidate.id}`;
    if (fromDate) url += `&from_date=${fromDate}`;
    if (toDate) url += `&to_date=${toDate}`;

    window.location.href = url;
}