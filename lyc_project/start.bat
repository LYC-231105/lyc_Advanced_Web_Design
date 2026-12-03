@echo off
rem 姓名：【lyc】 | 学号：【24001010817】 | 时间：2026-11-19 | 大模型：DeepSeek-V4.1-Flash
chcp 65001 >nul
title 全栈项目本地服务 - lyc 24001010817
cd /d %~dp0backend
echo 正在启动后端服务 http://localhost:8817 ...
call npm run start
pause
