@echo off
setlocal
cd /d "%~dp0Rost" || goto fail
if not exist app.json goto fail
where npx.cmd >nul 2>&1 || goto node
node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)" || goto node
echo Checking ROST with Homey CLI 4.10.0
call npx.cmd --yes homey@4.10.0 app validate --level publish
if errorlevel 1 goto fail
call npx.cmd --yes homey@4.10.0 whoami
if not errorlevel 1 goto select
call npx.cmd --yes homey@4.10.0 login
call npx.cmd --yes homey@4.10.0 whoami
if errorlevel 1 goto fail
:select
call npx.cmd --yes homey@4.10.0 select
if errorlevel 1 goto fail
call npx.cmd --yes homey@4.10.0 select current
if errorlevel 1 goto fail
choice /C YN /M "Install or update Rost Local on this Homey"
if not "%errorlevel%"=="1" exit /b 0
call npx.cmd --yes homey@4.10.0 app install
if errorlevel 1 goto fail
echo Installation complete.
pause
exit /b 0
:node
echo Install Node.js 24 or later from https://nodejs.org/
:fail
echo Installation stopped. See messages above.
pause
exit /b 1
