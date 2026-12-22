import os
from flask import Flask, send_from_directory

app = Flask(__name__)

# Replace YOUR_USERNAME with your actual PythonAnywhere username
BASE_DIR = "/home/YOUR_USERNAME/aconflex"
STORE_DIR = os.path.join(BASE_DIR, "storefront")
ADMIN_DIR = os.path.join(BASE_DIR, "admin")


@app.route("/admin/", defaults={"path": ""})
@app.route("/admin/<path:path>")
def serve_admin(path):
    full_path = os.path.join(ADMIN_DIR, path)
    if path and os.path.isfile(full_path):
        return send_from_directory(ADMIN_DIR, path)
    return send_from_directory(ADMIN_DIR, "index.html")


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_store(path):
    full_path = os.path.join(STORE_DIR, path)
    if path and os.path.isfile(full_path):
        return send_from_directory(STORE_DIR, path)
    return send_from_directory(STORE_DIR, "index.html")
