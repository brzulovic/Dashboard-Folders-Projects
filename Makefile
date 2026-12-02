.PHONY: up down logs health rebuild setup

setup:
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Fichier .env créé. Veuillez configurer PROJECTS_DIR."; \
	fi

up: setup
	docker compose up -d --build

down:
	docker compose down

logs:
	docker compose logs -f --tail=100

health:
	curl -fsS http://127.0.0.1:4310/api/health || echo "Service injoignable"

rebuild:
	docker compose build --no-cache --pull
	docker compose up -d
