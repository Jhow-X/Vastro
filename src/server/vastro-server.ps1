# Vastro - servidor local.
# Serve o app (pasta "app") e usa APIs nativas do Windows:
#   - reconhecimento de escrita (Windows.UI.Input.Inking)
#   - leitura de PDF (Windows.Data.Pdf)
# Variaveis de ambiente: VASTRO_PORT (porta, padrao 47615), VASTRO_NOAPP=1 (nao abre a janela do Edge).
$ErrorActionPreference = 'Stop'
$port = if ($env:VASTRO_PORT) { [int]$env:VASTRO_PORT } else { 47615 }
$url = "http://localhost:$port/"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
# instalado: <dir>\app ; no codigo-fonte: src\server -> src\app
$appDir = if (Test-Path (Join-Path $here 'app')) { Join-Path $here 'app' } else { Join-Path (Split-Path -Parent $here) 'app' }
$appDir = (Resolve-Path $appDir).Path
$utf8 = New-Object System.Text.UTF8Encoding $false
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8';
  '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.ico' = 'image/x-icon'; '.json' = 'application/json' }

function Open-App { if ($env:VASTRO_NOAPP) { return }; Start-Process 'msedge' -ArgumentList "--app=$url", '--window-size=1400,900' }

# Ja esta rodando? So abre a janela.
try { Invoke-WebRequest -UseBasicParsing -Uri ($url + 'ping') -TimeoutSec 2 | Out-Null; Open-App; exit } catch {}

# ---------- WinRT ----------
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$wrtExt = [System.WindowsRuntimeSystemExtensions].GetMethods()
$asTaskOp = ($wrtExt | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asTaskAct = ($wrtExt | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' })[0]
function Await($op, [Type]$type) { $t = $asTaskOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(-1) | Out-Null; $t.Result }
function AwaitAction($act) { $t = $asTaskAct.Invoke($null, @($act)); $t.Wait(-1) | Out-Null }

$rec = $null
try {
  $null = [Windows.UI.Input.Inking.InkRecognizerContainer, Windows.UI.Input, ContentType = WindowsRuntime]
  $null = [Windows.UI.Input.Inking.InkStrokeBuilder, Windows.UI.Input, ContentType = WindowsRuntime]
  $rec = New-Object Windows.UI.Input.Inking.InkRecognizerContainer
  $pt = $rec.GetRecognizers() | Where-Object { $_.Name -match 'Portugu' } | Select-Object -First 1
  if ($pt) { $rec.SetDefaultRecognizer($pt) }
} catch { $rec = $null }

$pdfOk = $false
try {
  $null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
  $null = [Windows.Data.Pdf.PdfPageRenderOptions, Windows.Data.Pdf, ContentType = WindowsRuntime]
  $null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
  $null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
  $null = [Windows.Graphics.Imaging.BitmapEncoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
  $pdfOk = $true
} catch {}
$pdfDocs = @{}   # id -> PdfDocument

function Recognize($strokes) {
  $builder = New-Object Windows.UI.Input.Inking.InkStrokeBuilder
  $container = New-Object Windows.UI.Input.Inking.InkStrokeContainer
  foreach ($s in $strokes) {
    $pts = New-Object 'System.Collections.Generic.List[Windows.Foundation.Point]'
    for ($i = 0; $i + 1 -lt $s.Count; $i += 2) {
      $pts.Add((New-Object Windows.Foundation.Point -ArgumentList ([double]$s[$i]), ([double]$s[$i + 1])))
    }
    if ($pts.Count -eq 1) { $pts.Add((New-Object Windows.Foundation.Point -ArgumentList ($pts[0].X + 0.5), ($pts[0].Y + 0.5))) }
    if ($pts.Count -gt 0) { $container.AddStroke($builder.CreateStroke($pts)) }
  }
  $res = Await ($rec.RecognizeAsync($container, [Windows.UI.Input.Inking.InkRecognitionTarget]::All)) ([System.Collections.Generic.IReadOnlyList[Windows.UI.Input.Inking.InkRecognitionResult]])
  $words = New-Object System.Collections.ArrayList
  foreach ($r in $res) {
    $b = $r.BoundingRect
    [void]$words.Add(@{ alts = @($r.GetTextCandidates()); x = $b.X; y = $b.Y; w = $b.Width; h = $b.Height })
  }
  return @{ words = @($words) }
}

function Read-Body($req) { $ms = New-Object IO.MemoryStream; $req.InputStream.CopyTo($ms); , $ms.ToArray() }
function Send($res, [int]$code, [string]$type, [byte[]]$bytes) {
  $res.StatusCode = $code; $res.ContentType = $type
  $res.Headers.Add('Cache-Control', 'no-store')
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
}
function Send-Json($res, $obj, [int]$code = 200) { Send $res $code 'application/json; charset=utf-8' ($utf8.GetBytes(($obj | ConvertTo-Json -Depth 8 -Compress))) }

function Serve-Static($res, [string]$path) {
  if ($path -eq '/') { $path = '/index.html' }
  $full = [IO.Path]::GetFullPath((Join-Path $appDir ($path.TrimStart('/') -replace '/', '\')))
  if (-not $full.StartsWith($appDir, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $full -PathType Leaf)) {
    Send $res 404 'text/plain' ($utf8.GetBytes('not found')); return
  }
  $ext = [IO.Path]::GetExtension($full).ToLower()
  $type = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
  Send $res 200 $type ([IO.File]::ReadAllBytes($full))
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($url)
$listener.Start()
Open-App
$last = Get-Date

while ($listener.IsListening) {
  $ar = $listener.BeginGetContext($null, $null)
  while (-not $ar.AsyncWaitHandle.WaitOne(5000)) {
    # o app manda um ping a cada 20 s; sem sinal por 150 s, encerra
    if (((Get-Date) - $last).TotalSeconds -gt 150) { $listener.Stop(); exit }
  }
  $ctx = $listener.EndGetContext($ar); $last = Get-Date
  $req = $ctx.Request; $res = $ctx.Response; $q = $req.QueryString
  try {
    switch ($req.Url.AbsolutePath) {
      '/ping' { Send-Json $res @{ ok = $true; rec = ($null -ne $rec); pdf = $pdfOk } }
      '/recognize' {
        if (-not $rec) { Send-Json $res @{ error = 'no-recognizer' } 503; break }
        $data = $utf8.GetString((Read-Body $req)) | ConvertFrom-Json
        Send-Json $res (Recognize $data.strokes)
      }
      '/recognize-batch' {
        # varios grupos de tracos de uma vez (usado pela busca na escrita)
        if (-not $rec) { Send-Json $res @{ error = 'no-recognizer' } 503; break }
        $data = $utf8.GetString((Read-Body $req)) | ConvertFrom-Json
        $out = New-Object System.Collections.ArrayList
        foreach ($g in $data.groups) { [void]$out.Add((Recognize $g.strokes)) }
        Send-Json $res @{ results = @($out) }
      }
      '/pdf-open' {
        # corpo = bytes do PDF; responde id, numero de paginas e tamanhos
        if (-not $pdfOk) { Send-Json $res @{ error = 'no-pdf' } 503; break }
        $id = [Guid]::NewGuid().ToString('N')
        $tmp = Join-Path ([IO.Path]::GetTempPath()) "vastro-$id.pdf"
        [IO.File]::WriteAllBytes($tmp, (Read-Body $req))
        $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($tmp)) ([Windows.Storage.StorageFile])
        $doc = Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])
        $pdfDocs[$id] = $doc
        $sizes = New-Object System.Collections.ArrayList
        for ($i = 0; $i -lt $doc.PageCount; $i++) { $p = $doc.GetPage($i); [void]$sizes.Add(@{ w = $p.Size.Width; h = $p.Size.Height }); $p.Dispose() }
        Send-Json $res @{ id = $id; pages = [int]$doc.PageCount; sizes = @($sizes) }
      }
      '/pdf-page' {
        # ?id=&i=&w= -> JPEG da pagina i
        $doc = $pdfDocs[$q['id']]
        if (-not $doc) { Send-Json $res @{ error = 'pdf-not-open' } 404; break }
        $page = $doc.GetPage([uint32]$q['i'])
        $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
        $opts.DestinationWidth = [uint32]([Math]::Min(3000, [Math]::Max(200, [int]$q['w'])))
        $opts.BitmapEncoderId = [Windows.Graphics.Imaging.BitmapEncoder]::JpegEncoderId
        $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
        AwaitAction ($page.RenderToStreamAsync($stream, $opts))
        $page.Dispose()
        $ms = New-Object IO.MemoryStream
        [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream.GetInputStreamAt(0)).CopyTo($ms)
        Send $res 200 'image/jpeg' $ms.ToArray()
      }
      '/pdf-close' {
        $id = $q['id']; if ($pdfDocs.ContainsKey($id)) { $pdfDocs.Remove($id) }
        Remove-Item (Join-Path ([IO.Path]::GetTempPath()) "vastro-$id.pdf") -ErrorAction SilentlyContinue
        Send-Json $res @{ ok = $true }
      }
      default { Serve-Static $res $req.Url.AbsolutePath }
    }
  } catch {
    try { Send-Json $res @{ error = $_.Exception.Message } 500 } catch {}
  } finally { $res.Close() }
}
