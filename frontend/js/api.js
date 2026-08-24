// frontend/js/api.js

const API_BASE_URL = 'http://localhost:8000/api';
const today = new Date().toISOString().split('T')[0];

// Global candidate map ensuring name lookup works across all tabs
window.candidateMap = {};

// Fetches names for dropdowns and tables ONCE
async function fetchAllCandidatesMap() {
    try {
        const response = await fetch(`${API_BASE_URL}/candidates/?limit=1000`);
        if (response.ok) {
            const candidates = await response.json();
            const selectDropdown = document.getElementById('status-cand-id');
            const filterDropdown = document.getElementById('filter-cand-id');
            
            if (selectDropdown) selectDropdown.innerHTML = '<option value="" disabled selected>Select an Intern...</option>';
            if (filterDropdown) filterDropdown.innerHTML = '<option value="">All Candidates</option>';

            candidates.forEach(cand => {
                window.candidateMap[cand.id] = cand.full_name;
                
                if(cand.is_active) {
                    if (selectDropdown) selectDropdown.innerHTML += `<option value="${cand.id}">${cand.full_name} (${cand.training_track})</option>`;
                    if (filterDropdown) filterDropdown.innerHTML += `<option value="${cand.id}">${cand.full_name} (${cand.training_track})</option>`;
                }
            });

            // Trigger Status Table load only after map is ready
            if (typeof loadStatuses === 'function') {
                loadStatuses();
            }
        }
    } catch (error) {
        console.error("Error fetching global candidate map:", error);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    fetchAllCandidatesMap();
});