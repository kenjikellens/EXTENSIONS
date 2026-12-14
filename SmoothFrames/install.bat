@echo off
chcp 65001 >nul
setlocal EnableExtensions
set "SRC=%~dp0smoothframes"
set "DEST=%LOCALAPPDATA%\SmoothFrames"

if not exist "%SRC%\manifest.json" (
  echo Map "smoothframes" niet gevonden. Pak de zip eerst helemaal uit en start dit bestand opnieuw.
  pause
  exit /b 1
)

set "OLDVER="
set "NEWVER="
if exist "%DEST%\manifest.json" (
  for /f "tokens=2 delims=: ," %%a in ('findstr /C:"\"version\"" "%DEST%\manifest.json"') do if not defined OLDVER set "OLDVER=%%~a"
)
for /f "tokens=2 delims=: ," %%a in ('findstr /C:"\"version\"" "%SRC%\manifest.json"') do if not defined NEWVER set "NEWVER=%%~a"

if defined OLDVER (
  echo SmoothFrames bijwerken: %OLDVER% naar %NEWVER% ...
) else (
  echo SmoothFrames installeren: versie %NEWVER% ...
)

rem Spiegel de map: nieuwe bestanden erin, verdwenen bestanden eruit. Zelfde map = zelfde extensie in Chrome.
robocopy "%SRC%" "%DEST%" /MIR /NFL /NDL /NJH /NJS /NP >nul
if errorlevel 8 (
  echo Kopieren mislukt. Sluit eventuele vensters die de map gebruiken en probeer opnieuw.
  pause
  exit /b 1
)

echo.
if defined OLDVER (
  echo Klaar. Chrome laadt de nieuwe versie zelf binnen ongeveer 30 seconden.
  echo Ververs daarna open tabbladen met video ^(F5^). Je instellingen blijven bewaard.
  echo.
  echo Zie je na een minuut nog de oude versie? Open chrome://extensions en klik op het herlaad-icoon.
) else (
  echo Klaar met kopieren. Nog 3 klikken in je browser ^(dit mag Chrome niet automatisch^):
  echo   1. Zet rechtsboven "Ontwikkelaarsmodus" aan
  echo   2. Klik op "Uitgepakte extensie laden"
  echo   3. Kies de map die zo opent: %DEST%
  echo Daarna hoef je dit nooit meer te doen: toekomstige updates gaan vanzelf via dit bestand.
  start "" explorer "%DEST%"
  start "" chrome "chrome://extensions" 2>nul || start "" msedge "edge://extensions" 2>nul
)
echo.
pause
