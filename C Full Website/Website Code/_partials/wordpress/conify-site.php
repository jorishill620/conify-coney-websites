<?php
/**
 * Plugin Name:       Conify Site
 * Description:       The new Conify.nl design as page templates. Set up under Conify Site in the admin menu. Generated from the static site; do not edit by hand.
 * Version:           {{VERSION}}
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Conify
 * Text Domain:       conify-site
 *
 * Source: C Full Website/Website Code/_partials/wordpress/ (built by _partials/wordpress.py).
 * The page data (templates, slugs, SEO texts, redirects) is generated into includes/data.php.
 */

defined( 'ABSPATH' ) || exit;

define( 'CONIFY_SITE_DIR', plugin_dir_path( __FILE__ ) );
define( 'CONIFY_SITE_URL', plugin_dir_url( __FILE__ ) );

require_once CONIFY_SITE_DIR . 'includes/data.php';
/* Shared tools: updates from GitHub, the notice bar, noindex on staging.
   Source: _shared/wordpress/site-tools.php in the repository. */
require_once __DIR__ . '/shared/site-tools.php';
Site_Tools::boot( array(
	'file'    => __FILE__,
	'slug'    => 'conify-site',
	'name'    => 'Conify Site',
	'menu'    => 'conify-site',
	'channel' => '/^1\\.3\\./',
	'version' => '{{VERSION}}',
) );

if ( is_admin() ) {
	require_once CONIFY_SITE_DIR . 'includes/admin.php';
}

/** One part of the generated data: templates, pages, seo, redirects, … */
function conify_site( $part ) {
	static $data = null;
	if ( null === $data ) {
		$data = conify_site_data();
	}
	return isset( $data[ $part ] ) ? $data[ $part ] : array();
}

/* =========================================================================
   Language. Dutch now; ready for more (WPML or Polylang decide the language,
   the plugin picks templates/<language>/ and falls back to Dutch).
   ========================================================================= */

function conify_site_language() {
	$lang = apply_filters( 'wpml_current_language', null );
	if ( ! $lang && function_exists( 'pll_current_language' ) ) {
		$lang = pll_current_language();
	}
	$lang = is_string( $lang ) ? strtolower( substr( $lang, 0, 2 ) ) : '';
	return in_array( $lang, conify_site( 'languages' ), true ) ? $lang : 'nl';
}

/** The template file for a template key, in the current language (Dutch as fallback). */
function conify_site_template_file( $template ) {
	$name = basename( $template );
	foreach ( array_unique( array( conify_site_language(), 'nl' ) ) as $lang ) {
		$file = CONIFY_SITE_DIR . 'templates/' . $lang . '/' . $name;
		if ( file_exists( $file ) ) {
			return $file;
		}
	}
	return '';
}

/** The Conify template for this request, or '' when WordPress shows something else. */
function conify_site_current_template() {
	if ( is_404() ) {
		return conify_site_template_file( 'conify-site/404.php' ) ? 'conify-site/404.php' : '';
	}
	if ( ! is_singular( 'page' ) ) {
		return '';
	}
	$template  = get_page_template_slug( get_queried_object_id() );
	$templates = conify_site( 'templates' );
	return ( $template && isset( $templates[ $template ] ) ) ? $template : '';
}

/* =========================================================================
   Links, assets and forms (used by the templates)
   ========================================================================= */

/** The WordPress page for a page of the static site: the one connected on the setup screen, else an existing page by slug. */
function conify_site_page_id( $key ) {
	$connected = get_option( 'conify_site_pages', array() );
	if ( ! empty( $connected[ $key ] ) && 'publish' === get_post_status( $connected[ $key ] ) ) {
		return (int) $connected[ $key ];
	}
	$pages = conify_site( 'pages' );
	if ( ! isset( $pages[ $key ] ) ) {
		return 0;
	}
	$slugs = array_filter( array_merge( array( $pages[ $key ]['slug'] ), $pages[ $key ]['reuse'], $pages[ $key ]['fallback'] ) );
	foreach ( $slugs as $slug ) {
		$page = get_page_by_path( $slug );
		if ( $page && 'publish' === $page->post_status ) {
			return (int) $page->ID;
		}
	}
	return 0;
}

/**
 * WordPress refuses an all-digit page address (it could be read as a page number) and turns
 * 270317 into 270317-2. Give our own numeric slugs back, unless another page really has it.
 */
function conify_site_numeric_slug( $slug, $id, $status, $type, $parent, $original ) {
	if ( 'page' !== $type || $parent || $slug === $original || ! ctype_digit( (string) $original )
		|| ! in_array( (string) $original, array_column( conify_site( 'pages' ), 'slug' ), true ) ) {
		return $slug;
	}
	$other = get_page_by_path( $original );
	return $other && (int) $other->ID !== (int) $id ? $slug : $original;
}
add_filter( 'wp_unique_post_slug', 'conify_site_numeric_slug', 10, 6 );

/** Link to a page of the static site, in the visitor's language. Falls back to contact, then home. */
function conify_site_url( $key ) {
	static $cache = array();
	if ( isset( $cache[ $key ] ) ) {
		return $cache[ $key ];
	}
	if ( 'index' === $key ) {
		$cache[ $key ] = apply_filters( 'wpml_home_url', home_url( '/' ) );
		return $cache[ $key ];
	}
	$id = conify_site_page_id( $key );
	if ( ! $id && 'contact' !== $key ) {
		$id = conify_site_page_id( 'contact' );
	}
	if ( ! $id ) {
		$cache[ $key ] = home_url( '/' );
		return $cache[ $key ];
	}
	$id            = (int) apply_filters( 'wpml_object_id', $id, 'page', true, conify_site_language() );
	$cache[ $key ] = get_permalink( $id );
	return $cache[ $key ];
}

/** URL of a file in the plugin's assets folder. */
function conify_site_asset( $path ) {
	return CONIFY_SITE_URL . 'assets/' . ltrim( $path, '/' );
}

/** A form slot (contact, newsletter): the Gravity Form chosen on the setup screen, else a mail link. */
function conify_site_form( $slot ) {
	$forms = get_option( 'conify_site_forms', array() );
	$id    = isset( $forms[ $slot ] ) ? absint( $forms[ $slot ] ) : 0;
	if ( $id && shortcode_exists( 'gravityform' ) ) {
		return '<div class="conify-form conify-form--' . esc_attr( $slot ) . '">'
			. do_shortcode( '[gravityform id="' . $id . '" title="false" description="false" ajax="true"]' )
			. '</div>';
	}
	$html = '<p class="conify-form-fallback">Mail ons op <a href="mailto:info@conify.nl">info@conify.nl</a>.';
	if ( current_user_can( 'manage_options' ) ) {
		$html .= ' <em>Beheerder: kies het formulier onder Conify Site in het WordPress-menu.</em>';
	}
	return $html . '</p>';
}

/* =========================================================================
   Text pages (template "Conify – Tekstpagina"): title and text of the
   WordPress page itself, so they stay editable in WordPress.
   ========================================================================= */

/** The page title, with the yellow full stop unless it already ends in punctuation. */
function conify_site_page_title() {
	$title = trim( (string) single_post_title( '', false ) );
	echo esc_html( $title );
	if ( '' !== $title && ! preg_match( '/[.!?:…]$/u', $title ) ) {
		echo '<span class="yellow-dot">.</span>';
	}
}

/** The page text. For Beaver Builder pages: the plain copy of the text that Beaver
    Builder keeps in the page, without its layout (which belongs to the old design). */
function conify_site_page_content() {
	$raw  = (string) get_post_field( 'post_content', get_queried_object_id() );
	$html = preg_replace( '#<!--\s*/?wp:fl-builder/layout\s*-->#', '', $raw );
	if ( $html !== $raw ) {
		// Beaver Builder pages open with their own heading block (e.g. "Conify" + the
		// title); the title is shown above the text already.
		$html = preg_replace( '#^\s*(?:<h[1-6][^>]*>.*?</h[1-6]>\s*)*?<h1[^>]*>.*?</h1>#is', '', $html, 1 );
	} elseif ( function_exists( 'has_blocks' ) && has_blocks( $html ) ) {
		$html = do_blocks( $html );
	} else {
		$html = wpautop( $html );
	}
	// A first heading that just repeats the page title ("Bedankt voor je inzending!").
	$plain = function ( $text ) {
		return strtolower( preg_replace( '/[^\p{L}\p{N}]+/u', '', wp_strip_all_tags( $text ) ) );
	};
	if ( preg_match( '#^\s*<h[1-6][^>]*>(.*?)</h[1-6]>#is', $html, $first ) && $plain( $first[1] ) === $plain( single_post_title( '', false ) ) ) {
		$html = substr( $html, strlen( $first[0] ) );
	}
	// Any other h1 inside the text becomes a section heading.
	$html = preg_replace( '#<(/?)h1(\s[^>]*)?>#i', '<$1h2$2>', $html );
	$html = do_shortcode( shortcode_unautop( $html ) );
	if ( function_exists( 'wp_filter_content_tags' ) ) {
		$html = wp_filter_content_tags( $html );
	}
	echo $html; // phpcs:ignore WordPress.Security.EscapeOutput -- page text written by editors, like the_content()
}

/* =========================================================================
   Templates
   ========================================================================= */

/* Offer the templates in the page editor. */
add_filter( 'theme_page_templates', function ( $templates ) {
	return array_merge( $templates, conify_site( 'templates' ) );
} );

/* Render our template instead of the theme's (late, after page builders). */
add_filter( 'template_include', function ( $template ) {
	$current = conify_site_current_template();
	if ( $current ) {
		$file = conify_site_template_file( $current );
		if ( $file ) {
			return $file;
		}
	}
	return $template;
}, 9999 );

/* =========================================================================
   CSS and JS
   ========================================================================= */

/* Ours, on our templates only. */
add_action( 'wp_enqueue_scripts', function () {
	$current = conify_site_current_template();
	if ( ! $current ) {
		return;
	}
	$version = CONIFY_SITE_VERSION;
	wp_enqueue_style( 'conify-site-fonts', conify_site( 'fonts' ), array(), null );
	wp_enqueue_style( 'conify-site', conify_site_asset( 'css/conify.css' ), array( 'conify-site-fonts' ), $version );
	wp_enqueue_style( 'conify-site-wp', conify_site_asset( 'css/wordpress.css' ), array( 'conify-site' ), $version );
	wp_enqueue_script( 'conify-site', conify_site_asset( 'js/conify.js' ), array(), $version, true );
	if ( in_array( $current, conify_site( 'viz' ), true ) ) {
		wp_enqueue_script( 'conify-site-viz', conify_site_asset( 'js/viz.js' ), array( 'conify-site' ), $version, true );
	}
	// Gravity Forms: load its files in the head, not halfway through the page.
	$slots = conify_site( 'form_templates' );
	if ( isset( $slots[ $current ] ) && function_exists( 'gravity_form_enqueue_scripts' ) ) {
		$forms = get_option( 'conify_site_forms', array() );
		foreach ( $slots[ $current ] as $slot ) {
			if ( ! empty( $forms[ $slot ] ) ) {
				gravity_form_enqueue_scripts( absint( $forms[ $slot ] ), true );
			}
		}
	}
}, 20 );

/* Keep the theme and page builder out of our pages: their CSS and JS would
   restyle the design. Other plugins (analytics, cookies, SEO, forms) keep working. */
function conify_site_strip_assets() {
	if ( ! conify_site_current_template() ) {
		return;
	}
	$sources = apply_filters( 'conify_site_strip_sources', array(
		'/themes/', '/plugins/bb-plugin/', '/plugins/bb-theme-builder/', '/plugins/bbpowerpack/',
		'/plugins/astra-addon/', '/plugins/bb-ultimate-addon/', '/plugins/wp-user-avatar/', '/uploads/bb-plugin/', '/uploads/astra',
		'/uploads/bb-theme-builder/', '/uploads/bb-ultimate-addon/',
	) );
	// Handles whose files live elsewhere (e.g. the theme's Google Fonts request).
	$prefixes = apply_filters( 'conify_site_strip_prefixes', array( 'astra', 'ast-', 'fl-builder', 'fl-theme-builder', 'pp-', 'ppress', 'uabb' ) );
	$handles  = apply_filters( 'conify_site_strip_handles', array(
		'wp-block-library', 'wp-block-library-theme', 'classic-theme-styles', 'global-styles', 'core-block-supports',
	) );
	foreach ( array( 'style' => wp_styles(), 'script' => wp_scripts() ) as $type => $deps ) {
		foreach ( (array) $deps->queue as $handle ) {
			$src   = isset( $deps->registered[ $handle ] ) ? (string) $deps->registered[ $handle ]->src : '';
			$strip = in_array( $handle, $handles, true );
			foreach ( $prefixes as $prefix ) {
				if ( 0 === strpos( $handle, $prefix ) ) {
					$strip = true;
				}
			}
			foreach ( $sources as $needle ) {
				if ( '' !== $src && false !== strpos( $src, $needle ) ) {
					$strip = true;
				}
			}
			if ( $strip ) {
				if ( 'style' === $type ) {
					wp_dequeue_style( $handle );
				} else {
					wp_dequeue_script( $handle );
				}
			}
		}
	}
}
add_action( 'wp_enqueue_scripts', 'conify_site_strip_assets', 9999 );
add_action( 'wp_print_styles', 'conify_site_strip_assets', 9999 );
add_action( 'wp_print_footer_scripts', 'conify_site_strip_assets', 1 );

/* The theme's "Additional CSS" (Customizer) is written for the old design. */
add_action( 'wp', function () {
	if ( conify_site_current_template() ) {
		remove_action( 'wp_head', 'wp_custom_css_cb', 101 );
	}
} );

/* LiteSpeed Cache: leave our files alone (no combining, deferring or delaying). */
add_filter( 'script_loader_tag', function ( $tag, $handle ) {
	if ( 0 === strpos( $handle, 'conify-site' ) ) {
		$tag = str_replace( '<script ', '<script data-no-optimize="1" data-no-defer="1" ', $tag );
	}
	return $tag;
}, 10, 2 );
add_filter( 'style_loader_tag', function ( $tag, $handle ) {
	if ( 0 === strpos( $handle, 'conify-site' ) ) {
		$tag = str_replace( '<link ', '<link data-no-optimize="1" ', $tag );
	}
	return $tag;
}, 10, 2 );

/* =========================================================================
   SEO: our title and description from the static site, unless the page has
   its own in Yoast.
   ========================================================================= */

function conify_site_seo( $field ) {
	$current = conify_site_current_template();
	if ( ! $current ) {
		return '';
	}
	$seo  = conify_site( 'seo' );
	$lang = isset( $seo[ conify_site_language() ] ) ? conify_site_language() : 'nl';
	if ( empty( $seo[ $lang ][ $current ][ $field ] ) ) {
		return '';
	}
	if ( is_singular( 'page' ) ) {
		$own = get_post_meta( get_queried_object_id(), 'title' === $field ? '_yoast_wpseo_title' : '_yoast_wpseo_metadesc', true );
		if ( '' !== (string) $own ) {
			return '';
		}
	}
	return $seo[ $lang ][ $current ][ $field ];
}

foreach ( array( 'wpseo_title', 'wpseo_opengraph_title', 'wpseo_twitter_title' ) as $conify_site_hook ) {
	add_filter( $conify_site_hook, function ( $value ) {
		$own = conify_site_seo( 'title' );
		return $own ? $own : $value;
	} );
}
foreach ( array( 'wpseo_metadesc', 'wpseo_opengraph_desc', 'wpseo_twitter_description' ) as $conify_site_hook ) {
	add_filter( $conify_site_hook, function ( $value ) {
		$own = conify_site_seo( 'description' );
		return $own ? $own : $value;
	} );
}
unset( $conify_site_hook );

/* Without Yoast. */
add_filter( 'pre_get_document_title', function ( $title ) {
	if ( defined( 'WPSEO_VERSION' ) ) {
		return $title;
	}
	$own = conify_site_seo( 'title' );
	return $own ? $own : $title;
} );
/* Hidden pages: reachable by address only. Not indexed, not followed, not in the sitemap. */
function conify_site_is_hidden() {
	$current = conify_site_current_template();
	return $current && in_array( $current, conify_site( 'hidden' ), true );
}
add_filter( 'wp_robots', function ( $robots ) {
	if ( conify_site_is_hidden() ) {
		$robots['noindex']  = true;
		$robots['nofollow'] = true;
		unset( $robots['max-image-preview'] );
	}
	return $robots;
} );
add_filter( 'wpseo_robots', function ( $robots ) {
	return conify_site_is_hidden() ? 'noindex, nofollow' : $robots;
} );
add_filter( 'wp_sitemaps_posts_query_args', function ( $args, $post_type ) {
	if ( 'page' !== $post_type ) {
		return $args;
	}
	$connected = get_option( 'conify_site_pages', array() );
	$pages     = conify_site( 'pages' );
	$ids       = array();
	foreach ( $pages as $key => $page ) {
		if ( in_array( $page['template'], conify_site( 'hidden' ), true ) && ! empty( $connected[ $key ] ) ) {
			$ids[] = (int) $connected[ $key ];
		}
	}
	if ( $ids ) {
		$args['post__not_in'] = array_merge( isset( $args['post__not_in'] ) ? $args['post__not_in'] : array(), $ids );
	}
	return $args;
}, 10, 2 );
add_action( 'wp_head', function () {
	if ( defined( 'WPSEO_VERSION' ) ) {
		return;
	}
	$description = conify_site_seo( 'description' );
	if ( $description ) {
		echo '<meta name="description" content="' . esc_attr( $description ) . '">' . "\n";
	}
}, 1 );

/* =========================================================================
   Redirects: old pages the new design merged into another page. Switched on
   under Conify Site; only redirects to pages that are connected and live.
   ========================================================================= */

add_action( 'template_redirect', function () {
	if ( ! get_option( 'conify_site_redirects' ) || ! is_page() ) {
		return;
	}
	$map  = conify_site( 'redirects' );
	$slug = get_post_field( 'post_name', get_queried_object_id() );
	if ( ! isset( $map[ $slug ] ) ) {
		return;
	}
	$connected = get_option( 'conify_site_pages', array() );
	$key       = $map[ $slug ][0];
	if ( empty( $connected[ $key ] ) || (int) $connected[ $key ] === get_queried_object_id() || 'publish' !== get_post_status( $connected[ $key ] ) ) {
		return;
	}
	wp_safe_redirect( get_permalink( $connected[ $key ] ) . $map[ $slug ][1], 301 );
	exit;
} );

/* =========================================================================
   Old addresses (Phase 3): pages, blog posts and archives that are not in the
   new design go to the most relevant new page. The list is redirects.csv in
   the static site; switched on under Conify Site.
   ========================================================================= */

/** [page, #anchor] for an old address, or null. Exact addresses first, then "/prefix/*". */
function conify_site_legacy_target( $path ) {
	$map  = conify_site( 'legacy' );
	$path = '/' . trim( strtolower( $path ), '/' ) . '/';
	if ( '//' === $path ) {
		return null;
	}
	if ( isset( $map[ $path ] ) ) {
		return $map[ $path ];
	}
	$best   = null;
	$length = 0;
	foreach ( $map as $pattern => $target ) {
		if ( '*' === substr( $pattern, -1 ) ) {
			$prefix = substr( $pattern, 0, -1 );
			if ( 0 === strpos( $path, $prefix ) && strlen( $prefix ) > $length ) {
				$best   = $target;
				$length = strlen( $prefix );
			}
		}
	}
	return $best;
}

/** The request path relative to the site (works when WordPress lives in a subfolder). */
function conify_site_request_path() {
	$uri  = isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '';
	$path = rawurldecode( (string) wp_parse_url( $uri, PHP_URL_PATH ) );
	$base = (string) wp_parse_url( home_url( '/' ), PHP_URL_PATH );
	if ( '' !== $base && '/' !== $base && 0 === strpos( $path, rtrim( $base, '/' ) . '/' ) ) {
		$path = substr( $path, strlen( rtrim( $base, '/' ) ) );
	}
	return $path;
}

add_action( 'template_redirect', function () {
	if ( ! get_option( 'conify_site_legacy' ) ) {
		return;
	}
	$path   = conify_site_request_path();
	$target = conify_site_legacy_target( $path );
	if ( ! $target ) {
		return;
	}
	$url = conify_site_url( $target[0] );
	if ( untrailingslashit( $url ) === untrailingslashit( home_url( $path ) ) ) {
		return; // already there
	}
	wp_safe_redirect( $url . $target[1], 301 );
	exit;
}, 1 );

/* Redirected addresses do not belong in Yoast's sitemap for Google. */
add_filter( 'wpseo_sitemap_exclude_post_type', function ( $excluded, $post_type ) {
	return ( get_option( 'conify_site_legacy' ) && 'post' === $post_type ) ? true : $excluded;
}, 10, 2 );
add_filter( 'wpseo_sitemap_exclude_taxonomy', function ( $excluded, $taxonomy ) {
	return ( get_option( 'conify_site_legacy' ) && in_array( $taxonomy, array( 'category', 'post_tag', 'post_format' ), true ) ) ? true : $excluded;
}, 10, 2 );
add_filter( 'wpseo_sitemap_exclude_author', function ( $users ) {
	return get_option( 'conify_site_legacy' ) ? array() : $users;
} );
add_filter( 'wpseo_exclude_from_sitemap_by_post_ids', function ( $ids ) {
	$slugs = array();
	if ( get_option( 'conify_site_legacy' ) ) {
		foreach ( array_keys( conify_site( 'legacy' ) ) as $path ) {
			if ( '*' !== substr( $path, -1 ) ) {
				$slugs[] = trim( $path, '/' );
			}
		}
	}
	if ( get_option( 'conify_site_redirects' ) ) {
		$slugs = array_merge( $slugs, array_keys( conify_site( 'redirects' ) ) );
	}
	foreach ( $slugs as $slug ) {
		$page = get_page_by_path( $slug, OBJECT, array( 'page', 'post' ) );
		if ( $page ) {
			$ids[] = (int) $page->ID;
		}
	}
	return array_values( array_unique( array_map( 'intval', (array) $ids ) ) );
} );
