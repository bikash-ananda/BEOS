$ErrorActionPreference = "Stop"
$key = $env:UNSPLASH_ACCESS_KEY
if (-not $key) { throw "Set `$env:UNSPLASH_ACCESS_KEY first (free key from https://unsplash.com/developers)" }

$queries = [ordered]@{
  "hero"         = "engineers reviewing plans at construction site"
  "electrical"   = "electrical engineer power distribution panel"
  "electronics"  = "circuit board electronics close up"
  "iot"          = "smart greenhouse sensors agriculture technology"
  "mechanical"   = "cnc machine metal fabrication workshop"
  "civil"        = "bridge construction structural engineering"
  "architecture" = "modern architecture building design"
  "research"     = "robotics laboratory prototype engineering"
  "global"       = "remote team video call laptop"
  "solar"        = "solar panels field renewable energy"
  "team"         = "engineers team meeting whiteboard"
  "pokhara"      = "Pokhara Phewa lake Annapurna Nepal"
  "workshop"     = "engineer soldering electronics workbench"
}

$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root "apps/web/public/site"
New-Item -ItemType Directory -Force $outDir | Out-Null
$headers = @{ Authorization = "Client-ID $key"; "Accept-Version" = "v1" }
$credits = [ordered]@{}

foreach ($name in $queries.Keys) {
  $q = [uri]::EscapeDataString($queries[$name])
  $url = "https://api.unsplash.com/search/photos?query=$q&orientation=landscape&content_filter=high&per_page=15"
  $res = Invoke-RestMethod -Uri $url -Headers $headers
  $pick = $res.results | Where-Object { $_.width -ge 3000 -and -not $_.sponsorship } | Select-Object -First 1
  if (-not $pick) { $pick = $res.results | Select-Object -First 1 }
  if (-not $pick) { Write-Warning "No photo found for $name"; continue }

  $raw = $pick.urls.raw
  $sep = if ($raw.Contains("?")) { "&" } else { "?" }
  Invoke-WebRequest -Uri "$raw${sep}w=2000&q=78&fm=jpg&fit=max" -OutFile (Join-Path $outDir "$name.jpg")
  Invoke-WebRequest -Uri "$raw${sep}w=800&q=75&fm=jpg&fit=max"  -OutFile (Join-Path $outDir "$name-sm.jpg")
  try { Invoke-RestMethod -Uri $pick.links.download_location -Headers $headers | Out-Null } catch { Write-Warning "download ping failed for $name" }

  $credits[$name] = [ordered]@{
    file            = "/site/$name.jpg"
    small           = "/site/$name-sm.jpg"
    width           = 2000
    height          = [int][math]::Round(2000 * $pick.height / $pick.width)
    alt             = if ($pick.alt_description) { $pick.alt_description } else { $queries[$name] }
    color           = $pick.color
    photographer    = $pick.user.name
    photographerUrl = "$($pick.user.links.html)?utm_source=bikash_engineering&utm_medium=referral"
    photoUrl        = "$($pick.links.html)?utm_source=bikash_engineering&utm_medium=referral"
  }
  Write-Host ("{0,-13} {1}  by {2}" -f $name, $pick.id, $pick.user.name)
  Start-Sleep -Milliseconds 400
}

$json = $credits | ConvertTo-Json -Depth 5
[IO.File]::WriteAllText((Join-Path $root "apps/web/src/site/images.json"), $json, (New-Object Text.UTF8Encoding($false)))
Write-Host "Done. Review every image in apps/web/public/site before publishing."