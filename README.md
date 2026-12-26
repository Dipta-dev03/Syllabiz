Syllabiz

Syllabiz is a student web app that turns course syllabus PDFs into interactive active-recall practice quizzes. Upload your syllabus to practice topic by topic—using either the integrated AI study assistant or built-in rule-based quiz generation without AI.

Live Demo: syllabiz.vercel.app

Features

Syllabus PDF Parsing — Extracts topics and course structure directly from your uploaded syllabus PDF.

Active-Recall Quizzes — Turns syllabus topics into interactive practice quizzes to reinforce memory.

AI Study Assistant — Helps explain concepts and generate smart study questions.

Rule-Based Mode (No AI Required) — Generates practice quizzes offline/without relying on AI APIs.

Getting Started

To run this project locally:

Clone the repository

git clone https://github.com/YOUR-USERNAME/syllabiz.git
cd syllabiz


Install dependencies

npm install


Set up environment variables (optional)
If you are using the AI study assistant locally, create a .env.local file in the root directory and add your required API key:

YOUR_API_KEY_NAME=your_api_key_here


Start the development server

npm run dev


Open the local URL shown in your terminal (usually http://localhost:5173).

Deployment

This project is deployed on Vercel. Any push to the main branch automatically triggers a new production build.

License

© 2026 Dipta. All rights reserved.
