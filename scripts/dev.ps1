# Roda o Vastro direto do codigo-fonte (src\app), sem compilar o exe.
# Uso: powershell -ExecutionPolicy Bypass -File scripts\dev.ps1 [-Port 47700] [-NoApp]
param([int]$Port = 47700, [switch]$NoApp)
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$env:VASTRO_PORT = "$Port"
if ($NoApp) { $env:VASTRO_NOAPP = '1' }
# porta diferente da do exe (47615): os quadros de desenvolvimento ficam separados dos seus quadros de verdade
& (Join-Path $root 'src\server\vastro-server.ps1')
