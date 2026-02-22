const API = "http://127.0.0.1:5000";

// Check if user is logged in on dashboard
if (window.location.pathname.includes('dashboard.html')) {
    if (!localStorage.getItem("uid")) {
        window.location = "index.html";
    }
}

// Utility Functions
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease-out reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function getMasterPassword() {
    const stored = sessionStorage.getItem('masterPassword');
    if (stored) return stored;
    
    const master = prompt("Enter your Master Password:");
    if (master) {
        sessionStorage.setItem('masterPassword', master);
        return master;
    }
    return null;
}

function togglePassword(inputId) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
    } else {
        input.type = 'password';
    }
}

function generatePassword() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
    let password = '';
    for (let i = 0; i < 16; i++) {
        password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    document.getElementById('vaultpass').value = password;
    document.getElementById('vaultpass').type = 'text';
    showToast('Password generated!', 'success');
}

async function copyToClipboard(text, type) {
    try {
        await navigator.clipboard.writeText(text);
        showToast(`${type} copied to clipboard!`, 'success');
    } catch (err) {
        showToast('Failed to copy. Please select and copy manually.', 'error');
    }
}

function getWebsiteIcon(website) {
    if (!website) return '🔒';
    const firstLetter = website.charAt(0).toUpperCase();
    return firstLetter;
}

// Registration
async function register() {
    if(!email.value || !password.value){
        showToast("Please fill all fields", 'error');
        return;
    }

    try {
        const res = await fetch(API + "/register", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({
                email: email.value,
                password: password.value
            })
        });

        const data = await res.json();
        if (res.ok) {
            showToast(data.message || "Registration successful!", 'success');
            setTimeout(() => {
                email.value = '';
                password.value = '';
            }, 1000);
        } else {
            showToast(data.error || "Registration failed", 'error');
        }
    } catch (error) {
        showToast("Connection error. Please check if server is running.", 'error');
    }
}

// Login
async function login() {
    if(!email.value || !password.value){
        showToast("Please fill all fields", 'error');
        return;
    }

    try {
        const res = await fetch(API + "/login", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({
                email: email.value,
                password: password.value
            })
        });

        const data = await res.json();
        if(data.user_id){
            localStorage.setItem("uid", data.user_id);
            sessionStorage.setItem('masterPassword', password.value);
            showToast("Login successful!", 'success');
            setTimeout(() => {
                window.location="dashboard.html";
            }, 500);
        } else {
            showToast(data.error || "Login failed. Check your credentials.", 'error');
        }
    } catch (error) {
        showToast("Connection error. Please check if server is running.", 'error');
    }
}

// Add Password
async function addPassword() {
    const websiteEl = document.getElementById('website');
    const usernameEl = document.getElementById('username');
    const vaultpassEl = document.getElementById('vaultpass');
    const masterEl = document.getElementById('master');

    if(!websiteEl.value || !usernameEl.value || !vaultpassEl.value || !masterEl.value){
        showToast("Please fill all fields", 'error');
        return;
    }

    try {
        const res = await fetch(API + "/vault/add", {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({
                user_id: localStorage.getItem("uid"),
                website: websiteEl.value,
                username: usernameEl.value,
                password: vaultpassEl.value,
                master: masterEl.value
            })
        });

        const data = await res.json();
        if (res.ok) {
            showToast("Password saved successfully!", 'success');
            websiteEl.value = '';
            usernameEl.value = '';
            vaultpassEl.value = '';
            // Keep master password for convenience (don't clear it)
            // Store it in session storage
            if (masterEl.value) {
                sessionStorage.setItem('masterPassword', masterEl.value);
            }
            setTimeout(() => loadVault(), 500);
        } else {
            showToast(data.error || "Failed to save password", 'error');
        }
    } catch (error) {
        showToast("Connection error. Please check if server is running.", 'error');
    }
}

// Load Vault
async function loadVault() {
    const vaultList = document.getElementById('vaultList');
    if (!vaultList) return;
    
    const masterInput = document.getElementById('master');
    const masterPassword = masterInput?.value || getMasterPassword();
    
    if (!masterPassword) {
        showToast("Master password required", 'error');
        return;
    }
    
    // Store master password in session if entered via input
    if (masterInput?.value) {
        sessionStorage.setItem('masterPassword', masterInput.value);
    }

    if (!localStorage.getItem("uid")) {
        window.location = "index.html";
        return;
    }

    vaultList.innerHTML = '<div style="text-align: center; padding: 20px;"><div class="loading"></div><p>Loading...</p></div>';

    try {
        const res = await fetch(API + "/vault/get/" + localStorage.getItem("uid"), {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({ master: masterPassword })
        });

        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.error || "Failed to load vault");
        }

        vaultList.innerHTML = "";

        if (data.length === 0) {
            vaultList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔒</div>
                    <p>No passwords stored yet. Add your first password above!</p>
                </div>
            `;
            return;
        }

        data.forEach(v => {
            const entryDiv = document.createElement('div');
            entryDiv.className = 'password-entry';
            entryDiv.setAttribute('data-website', v.website.toLowerCase());
            entryDiv.setAttribute('data-username', v.username.toLowerCase());
            
            entryDiv.innerHTML = `
                <div class="password-entry-header">
                    <h4>
                        <span class="website-icon">${getWebsiteIcon(v.website)}</span>
                        ${v.website}
                    </h4>
                    <div class="password-entry-actions">
                        <button class="small" onclick="editEntry(${v.id}, '${v.website.replace(/'/g, "\\'")}', '${v.username.replace(/'/g, "\\'")}', '${v.password.replace(/'/g, "\\'")}')">✏️ Edit</button>
                        <button class="small danger" onclick="deleteEntry(${v.id})">🗑️ Delete</button>
                    </div>
                </div>
                <div class="info-row">
                    <strong>Username:</strong>
                    <span>${v.username}</span>
                    <button class="small" onclick="copyToClipboard('${v.username.replace(/'/g, "\\'")}', 'Username')">📋 Copy</button>
                </div>
                <div class="password-field">
                    <input type="password" id="pass-${v.id}" value="${v.password.replace(/"/g, '&quot;')}" readonly>
                    <button class="small" onclick="togglePassword('pass-${v.id}')">👁️ Show</button>
                    <button class="small secondary" onclick="copyToClipboard('${v.password.replace(/'/g, "\\'")}', 'Password')">📋 Copy</button>
                </div>
                ${v.created ? `<div class="info-row"><strong>Created:</strong> <span>${v.created}</span></div>` : ''}
            `;
            
            vaultList.appendChild(entryDiv);
        });
        
        // Re-apply search filter if user had typed something
        filterVault();
    } catch (error) {
        vaultList.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">⚠️</div>
                <p>Error loading vault: ${error.message}</p>
                <button onclick="loadVault()" style="margin-top: 15px;">Retry</button>
            </div>
        `;
    }
}

// Delete Entry
async function deleteEntry(id){
    if (!confirm("Are you sure you want to delete this password entry?")) {
        return;
    }

    try {
        const res = await fetch(API + "/vault/delete/" + id, { method:"DELETE" });
        const data = await res.json();
        
        if (res.ok) {
            showToast("Password deleted successfully", 'success');
            loadVault();
        } else {
            showToast(data.error || "Failed to delete", 'error');
        }
    } catch (error) {
        showToast("Connection error", 'error');
    }
}

// Edit Entry
function editEntry(id, website, username, password) {
    document.getElementById('editId').value = id;
    document.getElementById('editWebsite').value = website;
    document.getElementById('editUsername').value = username;
    document.getElementById('editPassword').value = password;
    document.getElementById('editPassword').type = 'password';
    document.getElementById('editModal').classList.add('show');
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('show');
    document.getElementById('editPasswordForm').reset();
}

async function saveEdit() {
    const id = document.getElementById('editId').value;
    const website = document.getElementById('editWebsite').value;
    const username = document.getElementById('editUsername').value;
    const password = document.getElementById('editPassword').value;
    const master = document.getElementById('editMaster').value;

    if (!website || !username || !password || !master) {
        showToast("Please fill all fields", 'error');
        return;
    }

    try {
        const res = await fetch(API + "/vault/update/" + id, {
            method: "PUT",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                website: website,
                username: username,
                password: password,
                master: master
            })
        });

        const data = await res.json();
        if (res.ok) {
            showToast("Password updated successfully!", 'success');
            closeEditModal();
            setTimeout(() => loadVault(), 500);
        } else {
            showToast(data.error || "Failed to update", 'error');
        }
    } catch (error) {
        showToast("Connection error", 'error');
    }
}

// Filter Vault
function filterVault() {
    const searchBox = document.getElementById('searchBox');
    if (!searchBox) return;
    
    const filter = searchBox.value.toLowerCase().trim();
    const vaultList = document.getElementById('vaultList');
    if (!vaultList) return;
    
    const entries = vaultList.querySelectorAll('.password-entry');
    if (entries.length === 0) return;

    entries.forEach(entry => {
        const website = (entry.getAttribute('data-website') || '').toLowerCase();
        const username = (entry.getAttribute('data-username') || '').toLowerCase();
        
        if (!filter || website.includes(filter) || username.includes(filter)) {
            entry.style.display = '';
        } else {
            entry.style.display = 'none';
        }
    });
}

// Logout
function logout(){
    if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("uid");
        sessionStorage.removeItem('masterPassword');
        window.location="index.html";
    }
}

// Security Check Functions
async function runSecurity(){
    const masterEl = document.getElementById('master');
    const masterPassword = masterEl?.value || getMasterPassword();
    
    if (!masterPassword) {
        showToast("Master password required", 'error');
        return;
    }

    const securityResult = document.getElementById('securityResult');
    securityResult.innerHTML = '<div style="text-align: center;"><div class="loading"></div><p>Running security scan...</p></div>';

    try {
        const res = await fetch(API + "/vault/security-check/" + localStorage.getItem("uid"), {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({ master: masterPassword })
        });
        
        const d = await res.json();
        
        let html = '<div class="security-result">';
        html += '<h4>🛡️ Security Scan Results</h4>';
        
        if (d.weak_password_sites && d.weak_password_sites.length > 0) {
            html += '<p class="warning">⚠️ Weak Passwords Found:</p><ul>';
            d.weak_password_sites.forEach(site => {
                html += `<li>${site}</li>`;
            });
            html += '</ul>';
        } else {
            html += '<p class="success">✅ No weak passwords detected</p>';
        }
        
        if (d.reused_password_detected) {
            html += '<p class="warning">⚠️ Reused passwords detected! Use unique passwords for each site.</p>';
        } else {
            html += '<p class="success">✅ No password reuse detected</p>';
        }
        
        html += `<p><strong>Recommended Strong Password:</strong> <code>${d.recommended_password}</code></p>`;
        html += '</div>';
        
        securityResult.innerHTML = html;
    } catch (error) {
        securityResult.innerHTML = `<div class="security-result"><p class="warning">Error: ${error.message}</p></div>`;
    }
}

async function runBreach(){
    const masterEl = document.getElementById('master');
    const masterPassword = masterEl?.value || getMasterPassword();
    
    if (!masterPassword) {
        showToast("Master password required", 'error');
        return;
    }

    const securityResult = document.getElementById('securityResult');
    const currentContent = securityResult.innerHTML;
    securityResult.innerHTML = currentContent + '<div style="text-align: center; margin-top: 20px;"><div class="loading"></div><p>Checking for breaches...</p></div>';

    try {
        const res = await fetch(API + "/vault/breach-check/" + localStorage.getItem("uid"), {
            method:"POST",
            headers:{"Content-Type":"application/json"},
            body: JSON.stringify({ master: masterPassword })
        });
        
        const d = await res.json();
        
        let html = '<div class="security-result" style="margin-top: 20px;">';
        html += '<h4>🔍 Breach Check Results</h4>';
        
        if (d.breached_sites && d.breached_sites.length > 0) {
            html += '<p class="warning">⚠️ Breached Passwords Found:</p><ul>';
            d.breached_sites.forEach(site => {
                html += `<li class="warning">${site} - Change password immediately!</li>`;
            });
            html += '</ul>';
        } else {
            html += '<p class="success">✅ No breached passwords detected</p>';
        }
        html += '</div>';
        
        securityResult.innerHTML = currentContent + html;
    } catch (error) {
        securityResult.innerHTML = currentContent + `<div class="security-result"><p class="warning">Error: ${error.message}</p></div>`;
    }
}

// Auto-load vault on dashboard load
if (window.location.pathname.includes('dashboard.html')) {
    window.addEventListener('DOMContentLoaded', () => {
        // Check if master password is in session storage
        const masterPassword = sessionStorage.getItem('masterPassword');
        if (masterPassword) {
            // Set it in the input field if it exists
            const masterInput = document.getElementById('master');
            if (masterInput) {
                masterInput.value = masterPassword;
            }
            setTimeout(() => loadVault(), 500);
        } else {
            // Prompt for master password
            const master = getMasterPassword();
            if (master) {
                const masterInput = document.getElementById('master');
                if (masterInput) {
                    masterInput.value = master;
                }
                setTimeout(() => loadVault(), 500);
            }
        }
    });
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('editModal');
    if (event.target == modal) {
        closeEditModal();
    }
}
