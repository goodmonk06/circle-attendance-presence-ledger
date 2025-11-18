#!/bin/bash

# Setup script for Circle Attendance Presence Ledger

set -e

echo "🎯 Setting up Circle Attendance Presence Ledger..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 20+ first."
    exit 1
fi

echo "✅ Node.js $(node --version) detected"

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "⚠️  Docker is not installed. You'll need to provide your own PostgreSQL instance."
else
    echo "✅ Docker detected"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env
    echo "✅ .env file created. Please update it with your settings."
else
    echo "✅ .env file already exists"
fi

# Start PostgreSQL if Docker is available
if command -v docker-compose &> /dev/null; then
    echo "🐘 Starting PostgreSQL..."
    docker-compose up -d postgres

    # Wait for PostgreSQL to be ready
    echo "⏳ Waiting for PostgreSQL to be ready..."
    sleep 5
else
    echo "⚠️  Skipping PostgreSQL start (docker-compose not found)"
fi

# Generate Prisma client
echo "🔧 Generating Prisma client..."
npm run prisma:generate

# Run migrations
echo "🗃️  Running database migrations..."
npm run prisma:migrate || echo "⚠️  Migrations failed. Make sure PostgreSQL is running."

# Seed database
echo "🌱 Seeding database with sample data..."
npm run prisma:seed || echo "⚠️  Seeding failed. Make sure PostgreSQL is running."

echo ""
echo "✨ Setup complete!"
echo ""
echo "To start the development server, run:"
echo "  npm run dev"
echo ""
echo "Access the application at:"
echo "  http://localhost:3000"
echo ""
