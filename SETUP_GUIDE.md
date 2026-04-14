# 🛠️ Professional Setup & Installation Guide

This guide will help you set up the full professional stack for the **Automated Fabric Inspection & Processing System**.

## 1. Environment Requirements
You need to install **Node.js** to run the frontend and mobile applications.

- **Node.js (LTS Version)**: [Download here](https://nodejs.org/)
- **Python (3.9+)**: [Download here](https://www.python.org/)

---

## 2. Backend Setup (FastAPI)
The backend handles the AI inspection logic and hardware simulation.

1. Open your terminal in the project root: `c:\Users\Palak Verma\OneDrive\Desktop\AI MODEL`
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Start the backend server:
   ```bash
   python backend/main.py
   ```
   *The API will be available at `http://127.0.0.1:8000`*

---

## 3. Web Dashboard Setup (React.js)
A modern, high-performance dashboard built with **Vite** and **Tailwind CSS**.

1. Navigate to the web folder:
   ```bash
   cd web_dashboard
   ```
2. Install packages:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open the URL provided in the terminal (usually `http://localhost:5173`).

---

## 4. Mobile App Setup (React Native / Expo)
A cross-platform mobile application for real-time fabric monitoring.

1. Navigate to the mobile folder:
   ```bash
   cd mobile_app
   ```
2. Install the **Expo CLI**:
   ```bash
   npm install --global expo-cli
   ```
3. Install project dependencies:
   ```bash
   npm install
   ```
4. Start the mobile app:
   ```bash
   npx expo start
   ```
5. **To see it on your phone**:
   - Download the **Expo Go** app from the App Store or Play Store.
   - Scan the QR code displayed in your terminal.
   - *Note: Ensure your phone and laptop are on the same Wi-Fi.*

---

## 🛡️ Key Features Implemented
- **React.js Dashboard**: High-fidelity signal flow bridge, real-time camera capture, and telemetry.
- **React Native App**: Pocket monitor with live sensors (Speed, Temperature) and quality stats.
- **FastAPI Integration**: Unified API serving both web and mobile clients simultaneously.

---

> [!IMPORTANT]
> **Production Note**: For the mobile app to communicate with the backend, update the `API_BASE` in `mobile_app/App.js` to your computer's Local IP address (e.g., `192.168.x.x`).
