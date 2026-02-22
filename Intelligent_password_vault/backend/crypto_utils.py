from cryptography.fernet import Fernet
import base64, hashlib
from argon2 import PasswordHasher

ph = PasswordHasher()

def generate_key(secret: str):
    return base64.urlsafe_b64encode(hashlib.sha256(secret.encode()).digest())

def encrypt_password(password: str, secret: str):
    key = generate_key(secret)
    return Fernet(key).encrypt(password.encode()).decode()

def decrypt_password(encrypted: str, secret: str):
    key = generate_key(secret)
    return Fernet(key).decrypt(encrypted.encode()).decode()

def hash_master_password(password: str):
    return ph.hash(password)

def verify_master_password(hash, password):
    try:
        ph.verify(hash, password)
        return True
    except:
        return False
