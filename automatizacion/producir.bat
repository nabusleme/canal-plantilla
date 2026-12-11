@echo off
rem Produce un Short del canal.
chcp 65001 >nul
set PYTHONIOENCODING=utf-8
cd /d "%~dp0"
python producir.py %*
