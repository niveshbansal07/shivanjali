@echo off
setlocal
cd /d "%~dp0"

set "SITE_URL=http://127.0.0.1:8080/"
set "SITE_TITLE=Shivanjali Wellness"

powershell -NoProfile -ExecutionPolicy Bypass -Command "$u='%SITE_URL%'; try { $r=Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200 -and $r.Content.Contains('%SITE_TITLE%')) { Start-Process $u; exit 0 }; Write-Error 'Port 8080 is serving a different site.'; exit 2 } catch { if ($_.Exception.Message -like '*different site*') { exit 2 } }; Start-Process -FilePath 'node' -ArgumentList 'scripts/serve.mjs' -WorkingDirectory '%CD%' -WindowStyle Hidden; for ($i=0; $i -lt 30; $i++) { Start-Sleep -Milliseconds 300; try { $r=Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200 -and $r.Content.Contains('%SITE_TITLE%')) { Start-Process $u; exit 0 } } catch {} }; Write-Error 'Server did not become ready. Confirm Node.js is installed.'; exit 1"

if errorlevel 1 (
  echo.
  echo Shivanjali Wellness preview could not start. See the message above.
  pause
)
endlocal
