@echo off
chcp 65001 > nul
cd /d "%~dp0"
curl.exe --fail --silent --max-time 4 http://127.0.0.1:8817/frontend/index.html > nul
if errorlevel 1 (
  echo 请先双击 start.bat 启动商城，再打开本窗口。
  pause
  exit /b 1
)
echo 请分享下方 tunneled with tls termination 一行的 HTTPS 地址。关闭本窗口将结束此次分享。
ssh.exe -T -F NUL -o BatchMode=yes -o IdentitiesOnly=yes -o IdentityFile=none -o ForwardAgent=no -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ExitOnForwardFailure=yes -R 80:127.0.0.1:8817 nokey@localhost.run
pause
