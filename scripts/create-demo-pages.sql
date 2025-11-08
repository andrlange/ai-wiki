-- Create demo wiki pages for AI-Wiki project
-- Pages in English and German

-- First, we need to ensure we have a user to attribute the pages to
-- Get the first admin user or create a system user
DO $$
DECLARE
    user_id INTEGER;
BEGIN
    -- Try to find an existing user
    SELECT id INTO user_id FROM users LIMIT 1;

    -- If no user exists, create a system user
    IF user_id IS NULL THEN
        INSERT INTO users (email, name, "providerId", password, "tfaIsActive", "isSystem", "isActive", "createdAt", "updatedAt")
        VALUES ('system@ai-wiki', 'System', 'local', '', false, true, true, NOW(), NOW())
        RETURNING id INTO user_id;
    END IF;

    -- Store user_id for later use
    CREATE TEMP TABLE IF NOT EXISTS temp_user_id (id INTEGER);
    DELETE FROM temp_user_id;
    INSERT INTO temp_user_id VALUES (user_id);
END $$;

-- English Pages

-- 1. Project Overview (English)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'home',
    md5(random()::text),
    'AI-Wiki Project',
    'An AI-enabled wiki with MCP endpoints and vector search capabilities',
    true,
    false,
    '',
    '',
    '',
    '# AI-Wiki Project

Welcome to the AI-Wiki project! This is a modern, AI-enabled wiki system built on Wiki.js with powerful features for AI integration.

## Overview

AI-Wiki combines the robust Wiki.js platform with cutting-edge AI capabilities through the Model Context Protocol (MCP). This enables AI assistants to seamlessly access and search wiki content using both traditional and semantic search methods.

## Key Features

### 📚 Wiki.js Foundation
Built on the proven Wiki.js platform, providing a solid, feature-rich wiki system with markdown support, version control, and user management.

### 🔌 MCP Integration
Implements the Model Context Protocol, allowing AI assistants to:
- Access wiki content programmatically
- Search using natural language queries
- Navigate wiki structure efficiently

### 🔍 Advanced Search
Multiple search modes for different use cases:
- **Full-text search**: Traditional keyword-based search using PostgreSQL FTS
- **Semantic search**: AI-powered understanding of query meaning
- **Hybrid search**: Best of both worlds, combining keyword and semantic matching

### 🏠 Local & Private
Completely airgapped operation using Ollama for embeddings:
- No external API calls required
- Full data privacy
- Zero ongoing costs
- Fast local processing

## Technology Stack

- **Backend**: Node.js with Express
- **Database**: PostgreSQL 18 with pgvector extension
- **Wiki Platform**: Wiki.js 2.5+
- **Embeddings**: Ollama (nomic-embed-text model)
- **Container**: Docker & Docker Compose

## Getting Started

Visit the following pages to learn more:
- [MCP Server](/mcp-server) - Learn about the MCP integration
- [Vector Search](/vector-search) - Understand semantic search capabilities
- [Local Embeddings](/local-embeddings) - Configure airgapped operation

## Project Status

✅ **Phase 1**: Infrastructure setup - Complete
✅ **Phase 2**: MCP endpoints - Complete
✅ **Phase 3**: Vector search - Complete

The system is fully operational and ready for use!',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'en',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- 2. MCP Server (English)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'mcp-server',
    md5(random()::text),
    'MCP Server',
    'Model Context Protocol server for AI integration',
    true,
    false,
    '',
    '',
    '',
    '# MCP Server

The MCP (Model Context Protocol) server is the bridge between AI assistants and the wiki content. It provides a standardized API for AI systems to access, search, and navigate wiki pages.

## What is MCP?

The Model Context Protocol is a standard for exposing content to AI assistants in a structured, efficient way. Instead of feeding entire documents to an AI, MCP allows:
- Efficient content discovery through structure endpoints
- Targeted content retrieval
- Advanced search capabilities
- Resource metadata access

## Available Endpoints

### Resource Management
- `GET /mcp/resources` - List all wiki pages
- `GET /mcp/resources/:uri` - Get specific page by URI
- `GET /mcp/pages/:id/content` - Get page content by ID
- `POST /mcp/pages/batch` - Retrieve multiple pages at once

### Navigation
- `GET /mcp/structure` - Get wiki hierarchy
- `GET /mcp/pages/:id/metadata` - Get page metadata without content

### Search
- `POST /mcp/search/fulltext` - Traditional keyword search
- `POST /mcp/search/semantic` - AI-powered semantic search
- `POST /mcp/search/hybrid` - Combined keyword + semantic search

### Vectorization Management
- `GET /mcp/vectorization/stats` - View vectorization statistics
- `POST /mcp/vectorization/queue-all` - Queue all pages for vectorization
- `POST /mcp/vectorization/process` - Process vectorization queue

## Authentication

Currently configured for development with no authentication (`MCP_AUTH_TYPE=none`). For production use, configure API key authentication in the `.env` file.

## Performance

The MCP server is optimized for fast response times:
- Health checks: <10ms
- Metadata queries: 10-50ms
- Full content retrieval: 20-100ms
- Semantic search: 50-200ms (with local embeddings)

## Architecture

The server is built with:
- **Express.js** for HTTP routing
- **PostgreSQL** connection pooling
- **Modular handlers** for different endpoint types
- **Middleware** for authentication and error handling',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'en',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- 3. Vector Search (English)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'vector-search',
    md5(random()::text),
    'Vector Search',
    'Semantic search using vector embeddings and pgvector',
    true,
    false,
    '',
    '',
    '',
    '# Vector Search

Vector search enables semantic understanding of queries, finding relevant content based on meaning rather than just keyword matching.

## How It Works

1. **Text Embedding**: Wiki pages are converted into numerical vectors (embeddings) that capture semantic meaning
2. **Vector Storage**: Embeddings are stored in PostgreSQL using the pgvector extension
3. **Similarity Search**: Queries are converted to vectors and compared using cosine similarity
4. **Ranked Results**: Pages are returned ordered by semantic similarity to the query

## Search Types

### Semantic Search
Pure vector-based search that understands meaning:
- **Example**: Searching for "database configuration" will find pages about "DB setup", "SQL settings", etc.
- **Best for**: Conceptual queries, finding related topics

### Hybrid Search
Combines semantic and keyword search:
- **Configurable weights**: Default 60% semantic, 40% keyword
- **Best results**: Gets both exact matches and semantically similar content
- **Best for**: Most production use cases

### Full-text Search
Traditional keyword matching:
- **Fast**: Uses PostgreSQL built-in FTS
- **Exact**: Finds specific terms and phrases
- **Best for**: Known keywords, technical terms

## Performance

With local embeddings using Ollama:
- **Embedding generation**: ~50ms per page
- **Search queries**: 50-200ms depending on corpus size
- **Index**: HNSW index for fast approximate nearest neighbor search

## Vector Database

We use pgvector, a PostgreSQL extension for vector similarity search:
- **Dimension**: 768 (for nomic-embed-text model)
- **Index type**: HNSW (Hierarchical Navigable Small World)
- **Distance metric**: Cosine similarity
- **Capacity**: Millions of vectors

## Quality

The nomic-embed-text model scores 62.4 on the MTEB benchmark, providing excellent semantic understanding for English text.',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'en',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- 4. Local Embeddings with Ollama (English)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'local-embeddings',
    md5(random()::text),
    'Local Embeddings with Ollama',
    'Airgapped, privacy-preserving embedding generation',
    true,
    false,
    '',
    '',
    '',
    '# Local Embeddings with Ollama

AI-Wiki uses Ollama for completely local, airgapped embedding generation. No external API calls, no data leaving your infrastructure, zero ongoing costs.

## Why Local Embeddings?

### Privacy & Security
- **No external calls**: All processing happens locally
- **Data sovereignty**: Complete control over your data
- **Compliance**: Meets strict data residency requirements
- **Airgapped**: Works in isolated networks

### Cost
- **Zero API fees**: No per-token charges
- **One-time setup**: Download model once, use forever
- **Electricity only**: Minimal ongoing cost (~$0.01/year)

### Performance
- **No network latency**: Process at hardware speed
- **Predictable**: No rate limits or quotas
- **Fast**: 40-60ms per embedding

## Ollama Setup

Ollama is a simple tool for running language models locally:

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull embedding model
ollama pull nomic-embed-text

# Verify
ollama list
```

## nomic-embed-text Model

Our default embedding model:
- **Size**: 137MB
- **Dimensions**: 768
- **Quality**: MTEB score 62.4
- **Speed**: ~500 embeddings/second on CPU
- **Language**: Optimized for English

## Architecture

The MCP server connects to Ollama running on the host machine:
1. Docker container uses `host.docker.internal`
2. Reaches Ollama on port 11434
3. Generates embeddings on demand
4. Caches results in PostgreSQL

## Alternatives

While we use Ollama, the system also supports:
- **Python microservice**: For other Sentence Transformers models
- **OpenAI API**: For cloud-based embeddings (if preferred)

All configured through environment variables in `.env`.

## Comparison

| Feature | Ollama (Local) | OpenAI API |
|---------|---------------|------------|
| Privacy | 100% local ✅ | Cloud-based |
| Cost | Free ✅ | ~$0.02 per 1M tokens |
| Speed | 40-60ms ✅ | 100-300ms |
| Quality | Very good | Excellent |
| Setup | Medium | Easy |',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'en',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- German Pages

-- 1. Projektübersicht (German)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'de/home',
    md5(random()::text),
    'AI-Wiki Projekt',
    'Ein KI-fähiges Wiki mit MCP-Endpunkten und Vektorsuchfunktionen',
    true,
    false,
    '',
    '',
    '',
    '# AI-Wiki Projekt

Willkommen beim AI-Wiki Projekt! Dies ist ein modernes, KI-fähiges Wiki-System, das auf Wiki.js aufbaut und leistungsstarke Funktionen für die KI-Integration bietet.

## Überblick

AI-Wiki kombiniert die bewährte Wiki.js-Plattform mit modernsten KI-Funktionen durch das Model Context Protocol (MCP). Dies ermöglicht KI-Assistenten einen nahtlosen Zugriff auf Wiki-Inhalte und deren Durchsuchung mit traditionellen und semantischen Suchmethoden.

## Hauptfunktionen

### 📚 Wiki.js Grundlage
Basierend auf der bewährten Wiki.js-Plattform, die ein solides, funktionsreiches Wiki-System mit Markdown-Unterstützung, Versionskontrolle und Benutzerverwaltung bietet.

### 🔌 MCP-Integration
Implementiert das Model Context Protocol, das KI-Assistenten ermöglicht:
- Programmatischen Zugriff auf Wiki-Inhalte
- Suche mit natürlichsprachigen Anfragen
- Effiziente Navigation durch die Wiki-Struktur

### 🔍 Erweiterte Suche
Mehrere Suchmodi für verschiedene Anwendungsfälle:
- **Volltextsuche**: Traditionelle schlüsselwortbasierte Suche mit PostgreSQL FTS
- **Semantische Suche**: KI-gestützte Interpretation der Anfragebedeutung
- **Hybrid-Suche**: Das Beste aus beiden Welten - Kombination aus Schlüsselwort- und semantischer Suche

### 🏠 Lokal & Privat
Vollständig luftgekapselte Funktion mit Ollama für Embeddings:
- Keine externen API-Aufrufe erforderlich
- Vollständige Datensicherheit
- Keine laufenden Kosten
- Schnelle lokale Verarbeitung

## Technologie-Stack

- **Backend**: Node.js mit Express
- **Datenbank**: PostgreSQL 18 mit pgvector-Erweiterung
- **Wiki-Plattform**: Wiki.js 2.5+
- **Embeddings**: Ollama (nomic-embed-text Modell)
- **Container**: Docker & Docker Compose

## Erste Schritte

Besuchen Sie die folgenden Seiten, um mehr zu erfahren:
- [MCP Server](/de/mcp-server) - Erfahren Sie mehr über die MCP-Integration
- [Vektorsuche](/de/vector-search) - Verstehen Sie die semantischen Suchfunktionen
- [Lokale Embeddings](/de/local-embeddings) - Konfigurieren Sie den luftgekappselten Betrieb

## Projektstatus

✅ **Phase 1**: Infrastruktur-Setup - Abgeschlossen
✅ **Phase 2**: MCP-Endpunkte - Abgeschlossen
✅ **Phase 3**: Vektorsuche - Abgeschlossen

Das System ist voll funktionsfähig und einsatzbereit!',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'de',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- 2. MCP Server (German)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'de/mcp-server',
    md5(random()::text),
    'MCP Server',
    'Model Context Protocol Server für KI-Integration',
    true,
    false,
    '',
    '',
    '',
    '# MCP Server

Der MCP (Model Context Protocol) Server ist die Brücke zwischen KI-Assistenten und den Wiki-Inhalten. Er bietet eine standardisierte API für KI-Systeme zum Zugriff, zur Suche und zur Navigation durch Wiki-Seiten.

## Was ist MCP?

Das Model Context Protocol ist ein Standard zur strukturierten und effizienten Bereitstellung von Inhalten für KI-Assistenten. Anstatt ganze Dokumente an eine KI zu übergeben, ermöglicht MCP:
- Effiziente Inhaltserkennung durch Strukturendpunkte
- Gezielte Inhaltsabfrage
- Erweiterte Suchfunktionen
- Zugriff auf Ressourcen-Metadaten

## Verfügbare Endpunkte

### Ressourcenverwaltung
- `GET /mcp/resources` - Alle Wiki-Seiten auflisten
- `GET /mcp/resources/:uri` - Spezifische Seite nach URI abrufen
- `GET /mcp/pages/:id/content` - Seiteninhalt nach ID abrufen
- `POST /mcp/pages/batch` - Mehrere Seiten gleichzeitig abrufen

### Navigation
- `GET /mcp/structure` - Wiki-Hierarchie abrufen
- `GET /mcp/pages/:id/metadata` - Seiten-Metadaten ohne Inhalt abrufen

### Suche
- `POST /mcp/search/fulltext` - Traditionelle Schlüsselwortsuche
- `POST /mcp/search/semantic` - KI-gestützte semantische Suche
- `POST /mcp/search/hybrid` - Kombinierte Schlüsselwort- + semantische Suche

### Vektorisierungsverwaltung
- `GET /mcp/vectorization/stats` - Vektorisierungsstatistiken anzeigen
- `POST /mcp/vectorization/queue-all` - Alle Seiten zur Vektorisierung einreihen
- `POST /mcp/vectorization/process` - Vektorisierungswarteschlange verarbeiten

## Authentifizierung

Aktuell für die Entwicklung ohne Authentifizierung konfiguriert (`MCP_AUTH_TYPE=none`). Für den Produktionseinsatz konfigurieren Sie die API-Schlüssel-Authentifizierung in der `.env`-Datei.

## Leistung

Der MCP Server ist für schnelle Antwortzeiten optimiert:
- Gesundheitsprüfungen: <10ms
- Metadatenabfragen: 10-50ms
- Vollständiger Inhaltabruf: 20-100ms
- Semantische Suche: 50-200ms (mit lokalen Embeddings)

## Architektur

Der Server ist aufgebaut mit:
- **Express.js** für HTTP-Routing
- **PostgreSQL** Connection Pooling
- **Modulare Handler** für verschiedene Endpunkttypen
- **Middleware** für Authentifizierung und Fehlerbehandlung',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'de',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- 3. Vektorsuche (German)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'de/vector-search',
    md5(random()::text),
    'Vektorsuche',
    'Semantische Suche mit Vektor-Embeddings und pgvector',
    true,
    false,
    '',
    '',
    '',
    '# Vektorsuche

Die Vektorsuche ermöglicht ein semantisches Verständnis von Anfragen und findet relevante Inhalte basierend auf Bedeutung statt nur auf Schlüsselwortübereinstimmung.

## Funktionsweise

1. **Text-Embedding**: Wiki-Seiten werden in numerische Vektoren (Embeddings) umgewandelt, die semantische Bedeutung erfassen
2. **Vektorspeicherung**: Embeddings werden in PostgreSQL mit der pgvector-Erweiterung gespeichert
3. **Ähnlichkeitssuche**: Anfragen werden in Vektoren umgewandelt und mit Kosinus-Ähnlichkeit verglichen
4. **Rangfolge der Ergebnisse**: Seiten werden nach semantischer Ähnlichkeit zur Anfrage sortiert zurückgegeben

## Suchtypen

### Semantische Suche
Reine vektorbasierte Suche, die Bedeutung versteht:
- **Beispiel**: Die Suche nach "Datenbankkonfiguration" findet Seiten über "DB-Setup", "SQL-Einstellungen" usw.
- **Am besten für**: Konzeptionelle Anfragen, Finden verwandter Themen

### Hybrid-Suche
Kombiniert semantische und Schlüsselwortsuche:
- **Konfigurierbare Gewichtung**: Standard 60% semantisch, 40% Schlüsselwort
- **Beste Ergebnisse**: Erhält sowohl exakte Übereinstimmungen als auch semantisch ähnliche Inhalte
- **Am besten für**: Die meisten Produktionsanwendungsfälle

### Volltextsuche
Traditionelle Schlüsselwortsuche:
- **Schnell**: Verwendet eingebaute PostgreSQL FTS
- **Exakt**: Findet spezifische Begriffe und Phrasen
- **Am besten für**: Bekannte Schlüsselwörter, Fachbegriffe

## Leistung

Mit lokalen Embeddings über Ollama:
- **Embedding-Generierung**: ~50ms pro Seite
- **Suchanfragen**: 50-200ms je nach Korpusgröße
- **Index**: HNSW-Index für schnelle approximative Nächster-Nachbar-Suche

## Vektor-Datenbank

Wir verwenden pgvector, eine PostgreSQL-Erweiterung für Vektor-Ähnlichkeitssuche:
- **Dimension**: 768 (für nomic-embed-text Modell)
- **Indextyp**: HNSW (Hierarchical Navigable Small World)
- **Distanzmetrik**: Kosinus-Ähnlichkeit
- **Kapazität**: Millionen von Vektoren

## Qualität

Das nomic-embed-text Modell erreicht 62,4 Punkte im MTEB-Benchmark und bietet ausgezeichnetes semantisches Verständnis für englische Texte.',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'de',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- 4. Lokale Embeddings mit Ollama (German)
INSERT INTO pages (
    path, hash, title, description, "isPublished", "isPrivate", "privateNS",
    "publishStartDate", "publishEndDate", content, render, "contentType",
    "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId"
)
SELECT
    'de/local-embeddings',
    md5(random()::text),
    'Lokale Embeddings mit Ollama',
    'Luftgekappelte, datenschutzwahrende Embedding-Generierung',
    true,
    false,
    '',
    '',
    '',
    '# Lokale Embeddings mit Ollama

AI-Wiki verwendet Ollama für vollständig lokale, luftgekappelte Embedding-Generierung. Keine externen API-Aufrufe, keine Daten verlassen Ihre Infrastruktur, null laufende Kosten.

## Warum lokale Embeddings?

### Datenschutz & Sicherheit
- **Keine externen Aufrufe**: Alle Verarbeitung erfolgt lokal
- **Datenhoheit**: Vollständige Kontrolle über Ihre Daten
- **Compliance**: Erfüllt strenge Anforderungen an Datenresidenz
- **Luftgekapselt**: Funktioniert in isolierten Netzwerken

### Kosten
- **Null API-Gebühren**: Keine Kosten pro Token
- **Einmalige Einrichtung**: Modell einmal herunterladen, für immer nutzen
- **Nur Strom**: Minimale laufende Kosten (~0,01€/Jahr)

### Leistung
- **Keine Netzwerklatenz**: Verarbeitung mit Hardware-Geschwindigkeit
- **Vorhersagbar**: Keine Ratenlimits oder Kontingente
- **Schnell**: 40-60ms pro Embedding

## Ollama-Einrichtung

Ollama ist ein einfaches Werkzeug zum lokalen Ausführen von Sprachmodellen:

```bash
# Ollama installieren
curl -fsSL https://ollama.com/install.sh | sh

# Embedding-Modell herunterladen
ollama pull nomic-embed-text

# Verifizieren
ollama list
```

## nomic-embed-text Modell

Unser Standard-Embedding-Modell:
- **Größe**: 137MB
- **Dimensionen**: 768
- **Qualität**: MTEB Score 62,4
- **Geschwindigkeit**: ~500 Embeddings/Sekunde auf CPU
- **Sprache**: Optimiert für Englisch

## Architektur

Der MCP Server verbindet sich mit Ollama auf dem Host-System:
1. Docker-Container nutzt `host.docker.internal`
2. Erreicht Ollama auf Port 11434
3. Generiert Embeddings bei Bedarf
4. Speichert Ergebnisse in PostgreSQL

## Alternativen

Während wir Ollama verwenden, unterstützt das System auch:
- **Python-Microservice**: Für andere Sentence Transformers Modelle
- **OpenAI API**: Für Cloud-basierte Embeddings (falls bevorzugt)

Alles über Umgebungsvariablen in `.env` konfigurierbar.

## Vergleich

| Merkmal | Ollama (Lokal) | OpenAI API |
|---------|---------------|------------|
| Datenschutz | 100% lokal ✅ | Cloud-basiert |
| Kosten | Kostenlos ✅ | ~0,02€ pro 1M Tokens |
| Geschwindigkeit | 40-60ms ✅ | 100-300ms |
| Qualität | Sehr gut | Ausgezeichnet |
| Einrichtung | Mittel | Einfach |',
    '<p>Content rendered</p>',
    'markdown',
    NOW(),
    NOW(),
    'markdown',
    'de',
    (SELECT id FROM temp_user_id),
    (SELECT id FROM temp_user_id)
ON CONFLICT (hash) DO NOTHING;

-- Report results
DO $$
DECLARE
    page_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO page_count FROM pages WHERE "createdAt" > NOW() - INTERVAL '1 minute';
    RAISE NOTICE 'Created % wiki pages successfully', page_count;
END $$;
