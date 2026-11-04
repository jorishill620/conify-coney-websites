<?php
/**
 * Smoke test for the Coney Site plugin, with a small stand-in for WordPress.
 * Run by _partials/wordpress.py after every build (when PHP is installed):
 *
 *     php _partials/wordpress-tests/smoke.php "../WordPress/coney-site"
 *
 * It checks the logic, not the looks: page connecting and Undo, every template
 * rendering without PHP warnings, link fallbacks, theme CSS removal, SEO texts,
 * form slots and redirects.
 */
error_reporting( E_ALL );
set_error_handler( function ( $no, $str, $file, $line ) { throw new ErrorException( "$str in $file:$line" ); } );
define( 'ABSPATH', '/tmp/' );
define( 'OBJECT', 'OBJECT' );
$PLUGIN = rtrim( $argv[1], '/' ) . '/';

/* ---- a tiny WordPress ------------------------------------------------ */
$H = array(); $OPT = array( 'show_on_front' => 'page', 'page_on_front' => 45 ); $META = array(); $POSTS = array();
$Q = array(); $NEXT = 9000; $ENQ = array(); $REDIRECT = null; $GF = false; $IS_ADMIN = true;
function add_filter( $h, $cb, $p = 10, $a = 1 ) { global $H; $H[ $h ][ $p ][] = array( $cb, $a ); return true; }
function add_action( $h, $cb, $p = 10, $a = 1 ) { return add_filter( $h, $cb, $p, $a ); }
function apply_filters( $h, $v, ...$args ) { global $H; if ( empty( $H[ $h ] ) ) return $v; ksort( $H[ $h ] ); foreach ( $H[ $h ] as $cbs ) foreach ( $cbs as $c ) { $v = call_user_func_array( $c[0], array_slice( array_merge( array( $v ), $args ), 0, $c[1] ) ); } return $v; }
function do_action( $h, ...$args ) { global $H; if ( empty( $H[ $h ] ) ) return; ksort( $H[ $h ] ); foreach ( $H[ $h ] as $cbs ) foreach ( $cbs as $c ) call_user_func_array( $c[0], array_slice( $args, 0, $c[1] ) ); }
function remove_action( $h, $cb, $p = 10 ) { return true; }
function plugin_dir_path( $f ) { return dirname( $f ) . '/'; }
function plugin_dir_url( $f ) { return 'https://stage.test/wp-content/plugins/coney-site/'; }
function is_admin() { global $IS_ADMIN; return ! empty( $IS_ADMIN ); }
function get_option( $k, $d = false ) { global $OPT; return array_key_exists( $k, $OPT ) ? $OPT[ $k ] : $d; }
function update_option( $k, $v, $a = null ) { global $OPT; $OPT[ $k ] = $v; return true; }
function delete_option( $k ) { global $OPT; unset( $OPT[ $k ] ); return true; }
function is_404() { global $Q; return ! empty( $Q['404'] ); }
function is_singular( $t = '' ) { global $Q; return ! empty( $Q['id'] ); }
function is_page() { global $Q; return ! empty( $Q['id'] ); }
function get_queried_object_id() { global $Q; return isset( $Q['id'] ) ? $Q['id'] : 0; }
function get_post_meta( $id, $k, $single = false ) { global $META; return isset( $META[ $id ][ $k ] ) ? $META[ $id ][ $k ] : ''; }
function update_post_meta( $id, $k, $v ) { global $META; $META[ $id ][ $k ] = $v; return true; }
function delete_post_meta( $id, $k ) { global $META; unset( $META[ $id ][ $k ] ); return true; }
function metadata_exists( $t, $id, $k ) { global $META; return isset( $META[ $id ] ) && array_key_exists( $k, $META[ $id ] ); }
function get_page_template_slug( $id ) { return (string) get_post_meta( $id, '_wp_page_template' ); }
function get_post( $id ) { global $POSTS; return isset( $POSTS[ $id ] ) ? (object) $POSTS[ $id ] : null; }
function get_post_status( $id ) { global $POSTS; return isset( $POSTS[ $id ] ) ? $POSTS[ $id ]['post_status'] : false; }
function get_post_field( $f, $id ) { global $POSTS; return $POSTS[ $id ][ $f ]; }
// Pages can be nested (software/knime), so a path is walked parent by parent.
function get_page_by_path( $path, $o = null, $t = 'page' ) {
	global $POSTS; $parent = 0; $found = null;
	foreach ( explode( '/', trim( (string) $path, '/' ) ) as $leaf ) {
		$found = null;
		foreach ( $POSTS as $p ) {
			if ( $p['post_name'] === $leaf && (int) $p['post_parent'] === $parent ) { $found = $p; break; }
		}
		if ( ! $found ) return null;
		$parent = (int) $found['ID'];
	}
	return $found ? (object) $found : null;
}
function coney_test_path( $id ) {
	global $POSTS; $parts = array();
	while ( $id && isset( $POSTS[ $id ] ) ) { array_unshift( $parts, $POSTS[ $id ]['post_name'] ); $id = (int) $POSTS[ $id ]['post_parent']; }
	return implode( '/', $parts );
}
function get_permalink( $id ) { return 'https://stage.test/' . coney_test_path( $id ) . '/'; }
function get_the_title( $id ) { global $POSTS; return $POSTS[ $id ]['post_title']; }
function wp_insert_post( $a, $e = false ) { global $POSTS, $NEXT; $id = ++$NEXT; $POSTS[ $id ] = array( 'ID' => $id, 'post_name' => $a['post_name'], 'post_parent' => isset( $a['post_parent'] ) ? (int) $a['post_parent'] : 0, 'post_title' => $a['post_title'], 'post_status' => $a['post_status'] ); return $id; }
function wp_update_post( $a ) { global $POSTS; foreach ( $a as $k => $v ) if ( 'ID' !== $k ) $POSTS[ $a['ID'] ][ $k ] = $v; return $a['ID']; }
function is_wp_error( $x ) { return false; }
function home_url( $p = '' ) { return 'https://stage.test' . $p; }
function admin_url( $p = '' ) { return 'https://stage.test/wp-admin/' . $p; }
function esc_url( $u ) { return htmlspecialchars( (string) $u, ENT_QUOTES ); }
function esc_attr( $s ) { return htmlspecialchars( (string) $s, ENT_QUOTES ); }
function esc_html( $s ) { return htmlspecialchars( (string) $s, ENT_QUOTES ); }
function absint( $n ) { return abs( (int) $n ); }
function shortcode_exists( $s ) { global $GF; return ! empty( $GF ); }
function do_shortcode( $s ) { return '<div class="gform_wrapper">' . $s . '</div>'; }
function current_user_can( $c ) { return true; }
function wp_enqueue_style( $h, ...$a ) { global $ENQ; $ENQ[] = "style:$h"; }
function wp_enqueue_script( $h, ...$a ) { global $ENQ; $ENQ[] = "script:$h"; }
function gravity_form_enqueue_scripts( $id, $ajax ) { global $ENQ; $ENQ[] = "gf:$id"; }
class Coney_Test_Deps { public $queue = array(); public $registered = array(); }
$STYLES = new Coney_Test_Deps(); $SCRIPTS = new Coney_Test_Deps();
function wp_styles() { global $STYLES; return $STYLES; }
function wp_scripts() { global $SCRIPTS; return $SCRIPTS; }
function wp_dequeue_style( $h ) { global $STYLES; $STYLES->queue = array_values( array_diff( $STYLES->queue, array( $h ) ) ); }
function wp_dequeue_script( $h ) { global $SCRIPTS; $SCRIPTS->queue = array_values( array_diff( $SCRIPTS->queue, array( $h ) ) ); }
function wp_safe_redirect( $u, $s ) { global $REDIRECT; $REDIRECT = "$s $u"; throw new Exception( 'redirect' ); }
function wp_redirect( $u, $s ) { global $REDIRECT; $REDIRECT = "$s $u"; throw new Exception( 'redirect' ); }
function language_attributes() { echo 'lang="nl-NL"'; }
function bloginfo( $k ) { echo 'UTF-8'; }
function wp_head() {}
function wp_footer() {}
function wp_body_open() {}
function body_class( $c ) { echo 'class="' . esc_attr( $c ) . '"'; }
function wp_make_link_relative( $u ) { return preg_replace( '#^https?://[^/]+#', '', $u ); }
function get_edit_post_link( $id, $c = '' ) { return admin_url( "post.php?post=$id&action=edit" ); }
function add_query_arg( $a, $u ) { return $u . '?' . http_build_query( $a ); }
function check_admin_referer( $a ) { return true; }
function sanitize_key( $k ) { return strtolower( preg_replace( '/[^a-z0-9_\-]/i', '', $k ) ); }
function wp_unslash( $v ) { return $v; }
function wp_nonce_field( $a ) { echo '<input type="hidden" name="_wpnonce" value="x">'; }
function submit_button( $t, $type = 'primary', $n = 'submit', $wrap = true ) { echo '<button>' . esc_html( $t ) . '</button>'; }
function checked( $a, $b, $e = true ) { return $a === $b ? ' checked' : ''; }
function add_menu_page( ...$a ) {}
function wp_die( $m ) { throw new Exception( $m ); }
function single_post_title( $p = '', $d = true ) { global $POSTS, $Q; return $POSTS[ $Q['id'] ]['post_title']; }
function has_blocks( $c ) { return false !== strpos( (string) $c, '<!-- wp:' ); }
function do_blocks( $c ) { return preg_replace( '#<!--\s*/?wp:[^>]*-->#', '', $c ); }
function wpautop( $c ) { return '<p>' . $c . '</p>'; }
function shortcode_unautop( $c ) { return $c; }
function wp_filter_content_tags( $c ) { return $c; }
function wp_parse_url( $u, $c = -1 ) { return parse_url( $u, $c ); }
function untrailingslashit( $s ) { return rtrim( $s, '/\\' ); }
function wp_strip_all_tags( $s ) { return trim( strip_tags( $s ) ); }

/* ---- existing pages, like coneysolutions.nl --------------------------
   Every page of the new design already exists there, so the fixture is built
   from the plugin's own page list: that way it cannot drift when a page is
   added or renamed. A handful of pages that must be left alone are added by
   hand. ------------------------------------------------------------------ */
require $PLUGIN . 'includes/data.php';
$DATA = coney_site_data();

function coney_test_make_page( $path, $title ) {
	global $POSTS, $NEXT;
	$parent = 0; $id = 0;
	foreach ( explode( '/', trim( $path, '/' ) ) as $leaf ) {
		$id = 0;
		foreach ( $POSTS as $p ) {
			if ( $p['post_name'] === $leaf && (int) $p['post_parent'] === $parent ) { $id = (int) $p['ID']; break; }
		}
		if ( ! $id ) {
			$id = ++$NEXT;
			$POSTS[ $id ] = array( 'ID' => $id, 'post_name' => $leaf, 'post_parent' => $parent,
				'post_title' => ucfirst( $leaf ), 'post_status' => 'publish', 'post_content' => '' );
		}
		$parent = $id;
	}
	if ( $title ) { $POSTS[ $id ]['post_title'] = $title; }
	return $id;
}

$LIVE = array();
foreach ( $DATA['pages'] as $key => $spec ) {
	if ( 'index' === $key ) { continue; }          // the front page, created below
	$LIVE[ $key ] = coney_test_make_page( $spec['slug'], $spec['title'] );
}
$POSTS[45] = array( 'ID' => 45, 'post_name' => 'home-old', 'post_parent' => 0, 'post_title' => 'Home', 'post_status' => 'publish', 'post_content' => '' );
// The two legal pages keep their own text in WordPress, Beaver Builder markers and all.
$POSTS[ $LIVE['privacy-policy'] ]['post_content'] = "<!-- wp:fl-builder/layout -->\n<h1>PRIVACY POLICY</h1>\n<h3>1 Inleiding</h3>\n<p>Tekst.</p>\n<!-- /wp:fl-builder/layout -->";
$POSTS[ $LIVE['privacy-policy'] ]['post_title'] = 'Privacy Policy';
$POSTS[ $LIVE['algemene-voorwaarden'] ]['post_content'] = "<!-- wp:fl-builder/layout -->\n<h3>Coney Solutions</h3><h1>Voorwaarden</h1>\n<h3>Artikel 1</h3><p>Tekst.</p>\n<!-- /wp:fl-builder/layout -->";
$META[ $LIVE['hoe-wij-werken'] ]['_wp_page_template'] = 'default';
$META[ $LIVE['over-ons'] ]['_yoast_wpseo_title'] = 'Old Over ons title';
$META[ $LIVE['over-ons'] ]['_yoast_wpseo_metadesc'] = 'Old Over ons description';

/* Pages and posts that stay on the current theme. */
$KEEP = array();
foreach ( array(
	'bedankt-voor-je-inzending'   => 'Bedankt voor je inzending!',
	'download-e-book-vista-point' => 'Download E-book Vista Point',
	'events'                      => 'events',
	'vacature-grc-consultant'     => 'Vacature GRC consultant',
) as $slug => $title ) {
	$KEEP[ $slug ] = coney_test_make_page( $slug, $title );
}

require $PLUGIN . 'coney-site.php';
$ok = 0; $fail = 0;
function check( $cond, $what ) { global $ok, $fail; if ( $cond ) { $ok++; } else { $fail++; echo "FAIL: $what\n"; } }

/* 1. Links before setup resolve to the page that is already there */
check( coney_site_url( 'training' ) === 'https://stage.test/training/', 'training link' );
check( coney_site_url( 'privacy-policy' ) === 'https://stage.test/privacy-policy/', 'privacy keeps its own page' );
check( coney_site_url( 'index' ) === 'https://stage.test/', 'homepage link' );

/* 2. Connect all pages: every one is reused, nothing is created */
$before = count( $POSTS );
coney_site_setup_apply();
$con   = get_option( 'coney_site_pages' );
$main  = array_filter( array_keys( $con ), function ( $k ) { return 0 !== strpos( $k, 'text:' ); } );
$total = count( $DATA['pages'] );
check( $total === count( $main ), "all $total pages connected (got " . count( $main ) . ')' );
check( $before === count( $POSTS ), 'no new pages created: they all exist already' );
check( 45 === $con['index'], 'homepage reuses the front page' );
foreach ( array( 'over-ons', 'contact', 'services', 'advies', 'realisatie', 'training', 'vacatures' ) as $key ) {
	check( $LIVE[ $key ] === $con[ $key ], "$key reuses the page that is live today" );
}
check( 'coney-site/hoe-wij-werken.php' === get_page_template_slug( $LIVE['hoe-wij-werken'] ), 'hoe-wij-werken template set' );
check( 'default' === get_post_meta( $LIVE['hoe-wij-werken'], '_coney_prev_template' ), 'previous hoe-wij-werken template remembered' );
foreach ( $KEEP as $slug => $id ) {
	check( '' === get_page_template_slug( $id ), "$slug keeps its own template" );
}
check( empty( $DATA['text_pages'] ), 'no page is forced onto the text template' );

/* 3. Every page renders without PHP warnings */
foreach ( array_intersect_key( $con, array_flip( $main ) ) as $key => $id ) {
	$Q = array( 'id' => $id ); $ENQ = array();
	$file = apply_filters( 'template_include', '/theme/page.php' );
	check( strpos( $file, 'templates/nl/' ) !== false, "$key uses our template ($file)" );
	do_action( 'wp_enqueue_scripts' );
	ob_start(); include $file; $html = ob_get_clean();
	check( strpos( $html, '<?php' ) === false && strpos( $html, '</html>' ) !== false, "$key renders" );
	check( strpos( $html, 'href="assets/' ) === false && strpos( $html, 'src="assets/' ) === false, "$key has no relative asset paths" );
	check( in_array( 'script:coney-site', $ENQ, true ), "$key loads coney.js" );
	$template = 'coney-site/' . ( 'index' === $key ? 'home.php' : $key . '.php' );
	if ( in_array( $template, $DATA['viz'], true ) ) {
		check( in_array( 'script:coney-site-viz', $ENQ, true ), "$key loads viz.js" );
	}
	if ( 'contact' === $key ) {
		check( strpos( $html, 'coney-form-fallback' ) !== false, 'contact shows a mail link before forms are chosen' );
		check( strpos( $html, 'https://stage.test/privacy-policy/' ) !== false, 'contact links to the privacy page' );
	}
}
/* 3b. The two legal pages show the text that WordPress holds */
$Q = array( 'id' => $con['privacy-policy'] );
$file = apply_filters( 'template_include', '/theme/page.php' );
ob_start(); include $file; $html = ob_get_clean();
check( strpos( $html, 'Privacy Policy<span class="brand-dot">.</span>' ) !== false, 'privacy page takes its title from WordPress' );
check( strpos( $html, '1 Inleiding' ) !== false && strpos( $html, 'PRIVACY POLICY' ) === false, 'privacy text shown, duplicate h1 dropped' );
check( strpos( $html, 'wp:fl-builder' ) === false, 'Beaver Builder markers stripped' );

$Q = array( '404' => true );
check( strpos( apply_filters( 'template_include', '/theme/404.php' ), 'templates/nl/404.php' ) !== false, '404 uses our template' );
check( 'Pagina niet gevonden · Coney Solutions' === apply_filters( 'wpseo_title', 'Page not found' ), '404 SEO title' );

/* 4. Theme and page-builder files removed on our pages, others kept */
$Q = array( 'id' => $LIVE['hoe-wij-werken'] );
$STYLES->queue = array( 'astra-theme-css', 'astra-google-fonts', 'uabb-animate', 'gforms_css', 'coney-site' );
$STYLES->registered = array(
	'astra-theme-css'    => (object) array( 'src' => '/wp-content/themes/astra/style.css' ),
	'astra-google-fonts' => (object) array( 'src' => 'https://fonts.googleapis.com/x' ),
	'uabb-animate'       => (object) array( 'src' => '/wp-content/plugins/bb-ultimate-addon/animate.css' ),
	'gforms_css'         => (object) array( 'src' => '/wp-content/plugins/gravityforms/x.css' ),
	'coney-site'         => (object) array( 'src' => '/wp-content/plugins/coney-site/assets/css/coney.css' ),
);
coney_site_strip_assets();
check( array( 'gforms_css', 'coney-site' ) === $STYLES->queue, 'only theme/builder CSS removed (' . implode( ',', $STYLES->queue ) . ')' );

/* 5. SEO: our title unless Yoast has one */
$Q = array( 'id' => $LIVE['hoe-wij-werken'] );
check( strpos( apply_filters( 'wpseo_title', 'Yoast default' ), 'Hoe wij werken' ) !== false, 'SEO title from the static site' );
$Q = array( 'id' => $LIVE['over-ons'] );
check( 'Yoast default' === apply_filters( 'wpseo_title', 'Yoast default' ), "a page's own Yoast title wins" );

/* 6. Update SEO texts: writes the new texts into Yoast, Undo restores the old ones */
coney_site_seo_apply();
check( 0 === strpos( get_post_meta( $LIVE['over-ons'], '_yoast_wpseo_title' ), 'Over ons' ), 'Yoast title replaced by the new one' );
check( 'Old Over ons description' === get_post_meta( $LIVE['over-ons'], '_coney_prev_yoast_desc' ), 'old Yoast description kept for Undo' );

/* 7. Forms: three slots, each on its own page */
check( array( 'contact', 'newsletter', 'sollicitatie' ) === array_keys( $DATA['forms'] ), 'three form slots' );
$GF = true;
update_option( 'coney_site_forms', array( 'contact' => 3, 'newsletter' => 55, 'sollicitatie' => 47 ) );
check( strpos( coney_site_form( 'contact' ), 'gravityform id="3"' ) !== false, 'contact form slot' );
check( strpos( coney_site_form( 'sollicitatie' ), 'gravityform id="47"' ) !== false, 'application form slot' );
$Q = array( 'id' => $con['contact'] ); $ENQ = array(); do_action( 'wp_enqueue_scripts' );
check( in_array( 'gf:3', $ENQ, true ), 'Gravity Forms files loaded early on the contact page' );
$Q = array( 'id' => $con['nieuwsbrief'] ); $ENQ = array(); do_action( 'wp_enqueue_scripts' );
check( in_array( 'gf:55', $ENQ, true ), 'the newsletter form loads on its own page' );

/* 8. Nothing is redirected: the page structure is the live one */
check( ! empty( $DATA['legacy'] ), 'the removed software pages have legacy redirects' );
update_option( 'coney_site_redirects', 1 );
update_option( 'coney_site_legacy', 1 );
foreach ( array( '/services/', '/advies/', '/vacature-grc-consultant/', '/' ) as $path ) {
	$_SERVER['REQUEST_URI'] = $path; $REDIRECT = null; $Q = array();
	try { do_action( 'template_redirect' ); } catch ( Exception $e ) {}
	check( null === $REDIRECT, "$path is not redirected ($REDIRECT)" );
}
foreach ( array( '/software/knime/' => 'conify.nl/knime', '/academy/' => '/training/' ) as $path => $to ) {
	$_SERVER['REQUEST_URI'] = $path; $REDIRECT = null; $Q = array();
	try { do_action( 'template_redirect' ); } catch ( Exception $e ) {}
	check( null !== $REDIRECT && strpos( (string) ( is_array( $REDIRECT ) ? $REDIRECT[0] : $REDIRECT ), $to ) !== false, "$path goes to $to" );
}
update_option( 'coney_site_legacy', 0 );
update_option( 'coney_site_redirects', 0 );

/* 9. Setup screen renders */
$IS_ADMIN = true;
ob_start(); coney_site_admin_page(); $admin = ob_get_clean();
check( strpos( $admin, 'Coney – Advies' ) !== false && strpos( $admin, 'Undo' ) !== false, 'setup screen renders' );

/* 10. Undo, then connect again */
coney_site_setup_undo();
check( 'default' === get_page_template_slug( $LIVE['hoe-wij-werken'] ), 'hoe-wij-werken back to its old template' );
check( '' === get_page_template_slug( $LIVE['over-ons'] ), 'over-ons back to default' );
check( 'publish' === get_post_status( $LIVE['services'] ), 'a reused page is never unpublished' );
check( 'Old Over ons title' === get_post_meta( $LIVE['over-ons'], '_yoast_wpseo_title' ), 'old Yoast title restored' );
coney_site_setup_apply();
check( 'coney-site/advies.php' === get_page_template_slug( $LIVE['advies'] ), 'connecting again sets the templates' );

echo "$ok passed, $fail failed\n";
exit( $fail ? 1 : 0 );
