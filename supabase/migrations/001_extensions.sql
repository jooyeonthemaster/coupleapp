-- ============================================================================
-- Migration 001: Extensions
-- Enable required PostgreSQL extensions for the couple app
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
