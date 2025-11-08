-- Create demo wiki pages for AI-Wiki project
-- Pages in English and German

-- First, ensure we have a user
DO $$
DECLARE
    user_id INTEGER;
BEGIN
    SELECT id INTO user_id FROM users LIMIT 1;

    IF user_id IS NULL THEN
        INSERT INTO users (email, name, "providerId", password, "tfaIsActive", "isSystem", "isActive", "createdAt", "updatedAt")
        VALUES ('system@ai-wiki', 'System', 'local', '', false, true, true, NOW()::text, NOW()::text)
        RETURNING id INTO user_id;
    END IF;

    CREATE TEMP TABLE IF NOT EXISTS temp_user_id (id INTEGER);
    DELETE FROM temp_user_id;
    INSERT INTO temp_user_id VALUES (user_id);
END $$;

-- Delete any existing demo pages
DELETE FROM pages WHERE path IN ('home', 'mcp-server', 'vector-search', 'local-embeddings', 'de/home', 'de/mcp-server', 'de/vector-search', 'de/local-embeddings');

-- English Pages

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'home', md5('home' || NOW()::text), 'AI-Wiki Project', 'An AI-enabled wiki with MCP endpoints and vector search capabilities', true, false, '', '', '',
'# AI-Wiki Project

Welcome to the AI-Wiki project! This is a modern, AI-enabled wiki system built on Wiki.js with powerful features for AI integration.

## Overview

AI-Wiki combines the robust Wiki.js platform with cutting-edge AI capabilities through the Model Context Protocol (MCP). This enables AI assistants to seamlessly access and search wiki content using both traditional and semantic search methods.

## Key Features

### 📚 Wiki.js Foundation
Built on the proven Wiki.js platform, providing a solid, feature-rich wiki system with markdown support, version control, and user management.

### 🔌 MCP Integration
Implements the Model Context Protocol, allowing AI assistants to access wiki content programmatically, search using natural language queries, and navigate wiki structure efficiently.

### 🔍 Advanced Search
Multiple search modes: Full-text search, Semantic search (AI-powered), and Hybrid search (best of both worlds).

### 🏠 Local & Private
Completely airgapped operation using Ollama for embeddings - no external API calls, full data privacy, zero ongoing costs.

## Technology Stack

- Backend: Node.js with Express
- Database: PostgreSQL 18 with pgvector
- Wiki: Wiki.js 2.5+
- Embeddings: Ollama (nomic-embed-text)
- Container: Docker & Docker Compose',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'en', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'mcp-server', md5('mcp-server' || NOW()::text), 'MCP Server', 'Model Context Protocol server for AI integration', true, false, '', '', '',
'# MCP Server

The MCP (Model Context Protocol) server is the bridge between AI assistants and wiki content. It provides a standardized API for AI systems to access, search, and navigate wiki pages.

## Available Endpoints

### Resource Management
- GET /mcp/resources - List all wiki pages
- GET /mcp/resources/:uri - Get specific page
- POST /mcp/pages/batch - Retrieve multiple pages

### Navigation
- GET /mcp/structure - Get wiki hierarchy
- GET /mcp/pages/:id/metadata - Get page metadata

### Search
- POST /mcp/search/fulltext - Keyword search
- POST /mcp/search/semantic - AI semantic search
- POST /mcp/search/hybrid - Combined search

## Performance

Optimized for fast response times:
- Health checks: <10ms
- Metadata queries: 10-50ms
- Semantic search: 50-200ms (local embeddings)',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'en', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'vector-search', md5('vector-search' || NOW()::text), 'Vector Search', 'Semantic search using vector embeddings and pgvector', true, false, '', '', '',
'# Vector Search

Vector search enables semantic understanding of queries, finding relevant content based on meaning rather than just keyword matching.

## How It Works

1. Text Embedding: Wiki pages converted into numerical vectors
2. Vector Storage: Embeddings stored in PostgreSQL with pgvector
3. Similarity Search: Queries compared using cosine similarity
4. Ranked Results: Pages returned by semantic similarity

## Search Types

### Semantic Search
Pure vector-based search that understands meaning. Example: "database configuration" finds "DB setup", "SQL settings", etc.

### Hybrid Search
Combines semantic and keyword search. Default: 60% semantic, 40% keyword.

### Full-text Search
Traditional keyword matching using PostgreSQL FTS.

## Performance

With Ollama local embeddings:
- Embedding generation: ~50ms per page
- Search queries: 50-200ms
- Index: HNSW for fast approximate search

## Quality

The nomic-embed-text model scores 62.4 on MTEB benchmark, providing excellent semantic understanding.',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'en', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'local-embeddings', md5('local-embeddings' || NOW()::text), 'Local Embeddings with Ollama', 'Airgapped, privacy-preserving embedding generation', true, false, '', '', '',
'# Local Embeddings with Ollama

AI-Wiki uses Ollama for completely local, airgapped embedding generation. No external API calls, no data leaving your infrastructure, zero ongoing costs.

## Why Local Embeddings?

### Privacy & Security
- No external calls: All processing happens locally
- Data sovereignty: Complete control over your data
- Compliance: Meets strict requirements
- Airgapped: Works in isolated networks

### Cost
- Zero API fees
- One-time model download
- Only electricity: ~$0.01/year

### Performance
- No network latency: 40-60ms per embedding
- Predictable: No rate limits
- Fast local processing

## Setup

```bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull model
ollama pull nomic-embed-text
```

## Model Details

- Size: 137MB
- Dimensions: 768
- Quality: MTEB score 62.4
- Speed: ~500 embeddings/second on CPU

## Architecture

Docker container connects to Ollama on host machine via host.docker.internal on port 11434.',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'en', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

-- German Pages

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'de/home', md5('de/home' || NOW()::text), 'AI-Wiki Projekt', 'Ein KI-fähiges Wiki mit MCP-Endpunkten und Vektorsuchfunktionen', true, false, '', '', '',
'# AI-Wiki Projekt

Willkommen beim AI-Wiki Projekt! Dies ist ein modernes, KI-fähiges Wiki-System auf Basis von Wiki.js mit leistungsstarken Funktionen für die KI-Integration.

## Überblick

AI-Wiki kombiniert die bewährte Wiki.js-Plattform mit modernsten KI-Funktionen durch das Model Context Protocol (MCP).

## Hauptfunktionen

### 📚 Wiki.js Grundlage
Basierend auf Wiki.js mit Markdown-Unterstützung, Versionskontrolle und Benutzerverwaltung.

### 🔌 MCP-Integration
Ermöglicht KI-Assistenten programmatischen Zugriff auf Wiki-Inhalte und Suche mit natürlicher Sprache.

### 🔍 Erweiterte Suche
Mehrere Suchmodi: Volltextsuche, Semantische Suche (KI-gestützt), Hybrid-Suche.

### 🏠 Lokal & Privat
Vollständig luftgekapselt mit Ollama - keine externen API-Aufrufe, volle Datensicherheit, null Kosten.

## Technologie-Stack

- Backend: Node.js mit Express
- Datenbank: PostgreSQL 18 mit pgvector
- Wiki: Wiki.js 2.5+
- Embeddings: Ollama (nomic-embed-text)
- Container: Docker & Docker Compose',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'de', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'de/mcp-server', md5('de/mcp-server' || NOW()::text), 'MCP Server', 'Model Context Protocol Server für KI-Integration', true, false, '', '', '',
'# MCP Server

Der MCP Server ist die Brücke zwischen KI-Assistenten und Wiki-Inhalten.

## Verfügbare Endpunkte

### Ressourcenverwaltung
- GET /mcp/resources - Alle Seiten auflisten
- GET /mcp/resources/:uri - Spezifische Seite abrufen
- POST /mcp/pages/batch - Mehrere Seiten abrufen

### Navigation
- GET /mcp/structure - Wiki-Hierarchie
- GET /mcp/pages/:id/metadata - Seiten-Metadaten

### Suche
- POST /mcp/search/fulltext - Schlüsselwortsuche
- POST /mcp/search/semantic - Semantische KI-Suche
- POST /mcp/search/hybrid - Kombinierte Suche

## Leistung

Optimiert für schnelle Antwortzeiten:
- Gesundheitsprüfungen: <10ms
- Metadatenabfragen: 10-50ms
- Semantische Suche: 50-200ms',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'de', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'de/vector-search', md5('de/vector-search' || NOW()::text), 'Vektorsuche', 'Semantische Suche mit Vektor-Embeddings und pgvector', true, false, '', '', '',
'# Vektorsuche

Die Vektorsuche ermöglicht semantisches Verständnis von Anfragen basierend auf Bedeutung statt nur Schlüsselwörtern.

## Funktionsweise

1. Text-Embedding: Seiten in numerische Vektoren umwandeln
2. Vektorspeicherung: Embeddings in PostgreSQL mit pgvector
3. Ähnlichkeitssuche: Vergleich mit Kosinus-Ähnlichkeit
4. Rangfolge: Seiten nach semantischer Ähnlichkeit

## Suchtypen

### Semantische Suche
Reine vektorbasierte Suche. Beispiel: "Datenbankkonfiguration" findet "DB-Setup", "SQL-Einstellungen".

### Hybrid-Suche
Kombiniert semantisch und Schlüsselwort. Standard: 60% semantisch, 40% Schlüsselwort.

### Volltextsuche
Traditionelle Schlüsselwortsuche mit PostgreSQL FTS.

## Leistung

Mit Ollama lokalen Embeddings:
- Embedding-Generierung: ~50ms pro Seite
- Suchanfragen: 50-200ms
- HNSW-Index für schnelle Suche

## Qualität

Das nomic-embed-text Modell erreicht 62,4 Punkte im MTEB-Benchmark.',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'de', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

INSERT INTO pages (path, hash, title, description, "isPublished", "isPrivate", "privateNS", "publishStartDate", "publishEndDate", content, render, "contentType", "createdAt", "updatedAt", "editorKey", "localeCode", "authorId", "creatorId")
SELECT 'de/local-embeddings', md5('de/local-embeddings' || NOW()::text), 'Lokale Embeddings mit Ollama', 'Luftgekappelte, datenschutzwahrende Embedding-Generierung', true, false, '', '', '',
'# Lokale Embeddings mit Ollama

AI-Wiki nutzt Ollama für vollständig lokale, luftgekappelte Embedding-Generierung. Keine externen API-Aufrufe, null Kosten.

## Warum lokale Embeddings?

### Datenschutz & Sicherheit
- Keine externen Aufrufe: Alles lokal
- Datenhoheit: Volle Kontrolle
- Compliance: Erfüllt strenge Anforderungen
- Luftgekapselt: Funktioniert in isolierten Netzwerken

### Kosten
- Null API-Gebühren
- Einmaliger Modell-Download
- Nur Strom: ~0,01€/Jahr

### Leistung
- Keine Netzwerklatenz: 40-60ms pro Embedding
- Vorhersagbar: Keine Limits
- Schnelle lokale Verarbeitung

## Einrichtung

```bash
# Ollama installieren
curl -fsSL https://ollama.com/install.sh | sh

# Modell herunterladen
ollama pull nomic-embed-text
```

## Modell-Details

- Größe: 137MB
- Dimensionen: 768
- Qualität: MTEB Score 62,4
- Geschwindigkeit: ~500 Embeddings/Sekunde auf CPU

## Architektur

Docker-Container verbindet sich mit Ollama auf Host-System via host.docker.internal auf Port 11434.',
'<p>Content rendered</p>', 'markdown', NOW()::text, NOW()::text, 'markdown', 'de', (SELECT id FROM temp_user_id), (SELECT id FROM temp_user_id);

-- Report
SELECT COUNT(*) as pages_created FROM pages WHERE path IN ('home', 'mcp-server', 'vector-search', 'local-embeddings', 'de/home', 'de/mcp-server', 'de/vector-search', 'de/local-embeddings');
