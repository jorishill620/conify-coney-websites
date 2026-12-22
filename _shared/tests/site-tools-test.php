<?php
// Runs inside a real WordPress (see run-wordpress-test.sh).
// usage: WP_DIR=… php site-tools-test.php <host> <plugin-slug> activate|check <expected-version|none>
$_SERVER['HTTP_HOST'] = $argv[1]; $_SERVER['REQUEST_URI'] = '/'; $slug = $argv[2]; $step = $argv[3];
require getenv( 'WP_DIR' ) . '/wp-load.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
$file = $slug . '/' . $slug . '.php';
$ok = 0; $bad = 0;
$check = function ( $cond, $what ) use ( &$ok, &$bad ) { if ( $cond ) { $ok++; echo "  ok   $what\n"; } else { $bad++; echo "  FAIL $what\n"; } };
if ( 'activate' === $step ) { $r = activate_plugin( $file ); echo is_wp_error( $r ) ? 'activate error: ' . $r->get_error_message() . "\n" : "activated $file\n"; exit; }
if ( 'check' === $step ) {
	$expect = $argv[4]; $staging = (bool) preg_match( '/^stage/', $argv[1] );
	$check( class_exists( 'Site_Tools' ), 'shared tools loaded' );
	// Robots
	$robots = apply_filters( 'wp_robots', array( 'index' => true, 'follow' => true ) );
	$check( $staging ? ( ! empty( $robots['noindex'] ) && empty( $robots['index'] ) ) : ( ! empty( $robots['index'] ) && empty( $robots['noindex'] ) ), 'robots: ' . implode( ',', array_keys( $robots ) ) );
	// Auto-update
	$au = apply_filters( 'auto_update_plugin', false, (object) array( 'plugin' => $file ) );
	$check( $au === $staging, 'auto-update this plugin: ' . var_export( $au, true ) );
	$other = apply_filters( 'auto_update_plugin', false, (object) array( 'plugin' => 'akismet/akismet.php' ) );
	$check( false === $other, 'other plugins untouched' );
	// Update check against the fake GitHub
	$tools = Site_Tools::$instances[ $slug ];
	if ( 'off' === $expect ) {
		$check( null === $tools->checker, 'no token: update checker stays off, nothing breaks' );
	} else {
		set_site_transient( 'update_plugins', (object) array( 'last_checked' => time(), 'response' => array(), 'checked' => array() ) );
		$check( null !== $tools->checker, 'GitHub update checker active (token set)' );
		$tools->checker->checkForUpdates();
		$t = get_site_transient( 'update_plugins' );
		$u = isset( $t->response[ $file ] ) ? $t->response[ $file ] : null;
		$check( $u && $u->new_version === $expect, 'update offered: ' . ( $u ? $u->new_version : 'none' ) . " (expected $expect)" );
		$check( $u && false !== strpos( $u->package, 'assets/v' . $expect ), 'package = the release asset: ' . ( $u ? $u->package : '' ) );
		$calls = isset( $GLOBALS['FAKE_GH_CALLS'] ) ? $GLOBALS['FAKE_GH_CALLS'] : array();
		$check( ! empty( $calls ) && false !== strpos( base64_decode( (string) preg_replace( '/^.*Basic ([A-Za-z0-9+\/=]+).*$/', '$1', $calls[0][1] ) ), ':test-token' ), 'GitHub called with the token (' . count( $calls ) . ' calls)' );
	}
	// Notice bar
	update_option( $slug . '_notice', array( 'on' => 1, 'text' => 'Gesloten <b>24 dec</b>', 'link' => 'https://example.test/x', 'label' => 'Meer', 'until' => '' ) );
	ob_start(); do_action( 'wp_body_open' ); $bar = ob_get_clean();
	$check( false !== strpos( $bar, 'class="site-notice"' ) && false !== strpos( $bar, 'Gesloten &lt;b&gt;24 dec&lt;/b&gt;' ), 'notice bar shown, text escaped' );
	update_option( $slug . '_notice', array( 'on' => 1, 'text' => 'Oud', 'until' => '2020-01-01' ) );
	ob_start(); do_action( 'wp_body_open' ); $bar = ob_get_clean();
	$check( '' === trim( $bar ), 'expired notice hidden' );
	update_option( $slug . '_notice', array( 'on' => 0, 'text' => 'Uit' ) );
	ob_start(); do_action( 'wp_body_open' ); $bar = ob_get_clean();
	$check( '' === trim( $bar ), 'switched-off notice hidden' );
	delete_option( $slug . '_notice' );
		echo "$ok passed, $bad failed\n"; exit( $bad ? 1 : 0 );
}
