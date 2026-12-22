#!/usr/bin/env bash
# Installs the three site plugins in a real, throwaway WordPress (SQLite, no web server)
# and checks the shared tools: updates from GitHub (against a fake GitHub that lists
# releases for all three sites), the notice bar, noindex and auto-update on staging.
#
#   bash _shared/tests/run-wordpress-test.sh        (from the repository root, after the three builds)
#
# Needs php (with pdo_sqlite), git and unzip. WordPress itself is fetched from GitHub.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TESTS="$ROOT/_shared/tests"
WORK="${WORK:-$(mktemp -d)}"
WP_REF="${WP_REF:-6.8}"
export WP_DIR="$WORK/wp"

if [ ! -f "$WP_DIR/wp-load.php" ]; then
  git clone -q --depth 1 --branch "$WP_REF" https://github.com/WordPress/WordPress "$WP_DIR"
  git clone -q --depth 1 https://github.com/WordPress/sqlite-database-integration "$WORK/sqlite"
fi
SQ="$WP_DIR/wp-content/plugins/sqlite-database-integration"
rm -rf "$SQ" && cp -r "$WORK/sqlite/packages/plugin-sqlite-database-integration" "$SQ"
rm -rf "$SQ/wp-includes/database" && cp -r "$WORK/sqlite/packages/mysql-on-sqlite/src" "$SQ/wp-includes/database"
sed -e "s|{SQLITE_IMPLEMENTATION_FOLDER_PATH}|$SQ|" -e "s|{SQLITE_PLUGIN}|sqlite-database-integration/load.php|" "$SQ/db.copy" > "$WP_DIR/wp-content/db.php"
mkdir -p "$WP_DIR/wp-content/database" "$WP_DIR/wp-content/mu-plugins"
cp "$TESTS/fake-github.php" "$WP_DIR/wp-content/mu-plugins/"
cat > "$WP_DIR/wp-config.php" <<'CFG'
<?php
define('DB_NAME','wp'); define('DB_USER',''); define('DB_PASSWORD',''); define('DB_HOST','');
define('DB_DIR', __DIR__.'/wp-content/database/'); define('DB_FILE','.ht.sqlite');
$table_prefix = 'wp_';
foreach (array('AUTH_KEY','SECURE_AUTH_KEY','LOGGED_IN_KEY','NONCE_KEY','AUTH_SALT','SECURE_AUTH_SALT','LOGGED_IN_SALT','NONCE_SALT') as $k) define($k, 'test');
define('WP_HOME','http://www.example.test'); define('WP_SITEURL','http://www.example.test');
if ( getenv('TEST_TOKEN') ) define('SITE_UPDATES_GITHUB_TOKEN', getenv('TEST_TOKEN'));
if ( ! defined('ABSPATH') ) define('ABSPATH', __DIR__.'/');
require_once ABSPATH.'wp-settings.php';
CFG
rm -f "$WP_DIR/wp-content/database/.ht.sqlite"
php -r '
define("WP_INSTALLING", true); $_SERVER["HTTP_HOST"]="www.example.test"; $_SERVER["REQUEST_URI"]="/";
require getenv("WP_DIR")."/wp-load.php"; require_once ABSPATH."wp-admin/includes/upgrade.php";
@wp_install("Test","admin","admin@example.test",true,"","test"); echo "WordPress ", get_bloginfo("version"), " installed\n";'

fail=0
run() { # zip, slug, host, expected
  rm -rf "$WP_DIR/wp-content/plugins/$2"
  unzip -q "$1" -d "$WP_DIR/wp-content/plugins"
  php "$TESTS/site-tools-test.php" "$3" "$2" activate | tail -1
  echo "== $2 on $3 (token: ${TEST_TOKEN:-none}) expects $4"
  php "$TESTS/site-tools-test.php" "$3" "$2" check "$4" 2>&1 | grep -E '^\s+(ok|FAIL)|passed|Fatal|Warning' || true
  php "$TESTS/site-tools-test.php" "$3" "$2" check "$4" > /dev/null 2>&1 || fail=1
}
export TEST_TOKEN=test-token
run "$ROOT/C Full Website/WordPress/conify-site.zip"                     conify-site stage2.example.test 1.3.20261201.0900
run "$ROOT/C Full Website/WordPress/conify-site.zip"                     conify-site www.example.test    1.3.20261201.0900
run "$ROOT/CS Full Website/WordPress/coney-site.zip"                     coney-site  www.example.test    1.0.20261201.1000
run "$ROOT/CS Full Website/WordPress (rebrand draft)/coney-site.zip"     coney-site  stage1.example.test 1.1.20261203.0800
unset TEST_TOKEN
run "$ROOT/C Full Website/WordPress/conify-site.zip"                     conify-site www.example.test    off

[ "$fail" = 0 ] && echo "WordPress test: all passed" || { echo "WordPress test: FAILED"; exit 1; }
