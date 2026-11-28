# 🛡️ Rahat Setu
### Multi-Hazard Disaster Response & Coordination Platform

**Rahat Setu** is a unified, role-based disaster response and emergency coordination platform designed to improve disaster awareness, incident reporting, and rescue coordination in high-risk regions such as Uttarakhand.

The platform aims to connect **Citizens, Control Room Administrators, Field Rescue Teams, and Hospitals (MSCC)** through a shared operational system, reducing information silos and improving coordination during emergencies.

It focuses on four major disaster categories:

- 🌊 Floods
- 🔥 Forest Fires
- 🌍 Earthquakes
- ⛰️ Landslides

By combining geospatial information systems (GIS), AI-assisted hazard analysis, citizen reporting, and emergency resource coordination, Rahat Setu aims to support faster and more informed disaster response.

---

## 📌 Table of Contents

- [Problem Statement](#-problem-statement)
- [Project Objectives](#-project-objectives)
- [Key Features](#-key-features)
- [Supported Disaster Categories](#-supported-disaster-categories)
- [User Roles](#-user-roles)
- [Technology Stack](#-technology-stack)
- [System Workflow](#-system-workflow)
- [Project Architecture](#-project-architecture)
- [Getting Started](#-getting-started)
- [Project Structure](#-project-structure)
- [Screenshots](#-screenshots)
- [AI and ML Integration](#-ai-and-ml-integration)
- [Future Scope](#-future-scope)
- [Contributors](#-contributors)

---

## 🚨 Problem Statement

During natural disasters, emergency information is often distributed across multiple sources and organisations.

Citizens may struggle to report emergencies, locate nearby medical facilities, or receive timely information. Rescue teams and control rooms may also face difficulties coordinating incident reports, affected locations, and available resources.

Rahat Setu addresses this challenge by proposing a centralised platform where citizens and emergency response stakeholders can share information and coordinate disaster-related activities.

## 🎯 Project Objectives

- Provide a unified platform for multi-hazard incident reporting.
- Enable citizens to submit emergency SOS requests with location information.
- Display disaster incidents through an interactive GIS interface.
- Support AI-assisted hazard detection and risk assessment.
- Help identify nearby hospitals and emergency shelters.
- Enable administrators to monitor and manage incident reports.
- Improve coordination between control rooms, rescue teams, and healthcare facilities.

## ✨ Key Features

### 1. Citizen Portal
- Citizen registration and authentication.
- Multi-hazard incident reporting.
- Location-based incident submission.
- Emergency SOS functionality.
- Access to disaster alerts.
- Nearby hospital and shelter discovery.

### 2. Control Room Dashboard
- Centralised incident monitoring.
- View submitted citizen reports.
- Review and verify reported incidents.
- Monitor emergency requests.
- Assign incidents to rescue teams.
- Update incident response statuses.

### 3. Rescue Team Portal
- View assigned emergency incidents.
- Access incident location information.
- Monitor assignment status.
- Update rescue operation progress.

### 4. Hospital (MSCC) Portal
- View incoming emergency coordination requests.
- Display hospital resource information.
- Monitor trauma, ICU, and general bed availability.

### 5. Shared GIS Interface
- Interactive geographical map.
- Incident location markers.
- Hospital and shelter locations.
- Hazard-prone area visualisation.
- Location-based emergency coordination.

### 6. AI-Assisted Disaster Analysis
- Flood water-level forecasting.
- Forest-fire and smoke detection.
- Earthquake-related building damage assessment.
- Landslide susceptibility assessment.

---

## 🌍 Supported Disaster Categories

| Disaster | Proposed Analysis |
|---|---|
| Flood | Water-level forecasting and inundation risk assessment |
| Forest Fire | Visual fire and smoke detection |
| Earthquake | Post-disaster building damage assessment |
| Landslide | Geographic susceptibility and risk mapping |

## 👥 User Roles

Rahat Setu is designed around four primary user roles.

| User Role | Primary Responsibility |
|---|---|
| Citizen | Report incidents and request emergency assistance |
| Control Room Admin | Monitor incidents and coordinate response |
| Rescue Team | Respond to assigned emergencies |
| Hospital (MSCC) | Share medical resource and emergency-care information |

## 🛠️ Technology Stack

The following technologies form the planned application architecture. Update this section to reflect the libraries and services actually used in the repository.

| Layer | Technology |
|---|---|
| Frontend | React.js, JavaScript |
| Build Tool | Vite |
| Styling | CSS / Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| Real-Time Communication | Socket.IO |
| AI / Computer Vision | Python, YOLOv8 |
| AI Model API | FastAPI |
| Maps | Leaflet, OpenStreetMap |
| Version Control | Git, GitHub |

## 🔄 System Workflow

1. Citizens access the Rahat Setu platform.
2. They view disaster-related information and submit incident reports.
3. The system records incident details and geographical coordinates.
4. The Control Room Dashboard displays submitted incidents.
5. Administrators review reports and coordinate available rescue resources.
6. Rescue teams receive their assigned incident information.
7. Hospitals can provide relevant emergency-care and resource information.
8. Incident statuses are updated as the response progresses.

## 🏗️ Project Architecture

```text
                 RAHAT SETU
                      |
          +-----------+-----------+
          |                       |
     Citizen Portal          Admin Portal
          |                       |
          +-----------+-----------+
                      |
               Backend APIs
                      |
          +-----------+-----------+
          |           |           |
       MongoDB    Socket.IO    FastAPI
                                  |
                           AI/ML Modules
                                  |
                      +-----------+-----------+
                      |           |           |
                    Flood       Fire       Damage/
                  Analysis   Detection   Landslide
```

The architecture is intended to connect frontend interfaces, backend services, persistent storage, real-time communication, and AI-assisted analysis.

## 🚀 Getting Started

### Prerequisites

Install the following before running the project:

- Node.js and npm
- Git
- MongoDB (local installation or Atlas account)
- Python (if running the AI service)

### 1. Clone the repository

```bash
git clone https://github.com/Kiranbhandari857/rahat-setu.git
```

### 2. Navigate to the project directory

```bash
cd rahat-setu
```

### 3. Install dependencies

For a React + Vite frontend:

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the appropriate project directory.

Example:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Do not commit actual passwords, API keys, or secret credentials to GitHub.

### 5. Start the development server

For a Vite frontend:

```bash
npm run dev
```

For a Node.js backend, use the start script configured in its `package.json`, for example:

```bash
npm run dev
```

**Note:** These commands are starter instructions. The exact commands and environment variables depend on the repository's actual folder structure and configuration.

---

## 📁 Project Structure

A possible organisation for the project:

```text
rahat-setu/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── assets/
│   │   ├── services/
│   │   └── App.jsx
│   └── package.json
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── config/
│   └── server.js
│
├── ai-service/
│   ├── models/
│   ├── inference/
│   └── main.py
│
├── README.md
└── .gitignore
```

The structure above is illustrative; adjust it to match the actual repository.

## 🖥️ Screenshots

Add screenshots of the actual application here as development progresses.

### Citizen Portal

<!-- Add citizen dashboard screenshot here -->

### Multi-Hazard Incident Reporting

<!-- Add incident reporting screenshot here -->

### GIS Disaster Map

<!-- Add GIS map screenshot here -->

### Control Room Dashboard

<!-- Add admin dashboard screenshot here -->

## 🤖 AI and ML Integration

Rahat Setu aims to incorporate AI-assisted analysis for different disaster categories.

| Module | Intended Approach |
|---|---|
| Flood Analysis | LSTM-based water-level forecasting |
| Forest Fire Detection | YOLO-based visual detection |
| Earthquake Damage Assessment | Deep-learning image segmentation and classification |
| Landslide Assessment | Machine-learning susceptibility mapping |

The AI components are intended to support disaster awareness and response planning. Their outputs should be treated as decision-support information rather than official disaster warnings.

## 🔮 Future Scope

- Integration with verified government disaster information sources.
- Real-time weather and environmental data.
- Advanced GIS-based evacuation route planning.
- Automated emergency notification services.
- Live rescue team location tracking.
- Improved AI models trained on regional disaster datasets.
- Multilingual citizen support.
- Mobile application integration.
- Advanced hospital and shelter resource management.

## 👨‍💻 Contributors

**Project:** Rahat Setu

**Repository:** [Kiranbhandari857/rahat-setu](https://github.com/Kiranbhandari857/rahat-setu)

Contributions, suggestions, and feedback are welcome.

---

<p align="center">
  **Rahat Setu — Connecting People, Information, and Emergency Response.**
</p>