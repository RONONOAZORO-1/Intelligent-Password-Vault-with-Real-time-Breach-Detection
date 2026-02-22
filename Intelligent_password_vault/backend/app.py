'''
from flask import Flask, request, jsonify
from flask_cors import CORS
from models import db, User, Vault
from crypto_utils import *
from zxcvbn import zxcvbn
import random, string, hashlib, requests

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///vault.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

with app.app_context():
    db.create_all()

# ---------------- REGISTER ----------------
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    hashed = hash_master_password(data["password"])

    user = User(email=data["email"], password_hash=hashed)
    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User Registered"})

# ---------------- LOGIN ----------------
@app.route("/login", methods=["POST"])
def login():
    data = request.json
    user = User.query.filter_by(email=data["email"]).first()

    if user and verify_master_password(user.password_hash, data["password"]):
        return jsonify({"message": "Login Success", "user_id": user.id})

    return jsonify({"error": "Invalid credentials"}), 401

# ---------------- ADD PASSWORD ----------------
@app.route("/vault/add", methods=["POST"])
def add_password():
    data = request.json
    encrypted = encrypt_password(data["password"], data["master"])

    entry = Vault(
        user_id=data["user_id"],
        website=data["website"],
        username=data["username"],
        encrypted_password=encrypted
    )
    db.session.add(entry)
    db.session.commit()

    return jsonify({"message": "Password Stored"})

# ---------------- GET PASSWORDS ----------------
@app.route("/vault/get/<int:user_id>", methods=["POST"])
def get_passwords(user_id):
    data = request.json
    entries = Vault.query.filter_by(user_id=user_id).all()

    result = []
    for e in entries:
        decrypted = decrypt_password(e.encrypted_password, data["master"])
        result.append({
            "website": e.website,
            "username": e.username,
            "password": decrypted
        })

    return jsonify(result)

# ---------------- PASSWORD SECURITY CHECK ----------------
def generate_strong_password():
    chars = string.ascii_letters + string.digits + "!@#$%^&*()"
    return ''.join(random.choice(chars) for _ in range(14))

@app.route("/vault/security-check/<int:user_id>", methods=["POST"])
def security_check(user_id):
    data = request.json
    entries = Vault.query.filter_by(user_id=user_id).all()

    passwords, weak = [], []

    for e in entries:
        decrypted = decrypt_password(e.encrypted_password, data["master"])
        passwords.append(decrypted)
        if zxcvbn(decrypted)["score"] < 3:
            weak.append(e.website)

    reused = len(passwords) != len(set(passwords))

    return jsonify({
        "weak_password_sites": weak,
        "reused_password_detected": reused,
        "recommended_password": generate_strong_password()
    })

# ---------------- BREACH CHECK ----------------
def check_breach(password):
    sha1 = hashlib.sha1(password.encode()).hexdigest().upper()
    prefix, suffix = sha1[:5], sha1[5:]
    res = requests.get(f"https://api.pwnedpasswords.com/range/{prefix}")
    return suffix in res.text

@app.route("/vault/breach-check/<int:user_id>", methods=["POST"])
def breach_check(user_id):
    data = request.json
    entries = Vault.query.filter_by(user_id=user_id).all()

    breached = []
    for e in entries:
        decrypted = decrypt_password(e.encrypted_password, data["master"])
        if check_breach(decrypted):
            breached.append(e.website)

    return jsonify({"breached_sites": breached})

if __name__ == "__main__":
    app.run(debug=True)
'''
from flask import Flask, request, jsonify
from flask_cors import CORS
from models import db, User, Vault
from crypto_utils import *
from zxcvbn import zxcvbn
import random, string, hashlib, requests

app = Flask(__name__)
CORS(app)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///vault.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

with app.app_context():
    db.create_all()

# ---------------- REGISTER ----------------
@app.route("/register", methods=["POST"])
def register():
    data = request.json

    if not data.get("email") or not data.get("password"):
        return jsonify({"error": "All fields required"}), 400

    existing = User.query.filter_by(email=data["email"]).first()
    if existing:
        return jsonify({"error": "Email already registered"}), 400

    hashed = hash_master_password(data["password"])
    user = User(email=data["email"], password_hash=hashed)
    db.session.add(user)
    db.session.commit()

    return jsonify({"message": "User Registered"})

# ---------------- LOGIN ----------------
@app.route("/login", methods=["POST"])
def login():
    data = request.json
    user = User.query.filter_by(email=data["email"]).first()

    if user and verify_master_password(user.password_hash, data["password"]):
        return jsonify({"message": "Login Success", "user_id": user.id})

    return jsonify({"error": "Invalid credentials"}), 401

# ---------------- ADD PASSWORD ----------------
@app.route("/vault/add", methods=["POST"])
def add_password():
    data = request.json

    encrypted = encrypt_password(data["password"], data["master"])

    entry = Vault(
        user_id=data["user_id"],
        website=data["website"],
        username=data["username"],
        encrypted_password=encrypted
    )

    db.session.add(entry)
    db.session.commit()

    return jsonify({"message": "Password Stored"})

# ---------------- GET PASSWORDS ----------------
@app.route("/vault/get/<int:user_id>", methods=["POST"])
def get_passwords(user_id):
    data = request.json
    entries = Vault.query.filter_by(user_id=user_id).all()

    result = []
    for e in entries:
        decrypted = decrypt_password(e.encrypted_password, data["master"])
        result.append({
            "id": e.id,
            "website": e.website,
            "username": e.username,
            "password": decrypted,
            "created": e.created_at.strftime("%Y-%m-%d")
        })

    return jsonify(result)

# ---------------- DELETE PASSWORD ----------------
@app.route("/vault/delete/<int:id>", methods=["DELETE"])
def delete_password(id):
    entry = Vault.query.get(id)
    if not entry:
        return jsonify({"error": "Not found"}), 404

    db.session.delete(entry)
    db.session.commit()
    return jsonify({"message": "Deleted"})

# ---------------- UPDATE PASSWORD ----------------
@app.route("/vault/update/<int:id>", methods=["PUT"])
def update_password(id):
    data = request.json
    entry = Vault.query.get(id)

    if not entry:
        return jsonify({"error": "Not found"}), 404

    entry.website = data["website"]
    entry.username = data["username"]
    entry.encrypted_password = encrypt_password(data["password"], data["master"])

    db.session.commit()
    return jsonify({"message": "Updated"})

# ---------------- SECURITY CHECK ----------------
def generate_strong_password():
    chars = string.ascii_letters + string.digits + "!@#$%^&*()"
    return ''.join(random.choice(chars) for _ in range(14))

@app.route("/vault/security-check/<int:user_id>", methods=["POST"])
def security_check(user_id):
    data = request.json
    entries = Vault.query.filter_by(user_id=user_id).all()

    passwords, weak = [], []

    for e in entries:
        decrypted = decrypt_password(e.encrypted_password, data["master"])
        passwords.append(decrypted)
        if zxcvbn(decrypted)["score"] < 3:
            weak.append(e.website)

    reused = len(passwords) != len(set(passwords))

    return jsonify({
        "weak_password_sites": weak,
        "reused_password_detected": reused,
        "recommended_password": generate_strong_password()
    })

# ---------------- BREACH CHECK ----------------
def check_breach(password):
    sha1 = hashlib.sha1(password.encode()).hexdigest().upper()
    prefix, suffix = sha1[:5], sha1[5:]
    res = requests.get(f"https://api.pwnedpasswords.com/range/{prefix}")
    return suffix in res.text

@app.route("/vault/breach-check/<int:user_id>", methods=["POST"])
def breach_check(user_id):
    data = request.json
    entries = Vault.query.filter_by(user_id=user_id).all()

    breached = []
    for e in entries:
        decrypted = decrypt_password(e.encrypted_password, data["master"])
        if check_breach(decrypted):
            breached.append(e.website)

    return jsonify({"breached_sites": breached})

if __name__ == "__main__":
    app.run(debug=True)