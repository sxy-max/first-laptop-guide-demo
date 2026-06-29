@echo off
cd /d %~dp0
set PORT=5173

echo Starting laptop-demo preview server...

netstat -ano | findstr ":%PORT%" >nul
if %errorlevel%==0 (
  echo Server may already be running on port %PORT%.
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    start "laptop-demo-server" /min python serve_with_range.py %PORT%
  ) else (
    where py >nul 2>nul
    if %errorlevel%==0 (
      start "laptop-demo-server" /min py -3 serve_with_range.py %PORT%
    ) else (
      echo Python not found. Please install Python or run this demo through another local server.
      pause
      exit /b 1
    )
  )
  timeout /t 1 >nul
)

set "EDGE_X64=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
set "EDGE_X86=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
set "CHROME_X64=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "CHROME_X86=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"

if exist "%EDGE_X64%" (
  start "" "%EDGE_X64%" --new-window http://localhost:%PORT%/index.html
) else if exist "%EDGE_X86%" (
  start "" "%EDGE_X86%" --new-window http://localhost:%PORT%/index.html
) else if exist "%CHROME_X64%" (
  start "" "%CHROME_X64%" --new-window http://localhost:%PORT%/index.html
) else if exist "%CHROME_X86%" (
  start "" "%CHROME_X86%" --new-window http://localhost:%PORT%/index.html
) else (
  start "" http://localhost:%PORT%/index.html
)
exit
