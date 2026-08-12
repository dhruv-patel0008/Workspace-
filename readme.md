# BBTL Workspace

Brainbean Technolabs Workspace app.

## Requirements

PHP v8.3 or above

Node v24.*

## Installation

1. Clone this repo.
2. Create .env file with same contents as .env.local file.
3. Install composer packages.
```bash
composer update
```
4. Install node packages.
```bash
npm install
```
5. Build the application.
```bash
npm run build
```
6. Generate laravel key.
```bash
php artisan key:generate
```
7. (optional: for new database only) Migrate and Seed the database.
```bash
php artisan migrate && php artisan db:seed
```

## Run

Composer
```bash
composer run dev
```

##
