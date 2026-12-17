# Backend setup

The API uses MySQL when it can connect, and keeps the existing SQLite fallback for local development.

1. Start MySQL and create a database user with permission to create/use `sociosolve_db`.
2. Configure `backend/.env` with your own connection details:

   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=sociosolve_db
   SESSION_SECRET=replace_with_a_long_random_secret
   APP_URL=http://localhost:5000
   SMTP_HOST=smtp.example.com
   SMTP_PORT=587
   SMTP_USER=your_smtp_username
   SMTP_PASSWORD=your_smtp_password
   SMTP_FROM=SocioSolve <no-reply@example.com>
   ```

   Use a unique random `SESSION_SECRET` and keep it private. Changing it invalidates existing sign-in sessions. Configure SMTP credentials from your email provider; `APP_URL` must be the public URL where users open SocioSolve. For Gmail, use an app password rather than your regular account password.
3. Start the API from the project root with `node backend/server.js`. The database tables, including the user password-hash column, are created or migrated on startup.
4. Open the frontend and choose **Create account**. Users can select **Forgot password?** on the sign-in form to receive a single-use reset link that expires after 15 minutes.

Check `/api/health` to see which database engine is active. If MySQL is unavailable or its credentials are incorrect, the API reports that it is using SQLite instead.
