-- PostgreSQL Production Schema for Campus Notification System
-- Optimized for high volumes (millions of records) and fast retrieval of unread notifications.

-- 1. Create enum for notification types if not exists
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'notification_category') THEN
        CREATE TYPE notification_category AS ENUM ('Placement', 'Result', 'Event');
    END IF;
END $$;

-- 2. Notifications Table
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR(50) NOT NULL,
    type notification_category NOT NULL,
    message TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    priority_score DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Optimization Indexes
-- CRITICAL INDEX: Optimizes GET /notifications?student_id=X&is_read=false ORDER BY timestamp DESC
-- This composite index covers the exact filter and sort order, avoiding file sorts (filesort) and index-to-table lookups.
CREATE INDEX IF NOT EXISTS idx_notifications_student_unread_timestamp 
ON notifications (student_id, is_read, timestamp DESC);

-- CATEGORY FILTER INDEX: For category-specific filter queries (e.g. Placements only)
CREATE INDEX IF NOT EXISTS idx_notifications_student_type_timestamp 
ON notifications (student_id, type, timestamp DESC);

-- GENERAL TIMESTAMP INDEX: For standard chronological lists
CREATE INDEX IF NOT EXISTS idx_notifications_timestamp 
ON notifications (timestamp DESC);

-- METADATA JSONB GIN INDEX: For rich querying of metadata properties if needed
CREATE INDEX IF NOT EXISTS idx_notifications_metadata_gin 
ON notifications USING gin (metadata);

-- 4. High-Volume Scaling & Partitioning Strategy (Explanation)
-- For databases scaling to tens of millions of records, we recommend List Partitioning by `type` 
-- or Range Partitioning by `timestamp` (e.g., monthly partitions).
-- Example syntax for Range Partitioning by Timestamp:
-- 
-- CREATE TABLE notifications_partitioned (
--     id UUID,
--     student_id VARCHAR(50) NOT NULL,
--     type notification_category NOT NULL,
--     message TEXT NOT NULL,
--     timestamp TIMESTAMPTZ NOT NULL,
--     is_read BOOLEAN NOT NULL DEFAULT FALSE,
--     priority_score DOUBLE PRECISION NOT NULL DEFAULT 0.0,
--     metadata JSONB,
--     PRIMARY KEY (id, timestamp)
-- ) PARTITION BY RANGE (timestamp);
--
-- CREATE TABLE notifications_y2026m06 PARTITION OF notifications_partitioned
--     FOR VALUES FROM ('2026-06-01 00:00:00+00') TO ('2026-07-01 00:00:00+00');
