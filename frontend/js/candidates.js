let currentPage = 0;
const pageSize = 10;
let currentSearchQuery = "";

async function loadCandidates(page = 0, searchQuery = "") {
    currentPage = page;
    currentSearchQuery = searchQuery;
    
    const skip = currentPage * pageSize;
    let url = `${API_BASE_URL}/candidates/?skip=${skip}&limit=${pageSize}`;
    
    if (searchQuery) {
        url += `&search=${encodeURIComponent(searchQuery)}`;
    }

    try {
        const response = await fetch(url);
        const candidates = await response.json();
        
        const tbody = document.getElementById('candidates-table-body');
        tbody.innerHTML = '';

        if (candidates.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-3">No candidates found.</td></tr>';
        }

        candidates.forEach(cand => {
            const statusBadge = cand.is_active ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-danger">Inactive</span>';
            const joinedDate = cand.created_at ? new Date(cand.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
            const pinDisplay = cand.pin ? `<span class="badge bg-dark bg-opacity-75 text-warning font-monospace">${cand.pin}</span>` : '<span class="text-muted">N/A</span>';

            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold text-secondary">#${cand.id}</td>
                    <td class="fw-bold">${cand.full_name}</td>
                    <td>${cand.email}</td>
                    <td><span class="badge bg-primary bg-opacity-10 text-primary">${cand.training_track}</span></td>
                    <td>${pinDisplay}</td>
                    <td>${statusBadge}</td>
                    <td class="text-muted fw-semibold">${joinedDate}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary rounded-circle me-1" onclick="openEditCandidateModal(${cand.id}, '${cand.full_name}', '${cand.email}', '${cand.training_track}', ${cand.is_active})"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-sm btn-outline-danger rounded-circle" onclick="deleteCandidate(${cand.id})"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
        });

        document.getElementById('page-indicator').innerText = `Page ${currentPage + 1}`;
        document.getElementById('prev-btn').disabled = currentPage === 0;
        document.getElementById('next-btn').disabled = candidates.length < pageSize;

    } catch (error) {
        console.error("Candidates Load Error:", error);
    }
}

function searchCandidates() {
    const query = document.getElementById('search-input').value;
    loadCandidates(0, query);
}

function changePage(direction) {
    loadCandidates(currentPage + direction, currentSearchQuery);
}

document.getElementById('add-candidate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const candidateData = {
        full_name: document.getElementById('cand-name').value,
        email: document.getElementById('cand-email').value,
        training_track: document.getElementById('cand-track').value,
        is_active: document.getElementById('cand-status').value === "true"
    };
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(candidateData)
        });
        if (response.ok) {
            const data = await response.json();
            alert(`✅ Candidate Registered Successfully!\n\nName: ${data.full_name}\nEmail: ${data.email}\n🔒 LOGIN PIN: ${data.pin}\n\nShare this 4-digit PIN with the candidate for portal login.`);
            
            document.getElementById('add-candidate-form').reset();
            loadCandidates(0, "");
            if(typeof fetchAllCandidatesMap === 'function') fetchAllCandidatesMap();
            
            const dashDatePicker = document.getElementById('dashboard-date-picker');
            if(typeof loadDashboard === 'function') loadDashboard(dashDatePicker ? dashDatePicker.value : today);
        } else {
            const errData = await response.json();
            alert(`❌ Error: ${errData.detail}`);
        }
    } catch (error) { console.error(error); }
});

async function deleteCandidate(id) {
    if (!confirm("⚠️ Are you sure? Deleting candidate will also remove their status reports.")) return;
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/${id}`, { method: 'DELETE' });
        if (response.ok) {
            loadCandidates(0, "");
            if(typeof fetchAllCandidatesMap === 'function') fetchAllCandidatesMap();
            
            const dashDatePicker = document.getElementById('dashboard-date-picker');
            if(typeof loadDashboard === 'function') loadDashboard(dashDatePicker ? dashDatePicker.value : today);
        }
    } catch (error) { console.error(error); }
}

function openEditCandidateModal(id, name, email, track, isActive) {
    document.getElementById('edit-cand-id').value = id;
    document.getElementById('edit-cand-name').value = name;
    document.getElementById('edit-cand-email').value = email;
    document.getElementById('edit-cand-track').value = track;
    document.getElementById('edit-cand-status').value = isActive.toString();
    new bootstrap.Modal(document.getElementById('editCandidateModal')).show();
}

document.getElementById('edit-candidate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-cand-id').value;
    const candidateData = {
        full_name: document.getElementById('edit-cand-name').value,
        email: document.getElementById('edit-cand-email').value,
        training_track: document.getElementById('edit-cand-track').value,
        is_active: document.getElementById('edit-cand-status').value === "true"
    };
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(candidateData)
        });
        if (response.ok) {
            bootstrap.Modal.getInstance(document.getElementById('editCandidateModal')).hide();
            loadCandidates(0, "");
            if(typeof fetchAllCandidatesMap === 'function') fetchAllCandidatesMap();
            
            const dashDatePicker = document.getElementById('dashboard-date-picker');
            if(typeof loadDashboard === 'function') loadDashboard(dashDatePicker ? dashDatePicker.value : today);
        }
    } catch (error) { console.error(error); }
});

function exportCSV() {
    window.location.href = `${API_BASE_URL}/candidates/export/csv`;
}

// Initial load for candidates table & Auto Refresh for Search
document.addEventListener("DOMContentLoaded", () => {
    loadCandidates(0, "");
    
    const searchInput = document.getElementById('search-input');
    if(searchInput) {
        searchInput.addEventListener('input', function(e) {
            if (e.target.value.trim() === "") {
                searchCandidates();
            }
        });
    }
});