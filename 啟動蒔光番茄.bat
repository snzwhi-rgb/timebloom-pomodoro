@echo off
chcp 65001 >nul
title 蒔光番茄 — 本機伺服器
echo.
echo   🌱 正在啟動「蒔光番茄」本機網頁伺服器...
echo   開啟網址：http://localhost:8765
echo   （保持此視窗開啟即可使用完整 PWA 離線與桌面通知功能，按 Ctrl+C 可關閉）
echo.
start "" http://localhost:8765
python -m http.server 8765
pause
