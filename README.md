
# CertiTrack AI

**CertiTrack AI** is a certificate management and analysis web application that helps users organize certificates, extract their information, classify certificate difficulty, identify potential duplicates, compare rankings, and export their records.

It combines a React + TypeScript interface with an Express API and a local SQLite database. PDF text extraction and image OCR help turn uploaded certificate files into searchable records.

---

## 🚀 Features

### 📜 Certificate Library
- Upload multiple certificates in one operation.
- Supported formats: PDF, JPG, JPEG, and PNG.
- Review extracted certificate details and manage saved records.
- Organize certificates by learning platform.

### 🔍 Text Extraction
- Extract embedded text from PDFs using **unpdf**.
- Perform image OCR using **Tesseract.js**.
- Receive warnings when files are unreadable or need manual review.

### 🤖 AI-Powered Certificate Analysis
- Extract and identify certificate information.
- Classify certificate type and difficulty level.
- Evaluate difficulty using curriculum, prerequisites, assessments, and project complexity.
- Support four difficulty levels:
  - Beginner (Level 1)
  - Intermediate (Level 2)
  - Advanced (Level 3)
  - Unclassified (Level 0)
- Allow manual review when evidence is insufficient.

### 🧠 Duplicate Detection
- Compare certificate names, platforms, dates, skills, and extracted text.
- Use **TF-IDF** and **Cosine Similarity** to identify potentially duplicated certificates.
- Generate duplicate warnings for manual review.

### 🏆 Rankings & Analytics
- View overall and platform-wise certificate rankings.
- Apply standard competition ranking (1, 1, 3).
- Exclude unclassified certificates from rankings.
- Explore certificate statistics and platform analytics.

### 📊 Platform Management & Export
- Organize certificates by learning platform.
- Export certificate records to Excel (.xlsx).
- Export certificate records to CSV (.csv).
- Generate formatted Excel reports using ExcelJS.

### 🔐 Authentication & Security
- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- User-specific certificate and platform data.
- Optional HTTP-only Remember Me session cookie.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS 4 |
| UI Icons | Lucide React |
| Animations | Motion |
| Backend | Node.js, Express.js 4 |
| Language | TypeScript |
| Database | SQLite, better-sqlite3 |
| Authentication | JWT, bcryptjs, cookie-parser |
| PDF Processing | unpdf |
| OCR | Tesseract.js |
| Duplicate Detection | TF-IDF, Cosine Similarity |
| File Uploads | Multer |
| Excel Export | ExcelJS |
| Development | tsx, npm |
| Testing | Node.js Test Runner |

---

## ⚙️ Application Workflow

1. **User Authentication:** Register or log in to access your workspace.
2. **Certificate Upload:** Upload certificates in PDF or supported image formats.
3. **Text Extraction:** Extract certificate information using PDF parsing or OCR.
4. **Certificate Analysis:** Analyze and classify certificate information and difficulty.
5. **Duplicate Detection:** Compare certificates and identify potential duplicates.
6. **Ranking System:** Calculate rankings based on certificate difficulty scores.
7. **Dashboard Analytics:** View certificate statistics and platform-wise insights.
8. **Data Export:** Download certificate records in Excel or CSV format.

---

## 📸 Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm

### 1. Clone the Repository

bash
```
git clone https://github.com/muleypranav2007-web/CertiTrack_AI.git
```

### 2. Navigate to the Project

bash
```
cd CertiTrack_AI
```

### 3. Install Dependencies

bash
```
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

bash
```
cp .env.example .env
```

Configure the required environment variables:

| Variable | Description |
|---|---|
| GEMINI_API_KEY | API key for Gemini API integration, if used |
| APP_URL | Application URL for hosted deployments |
| JWT_SECRET | Strong secret for JWT authentication |
| PORT | Server port (default: 3000) |
| NODE_ENV | Application environment |

**Important:** Never expose your API keys, JWT secrets, or `.env` file publicly.

### 5. Run the Development Server

bash
```
npm run dev
```

Open your browser and visit:

```
http://localhost:3000
```

### 6. Build for Production

bash
```
npm run build
```

### 7. Preview Production Build

bash
```
npm run preview
```

---

## 📂 Project Structure

text
```
CertiTrack-AI/
│
├── public/
│   └── assets/
│
├── src/
│   ├── components/
│   ├── lib/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── server/
│   ├── middleware/
│   ├── nlp/
│   ├── routes/
│   ├── services/
│   ├── db.ts
│   └── types.ts
│
├── .env.example
├── index.html
├── package.json
├── server.ts
└── README.md
```

---

## 📡 API Overview

| API Endpoint | Description |
|---|---|
| `/api/health` | Server health check |
| `/api/auth` | User authentication |
| `/api/certificates` | Certificate upload and management |
| `/api/platforms` | Platform management |
| `/api/analytics` | Dashboard analytics |
| `/api/exports` | Excel and CSV exports |

---

## 🧪 Testing

Run the test suite:

bash
```
npm test
```

The project includes tests for:

- Certificate classification
- TF-IDF duplicate detection
- Competition ranking

Run TypeScript checks:

bash
```
npm run lint
```

Build the application:

bash
```
npm run build
```

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server |
| `npm run build` | Build frontend for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run TypeScript checks |
| `npm test` | Execute test suite |
| `npm run clean` | Remove generated build files |

---

## 🔒 Security & Privacy

- Passwords are hashed using bcryptjs.
- Authentication is protected using JWT.
- Optional Remember Me sessions use HTTP-only cookies.
- Certificate records are isolated by user.
- Sensitive credentials should be stored in environment variables.
- Duplicate detection generates warnings rather than automatically deleting records.
- Extracted certificate information should be reviewed before relying on classifications.

---

## 🤝 Contributing

Contributions, suggestions, and bug reports are welcome!

1. Fork this repository.
2. Create a new feature branch.
3. Implement your changes.
4. Test your changes.
5. Submit a pull request.

---

## 📄 License

No license is currently specified in this repository. All rights remain with the copyright holder unless a license is added.

---

<p align="center">
  <b>CertiTrack AI</b>
  <br>
  Intelligent Certificate Management & Analysis
  <br><br>
  Built with ❤️ using React, TypeScript, Node.js, and AI technologies.
</p>
