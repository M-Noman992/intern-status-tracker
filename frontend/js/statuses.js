// js/statuses.js
async function loadStatuses() {
    const fromDate = document.getElementById('filter-from').value;
    const toDate = document.getElementById('filter-to').value;
    const candId = document.getElementById('filter-cand-id').value; // Naya filter
    
    let url = `${API_BASE_URL}/statuses/`;
    let params = [];
    if (fromDate) params.push(`date_from=${fromDate}`);
    if (toDate) params.push(`date_to=${toDate}`);
    if (candId) params.push(`candidate_id=${candId}`); // API param filter ke liye

    if (params.length > 0) url += '?' + params.join('&');

    try {
        const response = await fetch(url);
        const statuses = await response.json();
        const tbody = document.getElementById('statuses-table-body');
        tbody.innerHTML = '';

        if (statuses.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted py-4">No statuses found.</td></tr>`;
            return;
        }

        statuses.forEach(status => {
            let pColor = status.completion_percentage >= 80 ? 'bg-success' : 
                         status.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';

            // Sanitize text parameters for onclick function
            const safeWork = status.work_completed.replace(/'/g, "\\'");
            const safeTopics = status.topics_learned.replace(/'/g, "\\'");
            const safeBlockers = (status.blockers || "").replace(/'/g, "\\'");
            const safePlan = status.next_day_plan.replace(/'/g, "\\'");

            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold">${status.status_date}</td>
                    <td class="text-secondary fw-bold">#${status.candidate_id}</td>
                    <td>
                        <div class="d-flex align-items-center">
                            <span class="me-2 small fw-bold">${status.completion_percentage}%</span>
                            <div class="progress flex-grow-1" style="height: 6px;">
                                <div class="progress-bar ${pColor}" style="width: ${status.completion_percentage}%"></div>
                            </div>
                        </div>
                    </td>
                    <td class="small">${status.work_completed}</td>
                    <td class="small">${status.next_day_plan}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-success rounded-circle me-1" onclick="openEditStatusModal(${status.id}, ${status.candidate_id}, '${status.status_date}', '${safeWork}', '${safeTopics}', ${status.completion_percentage}, '${safeBlockers}', '${safePlan}')" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-sm btn-outline-danger rounded-circle" onclick="deleteStatus(${status.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });
    } catch (error) { console.error(error); }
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
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(statusData)
        });
        if (response.ok) {
            alert("✅ Daily Status successfully submitted!");
            document.getElementById('add-status-form').reset();
            document.getElementById('status-date').value = today; 
            loadStatuses();
            loadDashboard(today);
        } else {
            const errData = await response.json();
            alert(`❌ Error: ${errData.detail}`); 
        }
    } catch (error) { console.error(error); }
});

// Delete Status Logic
async function deleteStatus(id) {
    if (!confirm("⚠️ Are you sure you want to delete this status report?")) return;
    try {
        const response = await fetch(`${API_BASE_URL}/statuses/${id}`, { method: 'DELETE' });
        if (response.ok) {
            alert("✅ Status deleted successfully!");
            loadStatuses();
            loadDashboard(today);
        }
    } catch (error) { console.error(error); }
}

// Open Edit Status Modal
function openEditStatusModal(id, candId, date, work, topics, percent, blockers, plan) {
    document.getElementById('edit-status-id').value = id;
    document.getElementById('edit-status-cand-id').value = candId;
    document.getElementById('edit-status-date').value = date;
    document.getElementById('edit-status-work').value = work;
    document.getElementById('edit-status-topics').value = topics;
    document.getElementById('edit-status-percent').value = percent;
    document.getElementById('edit-status-blockers').value = blockers;
    document.getElementById('edit-status-nextplan').value = plan;
    
    new bootstrap.Modal(document.getElementById('editStatusModal')).show();
}

// Save Edited Status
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
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(statusData)
        });
        if (response.ok) {
            alert("✅ Status updated successfully!");
            bootstrap.Modal.getInstance(document.getElementById('editStatusModal')).hide();
            loadStatuses();
            loadDashboard(today);
        }
    } catch (error) { console.error(error); }
});

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById('status-date').value = today;
    loadStatuses();
});
// Export Filtered Statuses to CSV
function exportStatusesCSV() {
    const candId = document.getElementById('filter-cand-id').value;
    const fromDate = document.getElementById('filter-from').value;
    const toDate = document.getElementById('filter-to').value;

    let url = `${API_BASE_URL}/statuses/export/csv?`;
    let params = [];
    
    if (candId) params.push(`candidate_id=${candId}`);
    if (fromDate) params.push(`from_date=${fromDate}`);
    if (toDate) params.push(`to_date=${toDate}`);

    if (params.length > 0) {
        url += params.join('&');
    }

    window.location.href = url;
}
// 1. Page load par dates ko restrict karna
document.addEventListener("DOMContentLoaded", () => {
    const todayStr = new Date().toISOString().split('T')[0];
    
    // Submit Status Date: Sirf aaj ki date fix kar dena aur lock karna
    const statusDateInput = document.getElementById('status-date');
    if (statusDateInput) {
        statusDateInput.value = todayStr;
        statusDateInput.min = todayStr;
        statusDateInput.max = todayStr;
    }

    // Filter Dates (From & To): Future dates ko block karna (max = today)
    const filterFrom = document.getElementById('filter-from');
    const filterTo = document.getElementById('filter-to');
    if (filterFrom) filterFrom.max = todayStr;
    if (filterTo) filterTo.max = todayStr;

    // Load initial statuses
    loadStatuses();
});

// 2. Statuses Table Render Function (Jisme Blocker column add kiya hai)
async function loadStatuses() {
    const candId = document.getElementById('filter-cand-id').value;
    const fromDate = document.getElementById('filter-from').value;
    const toDate = document.getElementById('filter-to').value;

    let url = `${API_BASE_URL}/statuses/`;
    let params = [];
    if (candId) params.push(`candidate_id=${candId}`);
    if (fromDate) params.push(`from_date=${fromDate}`);
    if (toDate) params.push(`to_date=${toDate}`);
    if (params.length > 0) url += `?` + params.join('&');

    try {
        const response = await fetch(url);
        const statuses = await response.json();
        
        const tbody = document.getElementById('statuses-table-body');
        tbody.innerHTML = '';

        if (statuses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-3">No status history found.</td></tr>';
            return;
        }

        statuses.forEach(st => {
            let pColor = st.completion_percentage >= 80 ? 'bg-success' : st.completion_percentage >= 50 ? 'bg-warning' : 'bg-danger';
            
            // Agar blocker diya hai toh wo dikhaye, warna "None" likhe
            let blockerDisplay = (st.blockers && st.blockers.trim() !== "") 
                ? `<span class="text-danger fw-semibold">${st.blockers}</span>` 
                : `<span class="text-muted">None</span>`;

            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold">${st.status_date}</td>
                    <td><span class="badge bg-secondary">#${st.candidate_id}</span></td>
                    <td>
                        <div class="d-flex align-items-center">
                            <span class="me-2 small fw-bold">${st.completion_percentage}%</span>
                            <div class="progress flex-grow-1" style="height: 5px; width: 60px;">
                                <div class="progress-bar ${pColor}" style="width: ${st.completion_percentage}%"></div>
                            </div>
                        </div>
                    </td>
                    <td class="small">${st.work_completed}</td>
                    <td class="small">${blockerDisplay}</td>
                    <td class="small text-muted">${st.next_day_plan}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary rounded-circle me-1" onclick="openEditStatusModal(${st.id})" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-sm btn-outline-danger rounded-circle" onclick="deleteStatus(${st.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error("Error loading statuses:", error);
    }
}