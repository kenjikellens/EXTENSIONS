@echo off
chcp 65001 >nul
setlocal EnableExtensions
set "SRC=%~dp0"
if "%SRC:~-1%"=="\" set "SRC=%SRC:~0,-1%"
set "DEST=%LOCALAPPDATA%\AnyVideoDownloaderExtension"

if not exist "%SRC%\manifest.json" (
  echo manifest.json niet gevonden in %SRC%.
  pause
  exit /b 1
)

set "WAS_INSTALLED="
if exist "%DEST%\manifest.json" set "WAS_INSTALLED=1"

if defined WAS_INSTALLED (
  echo Any Video Downloader bijwerken in %DEST% ...
) else (
  echo Any Video Downloader installeren in %DEST% ...
)

rem Behoud de installatiemap tijdens updates, ook als Chrome geopend is.
if not exist "%DEST%" mkdir "%DEST%" >nul 2>&1
if not exist "%DEST%" (
  echo Kan doelmap niet aanmaken: %DEST%
  pause
  exit /b 1
)

copy /y "%SRC%\popup.html" "%DEST%\popup.html" >nul || goto copy_failed
for %%D in (css icons js svg) do (
  robocopy "%SRC%\%%D" "%DEST%\%%D" /E /NFL /NDL /NJH /NJS /NP >nul
  if errorlevel 8 goto copy_failed
)

if exist "%SRC%\helper\AnyVideoDownloaderHelper.exe" (
  mkdir "%DEST%\helper" >nul 2>&1
  copy /y "%SRC%\helper\AnyVideoDownloaderHelper.exe" "%DEST%\helper\AnyVideoDownloaderHelper.exe" >nul || goto copy_failed
)
copy /y "%SRC%\manifest.json" "%DEST%\manifest.json" >nul || goto copy_failed

echo.
if defined WAS_INSTALLED (
  echo Klaar. Open chrome://extensions en klik op het herlaad-icoon van Any Video Downloader.
  echo Controleer of Geladen via naar %DEST% verwijst.
  echo Laad deze map eenmalig als Chrome nog de projectmap gebruikt.
) else (
  echo Klaar met kopieren naar een schone extensiemap: %DEST%
  echo.
  echo Verwijder eerst een eventuele oude vermelding van Any Video Downloader in chrome://extensions,
  echo en laad daarna deze schone map eenmalig:
  echo   1. Zet rechtsboven "Ontwikkelaarsmodus" aan
  echo   2. Klik op "Uitgepakte extensie laden"
  echo   3. Kies de map die zo opent: %DEST%
  start "" explorer "%DEST%"
  start "" chrome "chrome://extensions" 2>nul || start "" msedge "edge://extensions" 2>nul
)
echo.
pause
exit /b 0

:copy_failed
echo Kopieren mislukt. Controleer de bestanden en probeer opnieuw.
pause
exit /b 1
