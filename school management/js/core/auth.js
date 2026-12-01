
/* =====================================================
   STUDENT MANAGEMENT SYSTEM
   LOGIN AND REGISTRATION
   File: js/core/auth.js
===================================================== */

// LocalStorage keys
const USERS_KEY = "eduManageUsers";
const SESSION_KEY = "eduManageSession";

// Get saved users from LocalStorage
function getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || [];
}

// Save users to LocalStorage
function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Show a message to the user
function showMessage(message, type = "error") {
    alert(message);
}

// Generate a random password salt
function generateSalt() {
    const bytes = crypto.getRandomValues(new Uint8Array(16));

    return Array.from(bytes)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// Convert text into hexadecimal
function toHex(buffer) {
    return Array.from(new Uint8Array(buffer))
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");
}

// Hash password using PBKDF2
async function hashPassword(password, salt) {
    if (!crypto.subtle) {
        throw new Error(
            "Secure password hashing is unavailable. Run this website using Live Server."
        );
    }

    const encoder = new TextEncoder();

    const keyMaterial = await crypto.subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );

    const hash = await crypto.subtle.deriveBits(
        {
            name: "PBKDF2",
            salt: encoder.encode(salt),
            iterations: 100000,
            hash: "SHA-256"
        },
        keyMaterial,
        256
    );

    return toHex(hash);
}

// =====================================================
// REGISTRATION
// =====================================================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        // Get form values
        const name = document
            .getElementById("registerName")
            .value.trim();

        const email = document
            .getElementById("registerEmail")
            .value.trim()
            .toLowerCase();

        const password = document
            .getElementById("registerPassword")
            .value;

        const confirmPassword = document
            .getElementById("confirmPassword")
            .value;

        // Basic validation
        if (!name || !email || !password || !confirmPassword) {
            showMessage("Please fill in all fields.");
            return;
        }

        if (password.length < 8) {
            showMessage("Password must contain at least 8 characters.");
            return;
        }

        if (password !== confirmPassword) {
            showMessage("Passwords do not match.");
            return;
        }

        // Get existing users
        const users = getUsers();

        // Only allow the first account to be registered here
        const adminExists = users.some(user => user.role === "Admin");

        if (adminExists) {
            showMessage(
                "An administrator account already exists. Ask your administrator to create another account."
            );
            return;
        }

        // Check duplicate email
        const emailExists = users.some(user => user.email === email);

        if (emailExists) {
            showMessage("This email is already registered.");
            return;
        }

        try {

            // Generate salt and password hash
            const salt = generateSalt();
            const passwordHash = await hashPassword(password, salt);

            // Create administrator account
            const newUser = {
                id: "USR-" + Date.now(),
                name: name,
                email: email,
                passwordHash: passwordHash,
                salt: salt,
                role: "Admin",
                status: "Active",
                createdAt: new Date().toISOString()
            };

            // Save account
            users.push(newUser);
            saveUsers(users);

            showMessage(
                "Administrator account created successfully! Please log in."
            );

            // Go to login page
            window.location.href = "../../login.html";

        } catch (error) {
            console.error(error);
            showMessage(error.message || "Registration failed.");
        }

    });

}


// =====================================================
// LOGIN
// =====================================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        // Get login values
        const email = document
            .getElementById("loginEmail")
            .value.trim()
            .toLowerCase();

        const password = document
            .getElementById("loginPassword")
            .value;

        const rememberMe = document
            .getElementById("rememberMe").checked;

        // Validate empty fields
        if (!email || !password) {
            showMessage("Please enter your email and password.");
            return;
        }

        try {

            // Find account
            const users = getUsers();

            const user = users.find(account => account.email === email);

            if (!user) {
                showMessage("Incorrect email or password.");
                return;
            }

            if (user.status !== "Active") {
                showMessage("Your account is inactive. Contact the administrator.");
                return;
            }

            // Verify password
            const enteredHash = await hashPassword(
                password,
                user.salt
            );

            if (enteredHash !== user.passwordHash) {
                showMessage("Incorrect email or password.");
                return;
            }

            // Create login session
            const session = {
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                loginTime: new Date().toISOString()
            };

            // Remember me controls session storage
            if (rememberMe) {

                localStorage.setItem(
                    SESSION_KEY,
                    JSON.stringify(session)
                );

                sessionStorage.removeItem(SESSION_KEY);

            } else {

                sessionStorage.setItem(
                    SESSION_KEY,
                    JSON.stringify(session)
                );

                localStorage.removeItem(SESSION_KEY);
            }

            showMessage("Login successful!");

            // Open dashboard
            window.location.href = "index.html";

        } catch (error) {
            console.error(error);
            showMessage(error.message || "Login failed.");
        }

    });

}


// =====================================================
// PASSWORD VISIBILITY
// =====================================================

// =====================================================
// PASSWORD VISIBILITY
// =====================================================

const togglePassword = document.getElementById("togglePassword");

if (togglePassword) {

    togglePassword.addEventListener("click", function () {

        const passwordInput = document.getElementById("loginPassword");
        const eyeIcon = togglePassword.querySelector("i");

        if (passwordInput.type === "password") {

            passwordInput.type = "text";
            eyeIcon.classList.remove("fa-eye");
            eyeIcon.classList.add("fa-eye-slash");
            togglePassword.setAttribute("aria-label", "Hide password");

        } else {

            passwordInput.type = "password";
            eyeIcon.classList.remove("fa-eye-slash");
            eyeIcon.classList.add("fa-eye");
            togglePassword.setAttribute("aria-label", "Show password");

        }

    });

}


// =====================================================
// FORGOT PASSWORD MESSAGE
// =====================================================

const forgotPassword = document.getElementById("forgotPassword");

if (forgotPassword) {

    forgotPassword.addEventListener("click", function (event) {

        event.preventDefault();

        showMessage(
            "Password recovery is not available in this local demo. Contact your administrator."
        );

    });

}

// =====================================================
// DASHBOARD PROTECTION AND LOGOUT
// =====================================================

// Check whether this is the main dashboard page
const isDashboardPage =
    window.location.pathname.endsWith("/index.html") ||
    window.location.pathname.endsWith("/");

// Only run this section on the dashboard
if (isDashboardPage) {

    // Find the current login session
    function getCurrentSession() {

        const savedSession =
            localStorage.getItem(SESSION_KEY) ||
            sessionStorage.getItem(SESSION_KEY);

        return savedSession ? JSON.parse(savedSession) : null;
    }

    const currentUser = getCurrentSession();

    // Protect the dashboard
    if (!currentUser) {

        window.location.replace("login.html");

    } else {

        // Display the logged-in user's name
        const userNameElements =
            document.querySelectorAll("[data-user-name]");

        userNameElements.forEach(element => {
            element.textContent = currentUser.name;
        });

        // Display the user's role
        const userRoleElements =
            document.querySelectorAll("[data-user-role]");

       userRoleElements.forEach(element => {
            element.textContent = currentUser.role;
        });

        // Handle logout clicks
        // Handle both logout buttons
document.addEventListener("click", function (event) {

    const logoutButton = event.target.closest(
        "#logoutButton, #dropdownLogoutButton"
    );

    if (!logoutButton) return;

    event.preventDefault();

    const confirmLogout = confirm(
        "Are you sure you want to log out?"
    );

    if (confirmLogout) {

        // Remove the user's session
        localStorage.removeItem(SESSION_KEY);
        sessionStorage.removeItem(SESSION_KEY);

        // Return to login page
        window.location.replace("login.html");
    }

});

    }

}

