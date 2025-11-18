#!/bin/bash

# Reset script - WARNING: This deletes all data!

set -e

echo "⚠️  WARNING: This will delete all data in the database!"
read -p "Are you sure you want to continue? (yes/no): " -r
echo

if [[ ! $REPLY =~ ^[Yy][Ee][Ss]$ ]]; then
    echo "❌ Reset cancelled."
    exit 1
fi

echo "🗑️  Resetting database..."
npm run db:reset

echo "🌱 Seeding database with sample data..."
npm run prisma:seed

echo "✅ Database reset complete!"
