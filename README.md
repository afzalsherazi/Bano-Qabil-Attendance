**Download for Windows:** https://github.com/afzalsherazi/Bano-Qabil-Attendance/releases/latest
# Bano Qabil Attendance (Electron)

Desktop app for teacher attendance at BQ Campus Battagram.

## Logins
- First launch: create the **Administrator** (campus coordinator).
- Four teacher logins are created from the timetable, PIN **1234** (usama, shams, essa, hammad). The Administrator can add, reset or delete teachers in the **Teachers** tab. Teachers can change their PIN in **Account**.
- Teachers submit attendance. The Administrator verifies it in the **Verify** tab. Only verified entries appear in reports by default.

## Logo
The Bano Qabil logo is already in `assets/logo.png` (shown in the app) and `build/icon.png` (the app icon). To change it, replace those two files (the icon must be square, 512x512 px).

## Run on a Windows PC
1. Install Node.js LTS from https://nodejs.org
2. In this folder: `npm install`, then `npm start`
3. Build the installer: `npm run dist` (the .exe appears in `dist/`)

## Build the .exe with GitHub (no setup on your PC)
1. Create a new repository on GitHub and upload all files of this folder (keep the `.github` folder).
2. Open the **Actions** tab, run **Build Windows installer** (it also runs on every push).
3. When it finishes, open the run and download **BanoQabil-Attendance-Setup** (contains the installer .exe).

## Where data is stored
On each PC in `%APPDATA%\Bano Qabil Attendance\data.json`. Use **Reports → Export backup** regularly.
Data is not shared between computers, so install the app on the coordinator's PC and let teachers log in there.
