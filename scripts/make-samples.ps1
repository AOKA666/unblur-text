# Draws the two sample images that ship with the site.
# Run from the project root: pwsh scripts/make-samples.ps1

Add-Type -AssemblyName System.Drawing

$out = Join-Path $PSScriptRoot "..\public\samples"
New-Item -ItemType Directory -Force -Path $out | Out-Null

function New-Canvas([int]$w, [int]$h) {
  $bmp = New-Object System.Drawing.Bitmap($w, $h)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.Clear([System.Drawing.Color]::White)
  return @($bmp, $g)
}

function Blur-By-Resample($source, [int]$smallW, [int]$smallH, [int]$w, [int]$h, [string]$path) {
  $small = New-Object System.Drawing.Bitmap($smallW, $smallH)
  $g1 = [System.Drawing.Graphics]::FromImage($small)
  $g1.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g1.DrawImage($source, 0, 0, $smallW, $smallH)
  $g1.Dispose()

  $big = New-Object System.Drawing.Bitmap($w, $h)
  $g2 = [System.Drawing.Graphics]::FromImage($big)
  $g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g2.DrawImage($small, 0, 0, $w, $h)
  $g2.Dispose()

  # A JPEG round trip at low quality adds the compression softness real screenshots have.
  $jpegPath = [System.IO.Path]::ChangeExtension($path, ".jpg")
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq "image/jpeg" }
  $params = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality, [int64]25
  )
  $big.Save($jpegPath, $codec, $params)
  $big.Dispose()
  $small.Dispose()

  $reloaded = [System.Drawing.Image]::FromFile($jpegPath)
  $final = New-Object System.Drawing.Bitmap($reloaded)
  $final.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $final.Dispose()
  $reloaded.Dispose()
  Remove-Item $jpegPath -Force
}

# --- Receipt ---------------------------------------------------------------
$receipt = New-Canvas 1080 780
$bmp = $receipt[0]
$g = $receipt[1]
$g.Clear([System.Drawing.Color]::FromArgb(252, 250, 244))

$mono = New-Object System.Drawing.Font("Consolas", 19, [System.Drawing.FontStyle]::Regular)
$bold = New-Object System.Drawing.Font("Consolas", 21, [System.Drawing.FontStyle]::Bold)
$brush = [System.Drawing.Brushes]::Black
$center = New-Object System.Drawing.StringFormat
$center.Alignment = [System.Drawing.StringAlignment]::Center

$g.DrawString("NORTHSIDE HARDWARE CO.", $bold, $brush, 540, 150, $center)
$g.DrawString("128 Mercer St", $mono, $brush, 540, 190, $center)
$g.DrawString("2026-11-14  19:42  REG 07", $mono, $brush, 540, 222, $center)
$g.DrawString("--------------------------------", $mono, $brush, 540, 262, $center)

$rows = @(
  @("12 x PLUMB ELBOW 1/2", "36.00"),
  @("2 x TEFLON TAPE", "4.40"),
  @("1 x PIPE WRENCH 14IN", "7.80")
)
$y = 302
foreach ($row in $rows) {
  $g.DrawString($row[0], $mono, $brush, 80, $y)
  $g.DrawString($row[1], $mono, $brush, 940, $y)
  $y += 38
}

$g.DrawString("--------------------------------", $mono, $brush, 540, 422, $center)
$g.DrawString("SUBTOTAL", $mono, $brush, 80, 462)
$g.DrawString("48.20", $mono, $brush, 920, 462)
$g.DrawString("TAX 8.0%", $mono, $brush, 80, 500)
$g.DrawString("3.86", $mono, $brush, 960, 500)
$g.DrawString("TOTAL", $bold, $brush, 80, 542)
$g.DrawString("52.06", $bold, $brush, 920, 540)
$g.DrawString("VISA ****4417", $mono, $brush, 80, 590)
$g.DrawString("APPROVED  19:42:07", $mono, $brush, 80, 628)
$g.DrawString("KEEP YOUR RECEIPT", $mono, $brush, 540, 680, $center)

$g.Dispose()
$bmp.Save((Join-Path $out "receipt-clean.png"), [System.Drawing.Imaging.ImageFormat]::Png)
Blur-By-Resample $bmp 480 347 1080 780 (Join-Path $out "receipt-blurry.png")
$bmp.Dispose()

# --- Screenshot ------------------------------------------------------------
$shot = New-Canvas 1200 760
$bmp2 = $shot[0]
$g2 = $shot[1]
$g2.Clear([System.Drawing.Color]::FromArgb(24, 26, 31))

$sans = New-Object System.Drawing.Font("Segoe UI", 20, [System.Drawing.FontStyle]::Regular)
$sansBold = New-Object System.Drawing.Font("Segoe UI", 24, [System.Drawing.FontStyle]::Bold)
$white = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(238, 240, 245))
$grey = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(150, 156, 168))
$red = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(238, 106, 90))

$g2.DrawString("Deploy failed — build 4821", $sansBold, $white, 60, 60)
$g2.DrawString("Environment: production-eu  ·  2026-11-14 19:41:02 UTC", $sans, $grey, 60, 120)
$g2.DrawString("ERR_0x80070057  invalid argument in step 'migrate'", $sans, $red, 60, 200)
$g2.DrawString("at deploy.handler (deploy.ts:214)", $sans, $white, 60, 250)
$g2.DrawString("at async Runner.run (runner.ts:88)", $sans, $white, 60, 292)
$g2.DrawString("Rollback completed in 42s. Service is healthy.", $sans, $white, 60, 380)
$g2.DrawString("Support ticket #4417 opened by ops@northside.example", $sans, $grey, 60, 440)
$g2.DrawString("Trace ID: 8f3c-19ab-77de-4417", $sans, $grey, 60, 492)
$g2.DrawString("Do not share this screenshot outside the team.", $sans, $grey, 60, 560)

$g2.Dispose()
$bmp2.Save((Join-Path $out "screenshot-clean.png"), [System.Drawing.Imaging.ImageFormat]::Png)
Blur-By-Resample $bmp2 420 266 1200 760 (Join-Path $out "screenshot-blurry.png")
$bmp2.Dispose()

Write-Output "Samples written to $out"
