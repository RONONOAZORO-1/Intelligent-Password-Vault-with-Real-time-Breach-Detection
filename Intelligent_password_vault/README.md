# 🔐 Intelligent Password Vault with Real-Time Breach Detection

A secure, modern password management application with encryption, security analysis, and breach detection capabilities.

## Features

- 🔒 **Secure Password Storage** - Encrypted password vault using Fernet encryption
- 🔑 **Master Password Protection** - Argon2 hashing for master password security
- 🎨 **Modern UI** - Beautiful, responsive user interface
- 🔍 **Search & Filter** - Quickly find passwords by website or username
- ✏️ **Edit & Delete** - Manage your passwords easily
- 📋 **Copy to Clipboard** - One-click copy for usernames and passwords
- 🎲 **Password Generator** - Generate strong passwords instantly
- 🛡️ **Security Analysis** - Detect weak passwords and password reuse
- 🔍 **Breach Detection** - Check if your passwords have been compromised using Have I Been Pwned API
- 👁️ **Show/Hide Passwords** - Toggle password visibility

## Tech Stack

### Backend
- **Flask** - Python web framework
- **SQLAlchemy** - Database ORM
- **Cryptography** - Fernet encryption for password storage
- **Argon2** - Secure password hashing
- **zxcvbn** - Password strength analysis
- **Have I Been Pwned API** - Breach detection

### Frontend
- **HTML5** - Modern markup
- **CSS3** - Responsive design with gradients and animations
- **Vanilla JavaScript** - No framework dependencies

## Installation

### Prerequisites
- Python 3.7 or higher
- pip (Python package manager)

### Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/intelligent-password-vault.git
   cd intelligent-password-vault
   ```

2. **Install backend dependencies**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. **Run the backend server**
   ```bash
   python app.py
   ```
   The server will start on `http://127.0.0.1:5000`

4. **Open the frontend**
   - Option A: Simply open `frontend/index.html` in your web browser
   - Option B: Use a local HTTP server:
     ```bash
     cd frontend
     python -m http.server 8000
     ```
     Then navigate to `http://localhost:8000` in your browser

## Usage

1. **Register** - Create a new account with your email and master password
2. **Login** - Access your vault with your credentials
3. **Add Passwords** - Store passwords for different websites
4. **Manage** - View, edit, delete, or copy your stored passwords
5. **Security Scan** - Check for weak passwords and breaches

## Security Features

- **Encryption**: All passwords are encrypted using Fernet symmetric encryption
- **Master Password**: Protected with Argon2, a memory-hard hashing algorithm
- **Breach Detection**: Checks passwords against Have I Been Pwned database
- **Password Strength**: Analyzes password strength using zxcvbn algorithm

## Project Structure

```
intelligent-password-vault/
├── backend/
│   ├── app.py              # Flask application and API routes
│   ├── models.py           # Database models
│   ├── crypto_utils.py     # Encryption and hashing utilities
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── index.html          # Login/Register page
│   ├── dashboard.html      # Main vault interface
│   ├── security.html       # Security analysis page
│   ├── script.js           # Frontend JavaScript
│   └── style.css           # Styling
└── README.md               # This file
```

## API Endpoints

- `POST /register` - Register a new user
- `POST /login` - Login and get user ID
- `POST /vault/add` - Add a new password entry
- `POST /vault/get/<user_id>` - Get all passwords for a user
- `PUT /vault/update/<id>` - Update a password entry
- `DELETE /vault/delete/<id>` - Delete a password entry
- `POST /vault/security-check/<user_id>` - Run security analysis
- `POST /vault/breach-check/<user_id>` - Check for breached passwords

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the MIT License.

## Disclaimer

This is an educational project. For production use, consider additional security measures and professional security audits.
