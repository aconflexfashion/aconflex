# PythonAnywhere Frontend Preview Deployment (Storefront + Admin UI)

1. Build both frontends locally:
   ```bash
   npm run build
   ```
2. On PythonAnywhere, go to **Files** and create:
   - `/home/<YOUR_USERNAME>/aconflex/storefront/` -> upload all contents of `storefront/dist/`
   - `/home/<YOUR_USERNAME>/aconflex/admin/` -> upload all contents of `admin/dist/`
3. Go to **Web** -> **Add a new web app** -> **Flask** (Python 3.10+).
4. Replace the generated `flask_app.py` with `infrastructure/pythonanywhere/flask_app.py` and update `YOUR_USERNAME`.
5. Click **Reload** on the **Web** tab.
   - Storefront: `https://<YOUR_USERNAME>.pythonanywhere.com/`
   - Admin UI: `https://<YOUR_USERNAME>.pythonanywhere.com/admin/`
