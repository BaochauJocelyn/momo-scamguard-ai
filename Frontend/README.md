# MoMo ScamGuard AI — Frontend

## 1. Overview

The frontend of **MoMo ScamGuard AI** provides a user interface for uploading screenshots, viewing extracted text, and understanding potential scam risks.

It communicates with the backend APIs to display analysis results in a structured and user-friendly format.

## 2. Main Features

- **Screenshot Upload:** Allows users to upload images for analysis.
- **Loading State:** Displays a loading state while the system processes uploaded content.
- **Error Handling:** Provides feedback when an API request fails.
- **Empty State:** Displays appropriate information when no analysis results are available.
- **Context Report:** Presents context analysis, detected entities, semantic primitives, and evidence.
- **Payment Analysis:** Displays detected payment amounts, recipient information, and payment risk indicators.
- **Network Analysis:** Displays extracted entities and their message-level associations.
- **Final Assessment:** Presents the overall risk level, reasons, and safety recommendations.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend framework |
| React | User interface components |
| JavaScript / TypeScript | Application development |
| CSS / Styling libraries | Interface styling |
| Fetch / API service | Backend communication |

The exact versions and additional dependencies are specified in `package.json`.

## 4. Project Structure

```text
frontend/
├── app/
│   └── ...
│
├── components/
│   └── ...
│
├── data/
│   └── ...
│
├── public/
│   └── ...
│
├── services/
│   └── ...
│
├── types/
│   └── ...
│
├── package.json
├── package-lock.json
├── next-env.d.ts
├── .gitignore
└── README.md
```

### Main Directories

- `app/`: Application pages and routing.
- `components/`: Reusable UI components, including upload and report components.
- `data/`: Application data and supporting configuration.
- `public/`: Static assets such as images and icons.
- `services/`: API communication and application services.
- `types/`: Type definitions, if used by the application.

## 5. Installation

### Requirements

- Node.js (LTS recommended)
- npm
- Git

### Step 1: Install dependencies

Open a terminal in the frontend directory:

```bash
npm install
```

### Step 2: Configure the backend API

Configure the backend API base URL according to the API service configuration in the `services/` directory.

If the application uses environment variables, create the appropriate local environment file based on the variable names used in the source code.

Do not commit `.env.local` or other files containing private credentials.

Make sure the backend server is running and accessible before testing the full application.

### Step 3: Start the development server

```bash
npm run dev
```

Open the local development URL displayed in the terminal. The default Next.js development URL is:

```text
http://localhost:3000
```

## 6. Application Workflow

```text
User Opens Application
          |
          v
Upload Screenshot
          |
          v
Frontend Sends Request
          |
          v
Backend Processes Image
          |
          v
Frontend Receives Analysis
          |
          v
Display Analysis Reports
          |
          v
Show Final Risk Assessment
```

## 7. Analysis Interface

The application displays four main analysis sections:

### 1. Context Analysis
Displays the extracted message text, risk level, semantic primitives, detected entities, and supporting evidence.

### 2. Payment Analysis
Displays detected amounts, recipient information, payment purpose, and payment-related findings.

### 3. Network Analysis
Displays extracted entities and their relationships within the analyzed message.

### 4. Final Assessment
Displays the combined risk level, reasons behind the assessment, and recommended safety actions.

## 8. Error and Loading States

The frontend handles several application states:

- **Loading:** Indicates that analysis is in progress.
- **Error:** Informs users when a request fails.
- **Empty:** Displays a suitable message when no results are available.
- **Success:** Displays the analysis report after receiving a successful response.

## 9. Limitations

- The application requires a running and accessible backend for analysis.
- Results depend on the accuracy of OCR and AI processing.
- The frontend presents risk assessments as guidance rather than definitive fraud determinations.
- Network relationships represent associations found in the analyzed message, not independently verified relationships.

## 10. Credits

This frontend is part of the MoMo ScamGuard AI project and uses Next.js, React, and the dependencies specified in `package.json`.

---

**Project:** MoMo ScamGuard AI  
**Component:** Frontend  
**Version:** 1.0.0
