# Global Bank App

A typical web-based banking application frontend built with pure HTML, CSS, and Vanilla JavaScript.

## Features
- **Login / Authentication:** Simple login gateway to access the protected pages.
- **Dashboard:** Overview of account balance and recent activity.
- **Transactions:** Full list of historical transactions.
- **Transfer:** A simple form to simulate sending money to another recipient with balance validation.

## Running the Application
The application is a simple static site. You can run it via VS Code Tasks:
1. Open the Command Palette (`Ctrl+Shift+P`) and select **Tasks: Run Task** -> `Serve App`.
2. Navigate to `http://localhost:8000` in your web browser. 
3. Any mocked login credentials will let you pass.

Data is stored locally using `localStorage` to simulate a database.