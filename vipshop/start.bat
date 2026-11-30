@echo off
chcp 65001 > nul
cd /d "%~dp0backend"
if not exist ".env" (
  echo 请复制 .env.example 为 .env，填写本机 MySQL 和模型服务配置后重新启动。
  pause
  exit /b 1
)
if not exist "node_modules\mysql2\package.json" (
  call npm ci
  if errorlevel 1 goto failed
)
call npm run db:init
if errorlevel 1 goto failed
call npm start
if errorlevel 1 goto failed
exit /b 0
:failed
echo 启动失败，请查看上方错误信息。
pause
exit /b 1
