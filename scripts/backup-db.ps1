# Weekly database backup: mysqldump to a dated .sql file, keep the newest $Keep files.
# Reads DB_* from .env without printing any value. Run it by hand or from a scheduled task.
param(
  [string]$MysqlDump = 'C:\xampp\mysql\bin\mysqldump.exe',
  [string]$EnvFile = (Join-Path $PSScriptRoot '..\.env'),
  [string]$OutDir = 'C:\dev\harta-private\backups',
  [int]$Keep = 8
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path $EnvFile)) { throw "Fail .env tak jumpa: $EnvFile" }
if (-not (Test-Path $MysqlDump)) { throw "mysqldump tak jumpa: $MysqlDump (guna -MysqlDump untuk tukar lokasi)" }

$config = @{}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*(.*?)\s*$') { $config[$matches[1]] = $matches[2] -replace '^(["''])(.*)\1$', '$2' }
}
$dbHost = if ($config.DB_HOST) { $config.DB_HOST } else { '127.0.0.1' }
$port = if ($config.DB_PORT) { $config.DB_PORT } else { '3306' }
$user = if ($config.DB_USER) { $config.DB_USER } else { 'root' }
$name = if ($config.DB_NAME) { $config.DB_NAME } else { 'harta' }

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$file = Join-Path $OutDir ("harta-{0}.sql" -f (Get-Date -Format 'yyyy-MM-dd_HHmm'))

# the password goes through MYSQL_PWD, so it never appears on the command line
$env:MYSQL_PWD = $config.DB_PASSWORD
try {
  & $MysqlDump "--host=$dbHost" "--port=$port" "--user=$user" --single-transaction --routines "--result-file=$file" $name
  $code = $LASTEXITCODE
} finally {
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}

if ($code -ne 0) {
  if (Test-Path $file) { Remove-Item $file }
  throw "mysqldump gagal (kod $code). Fail separuh jadi dipadam."
}

$old = Get-ChildItem $OutDir -Filter 'harta-*.sql' | Sort-Object Name -Descending | Select-Object -Skip $Keep
foreach ($item in $old) { Remove-Item $item.FullName }

Write-Output ("Sandaran siap: {0} ({1} KB). Fail lama dipadam: {2}." -f $file, [math]::Round((Get-Item $file).Length / 1KB), @($old).Count)
