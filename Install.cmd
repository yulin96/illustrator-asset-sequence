@echo off
title Illustrator Asset Sequence Installer

echo Installing Illustrator Asset Sequence...
echo.

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"

if errorlevel 1 (
    echo.
    echo Installation failed. Keep this window open and capture the error above.
    echo.
    pause
    exit /b 1
)

echo Installation completed. Restart Illustrator.
echo Open: Window ^> Extensions (Legacy) ^> Asset Sequence
echo.
pause
exit /b 0
