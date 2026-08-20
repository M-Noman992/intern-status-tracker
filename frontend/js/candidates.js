// js/candidates.js
async function loadCandidates() {
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/`);
        const candidates = await response.json();
        
        const tbody = document.getElementById('candidates-table-body');
        const selectDropdown = document.getElementById('status-cand-id');
        const filterDropdown = document.getElementById('filter-cand-id'); 
        
        tbody.innerHTML = '';
        selectDropdown.innerHTML = '<option value="" disabled selected>Select an Intern...</option>';
        if(filterDropdown) filterDropdown.innerHTML = '<option value="">All Candidates</option>'; 

        candidates.forEach(cand => {
            const statusBadge = cand.is_active ? '<span class="badge bg-success">Active</span>' : '<span class="badge bg-danger">Inactive</span>';
            
            // Date ko khoobsurat format mein dikhane ke liye (e.g. Aug 20, 2026)
            const joinedDate = cand.created_at ? new Date(cand.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';

            // FIXED: Added the missing <td> for Joined Date so columns align correctly
            tbody.innerHTML += `
                <tr>
                    <td class="fw-bold text-secondary">#${cand.id}</td>
                    <td class="fw-bold">${cand.full_name}</td>
                    <td>${cand.email}</td>
                    <td><span class="badge bg-primary bg-opacity-10 text-primary">${cand.training_track}</span></td>
                    <td>${statusBadge}</td>
                    <td class="text-muted fw-semibold">${joinedDate}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-primary rounded-circle me-1" onclick="openEditCandidateModal(${cand.id}, '${cand.full_name}', '${cand.email}', '${cand.training_track}', ${cand.is_active})" title="Edit"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-sm btn-outline-danger rounded-circle" onclick="deleteCandidate(${cand.id})" title="Delete"><i class="fa-solid fa-trash"></i></button>
                    </td>
                </tr>
            `;
            
            if(cand.is_active) {
                selectDropdown.innerHTML += `<option value="${cand.id}">${cand.full_name} (${cand.training_track})</option>`;
            }
            if(filterDropdown) {
                filterDropdown.innerHTML += `<option value="${cand.id}">${cand.full_name} (${cand.training_track})</option>`;
            }
        });
    } catch (error) {
        console.error("Candidates Load Error:", error);
    }
}

document.getElementById('add-candidate-form').addEventListener('submit', async (e) => {
    e.preventDefault(); 
    const candidateData = {
        full_name: document.getElementById('cand-name').value,
        email: document.getElementById('cand-email').value,
        training_track: document.getElementById('cand-track').value,
        is_active: true
    };
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(candidateData)
        });
        if (response.ok) {
            alert("✅ Candidate successfully registered!");
            document.getElementById('add-candidate-form').reset();
            loadCandidates(); 
            loadDashboard(today);
        } else {
            const errData = await response.json();
            alert(`❌ Error: ${errData.detail}`); 
        }
    } catch (error) { console.error(error); }
});

// Delete Candidate Logic
async function deleteCandidate(id) {
    if (!confirm("⚠️ Warning: Are you sure you want to delete this candidate? All their daily statuses will also be deleted!")) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/${id}`, { method: 'DELETE' });
        if (response.ok) {
            alert("✅ Candidate deleted successfully!");
            loadCandidates();
            loadDashboard(today);
        } else {
            alert("❌ Failed to delete candidate.");
        }
    } catch (error) { console.error(error); }
}

// Open Edit Modal
function openEditCandidateModal(id, name, email, track, isActive) {
    document.getElementById('edit-cand-id').value = id;
    document.getElementById('edit-cand-name').value = name;
    document.getElementById('edit-cand-email').value = email;
    document.getElementById('edit-cand-track').value = track;
    document.getElementById('edit-cand-status').value = isActive.toString();
    
    new bootstrap.Modal(document.getElementById('editCandidateModal')).show();
}

// Save Edited Candidate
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
            alert("✅ Candidate updated successfully!");
            bootstrap.Modal.getInstance(document.getElementById('editCandidateModal')).hide();
            loadCandidates();
            loadDashboard(today);
        }
    } catch (error) { console.error(error); }
});

document.addEventListener("DOMContentLoaded", loadCandidates);