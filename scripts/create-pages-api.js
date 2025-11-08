#!/usr/bin/env node

/**
 * Create demo pages using Wiki.js GraphQL API
 * This ensures proper rendering and validation
 */

const pages = [
  {
    path: 'home',
    locale: 'en',
    title: 'AI-Wiki Project',
    description: 'An AI-enabled wiki with MCP endpoints and vector search capabilities',
    content: `# AI-Wiki Project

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

## Explore AI Features

Learn more about the AI capabilities:
- [MCP Server](/ai/mcp-server) - AI integration protocol
- [Vector Search](/ai/vector-search) - Semantic search capabilities
- [Local Embeddings](/ai/local-embeddings) - Privacy-preserving AI

## Technology Stack

- Backend: Node.js with Express
- Database: PostgreSQL 18 with pgvector
- Wiki: Wiki.js 2.5+
- Embeddings: Ollama (nomic-embed-text)
- Container: Docker & Docker Compose`
  },
  {
    path: 'ai',
    locale: 'en',
    title: 'AI Features',
    description: 'Artificial Intelligence capabilities and integration',
    content: `# AI Features

This section covers the AI-powered features that make this wiki intelligent and accessible to AI assistants.

## Core AI Components

### [MCP Server](/ai/mcp-server)
The Model Context Protocol server provides a standardized API for AI assistants to access and query wiki content. It enables seamless integration with Claude and other AI systems.

### [Vector Search](/ai/vector-search)
Semantic search powered by vector embeddings allows finding content based on meaning rather than just keywords. Uses PostgreSQL with pgvector for efficient similarity search.

### [Local Embeddings](/ai/local-embeddings)
Privacy-preserving embedding generation using Ollama. All AI processing happens locally with no external API calls, ensuring complete data sovereignty.

## Why AI-Enabled?

Traditional wikis rely on keyword search and manual navigation. Our AI features enable:
- Natural language queries that understand intent
- Semantic search that finds related content
- Programmatic access for AI assistants
- Complete privacy with local processing`
  },
  {
    path: 'ai/mcp-server',
    locale: 'en',
    title: 'MCP Server',
    description: 'Model Context Protocol server for AI integration',
    content: `# MCP Server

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
- Semantic search: 50-200ms (local embeddings)`
  },
  {
    path: 'ai/vector-search',
    locale: 'en',
    title: 'Vector Search',
    description: 'Semantic search using vector embeddings and pgvector',
    content: `# Vector Search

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

The nomic-embed-text model scores 62.4 on MTEB benchmark, providing excellent semantic understanding.`
  },
  {
    path: 'ai/local-embeddings',
    locale: 'en',
    title: 'Local Embeddings with Ollama',
    description: 'Airgapped, privacy-preserving embedding generation',
    content: `# Local Embeddings with Ollama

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

\`\`\`bash
# Install Ollama
curl -fsSL https://ollama.com/install.sh | sh

# Pull model
ollama pull nomic-embed-text
\`\`\`

## Model Details

- Size: 137MB
- Dimensions: 768
- Quality: MTEB score 62.4
- Speed: ~500 embeddings/second on CPU

## Architecture

Docker container connects to Ollama on host machine via host.docker.internal on port 11434.`
  }
];

const germanPages = [
  {
    path: 'home',
    locale: 'de',
    title: 'AI-Wiki Projekt',
    description: 'Ein KI-fähiges Wiki mit MCP-Endpunkten und Vektorsuchfunktionen',
    content: `# AI-Wiki Projekt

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

## KI-Funktionen erkunden

Erfahren Sie mehr über die KI-Funktionen:
- [MCP Server](/de/ai/mcp-server) - KI-Integrations-Protokoll
- [Vektorsuche](/de/ai/vector-search) - Semantische Suchfunktionen
- [Lokale Embeddings](/de/ai/local-embeddings) - Datenschutzwahrende KI

## Technologie-Stack

- Backend: Node.js mit Express
- Datenbank: PostgreSQL 18 mit pgvector
- Wiki: Wiki.js 2.5+
- Embeddings: Ollama (nomic-embed-text)
- Container: Docker & Docker Compose`
  },
  {
    path: 'ai',
    locale: 'de',
    title: 'KI-Funktionen',
    description: 'Künstliche Intelligenz Funktionen und Integration',
    content: `# KI-Funktionen

Dieser Bereich behandelt die KI-gestützten Funktionen, die dieses Wiki intelligent und für KI-Assistenten zugänglich machen.

## Kern-KI-Komponenten

### [MCP Server](/de/ai/mcp-server)
Der Model Context Protocol Server bietet eine standardisierte API für KI-Assistenten zum Zugriff auf und zur Abfrage von Wiki-Inhalten. Er ermöglicht eine nahtlose Integration mit Claude und anderen KI-Systemen.

### [Vektorsuche](/de/ai/vector-search)
Semantische Suche basierend auf Vektor-Embeddings ermöglicht das Finden von Inhalten basierend auf Bedeutung statt nur Schlüsselwörtern. Nutzt PostgreSQL mit pgvector für effiziente Ähnlichkeitssuche.

### [Lokale Embeddings](/de/ai/local-embeddings)
Datenschutzwahrende Embedding-Generierung mit Ollama. Alle KI-Verarbeitung erfolgt lokal ohne externe API-Aufrufe und gewährleistet vollständige Datenhoheit.

## Warum KI-fähig?

Traditionelle Wikis basieren auf Schlüsselwortsuche und manueller Navigation. Unsere KI-Funktionen ermöglichen:
- Natürlichsprachige Anfragen, die die Absicht verstehen
- Semantische Suche, die verwandte Inhalte findet
- Programmatischer Zugriff für KI-Assistenten
- Vollständige Privatsphäre durch lokale Verarbeitung`
  },
  {
    path: 'ai/mcp-server',
    locale: 'de',
    title: 'MCP Server',
    description: 'Model Context Protocol Server für KI-Integration',
    content: `# MCP Server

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
- Semantische Suche: 50-200ms`
  },
  {
    path: 'ai/vector-search',
    locale: 'de',
    title: 'Vektorsuche',
    description: 'Semantische Suche mit Vektor-Embeddings und pgvector',
    content: `# Vektorsuche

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

Das nomic-embed-text Modell erreicht 62,4 Punkte im MTEB-Benchmark.`
  },
  {
    path: 'ai/local-embeddings',
    locale: 'de',
    title: 'Lokale Embeddings mit Ollama',
    description: 'Luftgekappelte, datenschutzwahrende Embedding-Generierung',
    content: `# Lokale Embeddings mit Ollama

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

\`\`\`bash
# Ollama installieren
curl -fsSL https://ollama.com/install.sh | sh

# Modell herunterladen
ollama pull nomic-embed-text
\`\`\`

## Modell-Details

- Größe: 137MB
- Dimensionen: 768
- Qualität: MTEB Score 62,4
- Geschwindigkeit: ~500 Embeddings/Sekunde auf CPU

## Architektur

Docker-Container verbindet sich mit Ollama auf Host-System via host.docker.internal auf Port 11434.`
  }
];

// GraphQL mutation to create a page
const createPageMutation = (page) => {
  return {
    query: `mutation Page {
      pages {
        create(
          content: ${JSON.stringify(page.content)}
          description: ${JSON.stringify(page.description)}
          editor: "markdown"
          isPublished: true
          isPrivate: false
          locale: ${JSON.stringify(page.locale)}
          path: ${JSON.stringify(page.path)}
          tags: []
          title: ${JSON.stringify(page.title)}
        ) {
          responseResult {
            succeeded
            errorCode
            slug
            message
          }
          page {
            id
            path
            title
          }
        }
      }
    }`
  };
};

async function login(email, password) {
  const loginMutation = {
    query: `mutation {
      authentication {
        login(
          username: ${JSON.stringify(email)}
          password: ${JSON.stringify(password)}
          strategy: "local"
        ) {
          responseResult {
            succeeded
            errorCode
            message
          }
          jwt
        }
      }
    }`
  };

  const response = await fetch('http://localhost:3000/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(loginMutation)
  });

  const result = await response.json();

  if (result.data?.authentication?.login?.responseResult?.succeeded) {
    return result.data.authentication.login.jwt;
  } else {
    throw new Error(`Login failed: ${result.data?.authentication?.login?.responseResult?.message || 'Unknown error'}`);
  }
}

async function createPages() {
  const allPages = [...pages, ...germanPages];

  console.log('Logging in...');
  const jwt = await login('admin@example.de', 'password');
  console.log('✓ Logged in successfully\n');

  console.log(`Creating ${allPages.length} wiki pages via GraphQL API...`);

  for (const page of allPages) {
    const mutation = createPageMutation(page);

    try {
      const response = await fetch('http://localhost:3000/graphql', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${jwt}`
        },
        body: JSON.stringify(mutation)
      });

      const result = await response.json();

      if (result.data?.pages?.create?.responseResult?.succeeded) {
        console.log(`✓ Created: ${page.locale}/${page.path} - ${page.title}`);
      } else {
        console.error(`✗ Failed: ${page.path}`, result.data?.pages?.create?.responseResult);
      }
    } catch (error) {
      console.error(`✗ Error creating ${page.path}:`, error.message);
    }

    // Small delay to avoid overwhelming the server
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('\nDone!');
}

createPages().catch(console.error);
