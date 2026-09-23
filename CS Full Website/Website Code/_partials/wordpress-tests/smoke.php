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
function get_page_by_path( $slug, $o = null, $t = 'page' ) { global $POSTS; foreach ( $POSTS as $p ) if ( $p['post_name'] === $slug ) return (object) $p; return null; }
function get_permalink( $id ) { global $POSTS; return 'https://stage.test/' . $POSTS[ $id ]['post_name'] . '/'; }
function get_the_title( $id ) { global $POSTS; return $POSTS[ $id ]['post_title']; }
function wp_insert_post( $a, $e = false ) { global $POSTS, $NEXT; $id = ++$NEXT; $POSTS[ $id ] = array( 'ID' => $id, 'post_name' => $a['post_name'], 'post_title' => $a['post_title'], 'post_status' => $a['post_status'] ); return $id; }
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

/* ---- existing pages, like coneysolutions.nl --------------------------- */
foreach ( array( 45 => 'home-old', 366 => 'services', 368 => 'software', 429 => 'academy', 76 => 'over-ons', 2 => 'contact',
	621 => 'hoe-wij-werken', 1533 => 'vacatures', 1656 => 'audit-management', 5168 => 'knime' ) as $id => $slug ) {
	$POSTS[ $id ] = array( 'ID' => $id, 'post_name' => $slug, 'post_title' => ucfirst( $slug ), 'post_status' => 'publish' );
}
$META[429]['_wp_page_template'] = 'default';
foreach ( array(
	3    => array( 'privacy-policy', 'Privacy Policy', "<!-- wp:fl-builder/layout -->\n<h1>PRIVACY POLICY</h1>\n<h3>1 Inleiding</h3>\n<p>Tekst.</p>\n<!-- /wp:fl-builder/layout -->" ),
	1569 => array( 'bedankt-voor-je-inzending', 'Bedankt voor je inzending!', "<!-- wp:fl-builder/layout -->\n<h3>Bedankt voor je inzending!</h3><p>We nemen contact op.</p>\n<!-- /wp:fl-builder/layout -->" ),
	2259 => array( 'algemene-voorwaarden', 'Algemene voorwaarden', "<!-- wp:fl-builder/layout -->\n\t\t\t<h3>Coney Solutions</h3><h1>Voorwaarden</h1>\t\t\t\n<h3>Artikel 1</h3><p>Tekst.</p><h1>Slotbepalingen</h1><p>Meer.</p>\n<!-- /wp:fl-builder/layout -->" ),
) as $id => $p ) {
	$POSTS[ $id ] = array( 'ID' => $id, 'post_name' => $p[0], 'post_title' => $p[1], 'post_status' => 'publish', 'post_content' => $p[2] );
}
$META[76]['_yoast_wpseo_title'] = 'Old Over ons title';
$META[76]['_yoast_wpseo_metadesc'] = 'Old Over ons description';

require $PLUGIN . 'coney-site.php';
$ok = 0; $fail = 0;
function check( $cond, $what ) { global $ok, $fail; if ( $cond ) { $ok++; } else { $fail++; echo "FAIL: $what\n"; } }

/* 1. Links before setup */
check( coney_site_url( 'academy' ) === 'https://stage.test/academy/', 'academy link' );
check( coney_site_url( 'diensten' ) === 'https://stage.test/services/', 'diensten falls back to services' );
// (coney_site_url() caches per request, so each key is only checked once in this file.)
check( coney_site_url( 'aanpak' ) === 'https://stage.test/hoe-wij-werken/', 'aanpak falls back to hoe-wij-werken' );
check( coney_site_url( 'scan' ) === 'https://stage.test/contact/', 'scan falls back to contact' );
check( coney_site_url( 'privacy' ) === 'https://stage.test/privacy-policy/', 'privacy link goes to the existing text page' );

/* 2. Connect all pages */
coney_site_setup_apply();
$con  = get_option( 'coney_site_pages' );
$main = array_filter( array_keys( $con ), function ( $k ) { return 0 !== strpos( $k, 'text:' ); } );
check( 15 === count( $main ), 'all 15 pages connected (got ' . count( $main ) . ')' );
check( 3 === count( $con ) - count( $main ), 'text pages connected (' . ( count( $con ) - count( $main ) ) . ')' );
check( 45 === $con['index'], 'homepage reuses the front page' );
check( 429 === $con['academy'] && 76 === $con['over-ons'] && 2 === $con['contact'], 'academy, over-ons and contact reuse their pages' );
check( 'diensten' === get_post_field( 'post_name', $con['diensten'] ), 'diensten page created (not services)' );
check( 'aanpak' === get_post_field( 'post_name', $con['aanpak'] ) && 'publish' === get_post_status( $con['aanpak'] ), 'aanpak page created' );
check( 'coney-site/academy.php' === get_page_template_slug( 429 ), 'academy template set' );
check( 'default' === get_post_meta( 429, '_coney_prev_template' ), 'previous academy template remembered' );
check( coney_site_page_id( 'werken-bij' ) === $con['werken-bij'], 'after connecting, werken-bij links go to the new page' );
foreach ( array( 3, 1569, 2259 ) as $id ) {
	check( 'coney-site/tekstpagina.php' === get_page_template_slug( $id ), "text page $id gets the text page template" );
}
check( '' === get_page_template_slug( 366 ), 'an old page that is redirected keeps its template' );

/* Text page renders the WordPress text */
$IS_ADMIN = false;
foreach ( array( 3 => 'Privacy Policy<span class="brand-dot">.</span>', 1569 => 'Bedankt voor je inzending!</h1>' ) as $id => $expect ) {
	$Q = array( 'id' => $id );
	$file = apply_filters( 'template_include', '/theme/page.php' );
	ob_start(); include $file; $html = ob_get_clean();
	check( strpos( $html, $expect ) !== false, "text page $id title" );
}
check( strpos( $html, 'We nemen contact op.' ) !== false && strpos( $html, 'wp:fl-builder' ) === false, 'text page shows the text without Beaver Builder markers' );
$Q = array( 'id' => 3 ); ob_start(); include $file; $html = ob_get_clean();
check( strpos( $html, 'PRIVACY POLICY' ) === false && strpos( $html, '1 Inleiding' ) !== false, 'duplicate h1 removed, headings kept' );
$Q = array( 'id' => 2259 ); ob_start(); include $file; $html = ob_get_clean();
check( strpos( $html, '>Coney Solutions</h3>' ) === false && strpos( $html, 'Voorwaarden</h' ) === false && strpos( $html, '<h2>Slotbepalingen</h2>' ) !== false, 'opening heading block removed, later h1 becomes h2' );

/* 3. Every page renders without PHP warnings */
$viz_pages = array( 'data-analyse', 'process-mining', 'data-driven-grc', 'adviespartner', 'analyticspartner', 'aanpak', 'scan' );
foreach ( array_intersect_key( $con, array_flip( $main ) ) as $key => $id ) {
	$Q = array( 'id' => $id ); $ENQ = array();
	$file = apply_filters( 'template_include', '/theme/page.php' );
	check( strpos( $file, 'templates/nl/' ) !== false, "$key uses our template ($file)" );
	do_action( 'wp_enqueue_scripts' );
	ob_start(); include $file; $html = ob_get_clean();
	check( strpos( $html, '<?php' ) === false && strpos( $html, '</html>' ) !== false, "$key renders" );
	check( strpos( $html, 'href="assets/' ) === false && strpos( $html, 'src="assets/' ) === false, "$key has no relative asset paths" );
	check( in_array( 'script:coney-site', $ENQ, true ), "$key loads coney.js" );
	if ( in_array( $key, $viz_pages, true ) ) {
		check( in_array( 'script:coney-site-viz', $ENQ, true ), "$key loads viz.js" );
	}
	if ( 'contact' === $key ) {
		check( strpos( $html, 'coney-form-fallback' ) !== false, 'contact shows a mail link before forms are chosen' );
		check( strpos( $html, 'https://stage.test/privacy-policy/' ) !== false, 'contact links to the privacy text page' );
	}
}
$Q = array( '404' => true );
check( strpos( apply_filters( 'template_include', '/theme/404.php' ), 'templates/nl/404.php' ) !== false, '404 uses our template' );
check( 'Pagina niet gevonden · Coney Solutions' === apply_filters( 'wpseo_title', 'Page not found' ), '404 SEO title' );

/* 4. Theme and page-builder files removed on our pages, others kept */
$Q = array( 'id' => 429 );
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
$Q = array( 'id' => 429 );
check( strpos( apply_filters( 'wpseo_title', 'Yoast default' ), 'Academy' ) !== false, 'SEO title from the static site' );
$Q = array( 'id' => 76 );
check( 'Yoast default' === apply_filters( 'wpseo_title', 'Yoast default' ), 'a page\'s own Yoast title wins' );

/* 6. Update SEO texts: writes the new texts into Yoast, Undo restores the old ones */
coney_site_seo_apply();
check( 0 === strpos( get_post_meta( 76, '_yoast_wpseo_title' ), 'Over Coney Solutions' ), 'Yoast title replaced by the new one' );
check( 'Old Over ons description' === get_post_meta( 76, '_coney_prev_yoast_desc' ), 'old Yoast description kept for Undo' );

/* 7. Forms */
$GF = true;
update_option( 'coney_site_forms', array( 'contact' => 3, 'newsletter' => 5 ) );
check( strpos( coney_site_form( 'contact' ), 'gravityform id="3"' ) !== false, 'contact form slot' );
$Q = array( 'id' => 2 ); $ENQ = array(); do_action( 'wp_enqueue_scripts' );
check( in_array( 'gf:3', $ENQ, true ) && in_array( 'gf:5', $ENQ, true ), 'Gravity Forms files loaded early' );

/* 8. Redirects (merged pages) */
update_option( 'coney_site_redirects', 1 );
foreach ( array( 366 => '301 https://stage.test/diensten/', 1533 => '301 https://stage.test/werken-bij/#vacatures', 621 => '301 https://stage.test/aanpak/' ) as $id => $expect ) {
	$Q = array( 'id' => $id ); $REDIRECT = null;
	try { do_action( 'template_redirect' ); } catch ( Exception $e ) {}
	check( $expect === $REDIRECT, "redirect $id ($REDIRECT)" );
}

/* 8b. Old addresses */
update_option( 'coney_site_legacy', 1 );
foreach ( array(
	'/software/knime/'           => '301 https://www.conify.nl/knime/',
	'/software/iets-anders/'     => '301 https://www.conify.nl/technologie/',
	'/audit-management/'         => '301 https://stage.test/cases/#audit-management',
	'/vacature-grc-consultant/'  => '301 https://stage.test/werken-bij/#vacature-grc-consultant',
	'/category/nieuws/'          => '301 https://stage.test/',
	'/2021/05/'                  => '301 https://stage.test/',
	'/author/marco-hill/'        => '301 https://stage.test/over-ons/#team',
	'/academy/'                  => null,
	'/privacy-policy/'           => null,
	'/'                          => null,
) as $path => $expect ) {
	$_SERVER['REQUEST_URI'] = $path . '?utm=x'; $REDIRECT = null; $Q = array();
	try { do_action( 'template_redirect' ); } catch ( Exception $e ) {}
	check( $expect === $REDIRECT, "old address $path ($REDIRECT)" );
}
check( true === apply_filters( 'wpseo_sitemap_exclude_post_type', false, 'post' ), 'blog posts left out of the sitemap' );
check( in_array( 1656, apply_filters( 'wpseo_exclude_from_sitemap_by_post_ids', array() ), true ), 'redirected page left out of the sitemap' );
update_option( 'coney_site_legacy', 0 );
$_SERVER['REQUEST_URI'] = '/software/knime/'; $REDIRECT = null;
try { do_action( 'template_redirect' ); } catch ( Exception $e ) {}
check( null === $REDIRECT, 'no redirects while switched off' );

/* 9. Setup screen renders */
$IS_ADMIN = true;
ob_start(); coney_site_admin_page(); $admin = ob_get_clean();
check( strpos( $admin, 'Coney – Datavolwassenheidsscan' ) !== false && strpos( $admin, 'Undo' ) !== false && strpos( $admin, 'https://www.conify.nl/knime/' ) !== false, 'setup screen renders' );

/* 10. Undo, then connect again */
coney_site_setup_undo();
check( 'default' === get_page_template_slug( 429 ), 'academy back to its old template' );
check( '' === get_page_template_slug( 76 ), 'over-ons back to default' );
check( 'draft' === get_post_status( $con['aanpak'] ), 'created page back to draft' );
check( '' === get_page_template_slug( 3 ), 'privacy back to its old template' );
check( ! get_option( 'coney_site_redirects' ), 'redirects off' );
check( 'Old Over ons title' === get_post_meta( 76, '_yoast_wpseo_title' ), 'old Yoast title restored' );
coney_site_setup_apply();
check( 'publish' === get_post_status( get_option( 'coney_site_pages' )['aanpak'] ), 'connecting again republishes the created page' );

echo "$ok passed, $fail failed\n";
exit( $fail ? 1 : 0 );
