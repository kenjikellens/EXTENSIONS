@echo off
chcp 65001 >nul
setlocal EnableExtensions
set "SRC=%~dp0"
if "%SRC:~-1%"=="\" set "SRC=%SRC:~0,-1%"
set "DEST=%LOCALAPPDATA%\IrisShield"

if not exist "%SRC%\manifest.json" (
  echo manifest.json niet gevonden. Bouwen wordt gestart...
  pushd "%SRC%"
  call npm run build
  popd
)

if not exist "%SRC%\manifest.json" (
  echo Kan manifest.json niet vinden in %SRC%.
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
  echo Iris Shield bijwerken: %OLDVER% naar %NEWVER% ...
) else (
  echo Iris Shield installeren: versie %NEWVER% ...
)

if not exist "%DEST%" mkdir "%DEST%" >nul 2>&1
if not exist "%DEST%" (
  echo Kan doelmap niet aanmaken: %DEST%
  pause
  exit /b 1
)

for %%F in (manifest.json background.js content.js) do (
  copy /y "%SRC%\%%F" "%DEST%\%%F" >nul || goto copy_failed
)
for %%D in (icons models offscreen options popup) do (
  robocopy "%SRC%\%%D" "%DEST%\%%D" /MIR /NFL /NDL /NJH /NJS /NP >nul
  if errorlevel 8 goto copy_failed
)

echo.
if defined OLDVER (
  echo Klaar. Chrome laadt de nieuwe versie zelf binnen ongeveer 30 seconden.
  echo Ververs daarna open tabbladen ^(F5^). Je instellingen blijven bewaard.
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
exit /b 0

:copy_failed
echo Kopieren mislukt. Sluit eventuele vensters die de map gebruiken en probeer opnieuw.
pause
exit /b 1
