<#
.SYNOPSIS
    Funciones de ESCRITURA para Azure DevOps (REST API 7.1).

.DESCRIPTION
    Complemento de ado-read.ps1. Crea y actualiza work items via el endpoint
    JSON Patch. Requiere las mismas variables de entorno y reutiliza
    Get-AdoContext / Get-AdoAuthHeader de ado-read.ps1, asi que hay que cargar
    ese modulo primero:

        . .\scripts\ado-read.ps1
        . .\scripts\ado-write.ps1

.NOTES
    SEGURIDAD: el PAT nunca se imprime ni se escribe en archivos.

    Trampas de PowerShell 5.1 que este modulo ya evita:
      - El cuerpo se envia como bytes UTF-8. Pasar la cadena directamente deja
        que Invoke-RestMethod la recodifique y rompe acentos y comillas.
      - ConvertTo-Json desenvuelve los arreglos de un solo elemento. El cuerpo
        se serializa siempre desde @(...) y se comprueba que empiece por '['.
      - El Content-Type tiene que ser application/json-patch+json. Con
        application/json el servidor responde 400.
#>

$script:AdoWriteApiVersion = '7.1'

function ConvertTo-AdoPatchJson {
    <#
    .SYNOPSIS
        Serializa una lista de operaciones JSON Patch, forzando el arreglo.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][object[]]$Operations
    )

    $json = ConvertTo-Json -InputObject @($Operations) -Depth 20
    # Con una sola operacion, ConvertTo-Json emite un objeto, no un arreglo.
    if (-not $json.TrimStart().StartsWith('[')) { $json = "[$json]" }
    return $json
}

function Invoke-AdoPatch {
    <#
    .SYNOPSIS
        Ejecuta POST (crear) o PATCH (actualizar) con cuerpo JSON Patch.
    .PARAMETER Path
        Ruta relativa a la organizacion, sin barra inicial.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Path,
        [Parameter(Mandatory)][object[]]$Operations,
        [ValidateSet('POST', 'PATCH')][string]$Method = 'POST',
        [switch]$BypassRules
    )

    $headers = Get-AdoAuthHeader
    $ctx     = Get-AdoContext

    $params = @{ 'api-version' = $script:AdoWriteApiVersion }
    if ($BypassRules) { $params['bypassRules'] = 'true' }
    $pairs = foreach ($k in $params.Keys) {
        "$([Uri]::EscapeDataString($k))=$([Uri]::EscapeDataString([string]$params[$k]))"
    }
    $uri = "$($ctx.OrgUrl)/$($Path.TrimStart('/'))?$($pairs -join '&')"

    $json  = ConvertTo-AdoPatchJson -Operations $Operations
    $bytes = [Text.Encoding]::UTF8.GetBytes($json)

    try {
        return Invoke-RestMethod -Uri $uri -Headers $headers -Method $Method `
            -ContentType 'application/json-patch+json' -Body $bytes -ErrorAction Stop
    } catch {
        $status = $null
        if ($_.Exception.PSObject.Properties.Name -contains 'Response' -and $_.Exception.Response) {
            $status = $_.Exception.Response.StatusCode.value__
        }
        $detail = $_.Exception.Message
        # El cuerpo de error de ADO explica el campo que falla; vale la pena leerlo.
        try {
            $stream = $_.Exception.Response.GetResponseStream()
            $reader = New-Object IO.StreamReader($stream)
            $raw    = $reader.ReadToEnd()
            if ($raw) { $detail = $raw }
        } catch { }
        throw "Azure DevOps $Method $Path fallo (HTTP $status): $detail"
    }
}

function New-AdoWorkItem {
    <#
    .SYNOPSIS
        Crea un work item del tipo indicado.
    .PARAMETER Fields
        Hashtable de reference name -> valor. ej. @{ 'System.Title' = '...' }
    .PARAMETER ParentId
        Si se indica, agrega la relacion Hierarchy-Reverse hacia ese padre.
    .EXAMPLE
        New-AdoWorkItem -Type 'Iqor BackLogItem' -Fields @{ 'System.Title' = '01 Foo' } -ParentId 44401
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Type,
        [Parameter(Mandatory)][hashtable]$Fields,
        [int]$ParentId
    )

    $ctx = Get-AdoContext
    $ops = New-Object System.Collections.Generic.List[object]

    foreach ($key in $Fields.Keys) {
        $ops.Add(@{ op = 'add'; path = "/fields/$key"; value = $Fields[$key] })
    }

    if ($PSBoundParameters.ContainsKey('ParentId') -and $ParentId -gt 0) {
        $ops.Add(@{
            op    = 'add'
            path  = '/relations/-'
            value = @{
                rel = 'System.LinkTypes.Hierarchy-Reverse'
                url = "$($ctx.OrgUrl)/_apis/wit/workItems/$ParentId"
            }
        })
    }

    # El nombre del tipo va URL-encodeado: 'Iqor BackLogItem' lleva un espacio.
    $typeEncoded = [Uri]::EscapeDataString($Type)
    $path = "$($ctx.ProjectEncoded)/_apis/wit/workitems/`$$typeEncoded"

    return Invoke-AdoPatch -Path $path -Operations $ops.ToArray() -Method POST
}

function Set-AdoWorkItemFields {
    <#
    .SYNOPSIS
        Actualiza campos de un work item existente (op = replace).
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int]$Id,
        [Parameter(Mandatory)][hashtable]$Fields
    )

    $ctx = Get-AdoContext
    $ops = foreach ($key in $Fields.Keys) {
        @{ op = 'replace'; path = "/fields/$key"; value = $Fields[$key] }
    }

    return Invoke-AdoPatch -Path "$($ctx.ProjectEncoded)/_apis/wit/workitems/$Id" `
        -Operations @($ops) -Method PATCH
}

function Get-AdoWorkItemUrl {
    <#
    .SYNOPSIS
        Devuelve el link de edicion de un work item.
    #>
    [CmdletBinding()]
    param([Parameter(Mandatory)][int]$Id)

    $ctx = Get-AdoContext
    return "$($ctx.OrgUrl)/$($ctx.ProjectEncoded)/_workitems/edit/$Id"
}
