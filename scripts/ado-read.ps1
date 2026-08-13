<#
.SYNOPSIS
    Funciones de LECTURA para Azure DevOps (REST API 7.1).

.DESCRIPTION
    Modulo de solo lectura para consultar work items del proyecto Talent Management
    en la organizacion iqortfs. Ninguna funcion aqui escribe en Azure DevOps:
    todas usan verbos GET, o POST unicamente contra el endpoint de WIQL
    (que es una consulta, no una mutacion).

    Configuracion via variables de entorno (nada hardcodeado):
      AZURE_DEVOPS_PAT              Personal Access Token (scope: Work Items Read)
      AZURE_DEVOPS_ORG_URL          ej. https://dev.azure.com/iqortfs
      AZURE_DEVOPS_DEFAULT_PROJECT  ej. Talent Management

    Si las variables no estan en la sesion actual (caso tipico: se definieron con
    'setx' despues de abrir la terminal), se leen de HKCU:\Environment como fallback.

.NOTES
    SEGURIDAD: el valor del PAT nunca se imprime, ni se escribe en archivos, ni se
    incluye en mensajes de error. Para verificar que existe se usa solo su longitud.

.EXAMPLE
    . .\scripts\ado-read.ps1
    Get-AdoWorkItem -Id <ID> -Expand All
    Get-AdoChildren -Id <ID>
    Invoke-AdoWiql -Query "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'User Story'"
#>

# Nota: no se activa Set-StrictMode a nivel de archivo. Al hacer dot-sourcing el
# modo estricto contamina la sesion del llamador y rompe scripts que dependen de
# variables no inicializadas (p.ej. $LASTEXITCODE antes del primer comando nativo).

$script:AdoApiVersion = '7.1'

# ---------------------------------------------------------------------------
# Configuracion
# ---------------------------------------------------------------------------

function Get-AdoConfigValue {
    <#
    .SYNOPSIS
        Lee una variable de entorno, con fallback al registro de usuario.
    .DESCRIPTION
        'setx' escribe en HKCU:\Environment pero no afecta a procesos ya abiertos.
        Este fallback evita tener que reiniciar la terminal.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Name
    )

    $value = [Environment]::GetEnvironmentVariable($Name, 'Process')
    if (-not [string]::IsNullOrWhiteSpace($value)) { return $value }

    try {
        $reg = Get-ItemProperty -Path 'HKCU:\Environment' -ErrorAction Stop
        if ($reg.PSObject.Properties.Name -contains $Name) {
            $value = $reg.$Name
            if (-not [string]::IsNullOrWhiteSpace($value)) { return $value }
        }
    } catch {
        # Registro inaccesible: se reporta como ausente mas abajo.
    }

    return $null
}

function Get-AdoContext {
    <#
    .SYNOPSIS
        Devuelve la organizacion y el proyecto configurados, ya URL-encodeados.
    .DESCRIPTION
        El proyecto 'Talent Management' contiene un espacio, que debe viajar como
        %20 en la ruta. Centralizar el encoding aqui evita 404 silenciosos.
    #>
    [CmdletBinding()]
    param(
        [string]$Project
    )

    $orgUrl = Get-AdoConfigValue -Name 'AZURE_DEVOPS_ORG_URL'
    if (-not $orgUrl) {
        throw "AZURE_DEVOPS_ORG_URL no esta definida. Ejecuta: setx AZURE_DEVOPS_ORG_URL ""https://dev.azure.com/iqortfs"""
    }

    if (-not $Project) {
        $Project = Get-AdoConfigValue -Name 'AZURE_DEVOPS_DEFAULT_PROJECT'
    }
    if (-not $Project) {
        throw "AZURE_DEVOPS_DEFAULT_PROJECT no esta definida. Ejecuta: setx AZURE_DEVOPS_DEFAULT_PROJECT ""Talent Management"""
    }

    [pscustomobject]@{
        OrgUrl         = $orgUrl.TrimEnd('/')
        Project        = $Project
        ProjectEncoded = [Uri]::EscapeDataString($Project)
    }
}

function Get-AdoAuthHeader {
    <#
    .SYNOPSIS
        Construye el header Authorization Basic a partir del PAT.
    .DESCRIPTION
        Azure DevOps espera Basic con usuario vacio: base64(":" + PAT).
        Esta funcion NUNCA imprime el token. Si necesitas verificar que el PAT
        esta cargado, usa Test-AdoCredential, que solo reporta la longitud.
    .OUTPUTS
        Hashtable lista para pasar a -Headers.
    #>
    [CmdletBinding()]
    param()

    $pat = Get-AdoConfigValue -Name 'AZURE_DEVOPS_PAT'
    if ([string]::IsNullOrWhiteSpace($pat)) {
        throw "AZURE_DEVOPS_PAT no esta definida o esta vacia. Crea el token en https://dev.azure.com/iqortfs/_usersSettings/tokens y ejecuta: setx AZURE_DEVOPS_PAT ""<token>"""
    }

    $bytes = [Text.Encoding]::ASCII.GetBytes(":$pat")
    $b64 = [Convert]::ToBase64String($bytes)

    return @{
        Authorization = "Basic $b64"
        Accept        = 'application/json'
    }
}

function Test-AdoCredential {
    <#
    .SYNOPSIS
        Verifica que el PAT existe y funciona, sin revelar su valor.
    #>
    [CmdletBinding()]
    param()

    $pat = Get-AdoConfigValue -Name 'AZURE_DEVOPS_PAT'
    if ([string]::IsNullOrWhiteSpace($pat)) {
        Write-Output "PAT: AUSENTE"
        return $false
    }
    Write-Output "PAT: presente (longitud $($pat.Length))"

    $ctx = Get-AdoContext
    try {
        $null = Invoke-AdoRest -Path "_apis/projects/$($ctx.ProjectEncoded)"
        Write-Output "Conexion: OK -> $($ctx.OrgUrl) / $($ctx.Project)"
        return $true
    } catch {
        Write-Output "Conexion: FALLO -> $($_.Exception.Message)"
        return $false
    }
}

# ---------------------------------------------------------------------------
# Cliente REST
# ---------------------------------------------------------------------------

function Invoke-AdoRest {
    <#
    .SYNOPSIS
        Ejecuta una peticion contra la REST API de Azure DevOps.
    .PARAMETER Path
        Ruta relativa a la organizacion, sin barra inicial.
        ej. 'Talent%20Management/_apis/wit/workitems/<ID>'
    .PARAMETER Query
        Hashtable de parametros de query. api-version se agrega automaticamente.
    .PARAMETER Method
        GET por defecto. POST solo se usa para WIQL (consulta, no mutacion).
    .PARAMETER Body
        Objeto que se serializa a JSON. Solo aplica a POST.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Path,
        [hashtable]$Query,
        [ValidateSet('GET', 'POST')][string]$Method = 'GET',
        $Body,
        [string]$ApiVersion
    )

    $ctx = Get-AdoContext
    $headers = Get-AdoAuthHeader

    # Algunos recursos (p.ej. /comments) siguen en preview y rechazan la version
    # estable con HTTP 400 exigiendo el sufijo '-preview'. -ApiVersion permite
    # sobrescribir la version por llamada sin cambiar el default del modulo.
    $version = $script:AdoApiVersion
    if (-not [string]::IsNullOrWhiteSpace($ApiVersion)) { $version = $ApiVersion }

    $params = @{ 'api-version' = $version }
    if ($Query) {
        foreach ($k in $Query.Keys) {
            if ($null -ne $Query[$k] -and $Query[$k] -ne '') { $params[$k] = $Query[$k] }
        }
    }

    $pairs = foreach ($k in $params.Keys) {
        "$([Uri]::EscapeDataString($k))=$([Uri]::EscapeDataString([string]$params[$k]))"
    }
    $uri = "$($ctx.OrgUrl)/$($Path.TrimStart('/'))?$($pairs -join '&')"

    $invoke = @{
        Uri         = $uri
        Headers     = $headers
        Method      = $Method
        ErrorAction = 'Stop'
    }
    if ($Method -eq 'POST') {
        $invoke.Body        = ($Body | ConvertTo-Json -Depth 10 -Compress)
        $invoke.ContentType = 'application/json'
    }

    try {
        $result = Invoke-RestMethod @invoke

        # PowerShell 5.1: cuando el cuerpo JSON excede el limite del serializador
        # interno (p.ej. /wit/workitemtypes, que incluye el xmlForm de cada tipo),
        # Invoke-RestMethod devuelve la cadena cruda en vez del objeto. ConvertFrom-Json
        # si lo procesa, asi que reintentamos el parseo aqui.
        if ($result -is [string]) {
            $trimmed = $result.TrimStart()
            if ($trimmed.StartsWith('{') -or $trimmed.StartsWith('[')) {
                return $result | ConvertFrom-Json
            }
        }

        return $result
    } catch {
        # Mensaje legible sin filtrar credenciales. La URI es segura de mostrar:
        # el PAT viaja en el header, nunca en el query string.
        $status = $null
        if ($_.Exception.PSObject.Properties.Name -contains 'Response' -and $_.Exception.Response) {
            $status = $_.Exception.Response.StatusCode.value__
        }

        $detail = $_.Exception.Message
        try {
            if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
                $parsed = $_.ErrorDetails.Message | ConvertFrom-Json
                if ($parsed.PSObject.Properties.Name -contains 'message') { $detail = $parsed.message }
            }
        } catch {
            # Cuerpo no-JSON: se conserva el mensaje original.
        }

        $hint = switch ($status) {
            401     { ' | Revisa que el PAT sea valido y tenga scope Work Items (Read).' }
            403     { ' | El PAT es valido pero le falta permiso para esta operacion (esperado si es de solo lectura).' }
            404     { ' | Verifica el nombre del proyecto (los espacios van como %20) o el ID del work item.' }
            default { '' }
        }

        throw "Azure DevOps $Method $($Path) fallo (HTTP $status): $detail$hint"
    }
}

# ---------------------------------------------------------------------------
# Work items
# ---------------------------------------------------------------------------

function Get-AdoWorkItem {
    <#
    .SYNOPSIS
        Lee un work item con todos sus campos y relaciones.
    .PARAMETER Id
        ID numerico del work item.
    .PARAMETER Expand
        None | Relations | Fields | Links | All. Por defecto All.
    .EXAMPLE
        Get-AdoWorkItem -Id <ID> -Expand All
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int]$Id,
        [ValidateSet('None', 'Relations', 'Fields', 'Links', 'All')][string]$Expand = 'All',
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/workitems/$Id" -Query @{ '$expand' = $Expand }
}

function Get-AdoWorkItemBatch {
    <#
    .SYNOPSIS
        Lee hasta 200 work items en una sola peticion.
    .DESCRIPTION
        Mucho mas rapido que N llamadas sueltas al recorrer jerarquias.
        Nota de la API: no se puede combinar 'fields' con '$expand'; si se pasan
        campos explicitos, se omite el expand.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int[]]$Ids,
        [string[]]$Fields,
        [ValidateSet('None', 'Relations', 'Fields', 'Links', 'All')][string]$Expand = 'None',
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $results = @()

    for ($i = 0; $i -lt $Ids.Count; $i += 200) {
        $chunk = $Ids[$i..([Math]::Min($i + 199, $Ids.Count - 1))]
        $body = @{ ids = @($chunk) }

        if ($Fields -and $Fields.Count -gt 0) {
            $body.fields = @($Fields)
        } else {
            $body['$expand'] = $Expand
        }

        $res = Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/workitemsbatch" -Method POST -Body $body
        $results += $res.value
    }

    return $results
}

function Get-AdoChildren {
    <#
    .SYNOPSIS
        Devuelve los hijos directos de un work item.
    .DESCRIPTION
        Resuelve las relaciones 'System.LinkTypes.Hierarchy-Forward' y trae el
        detalle de cada hijo en una sola peticion batch.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int]$Id,
        [string]$Project
    )

    $wi = Get-AdoWorkItem -Id $Id -Expand Relations -Project $Project
    if (-not $wi.relations) { return @() }

    $childIds = @(
        $wi.relations |
            Where-Object { $_.rel -eq 'System.LinkTypes.Hierarchy-Forward' } |
            ForEach-Object { [int]($_.url -split '/')[-1] }
    )
    if ($childIds.Count -eq 0) { return @() }

    Get-AdoWorkItemBatch -Ids $childIds -Expand Relations -Project $Project
}

function Get-AdoDescendantTree {
    <#
    .SYNOPSIS
        Recorre recursivamente toda la descendencia de un work item.
    .OUTPUTS
        Objetos planos con Level, Id, Type, Title, State, ParentId, AssignedTo.
    .PARAMETER MaxDepth
        Tope de seguridad para no entrar en bucles si hay links circulares.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int]$Id,
        [int]$MaxDepth = 6,
        [string]$Project
    )

    $seen = @{}
    $out = New-Object System.Collections.ArrayList

    function Walk {
        param([int]$CurrentId, [int]$Level, $ParentId)

        if ($seen.ContainsKey($CurrentId)) { return }
        if ($Level -gt $MaxDepth) { return }
        $seen[$CurrentId] = $true

        $wi = Get-AdoWorkItem -Id $CurrentId -Expand Relations -Project $Project

        $assigned = ''
        if ($wi.fields.PSObject.Properties.Name -contains 'System.AssignedTo') {
            $assigned = $wi.fields.'System.AssignedTo'.displayName
        }
        $tags = ''
        if ($wi.fields.PSObject.Properties.Name -contains 'System.Tags') {
            $tags = $wi.fields.'System.Tags'
        }

        [void]$out.Add([pscustomobject]@{
            Level      = $Level
            Id         = $wi.id
            Type       = $wi.fields.'System.WorkItemType'
            Title      = $wi.fields.'System.Title'
            State      = $wi.fields.'System.State'
            AreaPath   = $wi.fields.'System.AreaPath'
            Iteration  = $wi.fields.'System.IterationPath'
            AssignedTo = $assigned
            Tags       = $tags
            ParentId   = $ParentId
        })

        if (-not $wi.relations) { return }
        $kids = @(
            $wi.relations |
                Where-Object { $_.rel -eq 'System.LinkTypes.Hierarchy-Forward' } |
                ForEach-Object { [int]($_.url -split '/')[-1] }
        )
        foreach ($k in $kids) { Walk -CurrentId $k -Level ($Level + 1) -ParentId $wi.id }
    }

    Walk -CurrentId $Id -Level 0 -ParentId $null
    return $out
}

function Invoke-AdoWiql {
    <#
    .SYNOPSIS
        Ejecuta una consulta WIQL.
    .DESCRIPTION
        WIQL usa POST porque la consulta viaja en el cuerpo, pero es una operacion
        de lectura: no modifica ningun work item.
    .PARAMETER Query
        Sentencia WIQL. ej. "SELECT [System.Id] FROM WorkItems WHERE [System.WorkItemType] = 'User Story'"
    .PARAMETER Top
        Maximo de resultados.
    .PARAMETER Hydrate
        Si se indica, devuelve los work items completos en vez de solo los IDs.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Query,
        [int]$Top = 200,
        [switch]$Hydrate,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $res = Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/wiql" -Method POST `
        -Query @{ '$top' = $Top } -Body @{ query = $Query }

    if (-not $Hydrate) { return $res }

    $ids = @()
    if ($res.PSObject.Properties.Name -contains 'workItems' -and $res.workItems) {
        $ids = @($res.workItems | ForEach-Object { [int]$_.id })
    } elseif ($res.PSObject.Properties.Name -contains 'workItemRelations' -and $res.workItemRelations) {
        $ids = @($res.workItemRelations | ForEach-Object { if ($_.target) { [int]$_.target.id } } | Select-Object -Unique)
    }
    if ($ids.Count -eq 0) { return @() }

    Get-AdoWorkItemBatch -Ids $ids -Expand Relations -Project $Project
}

# ---------------------------------------------------------------------------
# Metadatos del proyecto
# ---------------------------------------------------------------------------

function Get-AdoWorkItemTypes {
    <#
    .SYNOPSIS
        Lista los tipos de work item definidos en el proyecto, con su categoria.
    .DESCRIPTION
        NO usa /wit/workitemtypes a proposito. Ese endpoint incluye el 'xmlForm'
        completo de cada tipo; con 33 tipos el cuerpo resultante rompe el parser
        JSON de PowerShell 5.1 (Invoke-RestMethod devuelve la cadena cruda y
        ConvertFrom-Json falla por una clave vacia en el XML embebido).

        /wit/workitemtypecategories devuelve la misma informacion de identidad
        (name, referenceName) sin el formulario, y ademas indica a que categoria
        pertenece cada tipo — dato necesario para saber cual es el "Requirement"
        del proceso (el equivalente a User Story) y cual es el tipo de tarea.
    .OUTPUTS
        Objetos con Name, ReferenceName, Category, CategoryReferenceName, IsDefault.
    #>
    [CmdletBinding()]
    param([string]$Project)

    $ctx = Get-AdoContext -Project $Project
    $cats = (Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/workitemtypecategories").value

    foreach ($c in $cats) {
        $defaultRef = ''
        if ($c.defaultWorkItemType) { $defaultRef = $c.defaultWorkItemType.referenceName }

        foreach ($t in $c.workItemTypes) {
            [pscustomobject]@{
                Name                  = $t.name
                ReferenceName         = $t.referenceName
                Category              = $c.name
                CategoryReferenceName = $c.referenceName
                IsDefault             = ($t.referenceName -eq $defaultRef)
            }
        }
    }
}

function Get-AdoWorkItemTypeStates {
    <#
    .SYNOPSIS
        Devuelve los estados validos de un tipo de work item, con su categoria.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$TypeName,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $encoded = [Uri]::EscapeDataString($TypeName)
    (Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/workitemtypes/$encoded/states").value
}

function Get-AdoWorkItemTypeTransitions {
    <#
    .SYNOPSIS
        Devuelve las transiciones de estado permitidas para un tipo de work item.
    .DESCRIPTION
        No se puede usar Invoke-AdoRest aqui por dos limitaciones de PowerShell 5.1:

          1. La respuesta de /wit/workitemtypes/{type} incluye el 'xmlForm' completo
             (~60 KB), suficiente para que Invoke-RestMethod devuelva la cadena cruda
             en vez del objeto.
          2. El objeto 'transitions' usa una clave vacia ("") para representar el
             estado de origen al crear el work item. ConvertFrom-Json no puede crear
             una propiedad de PSObject sin nombre y aborta con
             'the value of argument "name" is not valid'.

        La solucion: traer el cuerpo crudo, aislar unicamente el fragmento
        'transitions' con emparejamiento de llaves, renombrar la clave vacia y
        parsear solo ese trozo.
    .OUTPUTS
        Objetos con From y To (arreglo de estados destino). El estado inicial se
        reporta como '(creacion)'.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$TypeName,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $headers = Get-AdoAuthHeader
    $encoded = [Uri]::EscapeDataString($TypeName)
    $uri = "$($ctx.OrgUrl)/$($ctx.ProjectEncoded)/_apis/wit/workitemtypes/$encoded" +
           "?api-version=$($script:AdoApiVersion)"

    try {
        $raw = (Invoke-WebRequest -Uri $uri -Headers $headers -UseBasicParsing -ErrorAction Stop).Content
    } catch {
        Write-Warning "No se pudo leer el tipo '$TypeName': $($_.Exception.Message)"
        return $null
    }

    $marker = $raw.IndexOf('"transitions"')
    if ($marker -lt 0) {
        Write-Warning "El tipo '$TypeName' no expone 'transitions' en la respuesta."
        return $null
    }

    # Emparejamiento de llaves para aislar el objeto 'transitions'.
    $start = $raw.IndexOf('{', $marker)
    $depth = 0
    $end = -1
    for ($i = $start; $i -lt $raw.Length; $i++) {
        if ($raw[$i] -eq '{') { $depth++ }
        elseif ($raw[$i] -eq '}') {
            $depth--
            if ($depth -eq 0) { $end = $i; break }
        }
    }
    if ($end -lt 0) {
        Write-Warning "Fragmento 'transitions' malformado para '$TypeName'."
        return $null
    }

    $placeholder = '__ADO_INITIAL__'
    $fragment = $raw.Substring($start, $end - $start + 1) -replace '"":\[', "`"$placeholder`":["

    try {
        $parsed = $fragment | ConvertFrom-Json -ErrorAction Stop
    } catch {
        Write-Warning "No se pudo parsear 'transitions' de '$TypeName': $($_.Exception.Message)"
        return $null
    }

    foreach ($prop in $parsed.PSObject.Properties) {
        $from = $prop.Name
        if ($from -eq $placeholder) { $from = '(creacion)' }

        [pscustomobject]@{
            Type = $TypeName
            From = $from
            To   = @($prop.Value | ForEach-Object {
                if ([string]::IsNullOrEmpty($_.to)) { '(ninguno)' } else { $_.to }
            })
        }
    }
}

function Get-AdoFields {
    <#
    .SYNOPSIS
        Lista todos los campos disponibles en el proyecto.
    .PARAMETER CustomOnly
        Filtra a los campos que no pertenecen a los namespaces de Microsoft.
    #>
    [CmdletBinding()]
    param(
        [switch]$CustomOnly,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $all = (Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/fields").value

    if (-not $CustomOnly) { return $all }

    $all | Where-Object {
        $_.referenceName -notlike 'System.*' -and
        $_.referenceName -notlike 'Microsoft.VSTS.*' -and
        $_.referenceName -notlike 'WEF_*'
    }
}

function Get-AdoClassificationNodes {
    <#
    .SYNOPSIS
        Devuelve el arbol de Area Paths o Iteration Paths.
    .PARAMETER Structure
        'areas' o 'iterations'.
    #>
    [CmdletBinding()]
    param(
        [ValidateSet('areas', 'iterations')][string]$Structure = 'areas',
        [int]$Depth = 10,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/classificationnodes/$Structure" `
        -Query @{ '$depth' = $Depth }
}

function Get-AdoTags {
    <#
    .SYNOPSIS
        Lista los tags definidos en el proyecto.
    #>
    [CmdletBinding()]
    param([string]$Project)

    $ctx = Get-AdoContext -Project $Project
    (Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/tags").value
}

function Get-AdoComments {
    <#
    .SYNOPSIS
        Devuelve los comentarios de un work item.
    .DESCRIPTION
        El recurso /comments sigue en preview: con 'api-version=7.1' responde
        HTTP 400 exigiendo el sufijo '-preview'. Por eso fuerza '7.1-preview'.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int]$Id,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $res = Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/workItems/$Id/comments" -ApiVersion '7.1-preview'

    foreach ($c in $res.comments) {
        [pscustomobject]@{
            Id          = $c.id
            CreatedBy   = $c.createdBy.displayName
            CreatedDate = $c.createdDate
            Text        = ConvertFrom-AdoHtml $c.text
        }
    }
}

function Get-AdoHistory {
    <#
    .SYNOPSIS
        Devuelve las entradas de System.History (el campo "Discussion" clasico).
    .DESCRIPTION
        Complementa Get-AdoComments: los comentarios antiguos y los que se
        escriben junto a un cambio de campo viven en System.History dentro de
        cada revision, no en el recurso /comments.
    #>
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][int]$Id,
        [string]$Project
    )

    $ctx = Get-AdoContext -Project $Project
    $res = Invoke-AdoRest -Path "$($ctx.ProjectEncoded)/_apis/wit/workitems/$Id/updates"

    foreach ($u in $res.value) {
        if (-not $u.fields) { continue }
        if ($u.fields.PSObject.Properties.Name -notcontains 'System.History') { continue }

        $text = ConvertFrom-AdoHtml $u.fields.'System.History'.newValue
        if ([string]::IsNullOrWhiteSpace($text)) { continue }

        $who = ''
        if ($u.revisedBy) { $who = $u.revisedBy.displayName }

        [pscustomobject]@{
            Rev         = $u.rev
            RevisedBy   = $who
            RevisedDate = $u.revisedDate
            Text        = $text
        }
    }
}

function ConvertFrom-AdoHtml {
    <#
    .SYNOPSIS
        Convierte los campos HTML de Azure DevOps a texto legible.
    .DESCRIPTION
        System.Description y AcceptanceCriteria vienen como HTML. Esta funcion
        preserva la estructura (saltos de linea, vinetas) para poder analizar
        las convenciones de escritura sin ruido de markup.
    #>
    [CmdletBinding()]
    param(
        [Parameter(ValueFromPipeline)][AllowNull()][string]$Html
    )

    process {
        if ([string]::IsNullOrWhiteSpace($Html)) { return '' }

        $t = $Html
        $t = $t -replace '(?i)<br\s*/?>', "`n"
        $t = $t -replace '(?i)</(p|div|h[1-6]|tr)>', "`n"
        $t = $t -replace '(?i)<li[^>]*>', "`n  - "
        $t = $t -replace '(?i)</t[dh]>', "`t"
        $t = $t -replace '<[^>]+>', ''
        $t = [System.Net.WebUtility]::HtmlDecode($t)
        $t = $t -replace '\r\n', "`n"
        $t = $t -replace "[ \t]+\n", "`n"
        $t = $t -replace "\n{3,}", "`n`n"
        return $t.Trim()
    }
}
