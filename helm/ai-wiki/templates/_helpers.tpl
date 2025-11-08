{{/*
Expand the name of the chart.
*/}}
{{- define "ai-wiki.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Create a default fully qualified app name.
*/}}
{{- define "ai-wiki.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{/*
Create chart name and version as used by the chart label.
*/}}
{{- define "ai-wiki.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Common labels
*/}}
{{- define "ai-wiki.labels" -}}
helm.sh/chart: {{ include "ai-wiki.chart" . }}
{{ include "ai-wiki.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/*
Selector labels
*/}}
{{- define "ai-wiki.selectorLabels" -}}
app.kubernetes.io/name: {{ include "ai-wiki.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{/*
Create the name of the service account to use
*/}}
{{- define "ai-wiki.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "ai-wiki.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}

{{/*
PostgreSQL fullname
*/}}
{{- define "ai-wiki.postgresql.fullname" -}}
{{- printf "%s-postgresql" (include "ai-wiki.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
PostgreSQL service name
*/}}
{{- define "ai-wiki.postgresql.servicename" -}}
{{- printf "%s-postgresql" (include "ai-wiki.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Wiki fullname
*/}}
{{- define "ai-wiki.wiki.fullname" -}}
{{- printf "%s-wiki" (include "ai-wiki.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
MCP server fullname
*/}}
{{- define "ai-wiki.mcp.fullname" -}}
{{- printf "%s-mcp" (include "ai-wiki.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Ollama fullname
*/}}
{{- define "ai-wiki.ollama.fullname" -}}
{{- printf "%s-ollama" (include "ai-wiki.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Embedding service fullname
*/}}
{{- define "ai-wiki.embedding.fullname" -}}
{{- printf "%s-embedding" (include "ai-wiki.fullname" .) | trunc 63 | trimSuffix "-" }}
{{- end }}

{{/*
Database connection string
*/}}
{{- define "ai-wiki.database.host" -}}
{{- include "ai-wiki.postgresql.servicename" . }}
{{- end }}

{{/*
Get PostgreSQL password secret name
*/}}
{{- define "ai-wiki.postgresql.secretName" -}}
{{- if .Values.postgresql.auth.existingSecret }}
{{- .Values.postgresql.auth.existingSecret }}
{{- else }}
{{- printf "%s-postgresql" (include "ai-wiki.fullname" .) }}
{{- end }}
{{- end }}
