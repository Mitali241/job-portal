# Job Portal - Full Stack Application

![GitHub repo size](https://img.shields.io/github/repo-size/Mitali241/job-portal)
![GitHub stars](https://img.shields.io/github/stars/Mitali241/job-portal?style=social)
![GitHub forks](https://img.shields.io/github/forks/Mitali241/job-portal?style=social)

A modern, full-stack Job Portal application built with the MERN stack (MongoDB, Express, React, Node.js) and Next.js. This platform allows users to browse jobs, apply with resumes, and manage job listings.

## 🚀 Features

- **User Authentication**: Secure Login/Signup with JWT.
- **Job Management**: CRUD operations for job listings.
- **Resume Uploads**: Users can upload PDF resumes (handled via Multer).
- **Application Tracking**: Users can track their applied jobs.
- **Responsive UI**: Built with Next.js and Tailwind CSS for a seamless experience on all devices.
- **Interactive Dashboard**: Easy-to-use interface for both job seekers and recruiters.

## 🛠️ Tech Stack

### Frontend
- **Framework**: [Next.js](https://nextjs.org/) (React 19)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **HTTP Client**: [Axios](https://axios-http.com/)

### Backend
- **Runtime**: [Node.js](https://nodejs.org/)
- **Framework**: [Express.js](https://expressjs.com/)
- **Database**: [MongoDB](https://www.mongodb.com/) (Mongoose ODM)
- **File Uploads**: [Multer](https://github.com/expressjs/multer)
- **Authentication**: [JSON Web Tokens (JWT)](https://jwt.io/) & [BcryptJS](https://github.com/dcodeIO/bcrypt.js)
- **PDF Parsing**: [pdf-parse](https://www.npmjs.com/package/pdf-parse)

## 📁 Project Structure

```text
job-portal/
├── backend/            # Express.js Server
│   ├── config/         # DB Connection
│   ├── routes/         # API Endpoints
│   ├── models/         # Mongoose Schemas
│   ├── controllers/    # Business Logic
│   ├── middleware/     # Auth & Error Handling
│   └── uploads/        # Stored Resumes
├── frontend/           # Next.js Application
│   ├── app/            # App Router (Pages)
│   ├── components/     # UI Components
│   ├── public/         # Static Assets
│   └── lib/            # Utilities & API Config
└── .gitignore          # Root-level ignore file
```

## ⚙️ Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com/Mitali241/job-portal.git
cd job-portal
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file in the `backend/` folder:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```
Start the backend server:
```bash
npm run dev
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
```
Start the frontend development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the ISC License.
