let currentStatusPage = 0;
const statusPageSize = 10;
let candidateFullMap = {}; // NAYA: Candidates ka Track store karne ke liye

document.addEventListener("DOMContentLoaded", () => {
    const todayStr = new Date().toISOString().split('T')[0];
    const statusDateInput = document.getElementById('status-date');
    if (statusDateInput) {
        statusDateInput.value = todayStr;
        statusDateInput.min = todayStr;
        statusDateInput.max = todayStr;
    }
    const filterFrom = document.getElementById('filter-from');
    const filterTo = document.getElementById('filter-to');
    if (filterFrom) filterFrom.max = todayStr;
    if (filterTo) filterTo.max = todayStr;
});

function resetStatusPage() {
    currentStatusPage = 0;
}

function resetStatusFilters() {
    document.getElementById('filter-cand-id').value = '';
    document.getElementById('filter-from').value = '';
    document.getElementById('filter-to').value = '';
    resetStatusPage();
    loadStatuses();
}

function changeStatusPage(direction) {
    currentStatusPage += direction;
    loadStatuses();
}

// NAYA FUNCTION: Track nikalne ke liye API se candidates fetch karna
async function fetchCandidatesForMap() {
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/`);
        if (response.ok) {
            const candidates = await response.json();
            candidates.forEach(c => {
                candidateFullMap[c.id] = c;
            });
        }
    } catch (error) {
        console.error("Error fetching candidates for map:", error);
    }
}

async function loadStatuses() {
    const candId = document.getElementById('filter-cand-id').value;
    const fromDate = document.getElementById('filter-from').value;
    const toDate = document.getElementById('filter-to').value;

    const skip = currentStatusPage * statusPageSize;
    let url = `${API_BASE_URL}/statuses/?skip=${skip}&limit=${statusPageSize}`;
    
    if (candId) url += `&candidate_id=${candId}`;
    if (fromDate) url += `&date_from=${fromDate}`;
    if (toDate) url += `&date_to=${toDate}`;

    try {
        // Agar Map khali hai toh pehle API se candidates le aao
        if (Object.keys(candidateFullMap).length === 0) {
            await fetchCandidatesForMap();
        }

        const response = await fetch(url);
        const statuses = await response.json();
        
        const tbody = document.getElementById('statuses-table-body');
        tbody.innerHTML = '';

        if (statuses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-3">No status history found for this page.</td></tr>';
        }

        statuses.forEach(st => {
            let pColor = st.completion_percentage >= 80 ? 'bg-success' : st.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
            
            let blockerDisplay = (st.blockers && st.blockers.trim() !== "" && st.blockers !== "None")
                ? `<span class="text-danger fw-semibold">${st.blockers}</span>`
                : `<span class="text-muted">None</span>`;

            // NAYA: Map se Candidate ka Name aur Track nikalna
            const candData = candidateFullMap[st.candidate_id] || { full_name: (window.candidateMap ? window.candidateMap[st.candidate_id] : `Intern #${st.candidate_id}`), training_track: 'Unknown' };
            const candidateName = candData.full_name;
            const candidateTrack = candData.training_track;

            const safeWork = (st.work_completed || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            const safeTopics = (st.topics_learned || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            const safeBlockers = (st.blockers || "None").replace(/'/g, "\\'").replace(/"/g, "&quot;");
            const safePlan = (st.next_day_plan || "").replace(/'/g, "\\'").replace(/"/g, "&quot;");

            let shortWork = st.work_completed.length > 25 ? st.work_completed.substring(0, 25) + '...' : st.work_completed;
            let shortTopics = st.topics_learned.length > 20 ? st.topics_learned.substring(0, 20) + '...' : st.topics_learned;
            let shortPlan = st.next_day_plan.length > 20 ? st.next_day_plan.substring(0, 20) + '...' : st.next_day_plan;

            // UPDATE: Name ke neechay Track add kar diya gaya hai
            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold">${st.status_date}</td>
                    <td class="fw-bold text-primary">${candidateName}<br><span class="text-secondary small">${candidateTrack}</span></td>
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
                        <button class="btn btn-sm btn-outline-info rounded-circle me-1" onclick="openViewStatusModal('${candidateName}', '${st.status_date}', ${st.completion_percentage}, '${safeWork}', '${safeTopics}', '${safeBlockers}', '${safePlan}')" title="View Details"><i class="fa-solid fa-eye"></i></button>
                        <button class="btn btn-sm btn-outline-primary rounded-circle me-1" onclick="openEditStatusModal(${st.id}, ${st.candidate_id}, '${st.status_date}', '${safeWork}', '${safeTopics}', ${st.completion_percentage}, '${safeBlockers}', '${safePlan}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-sm btn-outline-danger rounded-circle" onclick="deleteStatus(${st.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });

        const pageIndicator = document.getElementById('status-page-indicator');
        const prevBtn = document.getElementById('status-prev-btn');
        const nextBtn = document.getElementById('status-next-btn');

        if(pageIndicator) pageIndicator.innerText = `Page ${currentStatusPage + 1}`;
        if(prevBtn) prevBtn.disabled = currentStatusPage === 0;
        if(nextBtn) nextBtn.disabled = statuses.length < statusPageSize;

    } catch (error) {
        console.error("Error loading statuses:", error);
    }
}

function openViewStatusModal(name, date, percent, work, topics, blockers, plan) {
    document.getElementById('view-name').innerText = name;
    document.getElementById('view-date').innerText = date;
    const pBadge = document.getElementById('view-percent');
    pBadge.innerText = percent + "%";
    pBadge.className = percent >= 80 ? 'badge bg-success' : percent >= 50 ? 'badge bg-warning' : 'badge bg-danger';
    document.getElementById('view-work').innerText = work;
    document.getElementById('view-topics').innerText = topics;
    document.getElementById('view-blockers').innerText = blockers;
    document.getElementById('view-plan').innerText = plan;
    new bootstrap.Modal(document.getElementById('viewStatusModal')).show();
}

document.getElementById('add-status-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const candId = document.getElementById('status-cand-id').value;
    if (!candId) { alert("⚠️ Please select a candidate first."); return; }

    const statusData = {
        candidate_id: parseInt(candId),
        status_date: document.getElementById('status-date').value,
        work_completed: document.getElementById('status-work').value,
        topics_learned: document.getElementById('status-topics').value,
        completion_percentage: parseInt(document.getElementById('status-percent').value),
        blockers: document.getElementById('status-blockers').value || null,
        next_day_plan: document.getElementById('status-nextplan').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/statuses/`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(statusData)
        });
        if (response.ok) {
            alert("✅ Daily Status successfully submitted!");
            document.getElementById('add-status-form').reset();
            const todayStr = new Date().toISOString().split('T')[0];
            document.getElementById('status-date').value = todayStr;
            resetStatusPage();
            loadStatuses();
            
            const dashDatePicker = document.getElementById('dashboard-date-picker');
            if(typeof loadDashboard === 'function') loadDashboard(dashDatePicker ? dashDatePicker.value : todayStr);
        } else {
            const errData = await response.json(); alert(`❌ Error: ${errData.detail}`);
        }
    } catch (error) { console.error(error); }
});

async function deleteStatus(id) {
    if (!confirm("⚠️ Are you sure you want to delete this status report?")) return;
    try {
        const response = await fetch(`${API_BASE_URL}/statuses/${id}`, { method: 'DELETE' });
        if (response.ok) {
            alert("✅ Status deleted successfully!");
            loadStatuses();
            const dashDatePicker = document.getElementById('dashboard-date-picker');
            if(typeof loadDashboard === 'function') loadDashboard(dashDatePicker ? dashDatePicker.value : new Date().toISOString().split('T')[0]);
        }
    } catch (error) { console.error(error); }
}

function openEditStatusModal(id, candId, date, work, topics, percent, blockers, plan) {
    document.getElementById('edit-status-id').value = id;
    document.getElementById('edit-status-cand-id').value = candId;
    document.getElementById('edit-status-date').value = date;
    document.getElementById('edit-status-work').value = work;
    document.getElementById('edit-status-topics').value = topics;
    document.getElementById('edit-status-percent').value = percent;
    document.getElementById('edit-status-blockers').value = (blockers === "None" || blockers === "") ? "" : blockers;
    document.getElementById('edit-status-nextplan').value = plan;
   
    new bootstrap.Modal(document.getElementById('editStatusModal')).show();
}

document.getElementById('edit-status-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-status-id').value;
    const statusData = {
        candidate_id: parseInt(document.getElementById('edit-status-cand-id').value),
        status_date: document.getElementById('edit-status-date').value,
        work_completed: document.getElementById('edit-status-work').value,
        topics_learned: document.getElementById('edit-status-topics').value,
        completion_percentage: parseInt(document.getElementById('edit-status-percent').value),
        blockers: document.getElementById('edit-status-blockers').value || null,
        next_day_plan: document.getElementById('edit-status-nextplan').value
    };

    try {
        const response = await fetch(`${API_BASE_URL}/statuses/${id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(statusData)
        });
        if (response.ok) {
            alert("✅ Status updated successfully!");
            bootstrap.Modal.getInstance(document.getElementById('editStatusModal')).hide();
            loadStatuses();
            const dashDatePicker = document.getElementById('dashboard-date-picker');
            if(typeof loadDashboard === 'function') loadDashboard(dashDatePicker ? dashDatePicker.value : new Date().toISOString().split('T')[0]);
        }
    } catch (error) { console.error(error); }
});

function exportStatusesCSV() {
    const candId = document.getElementById('filter-cand-id').value;
    const fromDate = document.getElementById('filter-from').value;
    const toDate = document.getElementById('filter-to').value;

    let url = `${API_BASE_URL}/statuses/export/csv?`;
    let params = [];
    if (candId) params.push(`candidate_id=${candId}`);
    if (fromDate) params.push(`from_date=${fromDate}`);
    if (toDate) params.push(`to_date=${toDate}`);

    if (params.length > 0) url += params.join('&');
    window.location.href = url;
}