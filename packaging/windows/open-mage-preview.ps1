$ErrorActionPreference = 'Stop'

try {
    Set-Location (Join-Path $PSScriptRoot '..\..')
    if (-not (Test-Path 'package-lock.json')) {
        throw 'Extraia a pasta inteira do ZIP antes de executar o atalho.'
    }

    function Get-NodeVersion($Path) {
        if (-not (Test-Path -LiteralPath $Path)) { return $null }
        $reported = & $Path --version
        if ($LASTEXITCODE -ne 0 -or "$reported" -notmatch '^v(\d+\.\d+\.\d+)$') { return $null }
        return [version]$Matches[1]
    }

    $node = $null
    $installedNode = Get-Command 'node.exe' -ErrorAction SilentlyContinue
    if ($installedNode) {
        $nodeVersion = Get-NodeVersion $installedNode.Source
        $installedNpm = Join-Path (Split-Path $installedNode.Source) 'node_modules\npm\bin\npm-cli.js'
        if ($nodeVersion -and $nodeVersion -ge [version]'22.13.0' -and (Test-Path $installedNpm) -and
            ($nodeVersion.Major -ne 23 -or $nodeVersion.Minor -ge 4)) {
            $node = $installedNode.Source
        }
    }

    if (-not $node) {
        $architecture = $env:PROCESSOR_ARCHITECTURE
        if ($env:PROCESSOR_ARCHITEW6432) { $architecture = $env:PROCESSOR_ARCHITEW6432 }
        $platform = switch ($architecture) {
            'AMD64' { 'win-x64' }
            'ARM64' { 'win-arm64' }
            default { throw 'A previa exige Windows de 64 bits (x64 ou ARM64).' }
        }
        $version = 'v24.16.0'
        $name = "node-$version-$platform"
        $cache = Join-Path $env:LOCALAPPDATA 'TRIBO\runtime-da-previa'
        $node = Join-Path $cache "$name\node.exe"
        $npm = Join-Path $cache "$name\node_modules\npm\bin\npm-cli.js"
        if (-not (Test-Path $node) -or -not (Test-Path $npm)) {
            Write-Host 'Preparando o Node.js portatil. O primeiro acesso precisa de internet.'
            New-Item -ItemType Directory -Force -Path $cache | Out-Null
            $staging = Join-Path $cache ('download-' + [guid]::NewGuid().ToString('N'))
            New-Item -ItemType Directory -Path $staging | Out-Null
            try {
                $archive = Join-Path $staging "$name.zip"
                $sums = Join-Path $staging 'SHASUMS256.txt'
                $official = "https://nodejs.org/dist/$version"
                Invoke-WebRequest -UseBasicParsing -Uri "$official/$name.zip" -OutFile $archive
                Invoke-WebRequest -UseBasicParsing -Uri "$official/SHASUMS256.txt" -OutFile $sums
                $record = Get-Content $sums | Where-Object { $_ -match ('^[a-f0-9]{64}\s+' + [regex]::Escape("$name.zip") + '\s*$') }
                if (-not $record -or (Get-FileHash $archive -Algorithm SHA256).Hash -ne ($record -split '\s+')[0]) {
                    throw 'O arquivo do Node.js falhou na verificacao. Execute o atalho novamente.'
                }
                Expand-Archive -LiteralPath $archive -DestinationPath $cache -Force
            }
            finally {
                Remove-Item -LiteralPath $staging -Recurse -Force
            }
        }
    }

    $npm = Join-Path (Split-Path $node) 'node_modules\npm\bin\npm-cli.js'
    $env:Path = (Split-Path $node) + ';' + $env:Path
    $installStamp = 'node_modules\.tribo-preview-dependencies'
    $fingerprint = (Get-FileHash 'package-lock.json' -Algorithm SHA256).Hash + ':' + (Get-NodeVersion $node)
    if (-not (Test-Path $installStamp) -or (Get-Content $installStamp -Raw).Trim() -ne $fingerprint -or
        -not (Test-Path 'node_modules\tsx\package.json') -or -not (Test-Path 'node_modules\vite\package.json')) {
        Write-Host 'Instalando as dependencias da previa. Esta etapa pode demorar na primeira vez.'
        & $node $npm ci --include=dev --include=optional --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'A instalacao falhou. Confira a conexao e tente novamente.' }
        Set-Content -LiteralPath $installStamp -Value $fingerprint
    }

    Write-Host 'Iniciando a previa. Deixe esta janela aberta enquanto joga.'
    $env:TRIBO_MAGE_PREVIEW_OPEN_BROWSER = '1'
    & $node $npm run preview:mago
    exit $LASTEXITCODE
}
catch {
    Write-Host ('Erro: ' + $_.Exception.Message) -ForegroundColor Red
    exit 1
}
