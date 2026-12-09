# Gera o icone (assets\Vastro.ico) e compila dist\Vastro.exe com o app (src\app) e o servidor (src\server) embutidos.
# Uso: powershell -ExecutionPolicy Bypass -File scripts\build.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$ico = Join-Path $root 'assets\Vastro.ico'
$dist = Join-Path $root 'dist'
Add-Type -AssemblyName System.Drawing

function Render-Png([int]$s) {
  $bmp = New-Object System.Drawing.Bitmap $s, $s
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'
  $k = $s / 32.0
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $r = 7 * $k; $x = 1 * $k; $y = 3 * $k; $w = 30 * $k; $h = 26 * $k
  $path.AddArc($x, $y, 2*$r, 2*$r, 180, 90); $path.AddArc($x+$w-2*$r, $y, 2*$r, 2*$r, 270, 90)
  $path.AddArc($x+$w-2*$r, $y+$h-2*$r, 2*$r, 2*$r, 0, 90); $path.AddArc($x, $y+$h-2*$r, 2*$r, 2*$r, 90, 90); $path.CloseFigure()
  $g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(37, 99, 235))), $path)
  $pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::White), ([Math]::Max(1.5, 2.6 * $k))
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  $g.DrawBezier($pen, 7*$k, 21*$k, 11*$k, 20*$k, 12*$k, 11*$k, 16*$k, 11*$k)
  $g.DrawBezier($pen, 16*$k, 11*$k, 20*$k, 11*$k, 17*$k, 19*$k, 21*$k, 18.5*$k)
  $g.DrawBezier($pen, 21*$k, 18.5*$k, 23.5*$k, 18*$k, 24*$k, 15*$k, 25*$k, 14*$k)
  $g.Dispose()
  $ms = New-Object IO.MemoryStream; $bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  return ,$ms.ToArray()
}

# ICO com imagens PNG (Windows Vista+)
$sizes = 256, 64, 48, 32, 16
$pngs = $sizes | ForEach-Object { ,(Render-Png $_) }
$icoBytes = New-Object IO.MemoryStream; $bw = New-Object IO.BinaryWriter $icoBytes
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]$sizes.Count)
$offset = 6 + 16 * $sizes.Count
for ($i = 0; $i -lt $sizes.Count; $i++) {
  $s = $sizes[$i]; $d = $pngs[$i]
  $bw.Write([byte]($s % 256)); $bw.Write([byte]($s % 256)); $bw.Write([byte]0); $bw.Write([byte]0)
  $bw.Write([UInt16]1); $bw.Write([UInt16]32); $bw.Write([UInt32]$d.Length); $bw.Write([UInt32]$offset)
  $offset += $d.Length
}
foreach ($d in $pngs) { $bw.Write($d) }
$bw.Flush(); [IO.File]::WriteAllBytes($ico, $icoBytes.ToArray())

$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
New-Item -ItemType Directory -Force $dist | Out-Null
# cada arquivo vira um recurso com o caminho relativo como nome (o launcher extrai do mesmo jeito)
$resources = @("/resource:$(Join-Path $root 'src\server\vastro-server.ps1'),vastro-server.ps1")
$appDir = Join-Path $root 'src\app'
Get-ChildItem $appDir -Recurse -File | ForEach-Object {
  $rel = 'app/' + ($_.FullName.Substring($appDir.Length + 1) -replace '\\', '/')
  $resources += "/resource:$($_.FullName),$rel"
}
& $csc /nologo /target:winexe /optimize+ "/out:$(Join-Path $dist 'Vastro.exe')" "/win32icon:$ico" @resources (Join-Path $root 'src\launcher\Launcher.cs')
if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar" }
"OK: dist\Vastro.exe gerado"
