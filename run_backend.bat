@echo off
echo Checking/Installing Dependencies...
pip install flask flask-cors requests beautifulsoup4 groq pdfminer.six python-docx
echo.
echo IMPORTANT: Make sure to set your GROQ_API_KEY environment variable!
echo.
echo Starting Optima ATS Flask Backend...
cd backend
python app.py || py app.py || python3 app.py
pause
